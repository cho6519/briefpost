import React from "react";
import { resolveBlogCategory } from "../config/categories";

export interface ThumbnailArticleInput {
  id?: number;
  slug: string;
  category: string;
  title: string;
  summary?: string | null;
  content?: string | null;
  highlightBadge?: string | null;
}

export interface AccentTheme {
  name: string;
  accent: string;
  accentDark: string;
  accentLight: string;
  pillBg: string;
  pillBorder: string;
  scrimTop: string;
  scrimMid: string;
  ribbonBg: string;
}

export interface KpiItem {
  label: string;
  value: string;
}

const ACCENT_THEMES: Record<string, AccentTheme[]> = {
  tax: [
    {
      name: "emerald-mist",
      accent: "#10B981",
      accentDark: "#065F46",
      accentLight: "#A7F3D0",
      pillBg: "#ECFDF5",
      pillBorder: "#A7F3D0",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(240,253,244,0.82)",
      ribbonBg: "#059669",
    },
    {
      name: "teal-ivory",
      accent: "#14B8A6",
      accentDark: "#115E59",
      accentLight: "#99F6E4",
      pillBg: "#F0FDFA",
      pillBorder: "#99F6E4",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(240,253,250,0.82)",
      ribbonBg: "#0F766E",
    },
  ],
  subsidy: [
    {
      name: "teal-clean",
      accent: "#2DD4BF",
      accentDark: "#115E59",
      accentLight: "#99F6E4",
      pillBg: "#F0FDFA",
      pillBorder: "#99F6E4",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(240,253,250,0.82)",
      ribbonBg: "#0F766E",
    },
    {
      name: "cyan-mist",
      accent: "#22D3EE",
      accentDark: "#155E75",
      accentLight: "#A5F3FC",
      pillBg: "#ECFEFF",
      pillBorder: "#A5F3FC",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(236,254,255,0.82)",
      ribbonBg: "#0E7490",
    },
  ],
  finance: [
    {
      name: "cobalt-cloud",
      accent: "#60A5FA",
      accentDark: "#1E40AF",
      accentLight: "#BFDBFE",
      pillBg: "#EFF6FF",
      pillBorder: "#BFDBFE",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(239,246,255,0.82)",
      ribbonBg: "#2563EB",
    },
    {
      name: "sky-slate",
      accent: "#38BDF8",
      accentDark: "#075985",
      accentLight: "#BAE6FD",
      pillBg: "#F0F9FF",
      pillBorder: "#BAE6FD",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(240,249,255,0.82)",
      ribbonBg: "#0369A1",
    },
  ],
  operations: [
    {
      name: "amber-cream",
      accent: "#FBBF24",
      accentDark: "#92400E",
      accentLight: "#FDE68A",
      pillBg: "#FFFBEB",
      pillBorder: "#FDE68A",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(255,251,235,0.82)",
      ribbonBg: "#D97706",
    },
    {
      name: "rose-warm",
      accent: "#FB7185",
      accentDark: "#9F1239",
      accentLight: "#FECDD3",
      pillBg: "#FFF1F2",
      pillBorder: "#FECDD3",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(255,241,242,0.80)",
      ribbonBg: "#E11D48",
    },
  ],
  "digital-work": [
    {
      name: "indigo-air",
      accent: "#818CF8",
      accentDark: "#3730A3",
      accentLight: "#C7D2FE",
      pillBg: "#EEF2FF",
      pillBorder: "#C7D2FE",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(238,242,255,0.82)",
      ribbonBg: "#4F46E5",
    },
    {
      name: "violet-mist",
      accent: "#A78BFA",
      accentDark: "#5B21B6",
      accentLight: "#DDD6FE",
      pillBg: "#F5F3FF",
      pillBorder: "#DDD6FE",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(245,243,255,0.82)",
      ribbonBg: "#6D28D9",
    },
  ],
};

export function hashSlug(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function resolveThumbnailTheme(article: ThumbnailArticleInput, indexOffset?: number): AccentTheme {
  const catSlug = resolveBlogCategory(article.category, article.title).slug;
  const list = ACCENT_THEMES[catSlug] || ACCENT_THEMES.tax;
  const idx = indexOffset !== undefined ? indexOffset : hashSlug(article.slug || article.title);
  return list[Math.abs(idx) % list.length];
}

export function selectBaseSceneFile(article: ThumbnailArticleInput): string {
  const t = `${article.title} ${article.slug}`;
  const cat = resolveBlogCategory(article.category, article.title).slug;

  // 주제별 맞춤 실사 에디토리얼 배경 매칭 (일률적 카페 배경 방지)
  if (/부모급여|영아|출산|육아|산후|신생아|임산부|첫만남/.test(t)) {
    return "public/images/posts/welfare-baby-family.jpg";
  }
  if (/아동수당|양육수당|초등|어린이|다자녀|학부모|보육료/.test(t)) {
    return "public/images/posts/welfare-kids-child.jpg";
  }
  if (/청년\s*월세|월세\s*지원|주거급여|전세|청약|주택드림|임대주택/.test(t)) {
    return "public/images/posts/welfare-youth-home.jpg";
  }
  if (/근로장려금|자녀장려금|장려금|긴급복지|생계급여|기초생활|민생회복|생활지원/.test(t)) {
    return "public/images/posts/welfare-tax-credit.jpg";
  }
  if (/내일배움카드|직업훈련|취업|일자리|구직|고용촉진/.test(t)) {
    return "public/images/posts/welfare-job-learning.jpg";
  }
  if (/문화누리|여가|도서|공연|영화/.test(t)) {
    return "public/images/posts/welfare-culture-life.jpg";
  }
  if (t.includes("키오스크") || t.includes("테이블오더") || t.includes("스마트상점") || t.includes("ERP") || t.includes("POS")) {
    return "public/images/posts/digital-smartstore.jpg";
  }
  if (t.includes("스마트플레이스") || t.includes("상권분석") || t.includes("배달앱")) {
    return "public/images/posts/digital-local.jpg";
  }
  if (t.includes("카카오톡") || t.includes("AI") || t.includes("자동화") || t.includes("견적서") || t.includes("도우미")) {
    return "public/images/posts/digital-marketing.jpg";
  }
  if (t.includes("전기요금") || t.includes("고효율 설비") || t.includes("에너지바우처")) {
    return "public/images/posts/energy-utility.jpg";
  }
  if (t.includes("대환대출") || t.includes("비교") || t.includes("새출발기금") || t.includes("손익분기점")) {
    return "public/images/posts/loan-refinance.jpg";
  }
  if (t.includes("직접대출") || t.includes("정책자금") || t.includes("확인서") || t.includes("창업")) {
    return "public/images/posts/finance-policy.jpg";
  }
  if (t.includes("글로컬") || t.includes("바우처") || t.includes("지원금") || t.includes("보조금")) {
    return "public/images/posts/welfare-tax-credit.jpg";
  }
  if (t.includes("폐업") || t.includes("철거") || t.includes("임대차") || t.includes("희망리턴")) {
    return "public/images/posts/operations-restart.jpg";
  }
  if (
    t.includes("주휴수당") ||
    t.includes("최저임금") ||
    t.includes("근로계약서") ||
    t.includes("두루누리") ||
    t.includes("일자리") ||
    t.includes("안전보건") ||
    t.includes("퇴직금") ||
    t.includes("보험")
  ) {
    return "public/images/posts/operations-labor.jpg";
  }
  if (t.includes("노란우산") || t.includes("국민연금") || t.includes("종합소득세") || t.includes("프리랜서")) {
    return "public/images/posts/tax-income.jpg";
  }
  if (t.includes("세금계산서") || t.includes("가산세") || t.includes("불공제")) {
    return "public/images/editorial/pillar-tax.jpg";
  }
  if (cat === "tax") return "public/images/posts/tax-vat.jpg";
  if (cat === "subsidy") return "public/images/posts/welfare-tax-credit.jpg";
  if (cat === "finance") return "public/images/editorial/pillar-finance.jpg";
  if (cat === "operations") return "public/images/posts/operations-labor.jpg";
  return "public/images/posts/digital-marketing.jpg";
}

export function splitTwoLineHeadline(title: string): { line1: string; line2: string; fontSize: number } {
  const clean = title
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/[:|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/1억\s+400만\s*원/g, "1억\u00A0400만\u00A0원")
    .replace(/(\d[\d,.]*(?:억|천만|백만|만|천)?)\s+(원|명|개월|년|세|시간|일|회|가지|편)/g, "$1\u00A0$2")
    .replace(/(월|연|만|최대|최장|최소)\s+(\d)/g, "$1\u00A0$2")
    .replace(/5인\s+미만/g, "5인\u00A0미만")
    .replace(/10인\s+미만/g, "10인\u00A0미만");

  const words = clean.split(" ").filter(Boolean);
  if (words.length <= 2) {
    const joined = words.join(" ").replace(/\u00A0/g, " ");
    return { line1: joined, line2: "", fontSize: joined.length > 14 ? 64 : 74 };
  }

  let targetSplit = Math.ceil(words.length / 2);
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(" ").length;
    const l2 = words.slice(i).join(" ").length;
    const commaBonus = words[i - 1].endsWith(",") ? 4 : 0;
    const score = Math.abs(l1 - l2) - commaBonus;
    if (score < bestScore) {
      bestScore = score;
      targetSplit = i;
    }
  }

  const line1 = words.slice(0, targetSplit).join(" ").replace(/\u00A0/g, " ");
  const line2 = words.slice(targetSplit).join(" ").replace(/\u00A0/g, " ");
  const maxLineLen = Math.max(line1.length, line2.length);

  let fontSize = 70;
  if (maxLineLen > 24) fontSize = 48;
  else if (maxLineLen > 20) fontSize = 54;
  else if (maxLineLen > 16) fontSize = 60;
  else if (maxLineLen > 13) fontSize = 66;

  return { line1, line2, fontSize };
}

export function extractSubtitle(article: ThumbnailArticleInput): string {
  const rawSummary = (article.summary || "")
    .split(/\r?\n/)[0]
    ?.replace(/^[0-9]+[.)\-]\s*/, "")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (rawSummary && rawSummary.length >= 10) {
    if (rawSummary.length <= 34) return rawSummary;
    const sliced = rawSummary.slice(0, 34);
    const lastSpace = sliced.lastIndexOf(" ");
    const cleanCut = lastSpace >= 16 ? sliced.slice(0, lastSpace) : sliced;
    return cleanCut.replace(/[,\s·+(]+$/, "");
  }

  const resolved = resolveBlogCategory(article.category, article.title);
  return `${resolved.shortName} 핵심 요건과 신청·신고 체크 기준 정리`;
}

export function extractKpiCards(article: ThumbnailArticleInput): KpiItem[] {
  const plainContent = (article.content || "").replace(/[#*`>|]/g, " ").replace(/\s+/g, " ");
  const badge = (article.highlightBadge || "").replace(/💡/g, "").trim();
  const primaryPool = `${article.title} ${badge} ${article.summary || ""}`;
  const secondaryPool = `${primaryPool} ${plainContent.slice(0, 600)}`;

  const kpis: KpiItem[] = [];
  const usedValues = new Set<string>();

  const candidates: Array<{ label: string; regex: RegExp }> = [
    { label: "적용 기준", regex: /(연매출\s*1억\s*400만\s*원|1억\s*400만\s*원|1억\s*4만\s*원\s*이하)/ },
    { label: "2027 최저시급", regex: /(10,700원)/ },
    { label: "신용 요건", regex: /(NCB\s*839점\s*이하|839점\s*이하)/ },
    { label: "지원 비율", regex: /(최대\s*\d+(?:~\d+)?%|\d+%\s*(?:국비\s*)?지원|\d+%\s*감면)/ },
    { label: "지원 한도", regex: /(최대\s*[\d,.]+\s*(?:만\s*원|천만\s*원|억\s*원|억원|만원))/ },
    { label: "월 기준액", regex: /(월보수\s*[\d,.]+\s*(?:만원|만\s*원)\s*미만|월\s*[\d,.]+\s*(?:만원|만\s*원))/ },
    { label: "지원 기간", regex: /(최대\s*\d+개월|최장\s*\d+년|\d+개월)/ },
    { label: "적용 규모", regex: /(10인\s*미만|5인\s*미만)/ },
    { label: "세율·공제", regex: /(3\.3%|16\.5%|10%)/ },
    { label: "핵심 기한", regex: /(매년\s*\d+월|202\d년\s*\d+월(?:\s*\d+일)?|\d+월\s*\d+일)/ },
    { label: "근로 기준", regex: /(주\s*15시간|7가지|4단계|3단계)/ },
  ];

  for (const pool of [primaryPool, secondaryPool]) {
    for (const c of candidates) {
      if (kpis.length >= 3) break;
      if (pool === secondaryPool && kpis.length >= 2) break;
      const m = pool.match(c.regex);
      if (m?.[1]) {
        const val = m[1].replace(/\s+/g, " ").trim();
        if (!usedValues.has(val) && val.length <= 16) {
          usedValues.add(val);
          kpis.push({ label: c.label, value: val });
        }
      }
    }
  }

  const resolved = resolveBlogCategory(article.category, article.title);
  const defaultsByCat: Record<string, KpiItem[]> = {
    tax: [
      { label: "구분", value: "개인사업자 세무" },
      { label: "접수·조회", value: "국세청 홈택스" },
      { label: "점검 포인트", value: "증빙·공제 요건" },
    ],
    subsidy: [
      { label: "지원 구분", value: "정부지원금·바우처" },
      { label: "확인 경로", value: "복지로·정부24·소상공인24" },
      { label: "핵심 점검", value: "소득·자격·마감일" },
    ],
    finance: [
      { label: "지원 구분", value: "소상공인 정책자금" },
      { label: "평가 방식", value: "자격·서류 심사" },
      { label: "사전 확인", value: "소진공·신보 기준" },
    ],
    operations: [
      { label: "적용 분야", value: "노무·4대보험" },
      { label: "실무 대상", value: "1인·소규모 사업장" },
      { label: "핵심 기준", value: "2026 법정 고시" },
    ],
    "digital-work": [
      { label: "도입 분야", value: "AI·디지털 자동화" },
      { label: "핵심 목표", value: "시간·비용 절감" },
      { label: "실행 기준", value: "단계별 실무 적용" },
    ],
  };

  for (const fallback of defaultsByCat[resolved.slug] || defaultsByCat.tax) {
    if (kpis.length >= 2) break;
    if (!usedValues.has(fallback.value)) {
      usedValues.add(fallback.value);
      kpis.push(fallback);
    }
  }

  return kpis.slice(0, 3);
}

export function extractBottomRibbon(article: ThumbnailArticleInput): { tag: string; message: string } {
  const t = article.title;
  if (t.includes("기한") || t.includes("1월") || t.includes("12월") || t.includes("폐업") || t.includes("가산세")) {
    return { tag: "기한 점검", message: "신고·납부 마감일 및 가산세 예외 규정 확인 필수" };
  }
  if (t.includes("비교") || t.includes(" vs ")) {
    return { tag: "유리한 선택", message: "매출·금리·보증료 구간별 유불리 비교 기준 정리" };
  }
  if (t.includes("지원") || t.includes("대출") || t.includes("장려금") || t.includes("보조") || t.includes("바우처")) {
    return { tag: "신청 체크", message: "지원 제외 업종·사전 교육·필수 증빙 서류 확인" };
  }
  if (t.includes("AI") || t.includes("자동화") || t.includes("키오스크") || t.includes("ERP")) {
    return { tag: "도입 실무", message: "초기 도입비·월 유지비·국비 지원 조건 비교" };
  }
  return { tag: "실무 체크", message: "2026 공식 기관 공고 및 최신 기준 대조 완료" };
}

/**
 * BriefPost 표준 썸네일 렌더러 규칙 (2026-12 확정):
 * - 배지(2026 실무 가이드), 부제, KPI 카드, 하단 리본(신청 체크 등), 워터마크(briefpost.kr) 등 작은 텍스트를 일체 넣지 않는다.
 * - 배경은 일률적인 카페 이미지 대신 글 내용(육아·아동·주거·장려금·취업·문화 등)에 맞는 실사 이미지를 사용한다.
 * - 과하게 하얀 배경을 피하고, 어두운 반투명 스크림 위에 선명한 흰색/밝은 강조색 제목만 정중앙에 크게 배치한다.
 */
export function renderNaverThumbElement(params: {
  article: ThumbnailArticleInput;
  theme: AccentTheme;
  bgDataUri?: string;
}): React.ReactElement {
  const { article, theme, bgDataUri } = params;
  const { line1, line2, fontSize } = splitTwoLineHeadline(article.title);

  return React.createElement(
    "div",
    {
      style: {
        width: "1200px",
        height: "675px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        fontFamily: "Pretendard, sans-serif",
        backgroundColor: bgDataUri ? "#0F172A" : "transparent",
      },
    },
    bgDataUri
      ? React.createElement("img", {
          src: bgDataUri,
          width: 1200,
          height: 675,
          alt: "",
          style: {
            position: "absolute",
            top: 0,
            left: 0,
            width: "1200px",
            height: "675px",
            objectFit: "cover",
            objectPosition: "center",
          },
        })
      : null,
    // Rich translucent dark scrim: keeps photo vivid & editorial while white headline pops sharply
    React.createElement("div", {
      style: {
        position: "absolute",
        top: 0,
        left: 0,
        width: "1200px",
        height: "675px",
        display: "flex",
        background:
          "linear-gradient(180deg, rgba(15, 23, 42, 0.30) 0%, rgba(15, 23, 42, 0.62) 50%, rgba(15, 23, 42, 0.42) 100%)",
      },
    }),
    // Minimal centered headline block ONLY (no small text, no pills, no ribbon, no watermark)
    React.createElement(
      "div",
      {
        style: {
          position: "relative",
          width: "1060px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 24px",
          boxSizing: "border-box",
        },
      },
      React.createElement("div", {
        style: {
          width: "88px",
          height: "7px",
          borderRadius: "999px",
          backgroundColor: theme.accent,
          marginBottom: "30px",
          boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
        },
      }),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            fontSize: `${fontSize}px`,
            fontWeight: 700,
            lineHeight: 1.28,
            letterSpacing: "-1.5px",
            wordBreak: "keep-all",
            textShadow: "0 4px 24px rgba(0, 0, 0, 0.58)",
          },
        },
        React.createElement("span", { style: { color: "#FFFFFF" } }, line1),
        line2
          ? React.createElement(
              "span",
              { style: { color: theme.accentLight, marginTop: "8px" } },
              line2
            )
          : null
      )
    )
  );
}
