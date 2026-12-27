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
  title: "세무·정부지원금·정책자금·노무 실무 블로그",
  description:
    "부가세·종소세 절세, 정부지원금·바우처·복지 혜택, 정책자금 조건 비교, 1인 사업자 건강보험·주휴수당 계산, AI 경영 자동화까지 검증된 실무 가이드를 제공합니다.",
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
  const recentFeed = latestListing.articles.slice(4, 9);
  const tags = getTagDictionary().slice(0, 8);
  const siteUrl = getSiteUrl();

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "BriefPost",
    url: siteUrl,
    description:
      "1인 사업자·프리랜서·소상공인과 국민을 위한 세무, 정부지원금·바우처, 정책금융, 노무·사회보험, AI 경영 자동화 실무 블로그",
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/blog?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div className="space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />

      {/* 1. 시즌 실무 브리핑 스트립 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 dark:border-slate-800 bg-blue-50/60 dark:bg-slate-900 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 text-slate-700 dark:text-slate-300">
          <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
            BRIEFING
          </span>
          <span className="font-semibold">
            2027년 1월 부가가치세 확정신고 대비 · 2026 정부지원금·복지(청년월세·부모급여·아동수당·장려금) · 최저임금 10,320원 반영
          </span>
        </div>
        <Link href="/editorial-policy" className="font-bold text-blue-700 dark:text-sky-400 hover:underline shrink-0">
          공식 출처·작성 기준 →
        </Link>
      </div>

      {/* 2. 블로그 헤더 & 통합 검색 */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-2xs space-y-6">
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-slate-800 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
            BRIEFPOST PRACTICAL BLOG
          </span>
          <h1 className="font-editorial text-2xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-[1.24] break-keep">
            사업자와 생활자의 돈과 시간을 아끼는 정부지원금·실무 블로그
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
            국세청·복지로·정부24·소진공·고용노동부 공식 기준과 실제 계산 예시를 바탕으로, 정부지원금·복지 혜택부터 세무·자금·노무까지 바로 실행할 수 있는 가이드를 제공합니다.
          </p>
        </div>

        <form action="/blog" role="search" className="flex max-w-2xl flex-col sm:flex-row gap-2.5">
          <label htmlFor="home-blog-search" className="sr-only">블로그 글 검색</label>
          <input
            id="home-blog-search"
            type="search"
            name="q"
            placeholder="검색어를 입력하세요 (예: 청년월세, 근로장려금, 전기요금 특별지원, 부가세 신고)"
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-hidden"
          />
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer shrink-0 shadow-xs shadow-blue-600/20"
          >
            글 찾기 →
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">주요 실무 토픽</span>
          {tags.map((t) => (
            <Link
              key={t.slug}
              href={`/tag/${t.slug}`}
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:text-sky-400 transition-colors"
            >
              #{t.tag}
            </Link>
          ))}
        </div>
      </section>

      {/* 3. 비대칭 2컬럼 히어로: 좌(대표 가이드) / 우(핵심 글 + 계산기 허브) */}
      {featuredLead && (
        <section
          aria-label="주요 실무 가이드 및 계산기"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.9fr)] gap-6 items-start"
        >
          <BlogCard article={featuredLead} variant="featured" priority />

          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                    ESSENTIAL GUIDES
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

            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  실전 시뮬레이터 6종
                </h2>
                <Link href="/tools" className="text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline">
                  모두 열기 →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUSINESS_TOOLS.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:bg-blue-50/50 dark:hover:border-sky-600 transition-colors"
                  >
                    <span className="block text-[10px] font-semibold text-blue-600 dark:text-slate-400">
                      {tool.badge}
                    </span>
                    <span className="line-clamp-1">{tool.shortTitle}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <AdUnit placement="home" format="horizontal" />

      {/* 4. 5대 핵심 분야별 블로그 아카이브 */}
      <section aria-label="분야별 블로그 글" className="space-y-10 pt-4 border-t border-slate-200 dark:border-slate-800">
        {BLOG_CATEGORIES.map((cat, index) => {
          const items = categoryResults[index]?.articles || [];
          if (!items.length) return null;
          return (
            <div key={cat.slug} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {cat.eyebrow}
                  </p>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                    {cat.name}
                  </h2>
                </div>
                <Link
                  href={`/category/${cat.slug}`}
                  className="text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline shrink-0"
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

      {/* 5. 최신 블로그 피드 + 사이드바 */}
      <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-8 items-start pt-6 border-t border-slate-200 dark:border-slate-800">
        <div className="space-y-4 min-w-0">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                LATEST POSTS
              </p>
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                최근 올라온 실무 가이드
              </h2>
            </div>
            <Link href="/blog" className="text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline shrink-0">
              전체 글 보기 →
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 sm:px-6 divide-y divide-slate-100 dark:divide-slate-800 shadow-2xs">
            {recentFeed.map((article) => (
              <BlogCard key={article.id} article={article} variant="row" />
            ))}
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 shadow-2xs">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              분야별 대표 가이드
            </h2>
            {popularArticles.map((article) => (
              <BlogCard key={article.id} article={article} variant="compact" />
            ))}
          </section>

          <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-2xs">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              작성 및 출처 기준
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              BriefPost의 모든 글은 세법·고시·기관 원문 대조를 거쳐 작성되며, 제도 개편 시 기준일과 수치를 함께 갱신합니다.
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-bold">
              <Link href="/editorial-policy" className="text-blue-600 dark:text-sky-400 hover:underline">
                작성 원칙 보기 →
              </Link>
              <Link href="/about" className="text-slate-600 dark:text-slate-300 hover:underline">
                블로그 소개
              </Link>
            </div>
          </section>

          <AdUnit placement="sidebar" format="rectangle" />
        </aside>
      </section>
    </div>
  );
}
