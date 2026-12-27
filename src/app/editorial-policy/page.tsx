import type { Metadata } from "next";
import Link from "next/link";
import { getSiteUrl } from "@/lib/siteUrl";

export const metadata: Metadata = {
  title: "콘텐츠 작성 및 검증 기준",
  description:
    "BriefPost 블로그의 세무·금융·노무 글 작성 기준, 공식 원문 대조 절차 및 정보 정정 원칙을 안내합니다.",
  alternates: {
    canonical: `${getSiteUrl()}/editorial-policy`,
  },
};

export default function EditorialPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl py-6 sm:py-10 space-y-10">
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
          CONTENT VERIFICATION POLICY
        </span>
        <h1 className="font-editorial text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
          BriefPost 콘텐츠 작성 및 검증 기준
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
          세금, 대출, 4대보험, 상가 임대차 등 사업자의 재무와 생계에 직접적인 영향을 미치는 주제는 정확성과 최신성이 중요합니다. BriefPost는 모든 블로그 글을 다음 기준에 따라 작성·대조·정정합니다.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 border-l-4 border-blue-600 pl-3">
          1. 3단계 공식 원문 대조 기준
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 shadow-xs">
            <span className="font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-400">STEP 01</span>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">1차 공식 자료 우선</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              단순 언론 요약이나 확인되지 않은 글을 옮겨 쓰지 않고, 국가법령정보센터·국세청 홈택스·복지로·정부24·소진공·고용노동부 공고문 원문을 1차 근거로 사용합니다.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 shadow-xs">
            <span className="font-mono text-xs font-extrabold text-blue-600 dark:text-sky-400">STEP 02</span>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">수치·예외 조건 점검</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              세율, 최저임금(2026년 10,320원), 과세표준 구간, 신청 제외 요건과 가산세 규정을 계산 예시 및 표와 대조해 모순이 없는지 확인합니다.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 shadow-xs">
            <span className="font-mono text-xs font-extrabold text-amber-700 dark:text-amber-400">STEP 03</span>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">기준일 표기 및 상시 정정</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              모든 가이드에 기준 확인일을 명시하며, 세법 개정이나 공고 변경이 확인되면 기존 글을 즉시 갱신하거나 종료 안내를 표기합니다.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          2. 중복·저품질 글 배제 원칙
        </h2>
        <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
          <li>단순 행사·수상 보도자료나 사업자 실무와 무관한 일반 뉴스는 게시하지 않습니다.</li>
          <li>동일한 주제를 제목만 바꾸어 반복 발행하지 않으며, 하나의 대표 가이드에 비교표·예시·FAQ를 통합합니다.</li>
          <li>모든 수치·공식 링크·예외 조건은 발행 전 교차 대조와 가독성 검수를 거칩니다.</li>
        </ul>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          3. 광고 독립성 및 오류 정정 요청
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
          BriefPost는 제3자 광고(Google AdSense 등)를 통해 무료 콘텐츠와 계산기 도구를 운영합니다. 광고는 글의 내용, 비교 기준, 계산기 산식에 어떠한 영향도 미치지 않습니다. 본문 중 개정 누락이나 오탈자를 발견하시면{" "}
          <Link href="/contact" className="font-bold text-blue-600 dark:text-sky-400 underline">
            문의 및 정정 요청 페이지
          </Link>
          로 제보해 주시면 영업일 기준 48시간 이내 확인 후 반영합니다.
        </p>
      </section>
    </article>
  );
}
