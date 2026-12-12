import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogCard from "@/components/blog/BlogCard";
import LoanRefinanceCalculator from "@/components/tools/LoanRefinanceCalculator";
import WeeklyHolidayPayCalculator from "@/components/tools/WeeklyHolidayPayCalculator";
import VatEstimatorCalculator from "@/components/tools/VatEstimatorCalculator";
import DurunuriCalculator from "@/components/tools/DurunuriCalculator";
import SoloBizInsuranceCalculator from "@/components/tools/SoloBizInsuranceCalculator";
import AiRoiCalculator from "@/components/tools/AiRoiCalculator";
import AdUnit from "@/components/ads/AdUnit";
import { BUSINESS_TOOLS, getBusinessToolBySlug } from "@/config/tools";
import { TOOL_GUIDES } from "@/config/toolGuides";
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

  const guide = TOOL_GUIDES[tool.slug];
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

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <nav aria-label="브레드크럼" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link href="/" className="hover:text-[#0F2942]">홈</Link>
        <span>/</span>
        <Link href="/tools" className="hover:text-[#0F2942]">실무 계산기</Link>
        <span>/</span>
        <span className="font-bold text-slate-800 dark:text-slate-200">{tool.shortTitle}</span>
      </nav>

      <header className="space-y-2">
        <span className="inline-block rounded-md bg-stone-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-[#0F2942] dark:text-sky-300">
          {tool.badge}
        </span>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          {tool.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{tool.summary}</p>
      </header>

      {tool.slug === "loan-calculator" && <LoanRefinanceCalculator />}
      {tool.slug === "weekly-holiday-pay" && <WeeklyHolidayPayCalculator />}
      {tool.slug === "vat-estimator" && <VatEstimatorCalculator />}
      {tool.slug === "durunuri-calculator" && <DurunuriCalculator />}
      {tool.slug === "solo-biz-insurance" && <SoloBizInsuranceCalculator />}
      {tool.slug === "ai-roi-calculator" && <AiRoiCalculator />}

      <AdUnit placement="bottom" format="horizontal" />

      {/* 실무 해설·법적 근거·예외 사례·FAQ 섹션 (Thin Tool Page 방지) */}
      <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="space-y-2 border-b border-stone-100 dark:border-slate-800 pb-4">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            CALCULATION METHODOLOGY
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
            {guide.formulaTitle}
          </h2>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 break-keep">
            {guide.formulaBody}
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            적용 법령 및 2026년 기준 근거
          </h3>
          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 list-disc list-inside">
            {guide.legalBasis.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            실무에서 자주 발생하는 착오 3가지
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {guide.mistakes.map((m, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-stone-200/80 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 p-4 space-y-1.5"
              >
                <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400">
                  주의 {idx + 1}
                </span>
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {m.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
                  {m.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-slate-800">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            자주 묻는 질문 (FAQ)
          </h3>
          <div className="space-y-3">
            {guide.faqs.map((faq, idx) => (
              <div key={idx} className="rounded-lg bg-[#FAF9F6] dark:bg-slate-950/70 border border-stone-200/70 dark:border-slate-800 p-4 space-y-1">
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  Q. {faq.q}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {related.articles.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-stone-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              함께 읽으면 좋은 {tool.categoryLabel} 가이드
            </h2>
            <Link href={`/category/${tool.categorySlug}`} className="text-xs font-bold text-[#0F2942] dark:text-sky-400 hover:underline">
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
