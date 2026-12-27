import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import sharp from "sharp";
import { ImageResponse } from "next/og";
import { getNeonSql } from "../src/lib/neonDb";
import {
  renderNaverThumbElement,
  resolveThumbnailTheme,
  selectBaseSceneFile,
  type ThumbnailArticleInput,
} from "../src/lib/thumbnailComposer";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    val = val.replace(/\\n|\\r/g, "").trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

interface ArticleRow extends ThumbnailArticleInput {
  id: number;
  content: string;
}

async function prepareBackgroundCrop(sceneRelPath: string, variant: number): Promise<Buffer> {
  const absPath = path.resolve(process.cwd(), sceneRelPath);
  const img = sharp(absPath);
  const meta = await img.metadata();
  const srcW = meta.width || 1200;
  const srcH = meta.height || 675;

  const v = variant % 4;
  if (v === 0) {
    return sharp(absPath)
      .resize(1200, 675, { fit: "cover", position: "center" })
      .modulate({ brightness: 1.03, saturation: 1.04 })
      .toBuffer();
  }
  if (v === 1) {
    const cropW = Math.round(srcW * 0.84);
    const cropH = Math.round(srcH * 0.84);
    const left = Math.max(0, srcW - cropW);
    const top = Math.round((srcH - cropH) * 0.25);
    return sharp(absPath)
      .extract({ left, top, width: cropW, height: cropH })
      .resize(1200, 675, { fit: "cover" })
      .modulate({ brightness: 1.04, saturation: 1.06 })
      .toBuffer();
  }
  if (v === 2) {
    const cropW = Math.round(srcW * 0.86);
    const cropH = Math.round(srcH * 0.86);
    const left = Math.max(0, Math.round((srcW - cropW) * 0.8));
    const top = Math.max(0, srcH - cropH);
    return sharp(absPath)
      .extract({ left, top, width: cropW, height: cropH })
      .resize(1200, 675, { fit: "cover" })
      .modulate({ brightness: 1.02, saturation: 0.98 })
      .toBuffer();
  }
  const cropW = Math.round(srcW * 0.88);
  const cropH = Math.round(srcH * 0.88);
  const left = Math.max(0, Math.round((srcW - cropW) * 0.6));
  return sharp(absPath)
    .extract({ left, top: 0, width: cropW, height: cropH })
    .resize(1200, 675, { fit: "cover" })
    .modulate({ brightness: 1.05, saturation: 1.02 })
    .toBuffer();
}

async function renderOverlayPng(
  article: ArticleRow,
  index: number,
  fontData: Buffer
): Promise<Buffer> {
  const theme = resolveThumbnailTheme(article, index);
  const element = renderNaverThumbElement({ article, theme });

  const res = new ImageResponse(element, {
    width: 1200,
    height: 675,
    fonts: [{ name: "Pretendard", data: fontData, style: "normal", weight: 700 }],
  });

  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const dbPath = path.resolve(process.cwd(), "data", "news-p0.db");
  const outDir = path.resolve(process.cwd(), "public", "images", "thumbs");
  const fontPath = path.resolve(process.cwd(), "public", "fonts", "Pretendard-Bold.otf");

  fs.mkdirSync(outDir, { recursive: true });
  const fontData = fs.readFileSync(fontPath);

  for (const f of fs.readdirSync(outDir)) {
    if (f.endsWith(".svg")) {
      fs.unlinkSync(path.join(outDir, f));
    }
  }

  const db = new Database(dbPath);
  const rows = db
    .prepare("SELECT id, slug, category, title, summary, content, highlightBadge FROM articles WHERE status = 'PUBLISHED' ORDER BY createdAt DESC, id DESC")
    .all() as ArticleRow[];

  console.log(`[Thumbs] Compositing ${rows.length} Naver-blog style thumbnails with shared thumbnailComposer...`);

  const updateSqlite = db.prepare("UPDATE articles SET thumbnailUrl = @thumbnailUrl WHERE id = @id");
  const updates: Array<{ id: number; slug: string; thumbnailUrl: string }> = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const sceneFile = selectBaseSceneFile(row);
    const bgBuf = await prepareBackgroundCrop(sceneFile, i);
    const overlayPng = await renderOverlayPng(row, i, fontData);

    const fileName = `${row.slug}.jpg`;
    const filePath = path.join(outDir, fileName);

    await sharp(bgBuf)
      .composite([{ input: overlayPng, top: 0, left: 0 }])
      .jpeg({ quality: 90, mozjpeg: true })
      .toFile(filePath);

    const thumbnailUrl = `/images/thumbs/${fileName}`;
    updateSqlite.run({ id: row.id, thumbnailUrl });
    updates.push({ id: row.id, slug: row.slug, thumbnailUrl });
  }

  db.close();
  console.log(`[Thumbs] Saved ${updates.length} JPG thumbnails to ${outDir} and updated SQLite.`);

  const sql = await getNeonSql();
  if (sql) {
    for (const u of updates) {
      await sql`
        UPDATE articles
        SET thumbnail_url = ${u.thumbnailUrl}
        WHERE id = ${u.id} OR slug = ${u.slug}
      `;
    }
    console.log(`[Thumbs] Synced ${updates.length} JPG thumbnail_url records to Neon PostgreSQL.`);
  } else {
    console.warn("[Thumbs] Neon DB not configured; skipped Neon PostgreSQL sync.");
  }
}

main().catch((err) => {
  console.error("[Thumbs] Failed:", err);
  process.exit(1);
});
