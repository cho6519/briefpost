import type { Metadata } from "next";
import Link from "next/link";
import { BUSINESS_TOOLS } from "@/config/tools";
import { getSiteUrl } from "@/lib/siteUrl";

export const metadata: Metadata = {
  title: "소상공인 실무 계산기 모음",
  description: "대환대출 이자 절감, 부가가치세 간이 예상, 알바 주휴수당, 두루누리 4대보험 지원금 계산기를 무료로 이용해 보세요.",
  alternates: {
    canonical: `${getSiteUrl()}/tools`,
  },
};

export default function ToolsHubPage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          PRACTICAL TOOLS
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          소상공인 · 사업자 실무 계산기
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed break-keep">
          매장 운영과 자금·세무 의사결정 전에 예상 금액을 미리 시뮬레이션할 수 있는 무료 계산기 도구입니다.
        </p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {BUSINESS_TOOLS.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools/${tool.slug}`}
            className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-sm transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300">
                {tool.badge}
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500">{tool.categoryLabel}</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {tool.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              {tool.summary}
            </p>
            <div className="pt-1 text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:underline">
              계산기 바로 사용하기 →
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
