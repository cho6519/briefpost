export interface BlogCategoryConfig {
  slug: "tax" | "finance" | "operations" | "digital-work";
  name: string;
  shortName: string;
  eyebrow: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  coverImages: string[];
  recommendedToolSlug: string;
  recommendedToolLabel: string;
  ymylNotice: string;
  aliases: string[];
}

export const BLOG_CATEGORIES: BlogCategoryConfig[] = [
  {
    slug: "tax",
    name: "세무·절세 가이드",
    shortName: "세무·절세",
    eyebrow: "TAX & ACCOUNTING",
    description: "부가가치세, 종합소득세, 노란우산공제, 적격증빙 등 사업자가 꼭 챙겨야 할 합법적 절세 실무를 정리합니다.",
    seoTitle: "세무·절세 가이드 — 부가세·종소세·노란우산 실무",
    seoDescription: "소상공인·개인사업자 부가가치세, 종합소득세 신고 방법과 경비처리·세액공제 실전 가이드를 확인하세요.",
    accentColor: "#059669",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/50",
    badgeText: "text-emerald-700 dark:text-emerald-300",
    coverImages: [
      "/images/posts/tax-vat.jpg",
      "/images/posts/tax-income.jpg",
    ],
    recommendedToolSlug: "vat-estimator",
    recommendedToolLabel: "부가가치세 간이 예상 계산기",
    ymylNotice: "본 세무 가이드는 국세청 및 관련 법령 안내를 바탕으로 작성된 일반 정보입니다. 업종, 과세유형, 사업장 현황에 따라 세액이 달라지므로 신고 전 홈택스 또는 세무 전문가의 확인을 권장합니다.",
    aliases: [
      "세무·절세 가이드",
      "세무·절세",
      "세금·절세",
      "세금/절세",
      "세무/절세",
      "세금",
      "절세",
      "노란우산",
      "부가세",
      "종합소득세",
    ],
  },
  {
    slug: "finance",
    name: "정책자금·사업자금융",
    shortName: "정책자금·금융",
    eyebrow: "FINANCE & FUNDING",
    description: "소상공인 정책자금, 저금리 대환대출, 정부지원 바우처, 신용보증 조건과 서류 준비 전략을 비교합니다.",
    seoTitle: "정책자금·사업자금융 — 대출 금리 비교 및 지원금 가이드",
    seoDescription: "소상공인시장진흥공단 정책자금, 대환대출, 정부지원금·바우처 자격 요건과 신청 절차를 알기 쉽게 안내합니다.",
    accentColor: "#2563EB",
    badgeBg: "bg-blue-50 dark:bg-blue-950/50",
    badgeText: "text-blue-700 dark:text-blue-300",
    coverImages: [
      "/images/posts/finance-policy.jpg",
      "/images/posts/loan-refinance.jpg",
      "/images/posts/finance-voucher.jpg",
      "/images/posts/energy-utility.jpg",
    ],
    recommendedToolSlug: "loan-calculator",
    recommendedToolLabel: "대환대출 이자 절감 계산기",
    ymylNotice: "금융·정책자금 조건(금리, 한도, 예산 소진 여부)은 공고 시점과 신용 상태에 따라 수시로 변동됩니다. 신청 전 소상공인정책자금 공식 누리집 또는 취급 금융기관 공고를 반드시 확인하세요.",
    aliases: [
      "정책자금·사업자금융",
      "정책자금·금융",
      "정책자금·대출",
      "정책자금/대출",
      "정책자금",
      "소상공인 정책자금",
      "소상공인 정책자금·직접/대리 대출",
      "소상공인 대출",
      "대출",
      "정책·지원금",
      "금융·경제",
      "정부지원금·바우처",
      "정부 지원금·바우처",
      "지원금/바우처",
      "지원금·바우처",
      "지원금",
      "바우처",
    ],
  },
  {
    slug: "operations",
    name: "노무·매장운영 실무",
    shortName: "노무·매장운영",
    eyebrow: "LABOR & OPERATIONS",
    description: "4대보험·두루누리 지원, 주휴수당·근로계약, 매장 고정비 절감부터 폐업·재기지원까지 매장 실무를 다룹니다.",
    seoTitle: "노무·매장운영 실무 — 인건비·4대보험·재기지원 가이드",
    seoDescription: "소상공인 4대보험 지원, 알바 주휴수당 계산, 근로계약, 폐업 점포철거비·희망리턴패키지 실무 정보를 확인하세요.",
    accentColor: "#D97706",
    badgeBg: "bg-amber-50 dark:bg-amber-950/50",
    badgeText: "text-amber-700 dark:text-amber-300",
    coverImages: [
      "/images/posts/operations-labor.jpg",
      "/images/posts/operations-restart.jpg",
    ],
    recommendedToolSlug: "weekly-holiday-pay",
    recommendedToolLabel: "알바 주휴수당·인건비 계산기",
    ymylNotice: "근로기준법·4대보험 및 재기지원 제도는 상시근로자 수와 가입 이력에 따라 적용 기준이 다릅니다. 최종 노무·지원금 판단 전 고용노동부(고용24) 또는 소진공 공식 안내를 확인하시기 바랍니다.",
    aliases: [
      "노무·매장운영 실무",
      "노무·매장운영",
      "인건비·4대보험",
      "인건비/4대보험",
      "고용·인건비",
      "인건비",
      "4대보험",
      "폐업·재기지원",
      "폐업/재기지원",
      "재기지원",
      "폐업지원",
    ],
  },
  {
    slug: "digital-work",
    name: "디지털·AI 장사 실무",
    shortName: "디지털·AI 실무",
    eyebrow: "DIGITAL & AI WORKFLOW",
    description: "스마트상점 바우처, 네이버 스마트플레이스 운영, 소상공인을 위한 AI 업무 자동화와 온라인 판로 확장을 안내합니다.",
    seoTitle: "디지털·AI 장사 실무 — 스마트상점·업무 자동화 가이드",
    seoDescription: "1인 사업자와 소상공인을 위한 스마트상점 지원사업, AI 도구 활용법, 온라인 마케팅 실무 가이드를 제공합니다.",
    accentColor: "#7C3AED",
    badgeBg: "bg-violet-50 dark:bg-violet-950/50",
    badgeText: "text-violet-700 dark:text-violet-300",
    coverImages: [
      "/images/posts/digital-smartstore.jpg",
      "/images/posts/digital-marketing.jpg",
      "/images/posts/digital-local.jpg",
    ],
    recommendedToolSlug: "durunuri-calculator",
    recommendedToolLabel: "두루누리 4대보험 지원금 계산기",
    ymylNotice: "디지털 도구 요금제와 정부 스마트상점 지원 조건은 공급사 및 연도별 모집 공고에 따라 변경될 수 있습니다. 도입 전 공식 안내 페이지를 통해 최신 조건을 확인해 주세요.",
    aliases: [
      "디지털·AI 장사 실무",
      "디지털·AI 실무",
      "테크·IT",
      "스마트상점",
      "AI·자동화",
    ],
  },
];

const SLUG_MAP = new Map<string, BlogCategoryConfig>(
  BLOG_CATEGORIES.map((cat) => [cat.slug, cat])
);

const ALIAS_MAP = new Map<string, BlogCategoryConfig>();
for (const cat of BLOG_CATEGORIES) {
  ALIAS_MAP.set(cat.name.replace(/\s+/g, ""), cat);
  ALIAS_MAP.set(cat.shortName.replace(/\s+/g, ""), cat);
  ALIAS_MAP.set(cat.slug, cat);
  for (const alias of cat.aliases) {
    ALIAS_MAP.set(alias.replace(/\s+/g, ""), cat);
  }
}

export function getBlogCategoryBySlug(slug: string): BlogCategoryConfig | undefined {
  return SLUG_MAP.get(slug.trim().toLowerCase());
}

/**
 * DB에 저장된 다양한 레거시 카테고리 문자열을 4대 핵심 블로그 카테고리로 정규화합니다.
 */
export function resolveBlogCategory(rawCategory?: string | null, title = ""): BlogCategoryConfig {
  const normalizedTitle = title.toLowerCase();
  // 스마트상점·AI·디지털 실무 주제는 디지털 카테고리로 우선 분류
  if (/스마트상점|키오스크|ai\s*도우미|디지털|자동화|스마트스토어|ict/i.test(normalizedTitle)) {
    return SLUG_MAP.get("digital-work")!;
  }

  if (rawCategory) {
    const key = rawCategory.trim().replace(/\s+/g, "");
    const direct = ALIAS_MAP.get(key);
    if (direct) return direct;

    if (key.includes("세금") || key.includes("절세") || key.includes("세무") || key.includes("부가세")) {
      return SLUG_MAP.get("tax")!;
    }
    if (key.includes("인건비") || key.includes("보험") || key.includes("폐업") || key.includes("재기") || key.includes("고용")) {
      return SLUG_MAP.get("operations")!;
    }
    if (key.includes("테크") || key.includes("IT") || key.includes("디지털") || key.includes("AI")) {
      return SLUG_MAP.get("digital-work")!;
    }
  }

  return SLUG_MAP.get("finance")!;
}

export function getAllLegacyCategoryAliases(): string[] {
  const set = new Set<string>();
  for (const cat of BLOG_CATEGORIES) {
    set.add(cat.name);
    set.add(cat.shortName);
    for (const alias of cat.aliases) {
      set.add(alias);
    }
  }
  return Array.from(set);
}

export function getCategoryCoverImage(category: string, slug: string, title = ""): string {
  const lower = `${title} ${slug}`.toLowerCase();

  // 주제별 맞춤 생성 이미지 우선 매칭
  if (/부가가치세|부가세|간이과세|매입세액|신용카드|vat/i.test(lower)) {
    return "/images/posts/tax-vat.jpg";
  }
  if (/종합소득세|소득세|노란우산|필요경비|절세/i.test(lower)) {
    return "/images/posts/tax-income.jpg";
  }
  if (/대환|금리|이차보전|융자|포용금융|refinanc/i.test(lower)) {
    return "/images/posts/loan-refinance.jpg";
  }
  if (/에너지바우처|전기요금|난방비|고유가|energy|utility/i.test(lower)) {
    return "/images/posts/energy-utility.jpg";
  }
  if (/바우처|민생|지원금|장려금|보조금|수당/i.test(lower) && !/주휴수당|일자리/.test(lower)) {
    return "/images/posts/finance-voucher.jpg";
  }
  if (/폐업|철거|재기|희망리턴|새출발기금|채무조정|closure|demolition/i.test(lower)) {
    return "/images/posts/operations-restart.jpg";
  }
  if (/주휴수당|근로기준|4대보험|두루누리|고용|일자리|인건비/i.test(lower)) {
    return "/images/posts/operations-labor.jpg";
  }
  if (/스마트상점|키오스크|스마트오더|kiosk/i.test(lower)) {
    return "/images/posts/digital-smartstore.jpg";
  }
  if (/글로컬|로컬|수출|스마트플레이스|시장|상권/i.test(lower)) {
    return "/images/posts/digital-local.jpg";
  }
  if (/ai|ict|자동화|디지털|r&d/i.test(lower)) {
    return "/images/posts/digital-marketing.jpg";
  }

  const resolved = resolveBlogCategory(category, title);
  const pool = resolved.coverImages;
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) | 0;
  }
  return pool[Math.abs(hash) % pool.length];
}

export function getArticleSecondaryImage(category: string, slug: string, title = ""): string {
  const primary = getCategoryCoverImage(category, slug, title);
  const resolved = resolveBlogCategory(category, title);
  const alternatives = resolved.coverImages.filter((img) => img !== primary);
  if (alternatives.length > 0) {
    return alternatives[0];
  }
  return primary === "/images/posts/finance-policy.jpg"
    ? "/images/posts/loan-refinance.jpg"
    : "/images/posts/finance-policy.jpg";
}
