import { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getArticleBySlugAsync } from "@/lib/articles";
import {
  renderNaverThumbElement,
  resolveThumbnailTheme,
  selectBaseSceneFile,
  type ThumbnailArticleInput,
} from "@/lib/thumbnailComposer";

export const runtime = "nodejs";

let cachedFont: ArrayBuffer | null = null;
const cachedScenes = new Map<string, string>();

async function loadPretendardFont(): Promise<ArrayBuffer> {
  if (cachedFont) return cachedFont;
  const fontPath = join(process.cwd(), "public", "fonts", "Pretendard-Bold.otf");
  const buf = await readFile(fontPath);
  cachedFont = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return cachedFont;
}

async function loadSceneDataUri(relPath: string): Promise<string> {
  const existing = cachedScenes.get(relPath);
  if (existing) return existing;
  const subParts = relPath.replace(/^public\/images\//, "").split("/");
  const absPath = join(/*turbopackIgnore: true*/ process.cwd(), "public", "images", ...subParts);
  const buf = await readFile(absPath);
  const ext = relPath.endsWith(".png") ? "png" : "jpeg";
  const uri = `data:image/${ext};base64,${buf.toString("base64")}`;
  cachedScenes.set(relPath, uri);
  return uri;
}

/**
 * 신규 발행 글이나 정적 파일 생성 전 글에 대해 네이버 블로그형 실사+KPI 썸네일을 즉시 생성합니다.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = (searchParams.get("slug") || "").trim();
    const fallbackTitle = (searchParams.get("title") || "1인 사업자·소상공인 실무 가이드").trim();
    const fallbackCategory = (searchParams.get("category") || "세무·절세 실무").trim();

    let articleData: ThumbnailArticleInput = {
      slug: slug || "briefpost-guide",
      category: fallbackCategory,
      title: fallbackTitle,
      summary: searchParams.get("summary"),
      highlightBadge: searchParams.get("badge"),
    };

    if (slug) {
      const dbArticle = await getArticleBySlugAsync(slug);
      if (dbArticle) {
        articleData = {
          id: dbArticle.id,
          slug: dbArticle.slug,
          category: dbArticle.category,
          title: dbArticle.title,
          summary: dbArticle.summary,
          content: dbArticle.content,
          highlightBadge: dbArticle.highlightBadge,
        };
      }
    }

    const theme = resolveThumbnailTheme(articleData);
    const sceneFile = selectBaseSceneFile(articleData);
    const [fontData, bgDataUri] = await Promise.all([
      loadPretendardFont(),
      loadSceneDataUri(sceneFile),
    ]);

    const element = renderNaverThumbElement({
      article: articleData,
      theme,
      bgDataUri,
    });

    return new ImageResponse(element, {
      width: 1200,
      height: 675,
      fonts:
        fontData.byteLength > 0
          ? [{ name: "Pretendard", data: fontData, style: "normal" as const, weight: 700 as const }]
          : undefined,
      headers: {
        "Cache-Control":
          process.env.NODE_ENV === "development"
            ? "no-cache, no-store, must-revalidate"
            : "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[/api/thumb] Error:", msg);
    return new Response(`Thumbnail generation failed: ${msg}`, { status: 500 });
  }
}
