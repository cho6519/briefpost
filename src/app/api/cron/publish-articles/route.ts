import { NextRequest, NextResponse } from "next/server";
import { AgentPipeline } from "@/agents/pipeline";
import { verifyCronAuth } from "@/lib/cronAuth";
import { isPublishingPausedAsync } from "@/lib/emergencyStop";
import { ensureNeonSchemaReady, isNeonConfigured, getNeonSql } from "@/lib/neonDb";
import getDatabase from "@/lib/db";
import { isPublishingEnabled } from "@/lib/publishingControl";
import { getAutomationSettings } from "@/lib/automationSettings";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * 일일 5건 블로그 자동 발행을 위한 5개 전략 슬롯 (5대 핵심 카테고리 기반)
 * 1. tax: 세무·절세 실무 (에버그린 + 시즌 세무)
 * 2. subsidy: 정부지원금·바우처 (소상공인 지원금 + 일반 국민 복지·생활지원금)
 * 3. finance_policy: 사업자 금융·정책자금 (대출/자금 공고 해부)
 * 4. operations: 노무·1인사업자 운영 (4대보험·주휴수당·임대차·재기)
 * 5. digital-work: AI·디지털 경영 자동화 (스마트상점·AI 자동화·마케팅)
 */
export interface CategoryQuotaSpec {
  id: string;
  name: string;
  aliases: string[];
  seedKeywords: string[];
  targetAudience: string;
}

export const QUOTA_CATEGORIES: CategoryQuotaSpec[] = [
  {
    id: "tax",
    name: "세무·절세 실무",
    aliases: ["세무·절세 실무", "세무·절세 가이드", "세무·절세", "세금·절세", "세금/절세", "세무", "부가세", "종합소득세", "노란우산"],
    seedKeywords: [
      "개인사업자 현금영수증 의무발행 업종과 미발행 가산세 기준",
      "부가가치세 예정고지 vs 예정신고 선택 기준 및 분할납부",
      "개인사업자 업무용승용차 경비처리 한도와 운행기록부 기준",
      "개인사업자 연금저축 IRP 세액공제 한도와 절세 전략",
    ],
    targetAudience: "합법적 절세와 세무 실수를 줄이려는 개인사업자·프리랜서·시니어 사업자",
  },
  {
    id: "finance_policy",
    name: "사업자 금융·정책자금",
    aliases: ["사업자 금융·정책자금", "정책자금·사업자금융", "정책자금·대출", "정책자금", "대출", "대환대출", "금융·경제"],
    seedKeywords: [
      "소상공인 정책자금 이차보전 대출 신청 절차와 금리 지원",
      "신용보증기금·기술보증기금 창업기업 특례보증 자격 요건",
      "소상공인 매출채권 보험료 지원 및 경영안정 대출 비교",
    ],
    targetAudience: "저금리 운전자금 확보와 고금리 대환이 필요한 소상공인 및 시니어 창업자",
  },
  {
    id: "subsidy",
    name: "정부지원금·바우처",
    aliases: ["정부지원금·바우처", "정부 지원금·바우처", "지원금·바우처", "지원금/바우처", "정부지원금", "지원금", "바우처", "보조금", "장려금", "복지", "전기요금", "에너지바우처", "finance_trend"],
    seedKeywords: [
      "근로장려금 자녀장려금 소득 재산 요건과 신청 방법",
      "청년월세 지원사업 계속사업 신청 자격과 보증금 환산 기준",
      "2026년 부모급여 아동수당 확대 기준과 어린이집 차액 계산",
      "에너지바우처 신청 자격과 지원 금액 확인 방법",
      "희망리턴패키지 점포철거비 지원 자격과 사전 신청 주의사항",
      "소상공인 전기요금 특별지원 신청 자격 및 지원 한도",
      "소상공인 경영안정 바우처 및 고정비 지원 요건",
      "국민내일배움카드 지원 한도와 자영업자·구직자 발급 조건",
      "문화누리카드 발급 대상과 연간 지원 금액 사용처",
      "긴급복지지원제도 위기상황 소득·재산 기준과 신청 절차",
    ],
    targetAudience: "정부지원금·바우처·복지 혜택을 빠짐없이 확인하려는 소상공인과 일반 국민",
  },
  {
    id: "operations",
    name: "노무·1인사업자 운영",
    aliases: ["노무·1인사업자 운영", "노무·매장운영 실무", "인건비·4대보험", "폐업·재기지원", "주휴수당", "두루누리", "폐업"],
    seedKeywords: [
      "5인 이상 vs 5인 미만 연차유급휴가 및 해고예고수당 기준",
      "소상공인 단기 아르바이트 주 15시간 미만 퇴직금·주휴수당",
      "사업자 건강보험료 부과체계 개편과 보수월액 조정 신청",
    ],
    targetAudience: "직원 관리·1인 사업자 4대보험·임대차 및 은퇴 후 창업을 준비하는 사장님",
  },
  {
    id: "digital-work",
    name: "AI·디지털 경영 자동화",
    aliases: ["AI·디지털 경영 자동화", "디지털·AI 장사 실무", "디지털·AI 실무", "테크·IT", "스마트상점", "AI", "스마트플레이스"],
    seedKeywords: [
      "스마트스토어 정산대사 부가가치세 매출 누락 예방 절차",
      "소상공인 전자근로계약서 무료 작성 및 3년 보관 의무",
      "네이버 예약 노쇼 방지 예약금 결제 연동과 환불 규정",
    ],
    targetAudience: "디지털 전환과 AI·온라인 채널 관리로 업무 효율을 높이려는 소상공인",
  },
];

async function selectQuotaCategory(requestedSlotOrCategory?: string | null): Promise<{
  selected: CategoryQuotaSpec;
  counts: Record<string, number>;
  reason: string;
}> {
  if (requestedSlotOrCategory) {
    const req = requestedSlotOrCategory.trim().toLowerCase();
    const matched = QUOTA_CATEGORIES.find(
      (c) =>
        c.id.toLowerCase() === req ||
        c.name === requestedSlotOrCategory ||
        c.aliases.some((a) => requestedSlotOrCategory.includes(a))
    );
    if (matched) {
      return {
        selected: matched,
        counts: {},
        reason: `지정 슬롯/카테고리 실행: '${matched.id}' (${matched.name})`,
      };
    }
  }

  const counts: Record<string, number> = {
    tax: 0,
    subsidy: 0,
    finance_policy: 0,
    operations: 0,
    "digital-work": 0,
  };

  try {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (sql) {
        const rows = await sql`
          SELECT category, title FROM articles WHERE status = 'PUBLISHED' ORDER BY id DESC LIMIT 60
        `;
        for (const row of rows) {
          classifyItem(String(row.category || ""), String(row.title || ""), counts);
        }
      }
    } else {
      const db = getDatabase;
      const rows = db
        .prepare("SELECT category, title FROM articles WHERE status = 'PUBLISHED' ORDER BY id DESC LIMIT 60")
        .all() as Array<{ category: string; title: string }>;
      for (const row of rows) {
        classifyItem(row.category, row.title, counts);
      }
    }
  } catch (e) {
    console.warn("[Quota Selector] 카테고리 집계 조회 경고, 기본 순환 적용:", e);
  }

  let minCount = Infinity;
  let candidates: CategoryQuotaSpec[] = [];
  for (const cat of QUOTA_CATEGORIES) {
    const count = counts[cat.id] || 0;
    if (count < minCount) {
      minCount = count;
      candidates = [cat];
    } else if (count === minCount) {
      candidates.push(cat);
    }
  }

  const selected = candidates[Math.floor(Math.random() * candidates.length)] || QUOTA_CATEGORIES[0];
  return {
    selected,
    counts,
    reason: `5대 블로그 카테고리 균등 쿼터 배정: '${selected.id}' (${selected.name}, 최근 ${minCount}건)`,
  };
}

function classifyItem(category: string, title: string, counts: Record<string, number>): void {
  const combined = `${category} ${title}`.toLowerCase();
  if (/세금|세제|절세|부가세|부가가치세|종합소득|노란우산/.test(combined)) {
    counts.tax = (counts.tax || 0) + 1;
  } else if (/스마트상점|키오스크|ai|디지털|스마트플레이스|ict/.test(combined)) {
    counts["digital-work"] = (counts["digital-work"] || 0) + 1;
  } else if (/바우처|전기요금|지원금|보조금|장려금|청년월세|청년 월세|부모급여|아동수당|문화누리|긴급복지|내일배움카드|희망리턴|점포철거|두루누리|고효율 설비|민생회복/.test(combined)) {
    counts.subsidy = (counts.subsidy || 0) + 1;
  } else if (/4대보험|인건비|주휴수당|폐업|재기|노무/.test(combined)) {
    counts.operations = (counts.operations || 0) + 1;
  } else {
    counts.finance_policy = (counts.finance_policy || 0) + 1;
  }
}

async function handlePublishCron(request: NextRequest) {
  const startTime = Date.now();
  console.log(`\n⏰ [CRON /api/cron/publish-articles] 실행 (${new Date().toISOString()})`);

  try {
    const auth = verifyCronAuth(request);
    if (!auth.authorized) {
      return auth.response!;
    }

    if (!isPublishingEnabled()) {
      return NextResponse.json({
        success: true,
        skipped: true,
        reason: "PUBLISHING_DISABLED",
      });
    }

    await ensureNeonSchemaReady();
    const sql = getNeonSql();
    if (!sql) return NextResponse.json({ success: false, error: "NEON_REQUIRED" }, { status: 503 });

    const [automationSettings, dailyCountRows, paused] = await Promise.all([
      getAutomationSettings(),
      sql`
        SELECT COUNT(*)::integer AS count FROM articles
        WHERE status = 'PUBLISHED'
          AND created_at >= (date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul')
      `,
      isPublishingPausedAsync(),
    ]);

    if (!automationSettings.enabled) {
      return NextResponse.json({ success: true, skipped: true, reason: "AUTOMATION_DISABLED" });
    }

    if (Number(dailyCountRows[0]?.count || 0) >= automationSettings.dailyPublishLimit) {
      return NextResponse.json({
        success: true,
        skipped: true,
        reason: "DAILY_PUBLISH_LIMIT",
        limit: automationSettings.dailyPublishLimit,
      });
    }

    if (paused) {
      return NextResponse.json(
        {
          success: false,
          error: "전역 긴급 중지 상태(PUBLISHING_PAUSED)로 인해 파이프라인 가동이 차단되었습니다.",
        },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const requestedSlot = searchParams.get("slot") || searchParams.get("category");
    const autoPublish = searchParams.get("autoPublish") !== "false";
    const preferEvergreen =
      searchParams.get("preferEvergreen") === "true" ||
      !requestedSlot ||
      requestedSlot.trim().toLowerCase() === "finance_policy" ||
      requestedSlot.trim().toLowerCase() === "subsidy";
    const excludeSeeds = new Set(
      (searchParams.get("excludeSeeds") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    );

    const quotaResult = await selectQuotaCategory(requestedSlot);
    const target = quotaResult.selected;

    // Avoid repeating seed keywords that were already excluded or recently published.
    let recentTitlesJoined = "";
    try {
      const recentRows = await sql`SELECT title FROM articles WHERE status = 'PUBLISHED' ORDER BY id DESC LIMIT 60`;
      recentTitlesJoined = recentRows.map((r) => String(r.title || "")).join(" ").replace(/\s+/g, "").toLowerCase();
    } catch {
      recentTitlesJoined = "";
    }

    const pickSeed = () => {
      const notExcluded = target.seedKeywords.filter((s) => !excludeSeeds.has(s));
      const pool = notExcluded.length > 0 ? notExcluded : target.seedKeywords;
      const fresh = pool.filter((s) => {
        const keyTerms = s
          .split(/\s+/)
          .filter((t) => t.length >= 2 && !["신청", "방법", "기준", "전략", "절차", "조건", "안내", "vs", "및", "와", "과"].includes(t))
          .slice(0, 3);
        const hits = keyTerms.filter((t) => recentTitlesJoined.includes(t.toLowerCase())).length;
        return hits < Math.min(2, keyTerms.length);
      });
      const finalPool = fresh.length > 0 ? fresh : pool;
      return finalPool[Math.floor(Math.random() * finalPool.length)];
    };

    const requestedSeed = searchParams.get("seed")?.trim() || null;
    const seedKeyword = requestedSeed || pickSeed();
    const alternateSeeds = requestedSeed
      ? []
      : target.seedKeywords.filter((s) => s !== seedKeyword && !excludeSeeds.has(s));
    const seedKeywords = requestedSeed
      ? [requestedSeed]
      : preferEvergreen
      ? [seedKeyword, ...alternateSeeds.slice(0, 2)]
      : [seedKeyword];

    console.log(`[QUOTA SELECTION] ${quotaResult.reason} | seed="${seedKeyword}" | explicit=${Boolean(requestedSeed)} | preferEvergreen=${preferEvergreen}`);

    const pipeline = new AgentPipeline();
    const pipelineResult = await pipeline.run({
      domain: target.name,
      seedKeywords,
      hunterCount: requestedSeed ? 1 : 6,
      targetAudience: target.targetAudience,
      autoPublish,
      preferEvergreen: requestedSeed ? true : preferEvergreen,
      maxDurationMs: Math.max(25_000, 50_000 - (Date.now() - startTime)),
    });

    if (!pipelineResult.success || !pipelineResult.step7QueueItem) {
      return NextResponse.json({
        success: false,
        slot: target.id,
        category: target.name,
        seedKeyword,
        rejection: pipelineResult.step9Rejected,
        durationMs: Date.now() - startTime,
        message: "팩트체크 또는 SEO/하드게이트 미달로 대기열 적재 제외됨",
      });
    }

    const queueItem = pipelineResult.step7QueueItem;
    const durationMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      slot: target.id,
      category: target.name,
      seedKeyword,
      quotaDistribution: quotaResult.counts,
      queueItem: {
        id: queueItem.id,
        headline: queueItem.payload.headline,
        slug: queueItem.payload.slug,
        status: queueItem.status,
      },
      url: `/blog/${queueItem.payload.slug}`,
      durationMs,
      timestamp: new Date().toISOString(),
      message:
        queueItem.status === "PUBLISHED"
          ? "블로그 포스트 자동 생성 및 정식 발행 완료"
          : "블로그 포스트 생성 및 관리자 대기열 적재 완료",
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("[CRON FATAL ERROR]:", error);
    return NextResponse.json(
      {
        success: false,
        error: errorMsg,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handlePublishCron(request);
}

export async function POST(request: NextRequest) {
  return handlePublishCron(request);
}
