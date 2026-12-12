export type BusinessToolSlug =
  | "loan-calculator"
  | "vat-estimator"
  | "weekly-holiday-pay"
  | "durunuri-calculator"
  | "solo-biz-insurance"
  | "ai-roi-calculator";

export interface BusinessToolMeta {
  slug: BusinessToolSlug;
  title: string;
  shortTitle: string;
  categorySlug: "finance" | "operations" | "tax" | "digital-work";
  categoryLabel: string;
  summary: string;
  badge: string;
}

export const BUSINESS_TOOLS: BusinessToolMeta[] = [
  {
    slug: "vat-estimator",
    title: "개인사업자 부가가치세 간이 예상 계산기",
    shortTitle: "부가세 예상 계산기",
    categorySlug: "tax",
    categoryLabel: "세무·절세 실무",
    summary:
      "반기·연간 매출액과 적격증빙 매입액, 과세유형(일반 vs 간이)을 입력해 예상 납부 부가가치세와 면제 여부를 확인합니다.",
    badge: "세무 실무",
  },
  {
    slug: "loan-calculator",
    title: "소상공인 대환대출·이자 절감 계산기",
    shortTitle: "대환대출 이자 계산기",
    categorySlug: "finance",
    categoryLabel: "사업자 금융·정책자금",
    summary:
      "기존 고금리 사업자 대출을 정책자금 등 저금리 상품으로 대환할 때 월 상환액과 총 이자 절감액을 시뮬레이션합니다.",
    badge: "금리 비교",
  },
  {
    slug: "weekly-holiday-pay",
    title: "2026 최저임금 기준 주휴수당·인건비 계산기",
    shortTitle: "주휴수당·인건비 계산기",
    categorySlug: "operations",
    categoryLabel: "노무·1인사업자 운영",
    summary:
      "2026년 최저시급 10,320원 기준으로 주 15시간 이상 근무 시 발생하는 주휴수당, 실질 시급, 월 예상 인건비를 계산합니다.",
    badge: "노무·인건비",
  },
  {
    slug: "durunuri-calculator",
    title: "두루누리 4대보험 80% 지원금 계산기",
    shortTitle: "두루누리 지원금 계산기",
    categorySlug: "operations",
    categoryLabel: "노무·1인사업자 운영",
    summary:
      "10인 미만 사업장의 신규 가입 근로자·사업주가 국민연금·고용보험료 80%를 지원받을 때의 연간 절감액을 산출합니다.",
    badge: "4대보험 절감",
  },
  {
    slug: "solo-biz-insurance",
    title: "1인 사업자·프리랜서 4대보험·건보료 모의 계산기",
    shortTitle: "1인사업자 건보·보험 계산기",
    categorySlug: "operations",
    categoryLabel: "노무·1인사업자 운영",
    summary:
      "직원이 없는 1인 개인사업자·프리랜서의 연간 사업소득과 재산 기준으로 지역가입자 건강보험료·국민연금 부담액을 추정합니다.",
    badge: "1인 사업자",
  },
  {
    slug: "ai-roi-calculator",
    title: "소상공인·1인기업 AI 업무 자동화 ROI 계산기",
    shortTitle: "AI 자동화 절감액 계산기",
    categorySlug: "digital-work",
    categoryLabel: "AI·디지털 경영 자동화",
    summary:
      "영수증 정리, 고객 응대, 콘텐츠 작성에 투입하는 주간 시간과 SaaS 구독료를 비교해 AI 도입 손익분기점을 계산합니다.",
    badge: "AX·생산성",
  },
];

export function getBusinessToolBySlug(slug: string): BusinessToolMeta | undefined {
  return BUSINESS_TOOLS.find((t) => t.slug === slug);
}
