import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import sharp from "sharp";
import React from "react";
import { ImageResponse } from "next/og";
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
  content: string;
  highlightBadge: string | null;
}

interface AccentTheme {
  name: string;
  accent: string;
  accentDark: string;
  pillBg: string;
  pillBorder: string;
  scrimTop: string;
  scrimMid: string;
  ribbonBg: string;
}

const ACCENT_THEMES: Record<string, AccentTheme[]> = {
  tax: [
    {
      name: "emerald-mist",
      accent: "#059669",
      accentDark: "#065F46",
      pillBg: "#ECFDF5",
      pillBorder: "#A7F3D0",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(240,253,244,0.82)",
      ribbonBg: "#059669",
    },
    {
      name: "teal-ivory",
      accent: "#0D9488",
      accentDark: "#115E59",
      pillBg: "#F0FDFA",
      pillBorder: "#99F6E4",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(240,253,250,0.82)",
      ribbonBg: "#0F766E",
    },
  ],
  finance: [
    {
      name: "cobalt-cloud",
      accent: "#2563EB",
      accentDark: "#1E40AF",
      pillBg: "#EFF6FF",
      pillBorder: "#BFDBFE",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(239,246,255,0.82)",
      ribbonBg: "#2563EB",
    },
    {
      name: "sky-slate",
      accent: "#0284C7",
      accentDark: "#075985",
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
      accent: "#D97706",
      accentDark: "#92400E",
      pillBg: "#FFFBEB",
      pillBorder: "#FDE68A",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(255,251,235,0.82)",
      ribbonBg: "#D97706",
    },
    {
      name: "rose-warm",
      accent: "#E11D48",
      accentDark: "#9F1239",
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
      accent: "#4F46E5",
      accentDark: "#3730A3",
      pillBg: "#EEF2FF",
      pillBorder: "#C7D2FE",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(238,242,255,0.82)",
      ribbonBg: "#4F46E5",
    },
    {
      name: "violet-mist",
      accent: "#7C3AED",
      accentDark: "#5B21B6",
      pillBg: "#F5F3FF",
      pillBorder: "#DDD6FE",
      scrimTop: "rgba(255,255,255,0.96)",
      scrimMid: "rgba(245,243,255,0.82)",
      ribbonBg: "#6D28D9",
    },
  ],
};

function selectBaseSceneFile(article: ArticleRow): string {
  const t = `${article.title} ${article.slug}`;
  const cat = resolveBlogCategory(article.category, article.title).slug;

  if (t.includes("키오스크") || t.includes("테이블오더") || t.includes("스마트상점") || t.includes("ERP") || t.includes("POS")) {
    return "public/images/posts/digital-smartstore.jpg";
  }
  if (t.includes("스마트플레이스") || t.includes("상권분석") || t.includes("배달앱")) {
    return "public/images/posts/digital-local.jpg";
  }
  if (t.includes("카카오톡") || t.includes("AI") || t.includes("자동화") || t.includes("견적서") || t.includes("도우미")) {
    return "public/images/posts/digital-marketing.jpg";
  }
  if (t.includes("전기요금") || t.includes("고효율 설비")) {
    return "public/images/posts/energy-utility.jpg";
  }
  if (t.includes("대환대출") || t.includes("비교") || t.includes("새출발기금") || t.includes("손익분기점")) {
    return "public/images/posts/loan-refinance.jpg";
  }
  if (t.includes("직접대출") || t.includes("정책자금") || t.includes("확인서") || t.includes("창업")) {
    return "public/images/posts/finance-policy.jpg";
  }
  if (t.includes("글로컬") || t.includes("바우처")) {
    return "public/images/posts/finance-voucher.jpg";
  }
  if (t.includes("폐업") || t.includes("철거") || t.includes("임대차") || t.includes("희망리턴")) {
    return "public/images/posts/operations-restart.jpg";
  }
  if (t.includes("주휴수당") || t.includes("최저임금") || t.includes("근로계약서") || t.includes("두루누리") || t.includes("일자리") || t.includes("안전보건") || t.includes("퇴직금") || t.includes("보험")) {
    return "public/images/posts/operations-labor.jpg";
  }
  if (t.includes("노란우산") || t.includes("국민연금") || t.includes("종합소득세") || t.includes("프리랜서")) {
    return "public/images/posts/tax-income.jpg";
  }
  if (t.includes("세금계산서") || t.includes("가산세") || t.includes("불공제")) {
    return "public/images/editorial/pillar-tax.jpg";
  }
  if (cat === "tax") return "public/images/posts/tax-vat.jpg";
  if (cat === "finance") return "public/images/editorial/pillar-finance.jpg";
  if (cat === "operations") return "public/images/posts/operations-labor.jpg";
  return "public/images/posts/digital-marketing.jpg";
}

async function prepareBackgroundCrop(sceneRelPath: string, variant: number): Promise<Buffer> {
  const absPath = path.resolve(process.cwd(), sceneRelPath);
  const img = sharp(absPath);
  const meta = await img.metadata();
  const srcW = meta.width || 1200;
  const srcH = meta.height || 675;

  // Apply varied focal framing so posts sharing a theme scene look visually distinct
  const v = variant % 4;
  if (v === 0) {
    return sharp(absPath)
      .resize(1200, 675, { fit: "cover", position: "right" })
      .modulate({ brightness: 1.03, saturation: 1.04 })
      .toBuffer();
  }
  if (v === 1) {
    // Tighter right-side crop highlighting props on the desk/counter
    const cropW = Math.round(srcW * 0.84);
    const cropH = Math.round(srcH * 0.84);
    const left = Math.max(0, srcW - cropW);
    const top = Math.round((srcH - cropH) * 0.25);
    return sharp(absPath)
      .extract({ left, top, width: cropW, height: cropH })
      .resize(1200, 675, { fit: "cover" })
      .modulate({ brightness: 1.04, saturation: 1.06 })
      .toBuffer();
  }
  if (v === 2) {
    // Lower-right focal crop
    const cropW = Math.round(srcW * 0.86);
    const cropH = Math.round(srcH * 0.86);
    const left = Math.max(0, Math.round((srcW - cropW) * 0.8));
    const top = Math.max(0, srcH - cropH);
    return sharp(absPath)
      .extract({ left, top, width: cropW, height: cropH })
      .resize(1200, 675, { fit: "cover" })
      .modulate({ brightness: 1.02, saturation: 0.98 })
      .toBuffer();
  }
  // Upper-center-right crop
  const cropW = Math.round(srcW * 0.88);
  const cropH = Math.round(srcH * 0.88);
  const left = Math.max(0, Math.round((srcW - cropW) * 0.6));
  return sharp(absPath)
    .extract({ left, top: 0, width: cropW, height: cropH })
    .resize(1200, 675, { fit: "cover" })
    .modulate({ brightness: 1.05, saturation: 1.02 })
    .toBuffer();
}

function splitTwoLineHeadline(title: string): { line1: string; line2: string; fontSize: number } {
  const clean = title
    .replace(/^2026\s+/i, "")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/[:|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/1억\s+400만\s*원/g, "1억\u00A0400만\u00A0원")
    .replace(/만\s+(50세|60세)/g, "만\u00A0$1")
    .replace(/5인\s+미만/g, "5인\u00A0미만")
    .replace(/10인\s+미만/g, "10인\u00A0미만");

  const words = clean.split(" ");
  const totalLen = clean.replace(/\u00A0/g, " ").length;
  let targetSplit = Math.ceil(words.length / 2);

  // Balance character lengths cleanly across 2 lines without splitting phrases awkwardly
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(" ").length;
    const l2 = words.slice(i).join(" ").length;
    const diff = Math.abs(l1 - l2);
    if (diff < bestDiff) {
      bestDiff = diff;
      targetSplit = i;
    }
  }

  const line1 = words.slice(0, targetSplit).join(" ").replace(/\u00A0/g, " ");
  const line2 = words.slice(targetSplit).join(" ").replace(/\u00A0/g, " ");
  const maxLineLen = Math.max(line1.length, line2.length);

  let fontSize = 42;
  if (maxLineLen > 20 || totalLen > 38) fontSize = 33;
  else if (maxLineLen > 17 || totalLen > 32) fontSize = 36;
  else if (maxLineLen > 14) fontSize = 39;

  return { line1, line2: line2 || "핵심 실무 총정리", fontSize };
}

function extractSubtitle(article: ArticleRow): string {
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

interface KpiItem {
  label: string;
  value: string;
}

function extractKpiCards(article: ArticleRow): KpiItem[] {
  const plainContent = (article.content || "").replace(/[#*`>|]/g, " ").replace(/\s+/g, " ");
  const badge = (article.highlightBadge || "").replace(/💡/g, "").trim();
  const primaryPool = `${article.title} ${badge} ${article.summary || ""}`;
  const secondaryPool = `${primaryPool} ${plainContent.slice(0, 600)}`;

  const kpis: KpiItem[] = [];
  const usedValues = new Set<string>();

  const candidates: Array<{ label: string; regex: RegExp }> = [
    { label: "적용 기준", regex: /(연매출\s*1억\s*400만\s*원|1억\s*400만\s*원|1억\s*4만\s*원\s*이하)/ },
    { label: "2026 최저시급", regex: /(10,320원)/ },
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

  // Fallback contextual cards derived strictly from title/category (never fabricated numbers)
  const resolved = resolveBlogCategory(article.category, article.title);
  const defaultsByCat: Record<string, KpiItem[]> = {
    tax: [
      { label: "구분", value: "개인사업자 세무" },
      { label: "접수·조회", value: "국세청 홈택스" },
      { label: "점검 포인트", value: "증빙·공제 요건" },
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

function extractBottomRibbon(article: ArticleRow): { tag: string; message: string } {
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

async function renderOverlayPng(
  article: ArticleRow,
  theme: AccentTheme,
  fontData: Buffer
): Promise<Buffer> {
  const category = resolveBlogCategory(article.category, article.title);
  const { line1, line2, fontSize } = splitTwoLineHeadline(article.title);
  const subtitle = extractSubtitle(article);
  const kpis = extractKpiCards(article);
  const ribbon = extractBottomRibbon(article);

  const element = React.createElement(
    "div",
    {
      style: {
        width: "1200px",
        height: "675px",
        display: "flex",
        position: "relative",
        fontFamily: "Pretendard, sans-serif",
        background: `linear-gradient(90deg, ${theme.scrimTop} 0%, ${theme.scrimMid} 44%, rgba(255,255,255,0.48) 59%, rgba(255,255,255,0.06) 76%, rgba(255,255,255,0) 100%)`,
      },
    },
    // Left Editorial Panel (safe inset x:58..665, y:44..631 so 16:10 crop never clips)
    React.createElement(
      "div",
      {
        style: {
          width: "670px",
          height: "675px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "46px 24px 46px 58px",
          boxSizing: "border-box",
        },
      },
      // Top section: Eyebrow + Headline + Subtitle
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column" } },
        // Eyebrow pill
        React.createElement(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "8px",
              alignSelf: "flex-start",
              padding: "7px 16px",
              borderRadius: "999px",
              backgroundColor: theme.pillBg,
              border: `1.5px solid ${theme.pillBorder}`,
              color: theme.accentDark,
              fontSize: "17px",
              fontWeight: 700,
              marginBottom: "18px",
            },
          },
          React.createElement("span", {
            style: {
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: theme.accent,
            },
          }),
          React.createElement("span", null, `2026 ${category.shortName} 실무 가이드`)
        ),
        // Two-tone 2-line headline
        React.createElement(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              fontSize: `${fontSize}px`,
              fontWeight: 700,
              lineHeight: 1.24,
              letterSpacing: "-1.1px",
              marginBottom: "14px",
              wordBreak: "keep-all",
            },
          },
          React.createElement("span", { style: { color: "#0F172A" } }, line1),
          React.createElement("span", { style: { color: theme.accent, marginTop: "3px" } }, line2)
        ),
        // Subtitle
        React.createElement(
          "div",
          {
            style: {
              display: "flex",
              fontSize: "19px",
              fontWeight: 700,
              color: "#475569",
              lineHeight: 1.45,
              wordBreak: "keep-all",
            },
          },
          subtitle
        )
      ),
      // Middle section: 2-3 Structured Frosted KPI Metric Cards
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            marginTop: "10px",
            marginBottom: "10px",
          },
        },
        ...kpis.map((kpi, idx) =>
          React.createElement(
            "div",
            {
              key: idx,
              style: {
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                padding: "13px 18px",
                borderRadius: "14px",
                backgroundColor: "rgba(255, 255, 255, 0.94)",
                border: `1.5px solid ${theme.pillBorder}`,
                boxShadow: "0 4px 14px rgba(15, 23, 42, 0.06)",
                minWidth: "178px",
              },
            },
            React.createElement(
              "span",
              {
                style: {
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#64748B",
                  marginBottom: "4px",
                },
              },
              kpi.label
            ),
            React.createElement(
              "span",
              {
                style: {
                  fontSize: "22px",
                  fontWeight: 700,
                  color: idx === 0 ? theme.accentDark : "#0F172A",
                  letterSpacing: "-0.4px",
                },
              },
              kpi.value
            )
          )
        )
      ),
      // Bottom Action / Deadline Ribbon Pill
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "11px 18px",
            borderRadius: "12px",
            backgroundColor: theme.ribbonBg,
            color: "#FFFFFF",
            fontSize: "15px",
            fontWeight: 700,
            boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
          },
        },
        React.createElement(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "10px" } },
          React.createElement(
            "span",
            {
              style: {
                padding: "3px 9px",
                borderRadius: "6px",
                backgroundColor: "rgba(255,255,255,0.22)",
                fontSize: "13px",
              },
            },
            ribbon.tag
          ),
          React.createElement("span", null, ribbon.message)
        )
      )
    ),
    // Right bottom crisp subtle brand badge over photo
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          right: "54px",
          bottom: "36px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "7px 14px",
          borderRadius: "999px",
          backgroundColor: "rgba(255, 255, 255, 0.90)",
          border: "1px solid rgba(203, 213, 225, 0.9)",
          color: "#0F172A",
          fontSize: "14px",
          fontWeight: 700,
          boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
        },
      },
      React.createElement("span", { style: { color: theme.accent } }, "●"),
      React.createElement("span", null, "briefpost.kr")
    )
  );

  const res = new ImageResponse(element, {
    width: 1200,
    height: 675,
    fonts: [
      {
        name: "Pretendard",
        data: fontData,
        style: "normal",
        weight: 700,
      },
    ],
  });

  return Buffer.from(await res.arrayBuffer());
}

async function buildContactSheet(thumbPaths: string[], outPath: string): Promise<void> {
  const sample = thumbPaths.slice(0, 12);
  const cellW = 400;
  const cellH = 225;
  const cols = 3;
  const rows = Math.ceil(sample.length / cols);

  const composites = await Promise.all(
    sample.map(async (p, idx) => ({
      input: await sharp(p).resize(cellW, cellH).toBuffer(),
      left: (idx % cols) * cellW,
      top: Math.floor(idx / cols) * cellH,
    }))
  );

  await sharp({
    create: {
      width: cols * cellW,
      height: rows * cellH,
      channels: 3,
      background: "#F8FAFC",
    },
  })
    .composite(composites)
    .jpeg({ quality: 88 })
    .toFile(outPath);
}

async function main() {
  const dbPath = path.resolve(process.cwd(), "data", "news-p0.db");
  const outDir = path.resolve(process.cwd(), "public", "images", "thumbs");
  const fontPath = path.resolve(process.cwd(), "public", "fonts", "Pretendard-Bold.otf");

  fs.mkdirSync(outDir, { recursive: true });
  const fontData = fs.readFileSync(fontPath);

  // Clean up old text-only SVG thumbnails
  for (const f of fs.readdirSync(outDir)) {
    if (f.endsWith(".svg")) {
      fs.unlinkSync(path.join(outDir, f));
    }
  }

  const db = new Database(dbPath);
  const rows = db
    .prepare("SELECT id, slug, category, title, summary, content, highlightBadge FROM articles WHERE status = 'PUBLISHED' ORDER BY createdAt DESC, id DESC")
    .all() as ArticleRow[];

  console.log(`[Thumbs] Compositing ${rows.length} Naver-blog style thumbnails with real background scenes...`);

  const updateSqlite = db.prepare("UPDATE articles SET thumbnailUrl = @thumbnailUrl WHERE id = @id");
  const updates: Array<{ id: number; slug: string; thumbnailUrl: string; scene: string }> = [];
  const generatedPaths: string[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const catSlug = resolveBlogCategory(row.category, row.title).slug;
    const themeList = ACCENT_THEMES[catSlug] || ACCENT_THEMES.tax;
    const theme = themeList[i % themeList.length];
    const sceneFile = selectBaseSceneFile(row);

    const bgBuf = await prepareBackgroundCrop(sceneFile, i);
    const overlayPng = await renderOverlayPng(row, theme, fontData);

    const fileName = `${row.slug}.jpg`;
    const filePath = path.join(outDir, fileName);

    await sharp(bgBuf)
      .composite([{ input: overlayPng, top: 0, left: 0 }])
      .jpeg({ quality: 90, mozjpeg: true })
      .toFile(filePath);

    const thumbnailUrl = `/images/thumbs/${fileName}`;
    updateSqlite.run({ id: row.id, thumbnailUrl });

    updates.push({ id: row.id, slug: row.slug, thumbnailUrl, scene: path.basename(sceneFile) });
    generatedPaths.push(filePath);
  }

  db.close();
  console.log(`[Thumbs] Saved ${updates.length} JPG thumbnails to ${outDir} and updated SQLite.`);

  const contactSheetDir = path.resolve(
    "C:/Users/user/.gemini/antigravity/brain/d994f93b-9c21-40d2-a7c3-a35efe9ed8c3/scratch"
  );
  fs.mkdirSync(contactSheetDir, { recursive: true });
  const contactSheetPath = path.join(contactSheetDir, "thumbs_contact_sheet.jpg");
  await buildContactSheet(generatedPaths, contactSheetPath);
  console.log(`[Thumbs] Contact sheet written to ${contactSheetPath}`);

  const sql = await getNeonSql();
  if (sql) {
    for (const u of updates) {
      await sql`
        UPDATE articles
        SET thumbnail_url = ${u.thumbnailUrl}
        WHERE id = ${u.id} OR slug = ${u.slug}
      `;
    }
    console.log(`[Thumbs] Synced ${updates.length} JPG thumbnail_url records to Neon PostgreSQL.`);
  } else {
    console.warn("[Thumbs] Neon DB not configured; skipped Neon PostgreSQL sync.");
  }
}

main().catch((err) => {
  console.error("[Thumbs] Failed:", err);
  process.exit(1);
});
