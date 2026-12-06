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
  if (!article || article.status === "DRAFT" || article.status !== "PUBLISHED") {
    notFound();
  }

  permanentRedirect(`/blog/${encodeURIComponent(article.slug)}`);
}
