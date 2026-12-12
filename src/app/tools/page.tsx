import type { Metadata } from "next";
import Link from "next/link";
import { BUSINESS_TOOLS } from "@/config/tools";
import { getSiteUrl } from "@/lib/siteUrl";

export const metadata: Metadata = {
  title: "소상공인·1인사업자 실무 계산기 6종",
  description:
    "부가가치세 예상, 대환대출 이자 절감, 2026 최저임금 주휴수당, 두루누리 80% 지원, 1인사업자 건보료·4대보험, AI 자동화 절감액 계산기를 무료로 이용하세요.",
  alternates: {
    canonical: `${getSiteUrl()}/tools`,
  },
};

export default function ToolsHubPage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-emerald-400">
          PRACTICAL SIMULATORS
        </span>
        <h1 className="font-editorial text-2xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          소상공인·1인사업자 실무 계산기
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed break-keep">
          세무 신고, 자금 대환, 인건비·사회보험, AI 업무 자동화 의사결정 전에 현행 법령 기준의 예상 금액과 산식을 직접 확인해 볼 수 있습니다.
        </p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {BUSINESS_TOOLS.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools/${tool.slug}`}
            className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 hover:border-blue-400 hover:shadow-sm dark:hover:border-sky-600 transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-blue-50 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:text-sky-300">
                {tool.badge}
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500">{tool.categoryLabel}</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors break-keep">
              {tool.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              {tool.summary}
            </p>
            <div className="pt-1 text-xs font-bold text-blue-600 dark:text-sky-400 group-hover:underline">
              계산기 및 법령 가이드 보기 →
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
