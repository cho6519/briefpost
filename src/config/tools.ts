export interface BusinessToolMeta {
  slug: "loan-calculator" | "weekly-holiday-pay" | "vat-estimator" | "durunuri-calculator";
  title: string;
  shortTitle: string;
  categorySlug: "finance" | "operations" | "tax";
  categoryLabel: string;
  summary: string;
  badge: string;
}

export const BUSINESS_TOOLS: BusinessToolMeta[] = [
  {
    slug: "loan-calculator",
    title: "소상공인 대환대출·이자 절감 계산기",
    shortTitle: "대환대출 이자 계산기",
    categorySlug: "finance",
    categoryLabel: "정책자금·사업자금융",
    summary: "기존 고금리 대출을 저금리 정책자금으로 갈아탈 때 월 납입액과 총 이자가 얼마나 줄어드는지 계산합니다.",
    badge: "금리 비교",
  },
  {
    slug: "vat-estimator",
    title: "개인사업자 부가가치세 간이 예상 계산기",
    shortTitle: "부가세 예상 계산기",
    categorySlug: "tax",
    categoryLabel: "세무·절세 가이드",
    summary: "반기 매출·매입액과 과세유형(일반 vs 간이)을 입력하면 예상 납부 부가가치세를 바로 확인할 수 있습니다.",
    badge: "세무 실무",
  },
  {
    slug: "weekly-holiday-pay",
    title: "알바 주휴수당·실질 시급 계산기",
    shortTitle: "주휴수당·인건비 계산기",
    categorySlug: "operations",
    categoryLabel: "노무·매장운영 실무",
    summary: "주 15시간 이상 근무 기준 주휴수당 발생 여부와 월 예상 인건비(4.345주 기준)를 즉시 계산합니다.",
    badge: "노무·인건비",
  },
  {
    slug: "durunuri-calculator",
    title: "두루누리 4대보험 80% 지원금 계산기",
    shortTitle: "두루누리 지원금 계산기",
    categorySlug: "operations",
    categoryLabel: "노무·매장운영 실무",
    summary: "10인 미만 사업장의 신규 가입 근로자·사업주가 국민연금과 고용보험료 80%를 지원받을 때의 절감액을 계산합니다.",
    badge: "4대보험 절감",
  },
];

export function getBusinessToolBySlug(slug: string): BusinessToolMeta | undefined {
  return BUSINESS_TOOLS.find((t) => t.slug === slug);
}
