import { notFound, permanentRedirect } from "next/navigation";
import { getArticleBySlugAsync } from "@/lib/articles";

interface NewsRedirectProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export default async function LegacyNewsRedirectPage({ params }: NewsRedirectProps) {
  const { slug: rawSlug } = await params;
  let decodedSlug = rawSlug;
  try {
    decodedSlug = decodeURIComponent(rawSlug);
  } catch {}

  if (
    rawSlug === "subsidy-welfare" ||
    decodedSlug === "subsidy-welfare" ||
    rawSlug.includes("column") ||
    decodedSlug.includes("column") ||
    rawSlug.includes("opinion") ||
    decodedSlug.includes("opinion")
  ) {
    notFound();
  }

  const article = (await getArticleBySlugAsync(decodedSlug)) || (await getArticleBySlugAsync(rawSlug));
  if (!article || article.status === "DRAFT" || article.status !== "PUBLISHED") {
    notFound();
  }

  permanentRedirect(`/blog/${encodeURIComponent(article.slug)}`);
}
