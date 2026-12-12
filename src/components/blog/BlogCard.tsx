import Link from "next/link";
import { Article, estimateReadingMinutes } from "@/lib/articles";
import { getCategoryCoverImage, resolveBlogCategory } from "@/config/categories";

interface BlogCardProps {
  article: Article;
  variant?: "featured" | "grid" | "row" | "compact";
  priority?: boolean;
}

function formatKoreanDate(value: string): string {
  return new Date(value).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function cleanSummarySnippet(summary?: string | null): string {
  if (!summary) return "";
  return summary
    .replace(/^[0-9]+[.)\-]\s*/gm, "")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function BlogCard({ article, variant = "grid" }: BlogCardProps) {
  const category = resolveBlogCategory(article.category, article.title);
  const coverSrc = getCategoryCoverImage(article.category, article.slug, article.title, article.thumbnailUrl);
  const postHref = `/blog/${article.slug}`;
  const readMinutes = estimateReadingMinutes(article.content);
  const snippet = cleanSummarySnippet(article.summary);
  const displayDate = formatKoreanDate(article.updatedAt || article.createdAt);

  if (variant === "compact") {
    return (
      <article className="group py-3.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
        <div className="flex items-center gap-2 text-[11px] mb-1">
          <Link href={`/category/${category.slug}`} className={`font-bold ${category.badgeText} hover:underline`}>
            {category.shortName}
          </Link>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span className="text-slate-400 dark:text-slate-500">{readMinutes}분 읽기</span>
        </div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors line-clamp-2 break-keep">
          <Link href={postHref}>{article.title}</Link>
        </h3>
      </article>
    );
  }

  if (variant === "featured") {
    return (
      <article className="group rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs hover:shadow-md hover:border-blue-300 dark:hover:border-sky-700 transition-all">
        <Link href={postHref} className="block relative aspect-[16/9] overflow-hidden bg-slate-50 dark:bg-slate-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc}
            alt={article.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </Link>
        <div className="p-5 sm:p-7 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href={`/category/${category.slug}`}
              className={`rounded-full px-2.5 py-0.5 font-bold ${category.badgeBg} ${category.badgeText}`}
            >
              {category.name}
            </Link>
            <span className="text-slate-400 dark:text-slate-500">·</span>
            <time dateTime={article.updatedAt || article.createdAt} className="text-slate-500 dark:text-slate-400">
              {displayDate}
            </time>
            <span className="text-slate-400 dark:text-slate-500">·</span>
            <span className="text-slate-500 dark:text-slate-400">약 {readMinutes}분</span>
          </div>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-snug group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors break-keep">
            <Link href={postHref}>{article.title}</Link>
          </h2>
          {snippet && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 break-keep">
              {snippet}
            </p>
          )}
          <div className="pt-1 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">{category.shortName} 실무 가이드</span>
            <Link
              href={postHref}
              className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-sky-400 hover:underline"
            >
              <span>전체 글 읽기</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "row") {
    return (
      <article className="group flex flex-col sm:flex-row gap-4 sm:gap-5 py-5 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
        <Link
          href={postHref}
          className="shrink-0 w-full sm:w-52 aspect-[16/10] rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc}
            alt={article.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </Link>
        <div className="min-w-0 flex-1 flex flex-col justify-between space-y-2">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <Link
                href={`/category/${category.slug}`}
                className={`rounded-full px-2.5 py-0.5 font-bold ${category.badgeBg} ${category.badgeText}`}
              >
                {category.shortName}
              </Link>
              <time dateTime={article.updatedAt || article.createdAt} className="text-slate-400 dark:text-slate-500">
                {displayDate}
              </time>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-slate-500 dark:text-slate-400">약 {readMinutes}분</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors break-keep">
              <Link href={postHref}>{article.title}</Link>
            </h3>
            {snippet && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 break-keep">
                {snippet}
              </p>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs hover:shadow-md hover:border-blue-300 dark:hover:border-sky-700 transition-all">
      <Link href={postHref} className="block relative aspect-[16/9] overflow-hidden bg-slate-50 dark:bg-slate-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverSrc}
          alt={article.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-5 space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <Link
              href={`/category/${category.slug}`}
              className={`rounded-full px-2.5 py-0.5 font-bold ${category.badgeBg} ${category.badgeText}`}
            >
              {category.shortName}
            </Link>
            <span className="text-slate-400 dark:text-slate-500">약 {readMinutes}분</span>
          </div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors line-clamp-2 break-keep">
            <Link href={postHref}>{article.title}</Link>
          </h3>
          {snippet && (
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 break-keep">
              {snippet}
            </p>
          )}
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
          <time dateTime={article.updatedAt || article.createdAt}>{displayDate}</time>
          <Link href={postHref} className="font-bold text-blue-600 dark:text-sky-400 group-hover:underline">
            읽기 →
          </Link>
        </div>
      </div>
    </article>
  );
}
