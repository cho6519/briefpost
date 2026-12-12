import type { Metadata } from "next";
import Link from "next/link";
import BlogCard from "@/components/blog/BlogCard";
import { getArticlesByTagAsync, getTagDictionary } from "@/lib/articles";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

interface TagPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = getTagDictionary().find((t) => t.slug === slug);
  const tagLabel = entry ? entry.tag : "소상공인 실무";
  const { listing } = await getArticlesByTagAsync(slug, { page: 1, limit: 3 });

  return {
    title: `#${tagLabel} 관련 가이드 모아보기`,
    description: `${tagLabel} 관련 실전 신청 방법, 자격 요건, 계산 및 절세 가이드를 모아 확인하세요.`,
    robots:
      listing.total < 3
        ? { index: false, follow: true }
        : { index: true, follow: true },
    alternates: {
      canonical: `${getSiteUrl()}/tag/${slug}`,
    },
  };
}

export default async function TagArchivePage({ params, searchParams }: TagPageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);

  const { tagLabel, listing } = await getArticlesByTagAsync(slug, { page, limit: 12 });
  const allTags = getTagDictionary();

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          TOPIC TAG
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
          #{tagLabel} ({listing.total}편)
        </h1>
        <div className="flex flex-wrap gap-2">
          {allTags.map((t) => (
            <Link
              key={t.slug}
              href={`/tag/${t.slug}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                t.slug === slug
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600"
              }`}
            >
              #{t.tag}
            </Link>
          ))}
        </div>
      </section>

      {listing.articles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {listing.articles.map((article) => (
            <BlogCard key={article.id} article={article} variant="grid" />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">해당 태그의 글이 아직 없습니다.</p>
          <Link href="/blog" className="inline-block mt-2 text-xs font-bold text-blue-600 hover:underline">
            전체 블로그 보기 →
          </Link>
        </div>
      )}
    </div>
  );
}
