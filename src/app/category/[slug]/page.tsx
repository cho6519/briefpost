import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogCard from "@/components/blog/BlogCard";
import AdUnit from "@/components/ads/AdUnit";
import { BLOG_CATEGORIES, getBlogCategoryBySlug } from "@/config/categories";
import { getArticlesAsync, getPopularArticlesAsync } from "@/lib/articles";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const cat = getBlogCategoryBySlug(slug);
  if (!cat) notFound();

  return {
    title: cat.seoTitle,
    description: cat.seoDescription,
    alternates: {
      canonical: `${getSiteUrl()}/category/${cat.slug}`,
    },
  };
}

export default async function CategoryHubPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const cat = getBlogCategoryBySlug(slug);
  if (!cat) notFound();

  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);

  const [listing, popular] = await Promise.all([
    getArticlesAsync({ page, limit: 12, category: cat.slug, blogOnly: true }),
    getPopularArticlesAsync(5),
  ]);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${cat.badgeBg} ${cat.badgeText}`}>
            {cat.eyebrow}
          </span>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            총 {listing.total}편의 가이드
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          {cat.name}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed break-keep">
          {cat.description}
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-2">
          {BLOG_CATEGORIES.map((item) => (
            <Link
              key={item.slug}
              href={`/category/${item.slug}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                item.slug === cat.slug
                  ? "border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400"
              }`}
            >
              {item.shortName}
            </Link>
          ))}
          <Link
            href={`/tools/${cat.recommendedToolSlug}`}
            className="ml-auto inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/60 px-3.5 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 transition-colors"
          >
            {cat.recommendedToolLabel} →
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-8 items-start">
        <div className="space-y-6 min-w-0">
          {listing.articles.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {listing.articles.map((article) => (
                <BlogCard key={article.id} article={article} variant="grid" />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">아직 등록된 글이 없습니다</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">전체 블로그에서 다른 실무 가이드를 살펴보세요.</p>
              <Link href="/blog" className="inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline pt-1">
                전체 블로그 보기 →
              </Link>
            </div>
          )}

          {listing.totalPages > 1 && (
            <nav aria-label="카테고리 페이지 이동" className="flex items-center justify-between pt-2 text-sm">
              {page > 1 ? (
                <Link
                  href={`/category/${cat.slug}?page=${page - 1}`}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 font-bold text-slate-700 dark:text-slate-200"
                >
                  ← 이전
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {page} / {listing.totalPages}
              </span>
              {page < listing.totalPages ? (
                <Link
                  href={`/category/${cat.slug}?page=${page + 1}`}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 font-bold text-slate-700 dark:text-slate-200"
                >
                  다음 →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              인기 가이드
            </h2>
            {popular.map((item) => (
              <BlogCard key={item.id} article={item} variant="compact" />
            ))}
          </section>
          <AdUnit placement="sidebar" format="rectangle" />
        </aside>
      </div>
    </div>
  );
}
