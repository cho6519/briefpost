import { notFound, permanentRedirect } from "next/navigation";
import { getArticleBySlugAsync } from "@/lib/articles";

interface SlugProps {
  params: Promise<{ slug: string }>;
}

export default async function LegacySlugRedirect({ params }: SlugProps) {
  const { slug: rawSlug } = await params;
  let decodedSlug = rawSlug;
  try {
    decodedSlug = decodeURIComponent(rawSlug);
  } catch {}

  const article = (await getArticleBySlugAsync(decodedSlug)) || (await getArticleBySlugAsync(rawSlug));

  // 공개 기사만 표준 경로로 이동하고 비공개/미발행 주소는 404로 처리
  if (!article || article.status === "DRAFT" || article.status !== "PUBLISHED") {
    notFound();
  }

  permanentRedirect(`/news/${article.slug}`);
}
