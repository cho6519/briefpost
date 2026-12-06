import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "서비스 이용약관",
  description: "BriefPost 블로그의 서비스 이용약관, 저작권 안내 및 정보 이용에 관한 면책 고지입니다.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-2xl py-6 sm:py-10 space-y-8">
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          서비스 이용약관
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          시행일자: 2025년 1월 1일 | 최근 개정일자: 2026년 12월 6일
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300 break-keep">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            제1조 (목적)
          </h2>
          <p>
            본 약관은 BriefPost(이하 &apos;사이트&apos;)가 제공하는 세무, 정책자금, 노무·매장운영, 디지털 실무 정보 블로그 및 계산기 도구 서비스(이하 &apos;서비스&apos;)의 이용 조건과 절차, 권리와 의무 등 기본 사항을 규정함을 목적으로 합니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            제2조 (용어의 정의)
          </h2>
          <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 pl-2 space-y-1 text-xs sm:text-sm">
            <li>&apos;사이트&apos;란 BriefPost가 정보 가이드와 실무 도구를 이용자에게 제공하기 위하여 운영하는 웹사이트를 의미합니다.</li>
            <li>&apos;이용자&apos;란 본 사이트에 접속하여 블로그 콘텐츠 및 계산기 서비스를 열람·이용하는 자를 의미합니다.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            제3조 (저작권 및 지식재산권의 귀속)
          </h2>
          <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 pl-2 space-y-2 text-xs sm:text-sm">
            <li>
              본 사이트가 제작한 블로그 글, 요약 도표, 계산기 인터페이스, 일러스트 및 디자인의 저작권은 사이트에 귀속됩니다.
            </li>
            <li>
              콘텐츠 내에서 참고·인용한 정부 기관 공고문 및 공공 자료는 해당 기관의 이용 조건을 준수하며 원문 출처를 명시합니다.
            </li>
            <li>
              이용자는 사이트의 사전 동의 없이 콘텐츠를 무단 크롤링, 복제, 재배포하거나 영리 목적으로 이용할 수 없습니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            제4조 (서비스의 변경 및 중단)
          </h2>
          <p>
            사이트는 운영상·기술상의 필요에 따라 제공하는 콘텐츠나 도구 기능을 수정·개선하거나 일시 중단할 수 있습니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            제5조 (면책 조항)
          </h2>
          <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 pl-2 space-y-2 text-xs sm:text-sm">
            <li>
              본 사이트의 블로그 가이드와 계산기 결과는 이해와 의사결정을 돕기 위한 참고용 추정치이며, 세무·법률·금융 자문이나 공식 판정을 대신하지 않습니다.
            </li>
            <li>
              세율, 지원 자격, 대출 금리, 예산 소진 여부는 관계 기관의 최신 공고에 따라 변경될 수 있으므로 실행 전 공식 주관 기관 안내를 반드시 확인해야 합니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            제6조 (관할 법원)
          </h2>
          <p>
            서비스 이용과 관련하여 분쟁이 발생할 경우 대한민국 법령을 준거법으로 하며, 민사소송법에 따른 관할 법원에서 해결합니다.
          </p>
        </section>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <Link href="/" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
          ← BriefPost 홈으로 돌아가기
        </Link>
      </div>
    </article>
  );
}
