import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AdUnit from "@/components/ads/AdUnit";
import BlogCard from "@/components/blog/BlogCard";
import { BLOG_CATEGORIES } from "@/config/categories";
import { BUSINESS_TOOLS } from "@/config/tools";
import { getArticlesAsync, getPopularArticlesAsync, getTagDictionary } from "@/lib/articles";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "소상공인 세무·정책자금·노무 실전 블로그",
  description:
    "부가세·종소세 절세, 소상공인 정책자금·대환대출, 주휴수당·4대보험 계산, 디지털 매장 운영 가이드를 알기 쉽게 정리합니다.",
};

interface HomePageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function readString(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const legacyCategory = readString(params.category)?.trim();
  const legacyQuery = readString(params.q)?.trim();
  const legacyPage = readString(params.page)?.trim();

  // 기존 쿼리스트링 북마크(?category=..., ?q=..., ?page=2)를 표준 블로그 경로로 깔끔하게 연결
  if (legacyCategory) {
    const matched = BLOG_CATEGORIES.find(
      (c) =>
        c.slug === legacyCategory ||
        c.name === legacyCategory ||
        c.aliases.includes(legacyCategory)
    );
    if (matched) {
      redirect(`/category/${matched.slug}`);
    }
    redirect(`/blog?category=${encodeURIComponent(legacyCategory)}`);
  }
  if (legacyQuery) {
    redirect(`/blog?q=${encodeURIComponent(legacyQuery)}`);
  }
  if (legacyPage && legacyPage !== "1") {
    redirect(`/blog?page=${encodeURIComponent(legacyPage)}`);
  }

  const [latestListing, popularArticles, categoryResults] = await Promise.all([
    getArticlesAsync({ page: 1, limit: 10, blogOnly: true }),
    getPopularArticlesAsync(5),
    Promise.all(
      BLOG_CATEGORIES.map((cat) =>
        getArticlesAsync({ limit: 3, category: cat.slug, blogOnly: true }).catch(() => ({
          articles: [],
          total: 0,
          page: 1,
          limit: 3,
          totalPages: 1,
        }))
      )
    ),
  ]);

  const featuredLead = latestListing.articles[0];
  const featuredSide = latestListing.articles.slice(1, 4);
  const recentFeed = latestListing.articles.slice(4, 10);
  const tags = getTagDictionary().slice(0, 8);
  const siteUrl = getSiteUrl();

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "BriefPost",
    url: siteUrl,
    description:
      "소상공인·1인 사업자를 위한 세무, 정책자금, 노무·매장운영, 디지털 실무 정보 블로그",
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/blog?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div className="space-y-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />

      {/* 1. 매거진 히어로 + 통합 검색 + 핵심 토픽 태그 */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-2xs space-y-6">
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-950/70 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
            BRIEFPOST PRACTICAL BLOG
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-[1.18] break-keep">
            사장님과 1인 사업자의 돈과 시간을 아끼는 실전 가이드
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
            복잡한 세금 신고, 정책자금 조건 비교, 4대보험·주휴수당 계산부터 매장 디지털 운영까지, 바로 써먹을 수 있는 실무 해답을 모았습니다.
          </p>
        </div>

        <form action="/blog" role="search" className="flex max-w-2xl flex-col sm:flex-row gap-2.5">
          <label htmlFor="home-blog-search" className="sr-only">실무 가이드 검색</label>
          <input
            id="home-blog-search"
            type="search"
            name="q"
            placeholder="궁금한 주제를 입력하세요 (예: 간이과세자 부가세, 대환대출, 점포철거비)"
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 dark:bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
          >
            가이드 찾기 →
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-bold text-slate-400 dark:text-slate-500 mr-1">자주 찾는 주제</span>
          {tags.map((t) => (
            <Link
              key={t.slug}
              href={`/tag/${t.slug}`}
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              #{t.tag}
            </Link>
          ))}
        </div>
      </section>

      {/* 2. 실무 계산기 빠른 도구 스트립 */}
      <section aria-label="소상공인 실무 계산기" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              INTERACTIVE CALCULATORS
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              지금 바로 계산해 보는 실무 도구
            </h2>
          </div>
          <Link href="/tools" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0">
            계산기 전체 보기 →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BUSINESS_TOOLS.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-sm transition-all"
            >
              <span className="inline-block rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                {tool.badge}
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {tool.shortTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {tool.summary}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. 대표 추천 가이드 (Featured Lead + 3 Picks) */}
      {featuredLead && (
        <section aria-label="에디터 추천 가이드" className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.85fr)] gap-6 items-start">
          <BlogCard article={featuredLead} variant="featured" priority />

          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  EDITOR&apos;S PICKS
                </p>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  꼭 챙겨야 할 핵심 글
                </h2>
              </div>
              <Link href="/blog" className="text-xs font-bold text-slate-500 hover:text-blue-600">
                전체 →
              </Link>
            </div>
            <div>
              {featuredSide.map((article) => (
                <BlogCard key={article.id} article={article} variant="compact" />
              ))}
            </div>
          </div>
        </section>
      )}

      <AdUnit placement="home" format="horizontal" />

      {/* 4. 최신 블로그 피드 + 사이드바 */}
      <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-8 items-start">
        <div className="space-y-4 min-w-0">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                LATEST POSTS
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                새로 올라온 블로그 가이드
              </h2>
            </div>
            <Link href="/blog" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0">
              더 많은 글 보기 →
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 sm:px-6 divide-y divide-slate-100 dark:divide-slate-800">
            {recentFeed.map((article) => (
              <BlogCard key={article.id} article={article} variant="row" />
            ))}
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              분야별 인기 가이드
            </h2>
            {popularArticles.map((article) => (
              <BlogCard key={article.id} article={article} variant="compact" />
            ))}
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              카테고리 탐색
            </h2>
            <div className="space-y-2">
              {BLOG_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <span>{cat.name}</span>
                  <span>→</span>
                </Link>
              ))}
            </div>
          </section>

          <AdUnit placement="sidebar" format="rectangle" />
        </aside>
      </section>

      {/* 5. 4대 핵심 카테고리별 아카이브 그리드 */}
      <section aria-label="카테고리별 실무 가이드" className="space-y-12 pt-6 border-t border-slate-200 dark:border-slate-800">
        {BLOG_CATEGORIES.map((cat, index) => {
          const items = categoryResults[index]?.articles || [];
          if (!items.length) return null;
          return (
            <div key={cat.slug} className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {cat.eyebrow}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                    {cat.name}
                  </h2>
                </div>
                <Link
                  href={`/category/${cat.slug}`}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                >
                  {cat.shortName} 전체 보기 →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((article) => (
                  <BlogCard key={article.id} article={article} variant="grid" />
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
