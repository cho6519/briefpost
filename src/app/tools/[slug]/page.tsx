import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogCard from "@/components/blog/BlogCard";
import LoanRefinanceCalculator from "@/components/tools/LoanRefinanceCalculator";
import WeeklyHolidayPayCalculator from "@/components/tools/WeeklyHolidayPayCalculator";
import VatEstimatorCalculator from "@/components/tools/VatEstimatorCalculator";
import DurunuriCalculator from "@/components/tools/DurunuriCalculator";
import AdUnit from "@/components/ads/AdUnit";
import { BUSINESS_TOOLS, getBusinessToolBySlug } from "@/config/tools";
import { getArticlesAsync } from "@/lib/articles";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

interface ToolPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return BUSINESS_TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getBusinessToolBySlug(slug);
  if (!tool) notFound();

  return {
    title: tool.title,
    description: tool.summary,
    alternates: {
      canonical: `${getSiteUrl()}/tools/${tool.slug}`,
    },
  };
}

export default async function BusinessToolDetailPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const tool = getBusinessToolBySlug(slug);
  if (!tool) notFound();

  const related = await getArticlesAsync({ limit: 4, category: tool.categorySlug, blogOnly: true });
  const siteUrl = getSiteUrl();

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.title,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: tool.summary,
    url: `${siteUrl}/tools/${tool.slug}`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }} />

      <nav aria-label="브레드크럼" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link href="/" className="hover:text-blue-600">홈</Link>
        <span>/</span>
        <Link href="/tools" className="hover:text-blue-600">실무 계산기</Link>
        <span>/</span>
        <span className="font-bold text-slate-800 dark:text-slate-200">{tool.shortTitle}</span>
      </nav>

      <header className="space-y-2">
        <span className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/60 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300">
          {tool.badge}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          {tool.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{tool.summary}</p>
      </header>

      {tool.slug === "loan-calculator" && <LoanRefinanceCalculator />}
      {tool.slug === "weekly-holiday-pay" && <WeeklyHolidayPayCalculator />}
      {tool.slug === "vat-estimator" && <VatEstimatorCalculator />}
      {tool.slug === "durunuri-calculator" && <DurunuriCalculator />}

      <AdUnit placement="bottom" format="horizontal" />

      {related.articles.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              함께 읽으면 좋은 {tool.categoryLabel} 가이드
            </h2>
            <Link href={`/category/${tool.categorySlug}`} className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
              더보기 →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {related.articles.map((article) => (
              <BlogCard key={article.id} article={article} variant="grid" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
