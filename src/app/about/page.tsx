import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "서비스 소개 | Brief Post",
  description: "소상공인이 정책과 사업 운영에 필요한 정보를 찾고 활용하도록 돕는 Brief Post의 서비스 원칙을 소개합니다.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-2xl py-8 sm:py-12 space-y-10">
      {/* 헤더 섹션 */}
      <header className="space-y-4 border-b border-zinc-200 pb-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 border border-blue-200/80">
          EDITORIAL MISSION
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 leading-snug">
          필요한 답을 찾고 바로 활용하도록,<br className="hidden sm:inline" /> Brief Post 서비스 소개
        </h1>
        <p className="text-base text-zinc-600 leading-relaxed break-keep">
          Brief Post(브리프 포스트)는 소상공인이 정책 신청, 세금, 고용, 사업 운영 과정에서 궁금한 내용을 찾고 실행할 수 있도록 돕는 정보형 가이드 서비스입니다.
        </p>
      </header>

      {/* 1. 설립 목적 및 가치 */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-zinc-900 border-l-4 border-blue-600 pl-3">
          1. 발행 목적 및 핵심 가치
        </h2>
        <p className="text-zinc-700 leading-relaxed text-sm sm:text-base break-keep">
          정보 과잉의 시대에서 시민들에게 가장 중요한 것은 &apos;나에게 영향을 주는 실질적 정보가 무엇인가&apos;입니다. Brief Post는 수많은 보도자료와 통계, 법률 개정안 중에서 시민의 일상과 직결된 청년·주거 정책, 금융·세제 개편, 거시경제 지표를 면밀히 모니터링하여 알기 쉬운 언어로 재구성합니다.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-1.5">
            <span className="text-blue-600 font-bold text-sm">01. 팩트 기반 검증</span>
            <p className="text-xs text-zinc-600 leading-relaxed">
              공식 기관 자료와 원문을 확인하고, 확인되지 않은 내용을 확정된 사실처럼 작성하지 않습니다.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-1.5">
            <span className="text-blue-600 font-bold text-sm">02. 검색 질문에 답하기</span>
            <p className="text-xs text-zinc-600 leading-relaxed">
              신청 방법, 자격, 비용, 비교, 문제 해결 등 검색자가 궁금해하는 답부터 명확하게 안내합니다.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-1.5">
            <span className="text-blue-600 font-bold text-sm">03. 심층 가이드 & 표</span>
            <p className="text-xs text-zinc-600 leading-relaxed">
              주제에 맞춰 단계별 설명, 비교표, 체크리스트와 주의사항을 활용해 실행 방법을 정리합니다.
            </p>
          </div>
        </div>
      </section>

      {/* 2. 편집 원칙 (Editorial Guidelines) */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-zinc-900 border-l-4 border-blue-600 pl-3">
          2. 콘텐츠 작성 원칙 (Content Principles)
        </h2>
        <ul className="space-y-3 text-sm sm:text-base text-zinc-700 leading-relaxed">
          <li className="flex items-start gap-2.5">
            <span className="font-bold text-blue-600 shrink-0">•</span>
            <span>
              <strong>공정성과 중립성 유지:</strong> 특정 정당, 단체, 기업의 이해관계에 치우치지 않고 객관적인 사실과 제도적 영향 위주로 서술합니다.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-bold text-blue-600 shrink-0">•</span>
            <span>
              <strong>출처 표기 및 투명성:</strong> 콘텐츠에 사용한 출처를 가능한 범위에서 원문 링크와 함께 밝힙니다.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-bold text-blue-600 shrink-0">•</span>
            <span>
              <strong>콘텐츠 수정 및 정정:</strong> 사실과 다른 정보가 발견될 경우 지체 없이 수정하며, 중요한 수정 사항을 가능한 범위에서 알립니다.
            </span>
          </li>
        </ul>
      </section>

      {/* 3. 콘텐츠 작성 및 확인 방식 */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-zinc-900 border-l-4 border-blue-600 pl-3">
          3. 콘텐츠 작성 및 확인 방식
        </h2>
        <p className="text-zinc-700 leading-relaxed text-sm sm:text-base break-keep">
          Brief Post는 검색자가 실제로 궁금해하는 질문을 중심으로 정보를 구성합니다. 제도·가격·자격·절차처럼 변경될 수 있는 내용은 공식 원문과 기준일을 확인하고, 확인이 어려운 내용은 확정된 사실처럼 안내하지 않습니다.
        </p>
        <ul className="space-y-3 text-sm sm:text-base text-zinc-700 leading-relaxed">
          <li><strong>원문 확인:</strong> 관련 기관의 공고·안내·통계 원문을 우선 확인합니다.</li>
          <li><strong>검색 질문 해결:</strong> 신청 방법, 조건, 비용, 비교와 문제 해결에 필요한 내용을 알기 쉽게 정리합니다.</li>
          <li><strong>수정 및 문의:</strong> 사실 오류나 변경 사항을 발견하면 문의 페이지로 알려 주세요.</li>
        </ul>
      </section>

      {/* 4. 발행처 정보 및 연락처 */}
      <section className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-6">
        <h3 className="text-base font-bold text-zinc-900">
          Brief Post 서비스 및 문의 안내
        </h3>
        <div className="space-y-1.5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
          <p>• <strong>서비스명:</strong> Brief Post (브리프 포스트)</p>
          <p>• <strong>운영:</strong> Brief Post</p>
          <p>• <strong>청소년보호책임자:</strong> 운영 담당자</p>
          <p>• <strong>콘텐츠 오류 제보 및 문의:</strong> contact.briefpost@gmail.com</p>
          <p>• <strong>콘텐츠 이용 허락:</strong> 공공누리 제1유형 원칙 및 출처 명시 기반 자유 인용 허용</p>
        </div>
        <div className="pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
          >
            <span>정정 요청 및 문의하기 페이지 바로가기</span>
            <span>→</span>
          </Link>
        </div>
      </section>
    </article>
  );
}
