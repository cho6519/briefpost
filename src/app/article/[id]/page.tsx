import { notFound, permanentRedirect } from "next/navigation";
import { getArticleByIdAsync, getArticleBySlugAsync } from "@/lib/articles";

interface ArticleIdProps {
  params: Promise<{ id: string }>;
}

export default async function ArticleIdRedirectPage({ params }: ArticleIdProps) {
  const { id } = await params;

  let article = await getArticleByIdAsync(id);
  if (!article) {
    article = await getArticleBySlugAsync(id);
  }

  if (!article || article.status === "DRAFT" || article.status !== "PUBLISHED") {
    notFound();
  }

  permanentRedirect(`/blog/${encodeURIComponent(article.slug)}`);
}
