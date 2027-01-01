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

const RETIRED_IDS = [355, 142, 367, 345, 343, 304, 222, 358, 359, 354];

const MERGED_ADDITIONS: Record<number, { section: string; title?: string; copyFaqFrom?: number }> = {
  130: {
    section: `\n\n## 함께 챙겨 볼 기준 변화\n\n연 매출 기준은 예전 6,000만 원 이하에서 2026년 현재 1억 400만 원 이하로 넓어졌어요. 공고일 이전에 개업해 정상 영업 중이고 국세 완납 증명이 가능해야 신청할 수 있어요. 세부 법령 기준은 [찾기쉬운 생활법령정보](https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=1973&itrfldNo=3&itritmNo=1&itrrlNo=1&lang=ko)에서 한 번 더 대조해 보세요.`,
  },
  133: {
    title: "희망리턴패키지 원스톱 폐업지원과 점포 철거비 신청 기준",
    section: `\n\n## 점포 철거비 한도 변화와 꼭 지킬 규칙\n\n종전 안내에서는 최대 250만 원(3.3㎡당 13만 원, 부가세 제외) 기준이었지만, 희망리턴패키지 제2차 수정공고 기준으로 최대 600만 원까지 한도가 넓어졌어요. 본인 소유 건물이 아니라 임대차 계약을 맺고 60일 이상 영업한 매장이 대상이에요.\n\n가장 놓치기 쉬운 규칙은 신청 시점이에요. 철거 공사를 먼저 시작하면 지원이 어려우니 반드시 공사 전에 [희망리턴패키지](https://hope.semas.or.kr)에서 사전 신청을 먼저 마쳐 두세요.`,
  },
  351: {
    title: "에너지바우처 지원 대상과 찾아드림·지역별 신청 방법",
    section: `\n\n## 직접 찾아가는 '에너지바우처 찾아드림'\n\n정보에 닿기 어렵거나 거동이 불편해 신청을 놓치는 가구를 줄이려고 한국에너지공단이 찾아드림 서비스를 전국으로 넓혔어요. 행정 기관과 함께 대상자를 먼저 확인해 신청 절차까지 돕는 방식이에요.\n\n## 소상공인·지역별 연계 지원도 확인하세요\n\n에너지바우처와 별도로 부산 등 지자체마다 지역 소상공인을 대상으로 에너지 비용 지원 공고를 따로 열기도 해요. 거주지나 사업장 지역 공고는 [정부24](https://www.gov.kr)와 관할 시·도청 누리집에서 기간을 미리 챙겨 두세요.`,
  },
  349: {
    title: "사업자 건강보험료 부과 기준과 소득 감소 시 조정 신청법",
    copyFaqFrom: 304,
    section: `\n\n## 1인 사업자가 건보료를 계산할 때 보는 두 가지\n\n| 부과 요소 | 산정 기준 | 줄이는 요령 |\n| :--- | :--- | :--- |\n| 사업·근로·기타소득 | 매년 5월 신고한 종합소득금액(매출에서 필요경비 차감)에 건보료율·장기요양보험료 반영 | 적격증빙으로 필요경비 누락 없이 챙기기 |\n| 재산(주택·토지·건물) | 지방세 재산세 과세표준에서 기본공제 1억 원 차감 | 변동 시 공단 내역 바로 확인하기 |\n\n매출이 커도 순이익이 줄었거나 전년보다 올해 소득이 크게 떨어졌다면 소득 정산제도를 활용할 수 있어요. 5월 종합소득세 신고 내역이 다음 1년 건보료에 그대로 이어지니 적격증빙을 꾸준히 챙겨 두는 편이 좋아요.`,
  },
  128: {
    title: "소상공인 저금리 대환대출 자격 요건과 4.5% 고정금리 전환 절차",
    copyFaqFrom: 222,
    section: `\n\n## 정책자금 공급 규모와 4.5% 고정금리 전환 참고\n\n중소벤처기업부 발표 기준으로 총 3조 6,820억 원 규모의 소상공인 정책자금이 공급되고, 연 7% 이상 고금리 대출을 정상 상환 중인 소상공인은 4.5% 고정금리 대환대출 전환 여부를 함께 점검해 볼 수 있어요. 세부 회차별 예산 소진 여부와 대상 금융기관 범위는 [소상공인정책자금](https://ols.semas.or.kr) 공고문에서 꼭 확인해 주세요.`,
  },
  366: {
    title: "2027년 소상공인 정책자금 통합 공고, 네 가지 유형과 신청 경로",
    section: `\n\n## 자금 네 가지 갈래와 일시 중단 시 확인 포인트\n\n소상공인 정책자금은 업력과 경영 상황에 맞춰 일반경영안정자금, 성장기반자금, 특별경영안정자금, 대환·재도전 계열 네 갈래로 나뉘어요. 갑작스러운 매출 감소나 휴업 등으로 버티기 어려울 때도 현금 일회성 지원이 아니라 상황에 맞는 융자 유형을 고르는 구조예요.\n\n통합 공고가 열리기 전에 국세·지방세 완납 상태와 사업자등록 변동 사항을 먼저 정리해 두면 접수 때 훨씬 수월해요. 공식 세부 조건은 [소상공인정책자금](https://ols.semas.or.kr)과 [찾기쉬운 생활법령정보](https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=1973&itrfldNo=3&itritmNo=1&itrrlNo=1&lang=ko)에서 확인하세요.`,
  },
  344: {
    title: "소상공인 이차보전 대출과 지자체 특례보증 신청 절차",
    section: `\n\n## 정책자금 기본 한도 구조 함께 보기\n\n지자체 이차보전 특례보증과 함께 중앙 정책자금도 나란히 비교해 보면 선택지가 넓어져요. 일반경영안정자금은 최대 7,000만 원, 특별경영안정자금은 최대 1억 원, 대환대출은 최대 5,000만 원까지 한도가 열려 있고 기간은 최대 5년(거치기간 2년 포함) 기준으로 안내돼요.\n\n실제 적용 금리와 한도는 분기별 공고와 신용 심사 결과에 따라 달라지니 신청 전에 [소상공인정책자금](https://ols.semas.or.kr)과 관할 지역신용보증재단 안내를 같이 확인해 주세요.`,
  },
};

function humanizeFaqJson(rawFaq: string | null): string | null {
  if (!rawFaq) return null;
  try {
    const arr = JSON.parse(rawFaq) as Array<{ question: string; answer: string }>;
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const cleaned = arr.map((item) => ({
      question: String(item.question || "").trim(),
      answer: String(item.answer || "")
        .replace(/아닙니다\./g, "아니에요.")
        .replace(/그렇습니다\./g, "맞아요.")
        .replace(/가능합니다\./g, "가능해요.")
        .replace(/됩니다\./g, "돼요.")
        .replace(/합니다\./g, "해요.")
        .replace(/있습니다\./g, "있어요.")
        .replace(/없습니다\./g, "없어요.")
        .replace(/입니다\./g, "예요.")
        .trim(),
    }));
    return JSON.stringify(cleaned);
  } catch {
    return null;
  }
}

async function main() {
  loadEnv();
  const sql = getNeonSql();
  if (!sql) throw new Error("NEON_NOT_CONFIGURED");

  const allPublished = (await sql`
    SELECT id, slug, title, summary, content, source_url, faq, meta_description, status
    FROM articles
    WHERE status = 'PUBLISHED'
    ORDER BY id ASC
  `) as unknown as Array<{
    id: number; slug: string; title: string; summary: string | null; content: string;
    source_url: string | null; faq: string | null; meta_description: string | null; status: string;
  }>;

  console.log(`[BEFORE] PUBLISHED=${allPublished.length}`);
  const byId = new Map(allPublished.map((r) => [Number(r.id), r]));

  // Full backup BEFORE touching Neon
  const backupDir = path.join(process.cwd(), "data", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const backupPath = path.join(
    backupDir,
    `neon-pre-consolidate-63-${new Date().toISOString().replace(/[:.]/g, "-")}.json`
  );
  fs.writeFileSync(backupPath, JSON.stringify(allPublished, null, 2), "utf8");
  console.log(`[BACKUP] Saved ${backupPath}`);

  // 1. Update 7 canonical posts
  for (const [idStr, cfg] of Object.entries(MERGED_ADDITIONS)) {
    const id = Number(idStr);
    const cur = byId.get(id);
    if (!cur) throw new Error(`Canonical post ${id} not found`);
    const nextTitle = cfg.title ?? cur.title;
    const nextContent = `${cur.content.trim()}${cfg.section}`;
    const rep = analyzeHumanize(`${nextTitle}\n\n${cur.summary || ""}\n\n${nextContent}`);
    if (rep.score > 2.0) {
      throw new Error(`Humanize check failed for canonical id=${id}: score=${rep.score}`);
    }
    const nextFaq = cfg.copyFaqFrom ? humanizeFaqJson(byId.get(cfg.copyFaqFrom)?.faq ?? null) : cur.faq;
    await sql`
      UPDATE articles
      SET title = ${nextTitle},
          content = ${nextContent},
          faq = ${nextFaq ?? cur.faq},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
    `;
    console.log(`[MERGED] id=${id} | score=${rep.score} (${rep.grade}) | len=${nextContent.length} | faq=${nextFaq ? "Y" : "N"} | ${nextTitle}`);
  }

  // 2. Retire 10 overlapping posts to DRAFT (covered by 301 redirects in next.config.ts)
  const retiredRes = await sql`
    UPDATE articles
    SET status = 'DRAFT', updated_at = CURRENT_TIMESTAMP
    WHERE id = ANY(${RETIRED_IDS}) AND status = 'PUBLISHED'
    RETURNING id, slug
  `;
  console.log(`[RETIRED -> DRAFT] count=${retiredRes.length}`);
  for (const r of retiredRes) console.log(`  id=${r.id} | ${r.slug}`);

  // 3. Final count check
  const countRes = await sql`SELECT status, COUNT(*)::int AS cnt FROM articles GROUP BY status ORDER BY status`;
  console.log(`[AFTER] Counts:`, JSON.stringify(countRes));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
