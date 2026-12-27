import { resolveBlogCategory } from "@/config/categories";

interface EditorialInfographicProps {
  category: string;
  title: string;
}

/**
 * 글 본문 중간에 장식용 중복 사진 대신 삽입되는 코드 기반 실무 요약 도식(SVG/HTML)
 * 독자의 빠른 이해를 돕고 시각적 독창성을 확보합니다.
 */
export default function EditorialInfographic({ category, title }: EditorialInfographicProps) {
  const resolved = resolveBlogCategory(category, title);

  if (resolved.slug === "tax") {
    return (
      <figure className="my-8 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              TAX WORKFLOW DIAGRAM
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              개인사업자 세무 신고·절세 4단계 실무 흐름
            </h3>
          </div>
          <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
            홈택스·적격증빙 기준
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4">
          {[
            { step: "01", title: "과세유형 확인", desc: "일반 vs 간이(연 1억 400만 원) 기준 및 면제 구간 점검" },
            { step: "02", title: "적격증빙 대조", desc: "세금계산서·사업용 카드·현금영수증 누락분 수집" },
            { step: "03", title: "불공제·감면 필터", desc: "접대비·비영업 승용차 제외 및 노란우산 공제 적용" },
            { step: "04", title: "기한 내 확정신고", desc: "무실적 포함 기한 내 신고로 월단위 가산세 예방" },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-emerald-100 dark:border-slate-800 bg-emerald-50/40 dark:bg-slate-950/70 p-3.5 space-y-1.5"
            >
              <span className="inline-block font-mono text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                STEP {item.step}
              </span>
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {item.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
        <figcaption className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          * 본 흐름도는 국세청 신고 절차와 현행 부가가치세·소득세 기준을 실무 순서대로 도식화한 자료입니다.
        </figcaption>
      </figure>
    );
  }

  if (resolved.slug === "subsidy") {
    return (
      <figure className="my-8 rounded-2xl border border-teal-200/80 dark:border-teal-900/60 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              GRANT &amp; WELFARE CHECKLIST
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              정부지원금·바우처 신청 전 필수 4단계 점검
            </h3>
          </div>
          <span className="rounded-full bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 text-[11px] font-bold text-teal-800 dark:text-teal-300">
            복지로·정부24·소상공인24
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4">
          {[
            { step: "01", title: "대상·소득 요건", desc: "기준 중위소득·재산·연매출 및 가구원 수 기준 사전 대조" },
            { step: "02", title: "중복 수급 확인", desc: "유사 지자체·중앙정부 사업 기수급 및 제외 대상 점검" },
            { step: "03", title: "증빙·사전 신청", desc: "임대차·고지서·과세증명 준비 및 착공/집행 전 접수 여부" },
            { step: "04", title: "공식 누리집 접수", desc: "복지로·정부24·홈택스·소상공인24에서 마감일 내 신청" },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-teal-100 dark:border-slate-800 bg-teal-50/40 dark:bg-slate-950/70 p-3.5 space-y-1.5"
            >
              <span className="inline-block font-mono text-[11px] font-extrabold text-teal-700 dark:text-teal-400">
                STEP {item.step}
              </span>
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {item.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
        <figcaption className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          * 정부지원금·바우처·복지 제도는 예산 소진 시 조기 마감되므로 신청 전 주관 기관의 최신 공고문을 확인하세요.
        </figcaption>
      </figure>
    );
  }

  if (resolved.slug === "finance") {
    return (
      <figure className="my-8 rounded-2xl border border-blue-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
              POLICY FUNDING MATRIX
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              정책자금·대환대출 심사 통과를 위한 사전 점검 4요소
            </h3>
          </div>
          <span className="rounded-full bg-blue-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-sky-300">
            정책우선도평가 대비
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4">
          {[
            { step: "01", title: "체납·연체 사전 해소", desc: "국세·지방세 완납증명 및 금융권 연체 이력 정리" },
            { step: "02", title: "소상공인확인서", desc: "중소기업현황정보시스템·소상공인24 자격 증빙 준비" },
            { step: "03", title: "실질 금리 비교", desc: "대출 표면금리 + 신용보증재단 보증료율 합산 계산" },
            { step: "04", title: "자금용도·서류 완결", desc: "운전·시설자금 구분 및 부가가치세 과세표준증명 확보" },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-blue-100 dark:border-slate-800 bg-blue-50/40 dark:bg-slate-950/70 p-3.5 space-y-1.5"
            >
              <span className="inline-block font-mono text-[11px] font-extrabold text-blue-600 dark:text-sky-400">
                CHECK {item.step}
              </span>
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {item.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
        <figcaption className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          * 2026년 이후 선착순 방식에서 서류 완결성·정책우선도평가 중심으로 전환된 심사 구조를 반영한 점검표입니다.
        </figcaption>
      </figure>
    );
  }

  if (resolved.slug === "digital-work") {
    return (
      <figure className="my-8 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              AX AUTOMATION STACK
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              소상공인·1인기업 디지털 경영 자동화 4단계 로드맵
            </h3>
          </div>
          <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[11px] font-bold text-indigo-800 dark:text-indigo-300">
            비용 대비 ROI 중심
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4">
          {[
            { step: "01", title: "무료 공공 데이터", desc: "소상공인365 상권·업종 진단 및 정부 지원사업 매칭" },
            { step: "02", title: "매입·정산 자동화", desc: "사업용 카드·배달앱 정산 내역 자동 수집 및 분류" },
            { step: "03", title: "고객 접점 디지털화", desc: "스마트플레이스 예약·리뷰 관리 및 재방문 알림톡" },
            { step: "04", title: "하드웨어·SaaS 확장", desc: "스마트상점 바우처·클라우드 ERP 도입 손익 검증" },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-indigo-50/40 dark:bg-slate-950/70 p-3.5 space-y-1.5"
            >
              <span className="inline-block font-mono text-[11px] font-extrabold text-indigo-700 dark:text-indigo-400">
                STAGE {item.step}
              </span>
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {item.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
        <figcaption className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          * 무리한 유료 툴 구독보다 무료 공공 인프라와 매출·세무 자동화를 우선 연결하는 실무 순서입니다.
        </figcaption>
      </figure>
    );
  }

  return (
    <figure className="my-8 rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            LABOR &amp; SOLO BIZ CHECKLIST
          </span>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            노무·사회보험·사업 운영 핵심 법적 기준 (2026)
          </h3>
        </div>
        <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300">
          최저시급 10,320원 기준
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4">
        {[
          { step: "01", title: "근로계약서 교부", desc: "단시간·5인 미만 불문 임금 구성항목·소정근로시간 명시" },
          { step: "02", title: "주휴수당(주 15h+)", desc: "소정근로일 개근 시 최대 8시간분 유급휴일 수당 지급" },
          { step: "03", title: "4대보험·두루누리", desc: "10인 미만·월 270만 원 미만 신규 가입 시 80% 지원" },
          { step: "04", title: "1인 사업자 안전망", desc: "건보료 소득정산 신청 및 자영업자 고용·산재보험 점검" },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-amber-100 dark:border-slate-800 bg-amber-50/40 dark:bg-slate-950/70 p-3.5 space-y-1.5"
          >
            <span className="inline-block font-mono text-[11px] font-extrabold text-amber-700 dark:text-amber-400">
              RULE {item.step}
            </span>
            <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {item.title}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
        * 2026년 고용노동부 최저임금 고시(10,320원) 및 사회보험 지원 기준을 요약한 운영 점검 도표입니다.
      </figcaption>
    </figure>
  );
}
