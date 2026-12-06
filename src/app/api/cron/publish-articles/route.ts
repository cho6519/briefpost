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
 * 일일 5건 블로그 자동 발행을 위한 5개 전략 슬롯 (4대 고CPC 카테고리 기반)
 * 1. tax: 세무·절세 (에버그린 + 시즌 세무)
 * 2. finance_policy: 정책자금·사업자금융 (대출/자금 공고 해부)
 * 3. finance_trend: 정책자금·사업자금융 (아침 트렌드/지원금·바우처 실수요)
 * 4. operations: 노무·매장운영 (4대보험·주휴수당·임대차·재기)
 * 5. digital-work: 디지털·AI 실무 (스마트상점·AI 자동화·마케팅)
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
    name: "세무·절세 가이드",
    aliases: ["세무·절세 가이드", "세무·절세", "세금·절세", "세금/절세", "세무", "부가세", "종합소득세", "노란우산"],
    seedKeywords: [
      "간이과세자 부가가치세 면제 기준 및 신고 주의사항",
      "개인사업자 종합소득세 필요경비 인정 항목 절세 방법",
      "노란우산공제 소득공제 한도와 중도해지 불이익 비교",
      "사업용 신용카드 홈택스 등록과 매입세액공제 누락 방지",
    ],
    targetAudience: "합법적 절세와 세무 실수를 줄이려는 개인사업자·프리랜서",
  },
  {
    id: "finance_policy",
    name: "정책자금·사업자금융",
    aliases: ["정책자금·사업자금융", "정책자금·대출", "정책자금", "대출", "대환대출", "금융·경제"],
    seedKeywords: [
      "소상공인 정책자금 직접대출 자격 조건과 부결 사유",
      "소상공인 저금리 대환대출 갈아타기 조건 및 이자 절감 비교",
      "소상공인 일반경영안정자금 신청 서류 및 심사 통과 기준",
    ],
    targetAudience: "저금리 운전자금 확보와 고금리 대환이 필요한 소상공인",
  },
  {
    id: "finance_trend",
    name: "정책자금·사업자금융",
    aliases: ["정부지원금·바우처", "지원금·바우처", "지원금", "바우처", "전기요금", "에너지바우처"],
    seedKeywords: [
      "소상공인 전기요금 특별지원 신청 자격 및 탈락 시 재신청",
      "소상공인 공과금·고정비 지원 바우처 신청 방법",
      "지자체 소상공인 이차보전·경영안정 지원금 확인 방법",
    ],
    targetAudience: "고정비 절감과 최신 정부·지자체 지원금을 찾는 자영업자",
  },
  {
    id: "operations",
    name: "노무·매장운영 실무",
    aliases: ["노무·매장운영 실무", "인건비·4대보험", "폐업·재기지원", "주휴수당", "두루누리", "폐업"],
    seedKeywords: [
      "두루누리 사회보험료 80% 지원 신규 요건과 신청 방법",
      "5인 미만 사업장 알바 주휴수당 계산법과 근로계약서 주의사항",
      "희망리턴패키지 점포철거비 지원금 신청 서류 및 반려 사유",
      "상가 임대차 계약갱신청구권과 권리금 회수 주의사항",
    ],
    targetAudience: "직원 관리·4대보험 절감·매장 운영 및 재기를 준비하는 사장님",
  },
  {
    id: "digital-work",
    name: "디지털·AI 장사 실무",
    aliases: ["디지털·AI 장사 실무", "디지털·AI 실무", "테크·IT", "스마트상점", "AI", "스마트플레이스"],
    seedKeywords: [
      "소상공인 스마트상점 기술보급 키오스크·테이블오더 지원 신청",
      "자영업자 네이버 스마트플레이스 상위 노출 실전 세팅 방법",
      "1인 사업자 AI 활용 블로그·SNS 홍보 자동화 실무 가이드",
      "소상공인 온라인 판로 지원 및 스마트스토어 초기 정산 관리",
    ],
    targetAudience: "디지털 전환과 AI·온라인 마케팅으로 매출을 늘리려는 소상공인",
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
    finance_policy: 0,
    finance_trend: 0,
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
    reason: `4대 블로그 카테고리 균등 쿼터 배정: '${selected.id}' (${selected.name}, 최근 ${minCount}건)`,
  };
}

function classifyItem(category: string, title: string, counts: Record<string, number>): void {
  const combined = `${category} ${title}`.toLowerCase();
  if (/세금|세제|절세|부가세|부가가치세|종합소득|노란우산/.test(combined)) {
    counts.tax = (counts.tax || 0) + 1;
  } else if (/스마트상점|키오스크|ai|디지털|스마트플레이스|ict/.test(combined)) {
    counts["digital-work"] = (counts["digital-work"] || 0) + 1;
  } else if (/두루누리|4대보험|인건비|주휴수당|폐업|철거|희망리턴|재기|노무/.test(combined)) {
    counts.operations = (counts.operations || 0) + 1;
  } else if (/바우처|전기요금|지원금|보조금/.test(combined)) {
    counts.finance_trend = (counts.finance_trend || 0) + 1;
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
    const automationSettings = await getAutomationSettings();
    if (!automationSettings.enabled) {
      return NextResponse.json({ success: true, skipped: true, reason: "AUTOMATION_DISABLED" });
    }

    const sql = getNeonSql();
    if (!sql) return NextResponse.json({ success: false, error: "NEON_REQUIRED" }, { status: 503 });

    const dailyCountRows = await sql`
      SELECT COUNT(*)::integer AS count FROM articles
      WHERE status = 'PUBLISHED'
        AND created_at >= (date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul')
    `;
    if (Number(dailyCountRows[0]?.count || 0) >= automationSettings.dailyPublishLimit) {
      return NextResponse.json({
        success: true,
        skipped: true,
        reason: "DAILY_PUBLISH_LIMIT",
        limit: automationSettings.dailyPublishLimit,
      });
    }

    if (await isPublishingPausedAsync()) {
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

    const quotaResult = await selectQuotaCategory(requestedSlot);
    const target = quotaResult.selected;
    const seedKeyword = target.seedKeywords[Math.floor(Math.random() * target.seedKeywords.length)];

    console.log(`[QUOTA SELECTION] ${quotaResult.reason} | seed="${seedKeyword}"`);

    const pipeline = new AgentPipeline();
    const pipelineResult = await pipeline.run({
      domain: target.name,
      seedKeywords: [seedKeyword],
      hunterCount: 6,
      targetAudience: target.targetAudience,
      autoPublish,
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
