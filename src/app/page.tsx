import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import AdUnit from "@/components/ads/AdUnit";
import { getAllCategories, getArticlesAsync, getObservedTrendsAsync, PRIMARY_CATEGORIES, type Article } from "@/lib/articles";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "소상공인을 위한 정책·사업 정보와 실전 가이드",
  description: "정책자금, 정부지원, 세금, 고용 정보를 공식 자료와 함께 쉽게 찾고 활용할 수 있도록 정리합니다.",
};

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function readString(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function formattedDate(value: string): string {
  return new Date(value).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
}

function ArticleImage({ article, priority = false, className = "" }: { article: Article; priority?: boolean; className?: string }) {
  return (
    <div className={`story-image ${className}`}>
      <Image
        src={`/api/og?slug=${encodeURIComponent(article.slug)}&v=9`}
        alt={article.title}
        fill
        priority={priority}
        unoptimized
        sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 760px"
        className="object-cover"
      />
    </div>
  );
}

function ArticleMeta({ article }: { article: Article }) {
  return (
    <div className="story-meta">
      <Link href={`/?category=${encodeURIComponent(article.category)}`} className="category-label">{article.category}</Link>
      <time dateTime={article.createdAt}>{formattedDate(article.createdAt)}</time>
    </div>
  );
}

function ArticleRow({ article, index }: { article: Article; index?: number }) {
  return (
    <article className="article-row">
      <Link href={`/news/${article.slug}`} className="article-row-image" aria-label={article.title}>
        <ArticleImage article={article} />
      </Link>
      <div className="article-row-copy">
        <ArticleMeta article={article} />
        <h3><Link href={`/news/${article.slug}`}>{article.title}</Link></h3>
        {article.summary && <p>{article.summary}</p>}
        <span className="reading-label">{index ? `정보 가이드 ${String(index).padStart(2, "0")}` : "BriefPost 콘텐츠팀"}</span>
      </div>
    </article>
  );
}

function SectionHeading({ eyebrow, title, href, linkLabel = "전체 보기" }: { eyebrow: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="section-heading">
      <div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>
      {href && <Link href={href} className="text-link">{linkLabel}<span aria-hidden="true"> ↗</span></Link>}
    </div>
  );
}

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(readString(params.page) || "1", 10) || 1);
  const category = readString(params.category);
  const search = readString(params.q)?.trim();
  const isLanding = !category && !search && page === 1;
  const [listing, trends, categoryLists] = await Promise.all([
    getArticlesAsync({ page, limit: isLanding ? 10 : 12, category, search }),
    isLanding ? getObservedTrendsAsync(8).catch(() => []) : Promise.resolve([]),
    isLanding
      ? Promise.all(PRIMARY_CATEGORIES.map((name) => getArticlesAsync({ limit: 3, category: name }).catch(() => ({ articles: [], total: 0, page: 1, limit: 3, totalPages: 1 }))))
      : Promise.resolve([]),
  ]);
  const siteUrl = getSiteUrl();
  const categories = getAllCategories();
  const mainArticle = listing.articles[0];
  const supportingArticles = listing.articles.slice(1, 4);
  const latestArticles = isLanding ? listing.articles.slice(4) : listing.articles;
  const adsConfigured = process.env.NEXT_PUBLIC_ENABLE_ADS === "true" && Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && process.env.NEXT_PUBLIC_ADSENSE_DEFAULT_SLOT_ID);

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Brief Post",
    url: siteUrl,
    description: "소상공인 정책과 지원 제도를 공식 자료에 근거해 정리하는 정보 가이드",
    publisher: { "@type": "Organization", name: "Brief Post", url: siteUrl },
  };

  return (
    <div className="home-page">
      {isLanding && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />}

      {isLanding ? (
        <>
          <section className="home-intro">
            <p className="eyebrow">BRIEFPOST · SMALL BUSINESS GUIDES</p>
            <h1>사업에 필요한 정보를<br className="mobile-break" /> 찾고 바로 활용하세요</h1>
            <p>지원 신청부터 세금·고용·사업 운영까지, 필요한 답과 실행 방법을 공식 자료에 근거해 정리합니다.</p>
            <form action="/" role="search" className="home-search">
              <label htmlFor="home-site-search" className="sr-only">정보 검색</label>
              <input id="home-site-search" type="search" name="q" placeholder="예: 소상공인 지원금 신청 방법" />
              <button type="submit">정보 찾기 <span aria-hidden="true">→</span></button>
            </form>
            <nav aria-label="정책 분야" className="topic-nav">
              {categories.map((item) => <Link key={item} href={`/?category=${encodeURIComponent(item)}`}>{item}<span aria-hidden="true"> ↗</span></Link>)}
            </nav>
          </section>

          {mainArticle ? (
            <section className="featured-grid" aria-label="추천 정보">
              <article className="featured-lead">
                <Link href={`/news/${mainArticle.slug}`} className="featured-lead-image"><ArticleImage article={mainArticle} priority /></Link>
                <div className="featured-lead-copy">
                  <ArticleMeta article={mainArticle} />
                  <h2><Link href={`/news/${mainArticle.slug}`}>{mainArticle.title}</Link></h2>
                  {mainArticle.summary && <p>{mainArticle.summary}</p>}
                  <Link href={`/news/${mainArticle.slug}`} className="read-link">가이드 읽기 <span aria-hidden="true">→</span></Link>
                </div>
              </article>
              <div className="featured-list">
                <SectionHeading eyebrow="EDITOR'S PICKS" title="함께 살펴볼 정보" />
                {supportingArticles.length ? supportingArticles.map((article) => (
                  <article className="featured-brief" key={article.id}>
                    <ArticleMeta article={article} />
                    <h3><Link href={`/news/${article.slug}`}>{article.title}</Link></h3>
                    {article.summary && <p>{article.summary}</p>}
                  </article>
                )) : <p className="empty-note">추가로 소개할 콘텐츠가 없습니다.</p>}
              </div>
            </section>
          ) : (
            <div className="empty-state"><span className="eyebrow">BRIEFPOST</span><h2>아직 공개된 콘텐츠가 없습니다</h2><p>새로운 정보 가이드가 준비되면 이곳에서 확인할 수 있습니다.</p></div>
          )}

          {trends.length > 0 && (
            <section className="trend-section">
              <SectionHeading eyebrow="OBSERVED SEARCH SIGNALS" title="최근 관측된 검색 주제" />
              <p className="section-note">Google Trends Korea 피드에서 수집한 주제입니다. 검색량 수치는 제공되지 않아 표시하지 않습니다.</p>
              <div className="trend-list">
                {trends.map((item) => <Link key={`${item.keyword}-${item.discoveredAt}`} href={`/?q=${encodeURIComponent(item.keyword)}`}><span>{item.keyword}</span><span aria-hidden="true">↗</span></Link>)}
              </div>
            </section>
          )}

          {adsConfigured && <AdUnit slotId={process.env.NEXT_PUBLIC_ADSENSE_DEFAULT_SLOT_ID!} format="fluid" label="광고" className="ad-slot-home" />}

          <section className="latest-section">
            <SectionHeading eyebrow="LATEST GUIDES" title="새로 업데이트된 정보" href="/?page=2" />
            {latestArticles.length ? <div className="article-list">{latestArticles.map((article, index) => <ArticleRow key={article.id} article={article} index={index + 1} />)}</div> : !mainArticle ? null : <p className="empty-note">새로 추가된 정보가 없습니다.</p>}
          </section>

          <section className="category-sections" aria-label="분야별 정보 가이드">
            {(categoryLists as Awaited<ReturnType<typeof getArticlesAsync>>[]).map((result, index) => {
              const items = result.articles;
              if (!items.length) return null;
              const categoryName = PRIMARY_CATEGORIES[index];
              return (
                <section key={categoryName} className="category-section">
                  <SectionHeading eyebrow="TOPIC DESK" title={categoryName} href={`/?category=${encodeURIComponent(categoryName)}`} />
                  <div className="category-story-grid">
                    {items.map((article) => (
                      <article key={article.id} className="category-story">
                        <Link href={`/news/${article.slug}`} className="category-story-image"><ArticleImage article={article} /></Link>
                        <ArticleMeta article={article} />
                        <h3><Link href={`/news/${article.slug}`}>{article.title}</Link></h3>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </section>
        </>
      ) : (
        <section className="listing-page">
          <div className="listing-heading">
            <p className="eyebrow">{search ? "SEARCH RESULTS" : "TOPIC DESK"}</p>
            <h1>{search ? `“${search}” 검색 결과` : category || "최신 정보"}</h1>
            <p>{search ? `검색 결과 ${listing.total}건` : `${category ? `${category} 분야의 ` : ""}정보 콘텐츠 ${listing.total}건`}</p>
          </div>
          <nav className="listing-filters" aria-label="카테고리 필터">
            <Link href={search ? `/?q=${encodeURIComponent(search)}` : "/"} className={!category ? "is-active" : ""}>전체</Link>
            {categories.map((item) => <Link key={item} href={`/?category=${encodeURIComponent(item)}${search ? `&q=${encodeURIComponent(search)}` : ""}`} className={category === item ? "is-active" : ""}>{item}</Link>)}
          </nav>
          {listing.articles.length ? <div className="article-list">{listing.articles.map((article, index) => <ArticleRow key={article.id} article={article} index={(page - 1) * listing.limit + index + 1} />)}</div> : (
            <div className="empty-state"><h2>검색 결과가 없습니다</h2><p>검색어를 줄이거나 다른 표현으로 다시 검색해 보세요.</p><Link href="/" className="read-link">추천 정보 보기 →</Link></div>
          )}
          {listing.totalPages > 1 && (
            <nav className="pagination" aria-label="페이지 이동">
              {page > 1 ? <Link href={`/?page=${page - 1}${category ? `&category=${encodeURIComponent(category)}` : ""}${search ? `&q=${encodeURIComponent(search)}` : ""}`}>← 이전</Link> : <span />}
              <span>{page} / {listing.totalPages}</span>
              {page < listing.totalPages ? <Link href={`/?page=${page + 1}${category ? `&category=${encodeURIComponent(category)}` : ""}${search ? `&q=${encodeURIComponent(search)}` : ""}`}>다음 →</Link> : <span />}
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
