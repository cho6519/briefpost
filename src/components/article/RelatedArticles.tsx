import Link from "next/link";
import { Article, estimateReadingMinutes } from "@/lib/articles";
import { getCategoryCoverImage, resolveBlogCategory } from "@/config/categories";

interface RelatedArticlesProps {
  articles: Article[];
  currentCategory: string;
}

export default function RelatedArticles({
  articles,
  currentCategory,
}: RelatedArticlesProps) {
  if (!articles || articles.length === 0) {
    return null;
  }

  const resolvedCurrent = resolveBlogCategory(currentCategory);

  return (
    <section
      aria-label="이어서 읽기 좋은 가이드"
      className="border-t border-slate-200 dark:border-slate-800 pt-8 mt-10"
    >
      <div className="flex items-center justify-between mb-5 gap-3">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            이어서 읽기 좋은 실전 가이드
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            &lsquo;{resolvedCurrent.name}&rsquo; 및 연관 주제에서 함께 확인하면 좋은 글입니다.
          </p>
        </div>

        <Link
          href={`/category/${resolvedCurrent.slug}`}
          className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
        >
          카테고리 더보기 →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {articles.slice(0, 3).map((item) => {
          const itemCategory = resolveBlogCategory(item.category, item.title);
          const coverSrc = getCategoryCoverImage(item.category, item.slug, item.title, item.thumbnailUrl);
          const readMin = estimateReadingMinutes(item.content);
          const itemDate = new Date(item.createdAt || item.updatedAt).toLocaleDateString("ko-KR", {
            month: "short",
            day: "numeric",
          });

          return (
            <Link
              key={item.id}
              href={`/blog/${item.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-sm"
            >
              <div>
                <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverSrc}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${itemCategory.badgeBg} ${itemCategory.badgeText}`}>
                    {itemCategory.shortName}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug break-keep">
                    {item.title}
                  </h4>
                </div>
              </div>

              <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                <span>
                  {itemDate} · 약 {readMin}분
                </span>
                <span className="font-semibold text-blue-600 dark:text-blue-400 group-hover:underline">
                  읽기 →
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
