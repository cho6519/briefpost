import { Metadata } from "next";
import Link from "next/link";
import { BLOG_CATEGORIES } from "@/config/categories";
import { getSiteUrl } from "@/lib/siteUrl";

export const metadata: Metadata = {
  title: "블로그 소개",
  description:
    "1인 사업자·프리랜서·소상공인을 위한 세무, 정책금융, 노무·사회보험, AI 경영 자동화 실무 블로그 BriefPost의 주요 분야와 작성 기준을 소개합니다.",
  alternates: {
    canonical: `${getSiteUrl()}/about`,
  },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl py-6 sm:py-10 space-y-10">
      <header className="space-y-4 border-b border-stone-200 dark:border-slate-800 pb-8">
        <span className="inline-flex items-center gap-2 rounded-md bg-stone-100 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0F2942] dark:text-sky-300">
          ABOUT BRIEFPOST
        </span>
        <h1 className="font-editorial text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
          사업 현장의 세무·자금·노무 고민을<br className="hidden sm:inline" /> 근거 중심으로 풀어내는 실무 블로그
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
          BriefPost(브리프포스트)는 1인 사업자, 프리랜서, 소상공인이 세금 신고와 정책자금 비교, 인건비·4대보험 정산, 디지털 도구 도입 과정에서 겪는 실무 문제를 공식 법령·공고 원문 대조와 무료 계산기 도구로 정리하는 정보 블로그입니다.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 border-l-4 border-[#0F2942] pl-3">
          1. 다루는 4대 핵심 분야
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BLOG_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 hover:border-[#0F2942] dark:hover:border-sky-600 transition-colors"
            >
              <span className={`inline-block rounded-md px-2.5 py-0.5 text-[11px] font-bold ${cat.badgeBg} ${cat.badgeText}`}>
                {cat.shortName}
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">{cat.name}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">{cat.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
          2. 사이트 정보 및 정정 문의
        </h2>
        <div className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>• <strong>블로그명:</strong> BriefPost (브리프포스트)</p>
          <p>• <strong>공식 도메인:</strong> https://briefpost.kr</p>
          <p>• <strong>문의 및 정정 제보:</strong> contact.briefpost@gmail.com</p>
          <p>• <strong>면책 안내:</strong> 모든 글과 계산기 결과는 일반 실무 참고용이며, 개별 과세·법률·여신 판단은 주관 기관 공식 공고 및 전문가 검토를 우선합니다.</p>
        </div>
        <div className="pt-2 flex flex-wrap gap-4">
          <Link
            href="/editorial-policy"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2942] dark:text-sky-400 hover:underline"
          >
            <span>콘텐츠 작성 및 검증 기준 보기 →</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:underline"
          >
            <span>정보 정정 요청 및 문의하기 →</span>
          </Link>
          <Link
            href="/tools"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            <span>실무 계산기 6종 사용하기 →</span>
          </Link>
        </div>
      </section>
    </article>
  );
}
