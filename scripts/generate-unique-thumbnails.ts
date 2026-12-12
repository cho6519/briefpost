import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { getNeonSql } from "../src/lib/neonDb";
import { resolveBlogCategory } from "../src/config/categories";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    val = val.replace(/\\n|\\r/g, "").trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

interface ArticleRow {
  id: number;
  slug: string;
  category: string;
  title: string;
  summary: string | null;
  highlightBadge: string | null;
}

type MotifType =
  | "bar-growth"
  | "ab-versus"
  | "deadline-calendar"
  | "workflow-pipeline"
  | "shield-coverage"
  | "calculator-pad"
  | "store-kiosk"
  | "interest-gauge"
  | "checklist-board"
  | "donut-breakdown"
  | "document-seal"
  | "mobile-crm";

interface LightPalette {
  name: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  orb1: string;
  orb2: string;
  cardBg: string;
  cardBorder: string;
  accent: string;
  accentSoft: string;
  accentSecondary: string;
  badgeBg: string;
  badgeText: string;
  titleInk: string;
  subInk: string;
}

const LIGHT_PALETTES: LightPalette[] = [
  {
    name: "sky-azure",
    bgStart: "#F8FAFC",
    bgMid: "#EFF6FF",
    bgEnd: "#E0F2FE",
    orb1: "#BFDBFE",
    orb2: "#BAE6FD",
    cardBg: "#FFFFFF",
    cardBorder: "#BFDBFE",
    accent: "#2563EB",
    accentSoft: "#DBEAFE",
    accentSecondary: "#0EA5E9",
    badgeBg: "#EFF6FF",
    badgeText: "#1D4ED8",
    titleInk: "#0F172A",
    subInk: "#475569",
  },
  {
    name: "fresh-mint",
    bgStart: "#F8FAFC",
    bgMid: "#ECFDF5",
    bgEnd: "#F0FDF4",
    orb1: "#A7F3D0",
    orb2: "#BFDBFE",
    cardBg: "#FFFFFF",
    cardBorder: "#A7F3D0",
    accent: "#059669",
    accentSoft: "#D1FAE5",
    accentSecondary: "#0EA5E9",
    badgeBg: "#ECFDF5",
    badgeText: "#047857",
    titleInk: "#064E3B",
    subInk: "#475569",
  },
  {
    name: "sunny-amber",
    bgStart: "#FFFBEB",
    bgMid: "#FEFCE8",
    bgEnd: "#F8FAFC",
    orb1: "#FDE68A",
    orb2: "#FED7AA",
    cardBg: "#FFFFFF",
    cardBorder: "#FDE68A",
    accent: "#D97706",
    accentSoft: "#FEF3C7",
    accentSecondary: "#2563EB",
    badgeBg: "#FEF3C7",
    badgeText: "#B45309",
    titleInk: "#1E293B",
    subInk: "#475569",
  },
  {
    name: "soft-indigo",
    bgStart: "#EEF2FF",
    bgMid: "#F8FAFC",
    bgEnd: "#F5F3FF",
    orb1: "#C7D2FE",
    orb2: "#DDD6FE",
    cardBg: "#FFFFFF",
    cardBorder: "#C7D2FE",
    accent: "#4F46E5",
    accentSoft: "#E0E7FF",
    accentSecondary: "#0EA5E9",
    badgeBg: "#EEF2FF",
    badgeText: "#4338CA",
    titleInk: "#1E1B4B",
    subInk: "#475569",
  },
  {
    name: "ocean-teal",
    bgStart: "#ECFEFF",
    bgMid: "#F8FAFC",
    bgEnd: "#F0FDF4",
    orb1: "#A5F3FC",
    orb2: "#A7F3D0",
    cardBg: "#FFFFFF",
    cardBorder: "#A5F3FC",
    accent: "#0891B2",
    accentSoft: "#CFFAFE",
    accentSecondary: "#10B981",
    badgeBg: "#ECFEFF",
    badgeText: "#0E7490",
    titleInk: "#0F172A",
    subInk: "#475569",
  },
  {
    name: "warm-coral",
    bgStart: "#FFF1F2",
    bgMid: "#FFF7ED",
    bgEnd: "#F8FAFC",
    orb1: "#FECDD3",
    orb2: "#FED7AA",
    cardBg: "#FFFFFF",
    cardBorder: "#FECDD3",
    accent: "#E11D48",
    accentSoft: "#FFE4E6",
    accentSecondary: "#F97316",
    badgeBg: "#FFF1F2",
    badgeText: "#BE123C",
    titleInk: "#1E293B",
    subInk: "#475569",
  },
  {
    name: "apricot-peach",
    bgStart: "#FFF7ED",
    bgMid: "#FEFCE8",
    bgEnd: "#F8FAFC",
    orb1: "#FED7AA",
    orb2: "#FDE68A",
    cardBg: "#FFFFFF",
    cardBorder: "#FED7AA",
    accent: "#EA580C",
    accentSoft: "#FFEDD5",
    accentSecondary: "#2563EB",
    badgeBg: "#FFF7ED",
    badgeText: "#C2410C",
    titleInk: "#1E293B",
    subInk: "#475569",
  },
  {
    name: "lavender-lilac",
    bgStart: "#F5F3FF",
    bgMid: "#EFF6FF",
    bgEnd: "#F8FAFC",
    orb1: "#DDD6FE",
    orb2: "#BFDBFE",
    cardBg: "#FFFFFF",
    cardBorder: "#DDD6FE",
    accent: "#7C3AED",
    accentSoft: "#EDE9FE",
    accentSecondary: "#EC4899",
    badgeBg: "#F5F3FF",
    badgeText: "#6D28D9",
    titleInk: "#1E1B4B",
    subInk: "#475569",
  },
  {
    name: "sage-emerald",
    bgStart: "#F0FDF4",
    bgMid: "#F7FEE7",
    bgEnd: "#F8FAFC",
    orb1: "#BBF7D0",
    orb2: "#D9F99D",
    cardBg: "#FFFFFF",
    cardBorder: "#BBF7D0",
    accent: "#16A34A",
    accentSoft: "#DCFCE7",
    accentSecondary: "#0284C7",
    badgeBg: "#F0FDF4",
    badgeText: "#15803D",
    titleInk: "#14532D",
    subInk: "#475569",
  },
  {
    name: "ice-cobalt",
    bgStart: "#EFF6FF",
    bgMid: "#F8FAFC",
    bgEnd: "#EEF2FF",
    orb1: "#93C5FD",
    orb2: "#C7D2FE",
    cardBg: "#FFFFFF",
    cardBorder: "#93C5FD",
    accent: "#1D4ED8",
    accentSoft: "#DBEAFE",
    accentSecondary: "#059669",
    badgeBg: "#EFF6FF",
    badgeText: "#1E40AF",
    titleInk: "#0F172A",
    subInk: "#475569",
  },
  {
    name: "rose-quartz",
    bgStart: "#FDF2F8",
    bgMid: "#F8FAFC",
    bgEnd: "#EFF6FF",
    orb1: "#FBCFE8",
    orb2: "#BFDBFE",
    cardBg: "#FFFFFF",
    cardBorder: "#FBCFE8",
    accent: "#DB2777",
    accentSoft: "#FCE7F3",
    accentSecondary: "#4F46E5",
    badgeBg: "#FDF2F8",
    badgeText: "#BE185D",
    titleInk: "#1E293B",
    subInk: "#475569",
  },
  {
    name: "citrus-gold",
    bgStart: "#FEFCE8",
    bgMid: "#F8FAFC",
    bgEnd: "#ECFDF5",
    orb1: "#FEF08A",
    orb2: "#A7F3D0",
    cardBg: "#FFFFFF",
    cardBorder: "#FDE047",
    accent: "#B45309",
    accentSoft: "#FEF9C3",
    accentSecondary: "#059669",
    badgeBg: "#FEF9C3",
    badgeText: "#92400E",
    titleInk: "#1E293B",
    subInk: "#475569",
  },
];

const MOTIF_POOL: MotifType[] = [
  "bar-growth",
  "ab-versus",
  "deadline-calendar",
  "workflow-pipeline",
  "shield-coverage",
  "calculator-pad",
  "store-kiosk",
  "interest-gauge",
  "checklist-board",
  "donut-breakdown",
  "document-seal",
  "mobile-crm",
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function chooseMotif(article: ArticleRow, index: number): MotifType {
  const text = `${article.title} ${article.slug}`;
  if (text.includes(" vs ") || text.includes("비교")) return "ab-versus";
  if (text.includes("일정") || text.includes("기한") || text.includes("1월") || text.includes("12월") || text.includes("10월") || text.includes("폐업 시")) {
    return "deadline-calendar";
  }
  if (text.includes("키오스크") || text.includes("테이블오더") || text.includes("스마트상점") || text.includes("점포 철거") || text.includes("임대차")) {
    return "store-kiosk";
  }
  if (text.includes("알림톡") || text.includes("카카오톡") || text.includes("도우미") || text.includes("스마트플레이스")) {
    return "mobile-crm";
  }
  if (text.includes("워크플로우") || text.includes("자동화") || text.includes("대사") || text.includes("365")) {
    return "workflow-pipeline";
  }
  if (text.includes("보험") || text.includes("두루누리") || text.includes("국민연금") || text.includes("안전보건")) {
    return "shield-coverage";
  }
  if (text.includes("대환대출") || text.includes("직접대출") || text.includes("새출발기금") || text.includes("전기요금")) {
    return "interest-gauge";
  }
  if (text.includes("최저임금") || text.includes("주휴수당") || text.includes("신용카드") || text.includes("필요경비")) {
    return "calculator-pad";
  }
  if (text.includes("불공제") || text.includes("전자세금계산서") || text.includes("서류") || text.includes("확인서") || text.includes("점검")) {
    return "checklist-board";
  }
  if (text.includes("계약서") || text.includes("바우처") || text.includes("창업") || text.includes("견적서")) {
    return "document-seal";
  }
  if (text.includes("수수료") || text.includes("비용") || text.includes("한도") || text.includes("장려금") || text.includes("경비율")) {
    return "donut-breakdown";
  }
  return MOTIF_POOL[index % MOTIF_POOL.length];
}

function choosePalette(article: ArticleRow, index: number): LightPalette {
  const cat = resolveBlogCategory(article.category, article.title).slug;
  const groupPools: Record<string, number[]> = {
    tax: [1, 8, 4, 0], // mint, sage, ocean, sky
    finance: [0, 9, 2, 11], // sky, cobalt, amber, gold
    operations: [2, 6, 5, 11], // amber, peach, coral, gold
    "digital-work": [3, 7, 10, 4], // indigo, lavender, rose, teal
  };
  const pool = groupPools[cat] || [0, 1, 2, 3];
  const paletteIndex = pool[(index + article.id) % pool.length];
  return LIGHT_PALETTES[paletteIndex];
}

function extractKeyMetric(article: ArticleRow): string {
  const rawBadge = (article.highlightBadge || "").replace(/💡/g, "").trim();
  const combined = `${article.title} ${rawBadge} ${article.summary || ""}`;

  const patterns = [
    /(1억\s*400만\s*원)/,
    /(10,320원)/,
    /(3\.3%)/,
    /(NCB\s*839점\s*이하)/,
    /(최대\s*[\d,.]+\s*(?:만\s*원|억원|%))/,
    /(연매출\s*[\d,.]+\s*(?:억|만\s*원|억원))/,
    /(월\s*[\d,.]+\s*만\s*원)/,
    /(만\s*50세[·\s]*60세\s*이상|만\s*60세)/,
    /(5인\s*미만)/,
    /(주\s*15시간|7가지|4단계|80%\s*지원|70%\s*국비)/,
    /([\d,.]+\s*(?:만\s*원|억원|%|개월|가지))/,
  ];

  for (const regex of patterns) {
    const match = combined.match(regex);
    if (match?.[1]) {
      return match[1].replace(/\s+/g, " ").trim();
    }
  }

  const resolved = resolveBlogCategory(article.category, article.title);
  return `${resolved.shortName} 실무 기준`;
}

function splitHeadline(title: string): [string, string, string] {
  const clean = title
    .replace(/[:·|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = clean.split(" ");
  const lines: string[] = ["", "", ""];
  let lineIdx = 0;

  for (const word of words) {
    if (lineIdx >= 3) break;
    const candidate = lines[lineIdx] ? `${lines[lineIdx]} ${word}` : word;
    if (candidate.length <= 13 || !lines[lineIdx]) {
      lines[lineIdx] = candidate;
    } else {
      lineIdx += 1;
      if (lineIdx < 3) {
        lines[lineIdx] = word;
      }
    }
  }

  if (lineIdx === 2 && lines[2].length > 13) {
    lines[2] = `${lines[2].slice(0, 12)}…`;
  }

  return [lines[0], lines[1], lines[2]];
}

function renderMotifIllustration(motif: MotifType, p: LightPalette, keyMetric: string): string {
  const safeMetric = escapeXml(keyMetric);
  const badgeFontCompact = keyMetric.length > 10 ? 15 : 18;
  const cardMetricFont = keyMetric.length > 10 ? 18 : 22;
  switch (motif) {
    case "bar-growth":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="34" y="34" width="236" height="36" rx="18" fill="${p.accentSoft}"/>
          <text x="152" y="57" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif" font-size="${badgeFontCompact}" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
          <line x1="40" y1="320" x2="360" y2="320" stroke="#E2E8F0" stroke-width="2"/>
          <rect x="55" y="240" width="46" height="80" rx="10" fill="${p.accentSoft}"/>
          <rect x="122" y="195" width="46" height="125" rx="10" fill="${p.accentSecondary}" fill-opacity="0.45"/>
          <rect x="189" y="155" width="46" height="165" rx="10" fill="${p.accent}" fill-opacity="0.72"/>
          <rect x="256" y="110" width="46" height="210" rx="10" fill="${p.accent}"/>
          <rect x="323" y="175" width="32" height="145" rx="8" fill="${p.accentSecondary}" fill-opacity="0.3"/>
          <path d="M78 215 L145 170 L212 132 L279 90" stroke="${p.accentSecondary}" stroke-width="4" stroke-linecap="round" fill="none" stroke-dasharray="6 6"/>
          <circle cx="279" cy="90" r="8" fill="${p.accentSecondary}" stroke="#FFFFFF" stroke-width="3"/>
          <rect x="34" y="352" width="332" height="46" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
          <circle cx="62" cy="375" r="8" fill="${p.accent}"/>
          <rect x="82" y="369" width="145" height="12" rx="6" fill="#CBD5E1"/>
          <rect x="260" y="366" width="82" height="18" rx="9" fill="${p.accentSoft}"/>
        </g>`;

    case "ab-versus":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="28" y="42" width="160" height="250" rx="22" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
          <rect x="46" y="64" width="60" height="26" rx="13" fill="#E2E8F0"/>
          <text x="76" y="82" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="14" font-weight="800" fill="#475569">기준 A</text>
          <rect x="46" y="114" width="124" height="14" rx="7" fill="#94A3B8"/>
          <rect x="46" y="146" width="94" height="12" rx="6" fill="#CBD5E1"/>
          <rect x="46" y="182" width="124" height="14" rx="7" fill="#E2E8F0"/>
          <rect x="46" y="182" width="68" height="14" rx="7" fill="${p.accentSecondary}"/>
          <rect x="46" y="218" width="124" height="14" rx="7" fill="#E2E8F0"/>
          <rect x="46" y="218" width="84" height="14" rx="7" fill="#94A3B8"/>

          <rect x="212" y="42" width="160" height="250" rx="22" fill="${p.badgeBg}" stroke="${p.accent}" stroke-width="2"/>
          <rect x="230" y="64" width="60" height="26" rx="13" fill="${p.accent}"/>
          <text x="260" y="82" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">기준 B</text>
          <rect x="230" y="114" width="124" height="14" rx="7" fill="${p.titleInk}" fill-opacity="0.8"/>
          <rect x="230" y="146" width="102" height="12" rx="6" fill="${p.accent}" fill-opacity="0.45"/>
          <rect x="230" y="182" width="124" height="14" rx="7" fill="#FFFFFF"/>
          <rect x="230" y="182" width="108" height="14" rx="7" fill="${p.accent}"/>
          <rect x="230" y="218" width="124" height="14" rx="7" fill="#FFFFFF"/>
          <rect x="230" y="218" width="96" height="14" rx="7" fill="${p.accentSecondary}"/>

          <circle cx="200" cy="167" r="24" fill="${p.titleInk}" stroke="#FFFFFF" stroke-width="4"/>
          <text x="200" y="173" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="15" font-weight="900" fill="#FFFFFF">VS</text>

          <rect x="28" y="320" width="344" height="76" rx="18" fill="${p.accentSoft}"/>
          <text x="200" y="365" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="${cardMetricFont}" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
        </g>`;

    case "deadline-calendar":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="34" y="34" width="332" height="78" rx="18" fill="${p.accent}"/>
          <rect x="78" y="18" width="16" height="32" rx="8" fill="${p.titleInk}"/>
          <rect x="306" y="18" width="16" height="32" rx="8" fill="${p.titleInk}"/>
          <text x="200" y="82" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="24" font-weight="800" fill="#FFFFFF">${safeMetric}</text>

          <g transform="translate(46 140)">
            <rect x="0" y="0" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="80" y="0" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="160" y="0" width="66" height="54" rx="12" fill="${p.accentSoft}" stroke="${p.accent}" stroke-width="2"/>
            <circle cx="193" cy="27" r="14" fill="${p.accent}"/>
            <path d="M187 27l4 4 9-9" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <rect x="240" y="0" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>

            <rect x="0" y="70" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="80" y="70" width="66" height="54" rx="12" fill="${p.accentSoft}"/>
            <rect x="160" y="70" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="240" y="70" width="66" height="54" rx="12" fill="${p.accentSecondary}" fill-opacity="0.22" stroke="${p.accentSecondary}"/>

            <rect x="0" y="140" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="80" y="140" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="160" y="140" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="240" y="140" width="66" height="54" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>
          </g>
          <rect x="46" y="356" width="308" height="44" rx="14" fill="${p.badgeBg}"/>
          <rect x="74" y="372" width="160" height="12" rx="6" fill="${p.accent}" fill-opacity="0.7"/>
          <rect x="258" y="370" width="70" height="16" rx="8" fill="${p.accentSecondary}"/>
        </g>`;

    case "workflow-pipeline":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <line x1="200" y1="115" x2="200" y2="325" stroke="${p.accent}" stroke-width="4" stroke-dasharray="8 8"/>

          <g transform="translate(36 40)">
            <rect width="328" height="84" rx="20" fill="${p.badgeBg}" stroke="${p.cardBorder}" stroke-width="1.5"/>
            <rect x="20" y="18" width="48" height="48" rx="14" fill="${p.accent}"/>
            <path d="M36 42h16M44 34v16" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
            <rect x="86" y="25" width="180" height="14" rx="7" fill="${p.titleInk}" fill-opacity="0.85"/>
            <rect x="86" y="49" width="130" height="10" rx="5" fill="${p.subInk}" fill-opacity="0.45"/>
          </g>

          <g transform="translate(36 154)">
            <rect width="328" height="84" rx="20" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
            <rect x="20" y="18" width="48" height="48" rx="14" fill="${p.accentSecondary}"/>
            <circle cx="44" cy="42" r="10" stroke="#FFFFFF" stroke-width="3" fill="none"/>
            <rect x="86" y="25" width="198" height="14" rx="7" fill="${p.titleInk}" fill-opacity="0.85"/>
            <rect x="86" y="49" width="150" height="10" rx="5" fill="${p.subInk}" fill-opacity="0.45"/>
          </g>

          <g transform="translate(36 268)">
            <rect width="328" height="84" rx="20" fill="${p.accentSoft}" stroke="${p.accent}" stroke-width="1.5"/>
            <rect x="20" y="18" width="48" height="48" rx="14" fill="${p.accent}"/>
            <path d="M34 42l7 7 13-13" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <text x="86" y="48" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="22" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
            <rect x="86" y="58" width="140" height="10" rx="5" fill="${p.accent}" fill-opacity="0.45"/>
          </g>
          <rect x="110" y="376" width="180" height="28" rx="14" fill="#F1F5F9"/>
          <rect x="140" y="385" width="120" height="10" rx="5" fill="#94A3B8"/>
        </g>`;

    case "shield-coverage":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <circle cx="200" cy="185" r="126" fill="${p.accentSoft}" fill-opacity="0.55"/>
          <circle cx="200" cy="185" r="96" fill="${p.badgeBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <path d="M200 105 L270 132 V190 C270 235 238 268 200 284 C162 268 130 235 130 190 V132 L200 105 Z" fill="${p.accent}"/>
          <path d="M174 192 L192 210 L230 172" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <rect x="34" y="330" width="332" height="66" rx="20" fill="${p.badgeBg}" stroke="${p.cardBorder}"/>
          <text x="200" y="371" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="24" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
        </g>`;

    case "calculator-pad":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="34" y="34" width="332" height="92" rx="20" fill="${p.badgeBg}" stroke="${p.accent}" stroke-width="2"/>
          <text x="340" y="90" text-anchor="end" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="30" font-weight="900" fill="${p.badgeText}">${safeMetric}</text>
          <g transform="translate(34 150)">
            <rect x="0" y="0" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="86" y="0" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="172" y="0" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="258" y="0" width="74" height="54" rx="14" fill="${p.accentSoft}"/>

            <rect x="0" y="68" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="86" y="68" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="172" y="68" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="258" y="68" width="74" height="54" rx="14" fill="${p.accentSoft}"/>

            <rect x="0" y="136" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="86" y="136" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="172" y="136" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="258" y="136" width="74" height="122" rx="14" fill="${p.accent}"/>

            <rect x="0" y="204" width="160" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <rect x="172" y="204" width="74" height="54" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
            <path d="M282 192h26M282 204h26" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
          </g>
        </g>`;

    case "store-kiosk":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <path d="M56 122 C56 96 76 76 102 76 H298 C324 76 344 96 344 122 V146 H56 V122 Z" fill="${p.accent}"/>
          <rect x="80" y="146" width="240" height="156" rx="16" fill="#F8FAFC" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="106" y="172" width="110" height="104" rx="14" fill="${p.badgeBg}" stroke="${p.accent}" stroke-width="1.5"/>
          <rect x="122" y="190" width="78" height="44" rx="8" fill="#FFFFFF"/>
          <rect x="122" y="246" width="78" height="14" rx="7" fill="${p.accent}"/>
          <rect x="234" y="172" width="62" height="104" rx="12" fill="${p.accentSoft}"/>
          <circle cx="265" cy="210" r="14" fill="${p.accentSecondary}"/>
          <rect x="248" y="238" width="34" height="12" rx="6" fill="${p.accent}"/>
          <rect x="44" y="328" width="312" height="68" rx="20" fill="${p.accentSoft}" stroke="${p.accent}" stroke-width="1.5"/>
          <text x="200" y="370" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="24" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
        </g>`;

    case "interest-gauge":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <path d="M72 246 A128 128 0 0 1 328 246" stroke="${p.accentSoft}" stroke-width="28" stroke-linecap="round" fill="none"/>
          <path d="M72 246 A128 128 0 0 1 258 132" stroke="${p.accent}" stroke-width="28" stroke-linecap="round" fill="none"/>
          <circle cx="200" cy="246" r="18" fill="${p.titleInk}"/>
          <line x1="200" y1="246" x2="254" y2="146" stroke="${p.accentSecondary}" stroke-width="8" stroke-linecap="round"/>
          <circle cx="200" cy="246" r="8" fill="#FFFFFF"/>
          <rect x="52" y="294" width="296" height="96" rx="20" fill="${p.badgeBg}" stroke="${p.cardBorder}"/>
          <text x="200" y="346" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="26" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
          <rect x="120" y="362" width="160" height="10" rx="5" fill="${p.accent}" fill-opacity="0.35"/>
        </g>`;

    case "checklist-board":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="135" y="20" width="130" height="32" rx="16" fill="${p.accent}"/>
          <g transform="translate(34 78)">
            <rect width="332" height="72" rx="16" fill="${p.badgeBg}" stroke="${p.cardBorder}"/>
            <circle cx="38" cy="36" r="16" fill="${p.accent}"/>
            <path d="M30 36l5 5 11-11" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <rect x="72" y="22" width="190" height="13" rx="6" fill="${p.titleInk}" fill-opacity="0.85"/>
            <rect x="72" y="44" width="130" height="9" rx="4" fill="${p.subInk}" fill-opacity="0.45"/>
          </g>
          <g transform="translate(34 166)">
            <rect width="332" height="72" rx="16" fill="#F8FAFC" stroke="#E2E8F0"/>
            <circle cx="38" cy="36" r="16" fill="${p.accentSecondary}"/>
            <path d="M30 36l5 5 11-11" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <rect x="72" y="22" width="215" height="13" rx="6" fill="${p.titleInk}" fill-opacity="0.85"/>
            <rect x="72" y="44" width="160" height="9" rx="4" fill="${p.subInk}" fill-opacity="0.45"/>
          </g>
          <g transform="translate(34 254)">
            <rect width="332" height="72" rx="16" fill="${p.badgeBg}" stroke="${p.cardBorder}"/>
            <circle cx="38" cy="36" r="16" fill="${p.accent}"/>
            <path d="M30 36l5 5 11-11" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <rect x="72" y="22" width="175" height="13" rx="6" fill="${p.titleInk}" fill-opacity="0.85"/>
            <rect x="72" y="44" width="145" height="9" rx="4" fill="${p.subInk}" fill-opacity="0.45"/>
          </g>
          <rect x="34" y="346" width="332" height="54" rx="16" fill="${p.accentSoft}"/>
          <text x="200" y="381" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="22" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
        </g>`;

    case "donut-breakdown":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <circle cx="200" cy="175" r="95" stroke="${p.accentSoft}" stroke-width="32" fill="none"/>
          <circle cx="200" cy="175" r="95" stroke="${p.accent}" stroke-width="32" stroke-dasharray="360 600" stroke-linecap="round" fill="none" transform="rotate(-90 200 175)"/>
          <circle cx="200" cy="175" r="95" stroke="${p.accentSecondary}" stroke-width="32" stroke-dasharray="140 600" stroke-linecap="round" fill="none" transform="rotate(140 200 175)"/>
          <text x="200" y="182" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="21" font-weight="900" fill="${p.titleInk}">${safeMetric}</text>

          <rect x="36" y="312" width="102" height="78" rx="16" fill="${p.badgeBg}" stroke="${p.cardBorder}"/>
          <circle cx="58" cy="336" r="7" fill="${p.accent}"/>
          <rect x="50" y="356" width="74" height="10" rx="5" fill="${p.titleInk}" fill-opacity="0.7"/>
          <rect x="149" y="312" width="102" height="78" rx="16" fill="#F8FAFC" stroke="#E2E8F0"/>
          <circle cx="171" cy="336" r="7" fill="${p.accentSecondary}"/>
          <rect x="163" y="356" width="74" height="10" rx="5" fill="${p.subInk}" fill-opacity="0.6"/>
          <rect x="262" y="312" width="102" height="78" rx="16" fill="${p.accentSoft}"/>
          <circle cx="284" cy="336" r="7" fill="${p.badgeText}"/>
          <rect x="276" y="356" width="74" height="10" rx="5" fill="${p.badgeText}" fill-opacity="0.7"/>
        </g>`;

    case "document-seal":
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="64" y="46" width="286" height="310" rx="22" fill="${p.badgeBg}" stroke="${p.cardBorder}"/>
          <rect x="48" y="64" width="286" height="310" rx="22" fill="#FFFFFF" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="78" y="102" width="130" height="18" rx="9" fill="${p.accent}"/>
          <rect x="78" y="142" width="220" height="12" rx="6" fill="#CBD5E1"/>
          <rect x="78" y="168" width="190" height="12" rx="6" fill="#E2E8F0"/>
          <rect x="78" y="194" width="205" height="12" rx="6" fill="#E2E8F0"/>
          <rect x="78" y="236" width="226" height="58" rx="14" fill="${p.accentSoft}"/>
          <text x="191" y="273" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="22" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>
          <circle cx="294" cy="336" r="34" fill="${p.accent}" stroke="#FFFFFF" stroke-width="5"/>
          <path d="M280 336l9 9 18-18" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </g>`;

    case "mobile-crm":
    default:
      return `
        <g transform="translate(690 120)">
          <rect width="400" height="430" rx="28" fill="${p.cardBg}" stroke="${p.cardBorder}" stroke-width="2"/>
          <rect x="92" y="28" width="216" height="374" rx="34" fill="#F8FAFC" stroke="${p.accent}" stroke-width="3"/>
          <rect x="164" y="44" width="72" height="8" rx="4" fill="#CBD5E1"/>
          <rect x="114" y="76" width="172" height="72" rx="18" fill="${p.badgeBg}" stroke="${p.cardBorder}"/>
          <circle cx="140" cy="112" r="14" fill="${p.accent}"/>
          <rect x="164" y="98" width="102" height="12" rx="6" fill="${p.titleInk}" fill-opacity="0.8"/>
          <rect x="164" y="118" width="76" height="10" rx="5" fill="${p.subInk}" fill-opacity="0.45"/>

          <rect x="114" y="166" width="172" height="76" rx="18" fill="${p.accentSoft}" stroke="${p.accent}"/>
          <text x="200" y="211" text-anchor="middle" font-family="Pretendard, 'Malgun Gothic', sans-serif" font-size="${badgeFontCompact}" font-weight="800" fill="${p.badgeText}">${safeMetric}</text>

          <rect x="114" y="262" width="172" height="114" rx="18" fill="#FFFFFF" stroke="#E2E8F0"/>
          <path d="M132 346 L168 318 L204 330 L242 292 L268 300" stroke="${p.accentSecondary}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <circle cx="242" cy="292" r="6" fill="${p.accent}"/>
        </g>`;
  }
}

function buildThumbnailSvg(article: ArticleRow, index: number): string {
  const palette = choosePalette(article, index);
  const motif = chooseMotif(article, index);
  const category = resolveBlogCategory(article.category, article.title);
  const metric = extractKeyMetric(article);
  const [line1, line2, line3] = splitHeadline(article.title);
  const rightGraphic = renderMotifIllustration(motif, palette, metric);

  const fontStack = "Pretendard, 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675" fill="none">
  <defs>
    <linearGradient id="bg-${article.id}" x1="0" y1="0" x2="1200" y2="675" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${palette.bgStart}"/>
      <stop offset="55%" stop-color="${palette.bgMid}"/>
      <stop offset="100%" stop-color="${palette.bgEnd}"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="675" fill="url(#bg-${article.id})"/>

  <!-- Soft Light Orbs -->
  <circle cx="1060" cy="110" r="220" fill="${palette.orb1}" fill-opacity="0.34"/>
  <circle cx="140" cy="590" r="230" fill="${palette.orb2}" fill-opacity="0.34"/>

  <!-- Subtle Light Blueprint Grid -->
  <g stroke="${palette.cardBorder}" stroke-opacity="0.35" stroke-width="1">
    <line x1="0" y1="168" x2="1200" y2="168"/>
    <line x1="0" y1="337" x2="1200" y2="337"/>
    <line x1="0" y1="506" x2="1200" y2="506"/>
    <line x1="300" y1="0" x2="300" y2="675"/>
    <line x1="600" y1="0" x2="600" y2="675"/>
    <line x1="900" y1="0" x2="900" y2="675"/>
  </g>

  <!-- Safe Area Frame: Left Column Typography (x=104..640) -->
  <g>
    <!-- Category Badge Pill -->
    <rect x="104" y="114" width="236" height="44" rx="22" fill="${palette.badgeBg}" stroke="${palette.cardBorder}" stroke-width="1.5"/>
    <circle cx="128" cy="136" r="6" fill="${palette.accent}"/>
    <text x="146" y="142" font-family="${fontStack}" font-size="18" font-weight="800" fill="${palette.badgeText}">${escapeXml(category.shortName)}</text>

    <!-- Headline Lines (Crisp Readable Typography) -->
    <text x="104" y="232" font-family="${fontStack}" font-size="44" font-weight="900" letter-spacing="-1" fill="${palette.titleInk}">${escapeXml(line1)}</text>
    ${line2 ? `<text x="104" y="294" font-family="${fontStack}" font-size="44" font-weight="900" letter-spacing="-1" fill="${palette.titleInk}">${escapeXml(line2)}</text>` : ""}
    ${line3 ? `<text x="104" y="356" font-family="${fontStack}" font-size="44" font-weight="900" letter-spacing="-1" fill="${palette.accent}">${escapeXml(line3)}</text>` : ""}

    <!-- Extracted Real Metric Pill -->
    <rect x="104" y="424" width="400" height="58" rx="18" fill="${palette.cardBg}" stroke="${palette.accent}" stroke-width="2"/>
    <circle cx="134" cy="453" r="8" fill="${palette.accentSecondary}"/>
    <text x="154" y="460" font-family="${fontStack}" font-size="22" font-weight="800" fill="${palette.titleInk}">${escapeXml(metric)}</text>

    <!-- Brand Footer Line -->
    <rect x="104" y="520" width="36" height="36" rx="10" fill="${palette.accent}"/>
    <text x="122" y="545" text-anchor="middle" font-family="${fontStack}" font-size="20" font-weight="900" fill="#FFFFFF">B</text>
    <text x="152" y="544" font-family="${fontStack}" font-size="18" font-weight="700" fill="${palette.subInk}">briefpost.kr · 2026 실무 가이드</text>
  </g>

  <!-- Right Column Bespoke Vector Motif (x=690..1090) -->
  ${rightGraphic}
</svg>
`;
}

async function main() {
  const dbPath = path.resolve(process.cwd(), "data", "news-p0.db");
  const outDir = path.resolve(process.cwd(), "public", "images", "thumbs");
  fs.mkdirSync(outDir, { recursive: true });

  const db = new Database(dbPath);
  const rows = db
    .prepare("SELECT id, slug, category, title, summary, highlightBadge FROM articles WHERE status = 'PUBLISHED' ORDER BY id ASC")
    .all() as ArticleRow[];

  console.log(`[Thumbs] Found ${rows.length} published articles.`);

  const updateSqlite = db.prepare("UPDATE articles SET thumbnailUrl = @thumbnailUrl WHERE id = @id");
  const updates: Array<{ id: number; slug: string; thumbnailUrl: string; motif: string; palette: string }> = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const svg = buildThumbnailSvg(row, i);
    const fileName = `${row.slug}.svg`;
    const filePath = path.join(outDir, fileName);
    fs.writeFileSync(filePath, svg, "utf8");

    const thumbnailUrl = `/images/thumbs/${fileName}`;
    updateSqlite.run({ id: row.id, thumbnailUrl });

    updates.push({
      id: row.id,
      slug: row.slug,
      thumbnailUrl,
      motif: chooseMotif(row, i),
      palette: choosePalette(row, i).name,
    });
  }

  db.close();
  console.log(`[Thumbs] Generated ${updates.length} unique light-tone SVG thumbnails in ${outDir} and updated SQLite.`);

  const sql = await getNeonSql();
  if (sql) {
    for (const u of updates) {
      await sql`
        UPDATE articles
        SET thumbnail_url = ${u.thumbnailUrl}
        WHERE id = ${u.id} OR slug = ${u.slug}
      `;
    }
    console.log(`[Thumbs] Synced ${updates.length} unique thumbnail_url records to Neon PostgreSQL.`);
  } else {
    console.warn("[Thumbs] Neon DB not configured; skipped Neon PostgreSQL sync.");
  }

  const motifCounts: Record<string, number> = {};
  for (const u of updates) {
    motifCounts[u.motif] = (motifCounts[u.motif] || 0) + 1;
  }
  console.log("[Thumbs] Motif distribution:", motifCounts);
}

main().catch((err) => {
  console.error("[Thumbs] Failed:", err);
  process.exit(1);
});
