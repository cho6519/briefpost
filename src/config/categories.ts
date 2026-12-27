export interface BlogCategoryConfig {
  slug: "tax" | "subsidy" | "finance" | "operations" | "digital-work";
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
    name: "세무·절세 실무",
    shortName: "세무·절세",
    eyebrow: "TAX & ACCOUNTING",
    description:
      "부가가치세, 종합소득세, 1인 법인 전환 손익, 적격증빙과 매입세액 불공제 기준 등 사업자 세무 실무를 다룹니다.",
    seoTitle: "세무·절세 실무 — 부가세·종소세·법인전환 가이드",
    seoDescription:
      "개인사업자·프리랜서·소상공인을 위한 부가가치세 신고, 종합소득세 경비처리, 노란우산공제 및 가산세 예방 실무 가이드를 제공합니다.",
    accentColor: "#047857",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/50",
    badgeText: "text-emerald-800 dark:text-emerald-300",
    coverImages: [
      "/images/editorial/pillar-tax.jpg",
      "/images/covers/tax-calc.svg",
      "/images/covers/tax-guide.svg",
      "/images/posts/tax-vat.jpg",
      "/images/posts/tax-income.jpg",
    ],
    recommendedToolSlug: "vat-estimator",
    recommendedToolLabel: "부가가치세 간이 예상 계산기",
    ymylNotice:
      "본 세무 콘텐츠는 국세청 안내 및 현행 세법 기준을 토대로 정리한 일반 실무 정보입니다. 과세유형, 업종코드, 공제 요건에 따라 실제 세액이 달라질 수 있으므로 신고 전 홈택스 또는 세무 대리인의 최종 확인을 권장합니다.",
    aliases: [
      "세무·절세 실무",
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
    slug: "subsidy",
    name: "정부지원금·바우처",
    shortName: "정부지원금",
    eyebrow: "GRANTS & WELFARE",
    description:
      "소상공인 전기요금·경영안정 바우처·점포철거비·고용장려금부터 청년월세, 근로·자녀장려금, 에너지바우처, 부모급여·아동수당, 긴급복지까지 공식 공고 기준을 정리합니다.",
    seoTitle: "정부지원금·바우처 — 소상공인 지원금 및 생활·복지 혜택 가이드",
    seoDescription:
      "소상공인 지원금·국비 바우처와 청년월세, 근로장려금, 자녀장려금, 에너지바우처, 부모급여·아동수당, 국민내일배움카드 등 2026 정부지원금 자격 요건과 신청 절차를 안내합니다.",
    accentColor: "#0F766E",
    badgeBg: "bg-teal-50 dark:bg-teal-950/50",
    badgeText: "text-teal-800 dark:text-teal-300",
    coverImages: [
      "/images/posts/finance-voucher.jpg",
      "/images/posts/energy-utility.jpg",
      "/images/covers/finance-fund.svg",
      "/images/editorial/pillar-finance.jpg",
    ],
    recommendedToolSlug: "durunuri-calculator",
    recommendedToolLabel: "두루누리 사회보험료 지원 계산기",
    ymylNotice:
      "정부지원금·바우처·복지 제도는 예산 소진 여부, 기준 중위소득, 가구·매출 요건 및 지자체별 추가 공고에 따라 조건과 일정이 수시로 달라집니다. 신청 전 복지로·정부24·소상공인24·국세청 등 주관 기관의 최신 공고를 반드시 확인해 주세요.",
    aliases: [
      "정부지원금·바우처",
      "정부 지원금·바우처",
      "지원금/바우처",
      "지원금·바우처",
      "정부지원금",
      "지원금",
      "바우처",
      "보조금",
      "복지·지원금",
      "생활지원금",
      "복지지원금",
      "청년지원",
    ],
  },
  {
    slug: "finance",
    name: "사업자 금융·정책자금",
    shortName: "정책자금·금융",
    eyebrow: "FINANCE & FUNDING",
    description:
      "소상공인 정책자금 직접대출, 정책우선도평가 대비, 저금리 대환대출, 새출발기금과 신용보증 심사 구조를 비교 분석합니다.",
    seoTitle: "사업자 금융·정책자금 — 대출 금리 비교 및 지원제도 가이드",
    seoDescription:
      "소상공인시장진흥공단 정책자금, 대환대출, 신용보증, 채무조정 제도의 자격 조건과 심사 탈락 예방 기준을 상세히 정리합니다.",
    accentColor: "#2563EB",
    badgeBg: "bg-blue-50 dark:bg-blue-950/50",
    badgeText: "text-blue-700 dark:text-blue-300",
    coverImages: [
      "/images/editorial/pillar-finance.jpg",
      "/images/covers/finance-fund.svg",
      "/images/covers/finance-loan.svg",
      "/images/posts/finance-policy.jpg",
      "/images/posts/loan-refinance.jpg",
    ],
    recommendedToolSlug: "loan-calculator",
    recommendedToolLabel: "대환대출 이자 절감 계산기",
    ymylNotice:
      "정책자금 및 사업자 금융 조건(금리, 한도, 예산 소진 여부)은 분기별 공고와 신용등급에 따라 수시로 변경됩니다. 신청 전 소상공인24 및 소상공인정책자금 공식 공고를 반드시 확인하시기 바랍니다.",
    aliases: [
      "사업자 금융·정책자금",
      "정책자금·사업자금융",
      "정책자금·금융",
      "정책자금·대출",
      "정책자금/대출",
      "정책자금",
      "소상공인 정책자금",
      "소상공인 대출",
      "대출",
      "정책·지원금",
      "금융·경제",
    ],
  },
  {
    slug: "operations",
    name: "노무·1인사업자 운영",
    shortName: "노무·운영",
    eyebrow: "LABOR & SOLO BIZ",
    description:
      "2026년 최저임금 10,320원 기준 주휴수당, 1인 사업자 건강보험·산재·고용보험, 상가임대차보호법, 폐업·재기 절차를 다룹니다.",
    seoTitle: "노무·1인사업자 운영 — 인건비·4대보험·임대차 실무 가이드",
    seoDescription:
      "5인 미만 사업장 근로계약, 주휴수당, 1인 사업자 건보료·산재보험, 두루누리 80% 지원 및 폐업 점포철거 실무를 제공합니다.",
    accentColor: "#B45309",
    badgeBg: "bg-amber-50 dark:bg-amber-950/50",
    badgeText: "text-amber-800 dark:text-amber-300",
    coverImages: [
      "/images/editorial/pillar-operations.svg",
      "/images/covers/operations-labor.svg",
      "/images/covers/operations-store.svg",
      "/images/posts/operations-labor.jpg",
      "/images/posts/operations-restart.jpg",
    ],
    recommendedToolSlug: "weekly-holiday-pay",
    recommendedToolLabel: "주휴수당·실질 시급 계산기",
    ymylNotice:
      "근로기준법·4대보험 및 임대차·재기지원 규정은 상시근로자 수, 가입 이력, 환산보증금에 따라 적용이 달라집니다. 개별 노무·법률 판단은 고용노동부(1350) 및 노무사 상담을 우선하시기 바랍니다.",
    aliases: [
      "노무·1인사업자 운영",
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
    name: "AI·디지털 경영 자동화",
    shortName: "AI·디지털 경영",
    eyebrow: "AX & AUTOMATION",
    description:
      "소상공인365 AI 활용, 영수증·세무 정리 자동화, 클라우드 ERP·POS 비용 비교, 스마트플레이스 및 키오스크 도입 실무를 안내합니다.",
    seoTitle: "AI·디지털 경영 자동화 — 1인기업·소상공인 AX 실전 가이드",
    seoDescription:
      "소상공인과 1인 사업자를 위한 AI 업무 자동화, 클라우드 ERP 비교, 스마트상점 국비지원 및 온라인 채널 운영 실무를 다룹니다.",
    accentColor: "#4338CA",
    badgeBg: "bg-indigo-50 dark:bg-indigo-950/50",
    badgeText: "text-indigo-800 dark:text-indigo-300",
    coverImages: [
      "/images/editorial/pillar-digital.svg",
      "/images/covers/digital-ai.svg",
      "/images/covers/digital-store.svg",
      "/images/posts/digital-smartstore.jpg",
      "/images/posts/digital-marketing.jpg",
    ],
    recommendedToolSlug: "ai-roi-calculator",
    recommendedToolLabel: "AI 업무 자동화 절감액 계산기",
    ymylNotice:
      "클라우드 소프트웨어 요금제, 플랫폼 수수료 및 정부 디지털 바우처 지원 비율은 공급사 정책과 연도별 공고에 따라 변동됩니다. 도입 전 공식 홈페이지의 최신 약관과 단가를 확인해 주세요.",
    aliases: [
      "AI·디지털 경영 자동화",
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
 * DB에 저장된 레거시/현재 카테고리 문자열을 5대 핵심 블로그 카테고리로 정규화합니다.
 */
export function resolveBlogCategory(rawCategory?: string | null, title = ""): BlogCategoryConfig {
  const normalizedTitle = title.toLowerCase();
  if (/스마트상점|키오스크|테이블오더|ai\s*도우미|ai\s*자동화|소상공인365|디지털|자동화|스마트플레이스|스마트스토어|배달앱|클라우드\s*erp|crm|saas/i.test(normalizedTitle)) {
    return SLUG_MAP.get("digital-work")!;
  }

  if (/정부\s*지원금|지원금|바우처|보조금|장려금|전기요금\s*특별지원|고효율\s*설비|희망리턴패키지|점포\s*철거|청년\s*월세|월세\s*특별지원|청년\s*도약계좌|국민내일배움카드|내일배움카드|부모급여|아동수당|출산\s*지원|육아\s*지원|긴급복지|주거급여|생계급여|기초연금|문화누리|민생회복|두루누리|국비\s*지원/i.test(normalizedTitle)) {
    return SLUG_MAP.get("subsidy")!;
  }

  if (rawCategory) {
    const key = rawCategory.trim().replace(/\s+/g, "");
    const direct = ALIAS_MAP.get(key);
    if (direct) return direct;

    if (key.includes("세금") || key.includes("절세") || key.includes("세무") || key.includes("부가세")) {
      return SLUG_MAP.get("tax")!;
    }
    if (key.includes("지원금") || key.includes("바우처") || key.includes("보조금") || key.includes("장려금") || key.includes("복지")) {
      return SLUG_MAP.get("subsidy")!;
    }
    if (key.includes("인건비") || key.includes("보험") || key.includes("폐업") || key.includes("재기") || key.includes("고용") || key.includes("노무") || key.includes("임대차")) {
      return SLUG_MAP.get("operations")!;
    }
    if (key.includes("테크") || key.includes("IT") || key.includes("디지털") || key.includes("AI") || key.includes("자동화")) {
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

/**
 * 글별 고유 썸네일/커버 이미지 해석기:
 * 1) DB의 thumbnailUrl이 사전 생성된 개별 썸네일(/images/thumbs/...) 또는 동적 생성 경로(/api/thumb...)이면 우선 사용
 * 2) 신규 발행 글이나 미지정 글은 네이버 블로그형 실사+KPI 동적 생성 엔드포인트(/api/thumb?slug=...)로 자동 연결
 * 3) 슬러그가 없을 때만 필러별 정적 배경 풀로 폴백
 */
export function getCategoryCoverImage(
  category: string,
  slug: string,
  title = "",
  dbThumbnailUrl?: string | null
): string {
  if (dbThumbnailUrl && dbThumbnailUrl.startsWith("/images/thumbs/")) {
    return dbThumbnailUrl.includes("v=")
      ? dbThumbnailUrl.replace(/([?&])v=[^&]+/, "$1v=3")
      : `${dbThumbnailUrl}${dbThumbnailUrl.includes("?") ? "&" : "?"}v=3`;
  }

  if (dbThumbnailUrl && dbThumbnailUrl.startsWith("/api/thumb")) {
    return dbThumbnailUrl.includes("v=")
      ? dbThumbnailUrl.replace(/([?&])v=[^&]+/, "$1v=3")
      : `${dbThumbnailUrl}${dbThumbnailUrl.includes("?") ? "&" : "?"}v=3`;
  }

  if (slug && slug.trim().length > 0) {
    return `/api/thumb?slug=${encodeURIComponent(slug.trim())}&v=3`;
  }

  const lower = `${title} ${slug}`.toLowerCase();
  const resolved = resolveBlogCategory(category, title);

  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash);

  if (/부가가치세|부가세|간이과세|매입세액|세금계산서|vat/i.test(lower)) {
    const pool = ["/images/editorial/pillar-tax.jpg", "/images/covers/tax-calc.svg", "/images/posts/tax-vat.jpg"];
    return pool[idx % pool.length];
  }
  if (/종합소득세|소득세|법인|노란우산|필요경비|프리랜서|3\.3%|절세/i.test(lower)) {
    const pool = ["/images/editorial/pillar-tax.jpg", "/images/covers/tax-guide.svg", "/images/posts/tax-income.jpg"];
    return pool[idx % pool.length];
  }
  if (/전기요금|에너지바우처|고효율\s*설비|난방비/i.test(lower)) {
    const pool = ["/images/posts/energy-utility.jpg", "/images/posts/finance-voucher.jpg", "/images/covers/finance-fund.svg"];
    return pool[idx % pool.length];
  }
  if (/정부지원금|지원금|바우처|보조금|장려금|청년월세|부모급여|아동수당|문화누리|긴급복지|내일배움카드|민생회복/i.test(lower)) {
    const pool = ["/images/posts/finance-voucher.jpg", "/images/covers/finance-fund.svg", "/images/editorial/pillar-finance.jpg"];
    return pool[idx % pool.length];
  }
  if (/대환|금리|이차보전|융자|포용금융|정책자금|refinanc/i.test(lower)) {
    const pool = ["/images/editorial/pillar-finance.jpg", "/images/covers/finance-loan.svg", "/images/covers/finance-fund.svg", "/images/posts/loan-refinance.jpg"];
    return pool[idx % pool.length];
  }
  if (/스마트상점|키오스크|테이블오더|스마트플레이스|erp|pos|crm|ai|자동화|디지털|소상공인365/i.test(lower)) {
    const pool = ["/images/editorial/pillar-digital.svg", "/images/covers/digital-ai.svg", "/images/covers/digital-store.svg", "/images/posts/digital-smartstore.jpg"];
    return pool[idx % pool.length];
  }
  if (/주휴수당|근로계약|4대보험|건강보험|산재보험|두루누리|고용|인건비|임대차|폐업|철거|재기|희망리턴|새출발기금/i.test(lower)) {
    const pool = ["/images/editorial/pillar-operations.svg", "/images/covers/operations-labor.svg", "/images/covers/operations-store.svg", "/images/posts/operations-labor.jpg"];
    return pool[idx % pool.length];
  }

  return resolved.coverImages[idx % resolved.coverImages.length];
}
