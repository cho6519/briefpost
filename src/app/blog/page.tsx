import type { Metadata } from "next";
import Link from "next/link";
import BlogCard from "@/components/blog/BlogCard";
import AdUnit from "@/components/ads/AdUnit";
import { BLOG_CATEGORIES } from "@/config/categories";
import { BUSINESS_TOOLS } from "@/config/tools";
import { getArticlesAsync, getPopularArticlesAsync, getTagDictionary } from "@/lib/articles";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "전체 블로그 가이드",
  description: "세무·절세, 정부지원금·바우처·복지, 정책자금·금융, 노무·매장운영, 디지털·AI 실무 등 꼭 필요한 실전 가이드를 한곳에서 찾아보세요.",
  alternates: {
    canonical: `${getSiteUrl()}/blog`,
  },
};

interface BlogIndexProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function readString(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function BlogIndexPage({ searchParams }: BlogIndexProps) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(readString(params.page) || "1", 10) || 1);
  const search = readString(params.q)?.trim();
  const category = readString(params.category)?.trim();

  const [listing, popular] = await Promise.all([
    getArticlesAsync({ page, limit: 12, category, search, blogOnly: true }),
    getPopularArticlesAsync(5),
  ]);

  const tags = getTagDictionary();

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            BRIEFPOST BLOG ARCHIVE
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            {search ? `“${search}” 검색 결과` : "소상공인 실무 블로그 전체 글"}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            공식 기준으로 정리한 {listing.total}편의 글을 주제별·키워드별로 찾아볼 수 있어요.
          </p>
        </div>

        <form action="/blog" role="search" className="flex max-w-xl gap-2">
          <label htmlFor="blog-archive-search" className="sr-only">블로그 글 검색</label>
          <input
            id="blog-archive-search"
            type="search"
            name="q"
            defaultValue={search || ""}
            placeholder="예: 청년월세, 근로장려금, 전기요금 특별지원, 부가세 신고, 대환대출"
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            검색
          </button>
        </form>

        <nav aria-label="블로그 카테고리" className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/blog"
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
              !category
                ? "border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400"
            }`}
          >
            전체
          </Link>
          {BLOG_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="rounded-full px-3.5 py-1.5 text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </nav>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-8 items-start">
        <div className="space-y-6 min-w-0">
          {listing.articles.length > 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 sm:px-6 divide-y divide-slate-100 dark:divide-slate-800">
              {listing.articles.map((article) => (
                <BlogCard key={article.id} article={article} variant="row" />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">찾는 글이 아직 없어요</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                다른 검색어나 카테고리로 한 번 더 찾아보세요.
              </p>
              <Link href="/blog" className="inline-block text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline">
                전체 글 목록 보기 →
              </Link>
            </div>
          )}

          {listing.totalPages > 1 && (
            <nav aria-label="페이지 이동" className="flex items-center justify-between pt-2 text-sm">
              {page > 1 ? (
                <Link
                  href={`/blog?page=${page - 1}${search ? `&q=${encodeURIComponent(search)}` : ""}`}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 font-bold text-slate-700 dark:text-slate-200 hover:border-blue-400"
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
                  href={`/blog?page=${page + 1}${search ? `&q=${encodeURIComponent(search)}` : ""}`}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 font-bold text-slate-700 dark:text-slate-200 hover:border-blue-400"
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
              자주 찾는 가이드
            </h2>
            <div>
              {popular.map((item) => (
                <BlogCard key={item.id} article={item} variant="compact" />
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              실무 계산기
            </h2>
            <div className="space-y-2">
              {BUSINESS_TOOLS.map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/tools/${tool.slug}`}
                  className="block rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {tool.shortTitle} →
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              주제별 태그
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <Link
                  key={t.slug}
                  href={`/tag/${t.slug}`}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950 dark:hover:text-blue-300 transition-colors"
                >
                  #{t.tag}
                </Link>
              ))}
            </div>
          </section>

          <AdUnit placement="sidebar" format="rectangle" />
        </aside>
      </div>
    </div>
  );
}
