import fs from "node:fs";
import path from "node:path";
import { getNeonSql } from "../src/lib/neonDb";
import { analyzeHumanize } from "../src/lib/humanizeGuard";

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq <= 0) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    if (!process.env[k]) process.env[k] = v;
  }
}

interface DraftSpec {
  file: string;
  slug: string;
  category: string;
  publishAtKst: string;
  sourceUrl: string;
  metaDescription: string;
  cardTitle: string;
  highlightBadge: string;
  ctaType: "general";
  imageTheme: string;
}

const DRAFTS: DraftSpec[] = [
  {
    file: "data/drafts/adsense-foreign-revenue-zero-rate-vat.md",
    slug: "adsense-foreign-revenue-zero-rate-vat",
    category: "세무·절세 실무",
    publishAtKst: "2027-01-04T07:00:00+09:00", // 월
    sourceUrl: "https://www.nts.go.kr",
    metaDescription: "과세사업자(921505)와 면세사업자(940306) 구분부터 외화입금증명서, 입금일 환율, 총액법 기준까지 애드센스 부가세 영세율 신고 절차를 정리했어요.",
    cardTitle: "애드센스·외화 수익 부가세 영세율 신고법",
    highlightBadge: "대상: 애드센스·외화 수익 과세사업자(921505)",
    ctaType: "general",
    imageTheme: "finance",
  },
  {
    file: "data/drafts/simplified-to-general-inventory-vat-credit.md",
    slug: "simplified-to-general-inventory-vat-credit",
    category: "세무·절세 실무",
    publishAtKst: "2027-01-06T07:00:00+09:00", // 수
    sourceUrl: "https://www.law.go.kr",
    metaDescription: "부가가치세법 시행령 제86조 재고매입세액 공제 대상(10년·2년), 약 94.5% 계산식, 전환 직전 확정신고 기한을 알기 쉽게 정리했어요.",
    cardTitle: "간이에서 일반 전환 시 재고매입세액 공제",
    highlightBadge: "대상: 간이과세자에서 일반과세자 전환 사업자",
    ctaType: "general",
    imageTheme: "policy",
  },
  {
    file: "data/drafts/solo-biz-ai-subscription-roi-breakeven.md",
    slug: "solo-biz-ai-subscription-roi-breakeven",
    category: "AI·디지털 경영 자동화",
    publishAtKst: "2027-01-08T07:00:00+09:00", // 금
    sourceUrl: "https://briefpost.kr/tools/ai-roi-calculator",
    metaDescription: "월 45,000원 AI 구독료 본전 시간(2026 최저시급 기준 약 4.4시간)과 실제 자동화 ROI 계산법을 정리했어요.",
    cardTitle: "AI 도구 월 구독료, 몇 시간 아껴야 본전일까",
    highlightBadge: "대상: AI·SaaS 구독 고민 중인 1인 사업자·소상공인",
    ctaType: "general",
    imageTheme: "policy",
  },
];

function parseDraft(filePath: string): { title: string; summary: string; content: string } {
  const raw = fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  const lines = raw.split("\n");
  const title = (lines[0] || "").replace(/^#\s*/, "").trim();
  const rest = lines.slice(2);
  const summary = rest.slice(0, 3).join("\n").trim();
  const content = rest.slice(3).join("\n").trim();
  return { title, summary, content };
}

async function main() {
  loadEnv();
  const sql = getNeonSql();
  if (!sql) throw new Error("NEON_NOT_CONFIGURED");

  for (const d of DRAFTS) {
    const { title, summary, content } = parseDraft(path.join(process.cwd(), d.file));
    const rep = analyzeHumanize(`${title}\n\n${summary}\n\n${content}`);
    if (rep.score > 2.0) throw new Error(`Humanize check failed for ${d.slug}: score=${rep.score}`);

    const rows = await sql`
      INSERT INTO articles (
        title, slug, content, summary, category,
        meta_title, meta_description, thumbnail_url, source_url,
        cta_type, image_theme, highlight_badge, card_title,
        status, created_at, updated_at
      ) VALUES (
        ${title}, ${d.slug}, ${content}, ${summary}, ${d.category},
        ${title}, ${d.metaDescription}, ${`/api/thumb?slug=${encodeURIComponent(d.slug)}`}, ${d.sourceUrl},
        ${d.ctaType}, ${d.imageTheme}, ${d.highlightBadge}, ${d.cardTitle},
        'SCHEDULED', ${d.publishAtKst}, CURRENT_TIMESTAMP
      )
      ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        summary = EXCLUDED.summary,
        category = EXCLUDED.category,
        meta_title = EXCLUDED.meta_title,
        meta_description = EXCLUDED.meta_description,
        source_url = EXCLUDED.source_url,
        highlight_badge = EXCLUDED.highlight_badge,
        card_title = EXCLUDED.card_title,
        status = CASE WHEN articles.status = 'PUBLISHED' THEN 'PUBLISHED' ELSE 'SCHEDULED' END,
        created_at = CASE WHEN articles.status = 'PUBLISHED' THEN articles.created_at ELSE EXCLUDED.created_at END,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, slug, status, created_at
    `;
    console.log(`[SCHEDULED] id=${rows[0].id} | score=${rep.score} (${rep.grade}) | at=${d.publishAtKst} | ${title}`);
  }

  const counts = await sql`SELECT status, COUNT(*)::int AS cnt FROM articles GROUP BY status ORDER BY status`;
  console.log("[COUNTS]", JSON.stringify(counts));
}

main().catch((e) => { console.error(e); process.exit(1); });
