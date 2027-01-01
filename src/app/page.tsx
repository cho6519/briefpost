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
    "부가세·종소세 절세, 정부지원금·바우처·복지, 정책자금 조건 비교, 1인 사업자 건강보험·주휴수당 계산, AI 경영 자동화까지 공식 기준으로 풀어 쓴 실무 블로그예요.",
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
    getArticlesAsync({ page: 1, limit: 8, blogOnly: true }),
    getPopularArticlesAsync(6),
    Promise.all(
      BLOG_CATEGORIES.map((cat) =>
        getArticlesAsync({ limit: 6, category: cat.slug, blogOnly: true }).catch(() => ({
          articles: [],
          total: 0,
          page: 1,
          limit: 6,
          totalPages: 1,
        }))
      )
    ),
  ]);

  // 홈 전체에서 같은 글이 중복 노출되지 않도록 ID 추적
  const usedIds = new Set<number>();

  const featuredLead = latestListing.articles[0];
  if (featuredLead) usedIds.add(featuredLead.id);

  const featuredSide = latestListing.articles
    .filter((a) => !usedIds.has(a.id))
    .slice(0, 3);
  for (const a of featuredSide) usedIds.add(a.id);

  const dedupedCategoryItems = BLOG_CATEGORIES.map((cat, index) => {
    const raw = categoryResults[index]?.articles || [];
    const targetCount = cat.slug === "subsidy" || cat.slug === "operations" ? 3 : 3;
    const picked = raw.filter((a) => !usedIds.has(a.id)).slice(0, targetCount);
    for (const a of picked) usedIds.add(a.id);
    return picked;
  });

  const sidebarPopular = popularArticles
    .filter((a) => !usedIds.has(a.id))
    .slice(0, 4);

  const tags = getTagDictionary().slice(0, 8);
  const siteUrl = getSiteUrl();

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "BriefPost",
    url: siteUrl,
    description:
      "1인 사업자·프리랜서·소상공인과 생활자를 위한 세무, 정부지원금·바우처, 정책금융, 노무·사회보험, AI 경영 자동화 실무 블로그",
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/blog?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div className="space-y-8 sm:space-y-11">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />

      {/* 1. 간결한 시즌 안내 1줄 */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 dark:border-slate-800 bg-blue-50/60 dark:bg-slate-900 px-3.5 sm:px-4 py-2 text-xs">
        <p className="text-slate-700 dark:text-slate-300 font-medium truncate">
          <span className="font-bold text-blue-700 dark:text-sky-400 mr-1.5">기준 안내</span>
          2027년 1월 부가가치세 신고 · 2026 최저임금 10,320원 반영
        </p>
        <Link href="/editorial-policy" className="font-bold text-blue-700 dark:text-sky-400 hover:underline shrink-0">
          작성 기준 →
        </Link>
      </div>

      {/* 2. 간결한 히어로 (모바일 첫 화면에 대표 글이 걸리도록 밀도 조정) */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-2xs space-y-4">
        <div className="max-w-3xl space-y-2.5">
          <h1 className="font-editorial text-[22px] sm:text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-[1.26] break-keep">
            사업자와 생활자의 돈과 시간을 아끼는 실무 블로그
          </h1>
          <p className="text-[13.5px] sm:text-[15.5px] text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
            국세청·복지로·정부24·소진공·고용노동부 공고문을 먼저 읽어 보고, 실제 계산 예시와 함께 쉬운 말로 풀어 드려요.
          </p>
        </div>

        {/* 데스크톱 헤더에 이미 검색창이 있으므로 모바일 전용 검색만 노출 */}
        <form action="/blog" role="search" className="flex md:hidden gap-2 pt-0.5">
          <label htmlFor="home-mobile-search" className="sr-only">블로그 글 검색</label>
          <input
            id="home-mobile-search"
            type="search"
            name="q"
            placeholder="부가세, 대환대출, 주휴수당 검색"
            className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-hidden"
          />
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
          >
            검색
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {tags.map((t, idx) => (
            <Link
              key={t.slug}
              href={`/tag/${t.slug}`}
              className={`${idx >= 4 ? "hidden sm:inline-flex" : "inline-flex"} rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:text-sky-400 transition-colors`}
            >
              #{t.tag}
            </Link>
          ))}
        </div>
      </section>

      {/* 3. 대표 가이드 + 최신 글 3선 + 계산기 6종 */}
      {featuredLead && (
        <section
          aria-label="대표 글과 실무 계산기"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.9fr)] gap-6 items-start"
        >
          <BlogCard article={featuredLead} variant="featured" priority />

          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  최근 올라온 글
                </h2>
                <Link href="/blog" className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400">
                  전체 보기 →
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
                <h2 className="text-xs font-extrabold tracking-wide text-emerald-700 dark:text-emerald-400">
                  무료 실무 계산기 6종
                </h2>
                <Link href="/tools" className="text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline">
                  모두 열기 →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2">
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

      {/* 4. 5대 분야별 글 — 그리드형과 리스트형을 번갈아 배치해 썸네일 피로감 완화 */}
      <section aria-label="분야별 블로그 글" className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 items-start pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="space-y-10 min-w-0">
          {BLOG_CATEGORIES.map((cat, index) => {
            const items = dedupedCategoryItems[index] || [];
            if (!items.length) return null;
            const useListStyle = cat.slug === "subsidy" || cat.slug === "operations";

            return (
              <div key={cat.slug} className="space-y-4">
                <div className="flex items-end justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full`} style={{ backgroundColor: cat.accentColor }} aria-hidden="true" />
                    <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                      {cat.name}
                    </h2>
                  </div>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline shrink-0"
                  >
                    {cat.shortName} 더보기 →
                  </Link>
                </div>

                {useListStyle ? (
                  <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 sm:px-6 divide-y divide-slate-100 dark:divide-slate-800 shadow-2xs">
                    {items.map((article) => (
                      <BlogCard key={article.id} article={article} variant="row" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {items.map((article) => (
                      <BlogCard key={article.id} article={article} variant="grid" />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          {sidebarPopular.length > 0 && (
            <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 shadow-2xs">
              <h2 className="text-xs font-extrabold tracking-wide text-slate-500 dark:text-slate-400">
                함께 보면 좋은 글
              </h2>
              {sidebarPopular.map((article) => (
                <BlogCard key={article.id} article={article} variant="compact" />
              ))}
            </section>
          )}

          <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-2xs">
            <h2 className="text-xs font-extrabold tracking-wide text-slate-500 dark:text-slate-400">
              작성·출처 기준
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              BriefPost의 모든 글은 세법·고시·기관 원문을 대조해 작성하고, 제도가 바뀌면 기준일과 수치를 함께 갱신해요.
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-bold">
              <Link href="/editorial-policy" className="text-blue-600 dark:text-sky-400 hover:underline">
                작성 기준 보기 →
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
