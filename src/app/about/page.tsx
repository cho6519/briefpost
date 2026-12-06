import { Metadata } from "next";
import Link from "next/link";
import { BLOG_CATEGORIES } from "@/config/categories";

export const metadata: Metadata = {
  title: "블로그 소개",
  description: "소상공인과 1인 사업자가 세무, 정책자금, 노무, 디지털 실무 문제를 해결하도록 돕는 BriefPost 블로그의 편집 원칙을 소개합니다.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl py-6 sm:py-10 space-y-10">
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/60 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800">
          ABOUT BRIEFPOST
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
          사업 현장의 문제를 바로 푸는<br className="hidden sm:inline" /> 소상공인 실무 정보 블로그
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
          BriefPost(브리프포스트)는 소상공인·자영업자·1인 사업자가 세금 신고, 정책자금, 인건비·4대보험, 디지털 매장 운영 과정에서 겪는 실무 고민에 정확한 해답과 실행 도구를 제공하는 전문 정보 블로그입니다.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 border-l-4 border-blue-600 pl-3">
          1. 다루는 핵심 분야
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BLOG_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
            >
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cat.badgeBg} ${cat.badgeText}`}>
                {cat.shortName}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{cat.name}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{cat.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 border-l-4 border-blue-600 pl-3">
          2. 콘텐츠 작성 및 검증 원칙
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4 space-y-1.5">
            <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">01. 공식 원문 대조</span>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              국세청, 소상공인시장진흥공단, 고용노동부 등 공식 기관 안내와 공고 원문을 우선 확인해 수치를 대조합니다.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4 space-y-1.5">
            <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">02. 실전 실행 중심</span>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              단순 소식 전달을 지양하고 자격 비교, 계산기, 필요 서류, 반려·실수 방지 체크리스트를 함께 제공합니다.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4 space-y-1.5">
            <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">03. 기준일 및 상시 정정</span>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              제도나 세율이 변경되면 기준일과 수정 이력을 갱신하며, 독자 정정 제보를 확인해 즉시 반영합니다.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          운영 정보 및 독자 소통 창구
        </h3>
        <div className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>• <strong>블로그명:</strong> BriefPost (브리프포스트)</p>
          <p>• <strong>운영 및 편집:</strong> BriefPost 편집팀</p>
          <p>• <strong>공식 문의 이메일:</strong> contact.briefpost@gmail.com</p>
          <p>• <strong>면책 안내:</strong> 모든 가이드는 일반 정보 제공 목적이며 개별 세무·법률·금융 판단은 전문가 및 주관 기관 최종 안내를 우선합니다.</p>
        </div>
        <div className="pt-2 flex flex-wrap gap-4">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <span>정보 정정 요청 및 문의하기</span>
            <span>→</span>
          </Link>
          <Link
            href="/tools"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:underline"
          >
            <span>사업자 실무 계산기 보기</span>
            <span>→</span>
          </Link>
        </div>
      </section>
    </article>
  );
}
