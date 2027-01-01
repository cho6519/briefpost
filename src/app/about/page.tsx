import { Metadata } from "next";
import Link from "next/link";
import { BLOG_CATEGORIES } from "@/config/categories";
import { getSiteUrl } from "@/lib/siteUrl";

export const metadata: Metadata = {
  title: "블로그 소개",
  description:
    "세무, 정부지원금·바우처, 정책금융, 노무·사회보험, AI 경영 자동화를 다루는 실무 블로그 BriefPost의 주요 분야와 작성 기준을 소개합니다.",
  alternates: {
    canonical: `${getSiteUrl()}/about`,
  },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl py-6 sm:py-10 space-y-10">
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
          ABOUT BRIEFPOST
        </span>
        <h1 className="font-editorial text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
          사업 현장의 세무·자금·노무 고민을<br className="hidden sm:inline" /> 근거 중심으로 풀어내는 실무 블로그
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
          BriefPost(브리프포스트)는 1인 사업자와 프리랜서, 소상공인이 세금 신고나 정책자금 비교, 인건비·4대보험 정산, 디지털 도구 선택에서 막힐 때 펼쳐 보기 좋은 블로그예요. 공고문과 법령 원문을 직접 대조해 쉬운 말로 풀어 쓰고, 바로 계산해 볼 수 있는 무료 도구도 함께 엮어 둬요.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 border-l-4 border-blue-600 pl-3">
          1. 다루는 5대 핵심 분야
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BLOG_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 hover:border-blue-400 dark:hover:border-sky-600 transition-colors"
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

      <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
          2. 편집팀 운영 방식과 투명성 원칙
        </h2>
        <div className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            BriefPost의 모든 글은 <strong>BriefPost 편집팀</strong>이 국세청 홈택스, 복지로, 정부24, 소상공인24, 고용노동부, 국가법령정보센터 같은 1차 공식 원문과 대조해 작성·수정해요.
          </p>
          <p>
            자료 정리와 문장 다듬기 과정에서 자동화·AI 도구를 보조적으로 활용할 수는 있지만, 금액·세율·기한·예외 조건 같은 핵심 수치는 공식 원문 기준으로 다시 확인하고, 오류가 제보되면 영업일 기준 48시간 안에 고쳐요.
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
          3. 사이트 정보 및 정정 문의
        </h2>
        <div className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>• <strong>블로그명:</strong> BriefPost (브리프포스트)</p>
          <p>• <strong>운영·편집:</strong> BriefPost 편집팀</p>
          <p>• <strong>공식 도메인:</strong> https://briefpost.kr</p>
          <p>• <strong>문의 및 정정 제보:</strong> contact.briefpost@gmail.com</p>
          <p>• <strong>면책 안내:</strong> 모든 글과 계산기 결과는 일반 실무 참고용이에요. 개별 세금·법률·대출 판단은 주관 기관 공식 공고와 전문가 확인을 먼저 거쳐 주세요.</p>
        </div>
        <div className="pt-2 flex flex-wrap gap-4">
          <Link
            href="/editorial-policy"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline"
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
