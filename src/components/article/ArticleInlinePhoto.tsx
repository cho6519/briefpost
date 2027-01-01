import { resolveBlogCategory } from "@/config/categories";

interface ArticleInlinePhotoProps {
  category: string;
  title: string;
  slug: string;
}

const PHOTO_RULES: Array<{ rx: RegExp; src: string; captionHint: string }> = [
  { rx: /부모급여|어린이집|출산|육아/, src: "/images/posts/welfare-baby-family.jpg", captionHint: "보육·가족 지원 기준 확인" },
  { rx: /아동수당|자녀|초등/, src: "/images/posts/welfare-kids-child.jpg", captionHint: "자녀·아동 지원 대상 점검" },
  { rx: /청년\s*월세|청년.*주거|도약계좌/, src: "/images/posts/welfare-youth-home.jpg", captionHint: "청년 주거·자산 형성 기준" },
  { rx: /근로장려금|자녀장려금|장려금/, src: "/images/posts/welfare-tax-credit.jpg", captionHint: "장려금 소득·재산 요건 점검" },
  { rx: /내일배움카드|교육|취업|청년일자리/, src: "/images/posts/welfare-job-learning.jpg", captionHint: "직무 교육·고용 지원 절차" },
  { rx: /문화누리|긴급복지|생계/, src: "/images/posts/welfare-culture-life.jpg", captionHint: "생활·복지 바우처 이용 안내" },
  { rx: /전기요금|에너지|난방|고효율/, src: "/images/posts/energy-utility.jpg", captionHint: "고정 에너지 비용 절감 점검" },
  { rx: /바우처|경영안정\s*바우처|글로컬/, src: "/images/posts/finance-voucher.jpg", captionHint: "바우처 지원 조건과 사용처" },
  { rx: /대환대출|금리|이차보전|특례보증|중도상환/, src: "/images/posts/loan-refinance.jpg", captionHint: "대출 금리·보증료 비교 흐름" },
  { rx: /정책자금|직접대출|소상공인확인서|창업\s*지원|시니어|생업\s*피해/, src: "/images/posts/finance-policy.jpg", captionHint: "정책자금 자격·심사 절차" },
  { rx: /부가가치세|부가세|간이과세|세금계산서|현금영수증|영세율|재고매입/, src: "/images/posts/tax-vat.jpg", captionHint: "부가세 증빙·신고 일정 관리" },
  { rx: /종합소득세|노란우산|연금저축|IRP|업무용승용차|법인|프리랜서|3\.3%|국민연금/, src: "/images/posts/tax-income.jpg", captionHint: "소득·절세 증빙 서류 정리" },
  { rx: /희망리턴|폐업|점포\s*철거|새출발기금|원상복구/, src: "/images/posts/operations-restart.jpg", captionHint: "폐업·재기 절차와 사전 신청" },
  { rx: /주휴수당|근로계약|두루누리|건강보험|건보료|산재|고용보험|임대차|산업안전|연차|해고|퇴직금|보험/, src: "/images/posts/operations-labor.jpg", captionHint: "노무·사회보험 기준 점검" },
  { rx: /스마트스토어|배달앱|키오스크|테이블오더|ERP|POS|SaaS|스마트상점/, src: "/images/posts/digital-smartstore.jpg", captionHint: "매장·온라인 정산 자동화" },
  { rx: /스마트플레이스|카카오톡|알림톡|예약|노쇼|마케팅|인스타/, src: "/images/posts/digital-marketing.jpg", captionHint: "고객 예약·재방문 관리 흐름" },
  { rx: /AI|소상공인365|자동화|영수증|전자계약|견적서/, src: "/images/posts/digital-local.jpg", captionHint: "디지털 업무 자동화 실무" },
];

const FALLBACK_BY_CAT: Record<string, { src: string; captionHint: string }> = {
  tax: { src: "/images/posts/tax-vat.jpg", captionHint: "세무·절세 증빙 정리" },
  subsidy: { src: "/images/posts/finance-voucher.jpg", captionHint: "지원금·바우처 신청 점검" },
  finance: { src: "/images/posts/finance-policy.jpg", captionHint: "정책자금·금융 조건 비교" },
  operations: { src: "/images/posts/operations-labor.jpg", captionHint: "노무·운영 실무 확인" },
  "digital-work": { src: "/images/posts/digital-local.jpg", captionHint: "디지털 경영 자동화 흐름" },
};

const TOOL_CAPTURES: Array<{ rx: RegExp; src: string; label: string; href: string }> = [
  { rx: /부가가치세|부가세|간이과세|재고매입|세금계산서/, src: "/images/captures/tool-vat-estimator.png", label: "부가가치세 간이 예상 계산기 실제 화면", href: "/tools/vat-estimator" },
  { rx: /대환대출|금리|이차보전|중도상환/, src: "/images/captures/tool-loan-calculator.png", label: "대환대출 이자 절감 계산기 실제 화면", href: "/tools/loan-calculator" },
  { rx: /주휴수당|최저임금|단기\s*알바|근로계약|15시간/, src: "/images/captures/tool-weekly-holiday-pay.png", label: "주휴수당·인건비 계산기 실제 화면", href: "/tools/weekly-holiday-pay" },
  { rx: /두루누리|4대보험|초단시간|일용직/, src: "/images/captures/tool-durunuri-calculator.png", label: "두루누리 4대보험 80% 지원 계산기 실제 화면", href: "/tools/durunuri-calculator" },
  { rx: /1인\s*사업자.*건보|건강보험료|건보료|산재·고용보험|프리랜서.*보험/, src: "/images/captures/tool-solo-biz-insurance.png", label: "1인 사업자 건보료·4대보험 모의 계산기 실제 화면", href: "/tools/solo-biz-insurance" },
  { rx: /AI\s*도구|AI\s*업무|AI\s*자동화|구독료|ROI|영수증.*자동화/, src: "/images/captures/tool-ai-roi-calculator.png", label: "AI 업무 자동화 ROI 계산기 실제 화면", href: "/tools/ai-roi-calculator" },
];

export function matchToolCapture(title: string, slug: string) {
  const haystack = `${title} ${slug}`;
  return TOOL_CAPTURES.find((t) => t.rx.test(haystack)) || null;
}

export default function ArticleInlinePhoto({
  category,
  title,
  slug,
}: ArticleInlinePhotoProps) {
  const resolved = resolveBlogCategory(category, title);
  const haystack = `${title} ${slug}`;
  const matched =
    PHOTO_RULES.find((r) => r.rx.test(haystack)) ||
    FALLBACK_BY_CAT[resolved.slug] ||
    FALLBACK_BY_CAT.finance;

  return (
    <figure className="my-8 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={matched.src}
          alt={`${title} — ${matched.captionHint}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
      <figcaption className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
        {matched.captionHint} · {title}
      </figcaption>
    </figure>
  );
}
