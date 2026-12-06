import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import AdUnit from "@/components/ads/AdUnit";
import OfficialCtaCard from "@/components/article/OfficialCtaCard";
import FAQSection from "@/components/article/FAQSection";
import RelatedArticles from "@/components/article/RelatedArticles";
import MarkdownRenderer from "@/components/article/MarkdownRenderer";
import AuthorBioCard from "@/components/article/AuthorBioCard";
import ReadingProgressBar from "@/components/article/ReadingProgressBar";
import TableOfContents from "@/components/article/TableOfContents";
import ShareAndActionsBar from "@/components/blog/ShareAndActionsBar";
import StickyTocSidebar from "@/components/blog/StickyTocSidebar";
import EmbeddedToolWidget from "@/components/tools/EmbeddedToolWidget";
import {
  estimateReadingMinutes,
  extractArticleTags,
  getAllArticleSlugsAsync,
  getArticleBySlugAsync,
  getRelatedArticlesAsync,
} from "@/lib/articles";
import { getArticleSecondaryImage, getCategoryCoverImage, resolveBlogCategory } from "@/config/categories";
import { getSiteUrl } from "@/lib/siteUrl";
import { getSourceDisplayName } from "@/lib/sourceHelper";
import { normalizeArticleContent } from "@/lib/articleValidator";
import { ArticleFaqItem, determineCtaType } from "@/lib/ai";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 0;

const siteUrl = getSiteUrl();

export async function generateStaticParams() {
  const articles = await getAllArticleSlugsAsync(true);
  return articles.map((article) => ({
    slug: article.slug,
  }));
}

function splitMarkdownForAdSense(markdown: string): {
  part1: string;
  part2: string;
  part3: string;
} {
  const sections = markdown.split(/(?=\n##\s+)/);
  if (sections.length >= 5) {
    return {
      part1: sections.slice(0, 2).join("\n"),
      part2: sections.slice(2, 4).join("\n"),
      part3: sections.slice(4).join("\n"),
    };
  }
  if (sections.length === 4) {
    return {
      part1: sections.slice(0, 2).join("\n"),
      part2: sections.slice(2, 3).join("\n"),
      part3: sections.slice(3).join("\n"),
    };
  }
  if (sections.length === 3) {
    return {
      part1: sections[0],
      part2: sections[1],
      part3: sections[2],
    };
  }
  return { part1: markdown, part2: "", part3: "" };
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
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

  const resolvedCategory = resolveBlogCategory(article.category, article.title);
  const title = (article.metaTitle || article.title).replace(/\s*\|\s*Brief\s*Post\s*$/i, "").trim();
  const description = article.metaDescription || article.summary || "";
  const canonicalUrl = `${siteUrl}/blog/${article.slug}`;
  const ogImageUrl = `${siteUrl}/api/og?slug=${encodeURIComponent(article.slug)}&v=10`;

  return {
    title,
    description,
    keywords: [resolvedCategory.name, resolvedCategory.shortName, "소상공인 실무", ...article.title.split(" ").slice(0, 4)],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "BriefPost",
      locale: "ko_KR",
      type: "article",
      publishedTime: article.createdAt,
      modifiedTime: article.updatedAt || article.createdAt,
      section: resolvedCategory.name,
      authors: ["BriefPost 편집팀"],
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function BlogPostDetailPage({ params }: BlogPostPageProps) {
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

  const resolvedCategory = resolveBlogCategory(article.category, article.title);
  const cleanMarkdown = normalizeArticleContent(article.content);
  const { part1: mdPart1, part2: mdPart2, part3: mdPart3 } = splitMarkdownForAdSense(cleanMarkdown);
  const readMinutes = estimateReadingMinutes(cleanMarkdown);
  const tags = extractArticleTags(article);
  const coverSrc = getCategoryCoverImage(article.category, article.slug, article.title);
  const secondaryImageSrc = getArticleSecondaryImage(article.category, article.slug, article.title);
  const canonicalUrl = `${siteUrl}/blog/${article.slug}`;

  let faqList: ArticleFaqItem[] = [];
  if (article.faq) {
    try {
      const parsed = JSON.parse(article.faq);
      if (Array.isArray(parsed)) faqList = parsed;
    } catch {}
  }

  const relatedArticles = await getRelatedArticlesAsync(article.slug, article.category, 3);
  const sourceName = getSourceDisplayName(article.sourceUrl, article.title, article.category);

  const formattedUpdated = new Date(article.updatedAt || article.createdAt).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const blogPostingJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.metaDescription || article.summary || article.title,
    image: [`${siteUrl}/api/og?slug=${encodeURIComponent(article.slug)}&v=10`],
    datePublished: article.createdAt,
    dateModified: article.updatedAt || article.createdAt,
    articleSection: resolvedCategory.name,
    inLanguage: "ko-KR",
    isAccessibleForFree: true,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    author: {
      "@type": "Organization",
      name: "BriefPost 편집팀",
      url: `${siteUrl}/about`,
    },
    publisher: {
      "@type": "Organization",
      name: "BriefPost",
      url: siteUrl,
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/favicon.ico`,
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "블로그", item: `${siteUrl}/blog` },
      {
        "@type": "ListItem",
        position: 3,
        name: resolvedCategory.name,
        item: `${siteUrl}/category/${resolvedCategory.slug}`,
      },
      { "@type": "ListItem", position: 4, name: article.title, item: canonicalUrl },
    ],
  };

  const faqJsonLd =
    faqList.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqList.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }
      : null;

  const summaryLines = (article.summary || "")
    .split(/(?:^|\n|\s+)(?:[1-3][.)\-]\s+|[•\-*]\s+)/)
    .map((line) =>
      line
        .replace(/^[0-9]+[.)]\s*/, "")
        .replace(/^[-*•]\s*/, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/https?:\/\/[^\s]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter((line) => line.length >= 5 && !line.includes("<") && !line.includes("http"))
    .slice(0, 3);

  return (
    <article className="mx-auto max-w-6xl">
      <ReadingProgressBar />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />}

      <nav aria-label="브레드크럼" className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
        <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400">홈</Link>
        <span aria-hidden="true">/</span>
        <Link href="/blog" className="hover:text-blue-600 dark:hover:text-blue-400">블로그</Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/category/${resolvedCategory.slug}`}
          className={`font-bold ${resolvedCategory.badgeText} hover:underline`}
        >
          {resolvedCategory.name}
        </Link>
      </nav>

      <header className="max-w-3xl space-y-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-tight break-keep">
          {article.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-bold text-slate-800 dark:text-slate-200">BriefPost 편집팀</span>
            <span>·</span>
            <time dateTime={article.updatedAt || article.createdAt}>업데이트 {formattedUpdated}</time>
            <span>·</span>
            <span>약 {readMinutes}분 읽기</span>
            {sourceName && (
              <>
                <span>·</span>
                <span>참고: {sourceName}</span>
              </>
            )}
          </div>
          <ShareAndActionsBar title={article.title} url={canonicalUrl} mode="header" />
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,740px)_300px] gap-10 items-start mt-8">
        <div className="min-w-0 space-y-6">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverSrc} alt={article.title} className="w-full h-full object-cover" />
          </div>

          {summaryLines.length > 0 && (
            <section className="rounded-2xl border border-blue-100 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/30 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-blue-200/60 dark:border-blue-800/60 pb-2">
                <h2 className="text-sm font-extrabold text-blue-900 dark:text-blue-200">핵심 요약</h2>
                <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                  {resolvedCategory.shortName}
                </span>
              </div>
              <ul className="space-y-2">
                {summaryLines.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 font-medium">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white text-[11px] font-bold mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <AdUnit placement="top" format="horizontal" />

          <TableOfContents content={cleanMarkdown} />

          <div className="article-content text-[16px] sm:text-[17px] leading-relaxed text-slate-800 dark:text-slate-200 break-keep">
            <MarkdownRenderer content={mdPart1} />
            <figure className="my-8 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={secondaryImageSrc}
                  alt={`${resolvedCategory.name} 실무 참고 이미지`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                {resolvedCategory.name} 실무 점검 포인트 · BriefPost 에디토리얼 일러스트
              </figcaption>
            </figure>
            <AdUnit placement="mid" format="fluid" className="my-8" />
            {mdPart2 && <MarkdownRenderer content={mdPart2} />}
            <AdUnit placement="bottom" format="rectangle" className="my-8" />
            {mdPart3 && <MarkdownRenderer content={mdPart3} />}
          </div>

          {/* 체류시간 부스터: 글 주제 맞춤 인터랙티브 계산기 임베드 */}
          <div className="pt-2">
            <EmbeddedToolWidget category={article.category} title={article.title} />
          </div>

          {(article.category === "정책·지원금" ||
            article.category?.includes("정책") ||
            article.category?.includes("지원금")) && (
            <OfficialCtaCard
              sourceUrl={article.sourceUrl}
              title={article.title}
              category={article.category}
              content={article.content}
              ctaType={article.ctaType || determineCtaType(article.category, article.title, article.content)}
            />
          )}

          {faqList.length > 0 && <FAQSection faqItems={faqList} />}

          {/* 카테고리 기반 동적 안내 박스 (구형 중기부 하드코딩 제거) */}
          <aside className="rounded-xl border-l-4 border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/80 p-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong className="block text-slate-800 dark:text-slate-100 mb-1">안내 및 참고 기준</strong>
            {resolvedCategory.ymylNotice}
          </aside>

          {/* 태그 클러스터 */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500">관련 태그</span>
            {tags.map((t) => (
              <Link
                key={t.slug}
                href={`/tag/${t.slug}`}
                className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950 dark:hover:text-blue-300 transition-colors"
              >
                #{t.tag}
              </Link>
            ))}
          </div>

          <ShareAndActionsBar title={article.title} url={canonicalUrl} mode="footer" />

          <AuthorBioCard
            category={article.category}
            title={article.title}
            sourceName={sourceName}
            createdAt={article.createdAt}
            updatedAt={article.updatedAt}
          />

          <AdUnit placement="multiplex" format="autorelaxed" />

          <RelatedArticles articles={relatedArticles} currentCategory={article.category} />
        </div>

        <aside className="hidden lg:block sticky top-24 space-y-5" aria-label="사이드바 도구 및 목차">
          <StickyTocSidebar content={cleanMarkdown} />

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              실전 계산기
            </span>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {resolvedCategory.recommendedToolLabel}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              내 사업장 수치를 입력해 예상 금액을 바로 시뮬레이션해 보세요.
            </p>
            <Link
              href={`/tools/${resolvedCategory.recommendedToolSlug}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline pt-1"
            >
              계산기 열기 →
            </Link>
          </section>

          {article.sourceUrl && /^https?:\/\/[^/\s]+\.[^/\s]+/i.test(article.sourceUrl) && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                참고 공식 자료
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">{sourceName || "공식 기관 안내"}</p>
              <a
                href={article.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                원문 확인 ↗
              </a>
            </section>
          )}

          <AdUnit placement="sidebar" format="rectangle" />
        </aside>
      </div>
    </article>
  );
}
