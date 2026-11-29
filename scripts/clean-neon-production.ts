import fs from "fs";
import path from "path";
import { isNeonConfigured, getNeonPool } from "../src/lib/neonDb";
import { classifyArticle, ArticleInput, ClassificationResult } from "./lib/adsenseClassifier";
import { SETTING_KEY } from "../src/lib/emergencyStop";

/**
 * ==============================================================================
 * [P0] Neon PostgreSQL 운영 DB 콘텐츠 안전 정리 스크립트 (최종 안전 보완본)
 * ==============================================================================
 * 
 * [안전 보장 규칙]
 * 1. 실행 환경: 로컬 관리자 터미널 (Vercel 서버리스 임시 디스크 미의존, 영구 보존)
 * 2. 자동 발행 충돌 차단: Neon DB의 Emergency Stop(isPaused=true) 미활성화 시 실행 원천 차단
 * 3. 기본 실행 모드는 100% DRY-RUN (시뮬레이션만 수행, DB 쓰기 일절 없음)
 * 4. 실제 DB 쓰기(EXECUTE)는 다음 2가지 조건이 모두 만족될 때만 동작:
 *    - CLI 플래그: --execute
 *    - 환경변수: CONFIRM_P0_PRODUCTION_EXECUTE=true
 * 5. 실행 전 전체 articles 테이블 상태를 data/backups/에 JSON 영구 자동 백업 (Read-after-write 검증)
 * 6. 트랜잭션(BEGIN / COMMIT / ROLLBACK) 기반으로 원자성 보장
 * 7. 비밀정보(DATABASE_URL 등) 콘솔/로그 출력 금지
 * 8. 멱등성(Idempotency): 이미 DRAFT이거나 이미 정상 카테고리인 기사는 UPDATE 제외
 * 9. 정리 완료 후 자동 발행은 비관련 기사 재유입 방지 확인 전까지 무조건 PAUSED 상태 유지
 * ==============================================================================
 */

// .env.local 안전 로드 (키 목록만 확인, 비밀번호 비출력)
function loadEnvSafely() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const k = trimmed.slice(0, eqIdx).trim();
      const v = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

interface RawArticleRow {
  id: number;
  title: string;
  slug: string;
  category: string;
  status: string;
  len: number;
  source_url?: string;
  created_at: string;
  updated_at: string;
}

export interface CleanupPlan {
  totalInDb: number;
  currentlyPublished: number;
  currentlyDraft: number;
  
  // 판정 결과
  keepCount: number;
  toDraftCount: number;
  manualReviewCount: number;

  // 실제 실행할 DB 작업 목록 (멱등성 고려)
  actions: {
    statusToDraft: Array<{ id: number; title: string; category: string; reason: string }>;
    categoryUpdate: Array<{ id: number; title: string; from: string; to: string; reason: string }>;
    noChangePublished: Array<{ id: number; title: string; category: string }>;
    noChangeDraft: Array<{ id: number; title: string; category: string }>;
    manualReviewPending: Array<{ id: number; title: string; category: string; status: string; reason: string }>;
  };

  expectedPublishedAfter: number;
  expectedDraftAfter: number;
}

/**
 * 변경 계획 수립 함수 (순수 함수)
 */
export function buildCleanupPlan(articles: RawArticleRow[]): { plan: CleanupPlan; classifications: ClassificationResult[] } {
  const classifications: ClassificationResult[] = [];
  const statusToDraft: CleanupPlan["actions"]["statusToDraft"] = [];
  const categoryUpdate: CleanupPlan["actions"]["categoryUpdate"] = [];
  const noChangePublished: CleanupPlan["actions"]["noChangePublished"] = [];
  const noChangeDraft: CleanupPlan["actions"]["noChangeDraft"] = [];
  const manualReviewPending: CleanupPlan["actions"]["manualReviewPending"] = [];

  let currentlyPublished = 0;
  let currentlyDraft = 0;
  let keepCount = 0;
  let toDraftCount = 0;
  let manualReviewCount = 0;

  for (const art of articles) {
    if (art.status === "PUBLISHED") currentlyPublished++;
    else currentlyDraft++;

    const input: ArticleInput = {
      id: art.id,
      title: art.title,
      category: art.category,
      len: Number(art.len) || 0,
      source_url: art.source_url,
    };

    const res = classifyArticle(input);
    classifications.push(res);

    if (res.action === "KEEP") {
      keepCount++;
      const targetCat = res.targetCategory || art.category;

      if (art.status === "PUBLISHED") {
        if (art.category !== targetCat) {
          categoryUpdate.push({
            id: art.id,
            title: art.title,
            from: art.category,
            to: targetCat,
            reason: res.reason,
          });
        } else {
          noChangePublished.push({ id: art.id, title: art.title, category: art.category });
        }
      } else {
        noChangeDraft.push({ id: art.id, title: art.title, category: art.category });
      }
    } else if (res.action === "TO_DRAFT") {
      toDraftCount++;
      if (art.status === "PUBLISHED") {
        statusToDraft.push({
          id: art.id,
          title: art.title,
          category: art.category,
          reason: res.reason,
        });
      } else {
        noChangeDraft.push({ id: art.id, title: art.title, category: art.category });
      }
    } else if (res.action === "MANUAL_REVIEW") {
      manualReviewCount++;
      manualReviewPending.push({
        id: art.id,
        title: art.title,
        category: art.category,
        status: art.status,
        reason: res.reason,
      });
    }
  }

  const manualPublished = manualReviewPending.filter((m) => m.status === "PUBLISHED").length;
  const expectedPublishedAfter = noChangePublished.length + categoryUpdate.length + manualPublished;
  const expectedDraftAfter = articles.length - expectedPublishedAfter;

  const plan: CleanupPlan = {
    totalInDb: articles.length,
    currentlyPublished,
    currentlyDraft,
    keepCount,
    toDraftCount,
    manualReviewCount,
    actions: {
      statusToDraft,
      categoryUpdate,
      noChangePublished,
      noChangeDraft,
      manualReviewPending,
    },
    expectedPublishedAfter,
    expectedDraftAfter,
  };

  return { plan, classifications };
}

/**
 * 백업 생성 및 영구 보존 무결성 검증
 */
export function createAndVerifyBackup(articles: RawArticleRow[]): string {
  const backupDir = path.join(process.cwd(), "data", "backups");
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFilename = `neon-articles-backup-${timestamp}.json`;
  const backupPath = path.join(backupDir, backupFilename);

  const backupData = {
    metadata: {
      createdAt: new Date().toISOString(),
      storageEnvironment: "Local Persistent Storage (로컬 영구 디스크)",
      backupPath,
      totalArticles: articles.length,
      publishedCount: articles.filter((a) => a.status === "PUBLISHED").length,
      draftCount: articles.filter((a) => a.status === "DRAFT").length,
    },
    articles: articles.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      category: a.category,
      status: a.status,
      updated_at: a.updated_at,
    })),
  };

  fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), "utf-8");

  // 무결성 즉시 재검증 (Read-after-write)
  const readBack = JSON.parse(fs.readFileSync(backupPath, "utf-8"));
  if (readBack.articles.length !== articles.length) {
    throw new Error(
      `[백업 실패] 백업 검증 불일치: 원본 ${articles.length}건 vs 백업 ${readBack.articles.length}건`
    );
  }

  return backupPath;
}

/**
 * Neon DB 상의 자동 발행 긴급 중지(Emergency Stop) 상태 확인
 */
export async function verifyEmergencyStopActive(client: any): Promise<{ isPaused: boolean; reason?: string }> {
  try {
    const res = await client.query(
      `SELECT value FROM pipeline_settings WHERE key = $1`,
      [SETTING_KEY]
    );
    if (res.rows.length === 0) {
      return { isPaused: false, reason: "설정 미존재 (기본 실행 중)" };
    }
    const val = res.rows[0].value;
    const parsed = typeof val === "string" ? JSON.parse(val) : val;
    return { isPaused: Boolean(parsed?.isPaused), reason: parsed?.reason };
  } catch (err) {
    // 설정 테이블이 없거나 조회 실패 시
    return { isPaused: false, reason: "조회 불가 (" + String(err) + ")" };
  }
}

/**
 * 메인 실행 함수
 */
async function main() {
  loadEnvSafely();

  const isExecuteRequested = process.argv.includes("--execute");
  const isEnvConfirmed = process.env.CONFIRM_P0_PRODUCTION_EXECUTE === "true";
  const isDryRun = !(isExecuteRequested && isEnvConfirmed);

  console.log("================================================================================");
  console.log("🛡️  [BRIEFPOST P0] Neon PostgreSQL 운영 콘텐츠 안전 정리 프로세스");
  console.log(`• 실행 환경: 로컬 관리자 터미널 (영구 디스크 data/backups/ 사용)`);
  console.log(`• 실행 모드: ${isDryRun ? "🔍 DRY-RUN (읽기 전용 시뮬레이션)" : "⚠️ LIVE EXECUTE (실제 DB 반영)"}`);
  console.log(`• 시작 일시: ${new Date().toISOString()}`);
  console.log("================================================================================");

  if (!isNeonConfigured()) {
    console.error("\n❌ [연결 실패] DATABASE_URL 환경변수가 구성되지 않았습니다.");
    console.log("   - 로컬 격리 상태가 정상 유지되고 있습니다.");
    console.log("   - 운영 DB 조작은 승인된 환경에서만 수행되어야 합니다.\n");
    process.exit(1);
  }

  const pool = getNeonPool();
  if (!pool) {
    console.error("❌ Neon 커넥션 풀 초기화 실패");
    process.exit(1);
  }

  const client = await pool.connect();

  try {
    // 0. 자동 발행 긴급 중지(Emergency Stop) 사전 검증 (LIVE EXECUTE 시 필수 강제)
    console.log("\n🔒 [0/4] 자동 발행 충돌 방지 검증 중...");
    const stopStatus = await verifyEmergencyStopActive(client);
    console.log(`• 자동 발행 상태: ${stopStatus.isPaused ? "🚨 PAUSED (중지됨 - 안전)" : "⚠️ ACTIVE (발행 동작 중 또는 미확인)"}`);

    if (!isDryRun && !stopStatus.isPaused) {
      console.error("\n❌ [실행 차단] 자동 발행 긴급 중지(Emergency Stop) 상태가 활성화되어 있지 않습니다!");
      console.error("   - 원인: 기사 자동 발행 크론이 동작 중인 상태에서 정리 작업을 수행하면 데이터 충돌이 발생할 수 있습니다.");
      console.error("   - 해결 방법: 실행 전 반드시 다음 명령어로 자동 발행을 먼저 중지하십시오:");
      console.error("     npx tsx scripts/emergency-stop-cli.ts pause\n");
      process.exit(1);
    }

    // 1. Neon DB 전체 기사 직접 조회 (SQLite 미참조)
    console.log("\n📦 [1/4] Neon DB 전체 기사 전수 조회 중...");
    const res = await client.query<RawArticleRow>(`
      SELECT id, title, slug, category, status, length(content) as len, source_url, created_at, updated_at
      FROM articles
      ORDER BY id ASC
    `);
    const articles = res.rows;
    console.log(`✅ 조회 완료: 총 ${articles.length}건 기사 로드됨`);

    // 2. 백업 생성 및 검증
    console.log("\n📦 [2/4] 전체 기사 상태 스냅샷 영구 자동 백업 중...");
    const backupPath = createAndVerifyBackup(articles);
    console.log(`✅ 영구 백업 성공 및 무결성 검증 완료: ${path.basename(backupPath)}`);
    console.log(`   - 저장 위치: ${backupPath}`);

    // 3. 분류 및 정리 계획 수립
    console.log("\n📋 [3/4] 소상공인 전문 블로그 기준 기사 정밀 분류 진행 중...");
    const { plan } = buildCleanupPlan(articles);

    console.log("\n--------------------------------------------------------------------------------");
    console.log("📊 [분류 및 정리 계획 요약]");
    console.log(`• Neon DB 기사 총계: ${plan.totalInDb}건`);
    console.log(`  - 현재 PUBLISHED: ${plan.currentlyPublished}건 | 현재 DRAFT: ${plan.currentlyDraft}건`);
    console.log(`• 분류 결과:`);
    console.log(`  - 공개 유지 (KEEP): ${plan.keepCount}건 (기대치: 69건)`);
    console.log(`  - 비공개 전환 (TO_DRAFT): ${plan.toDraftCount}건 (기대치: 134건)`);
    console.log(`  - 수동 검토 (MANUAL_REVIEW): ${plan.manualReviewCount}건 (기대치: 0건)`);
    console.log(`• 실행 계획:`);
    console.log(`  - PUBLISHED ➔ DRAFT 변경: ${plan.actions.statusToDraft.length}건`);
    console.log(`  - 카테고리 5대 핵심 정규화: ${plan.actions.categoryUpdate.length}건`);
    console.log(`  - 상태 유지 (PUBLISHED): ${plan.actions.noChangePublished.length}건`);
    console.log(`  - 상태 유지 (DRAFT): ${plan.actions.noChangeDraft.length}건`);
    console.log(`• 최종 예상 공개 기사: ${plan.expectedPublishedAfter}건 (비소상공인 100% 차단)`);
    console.log("--------------------------------------------------------------------------------");

    if (plan.keepCount !== 69 || plan.toDraftCount !== 134 || plan.manualReviewCount !== 0) {
      console.error("\n❌ [검증 실패] 확정된 분류 수치(69 : 134 : 0)와 일치하지 않아 실행을 중단합니다!");
      process.exit(1);
    }

    // 4. 실행 분기 (DRY-RUN vs EXECUTE)
    if (isDryRun) {
      console.log("\n================================================================================");
      console.log("🔒 [DRY-RUN 완료] 운영 DB에 단 1건의 데이터도 변경되지 않았습니다.");
      console.log("• 실제 적용을 원하시면 다음 단계를 거쳐야 합니다:");
      console.log("  1. npx tsx scripts/emergency-stop-cli.ts pause (자동 발행 중지)");
      console.log("  2. CONFIRM_P0_PRODUCTION_EXECUTE=true 환경변수를 설정합니다.");
      console.log("  3. npx tsx scripts/clean-neon-production.ts --execute 명령으로 실행합니다.");
      console.log("================================================================================");
      return;
    }

    // [LIVE EXECUTE] 트랜잭션 시작
    console.log("\n⚠️  [LIVE EXECUTE] 트랜잭션을 시작하고 운영 DB에 안전하게 반영합니다...");
    await client.query("BEGIN");

    let updatedToDraft = 0;
    for (const item of plan.actions.statusToDraft) {
      const updateRes = await client.query(
        "UPDATE articles SET status = 'DRAFT', updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND status = 'PUBLISHED'",
        [item.id]
      );
      updatedToDraft += updateRes.rowCount || 0;
    }

    let updatedCategories = 0;
    for (const item of plan.actions.categoryUpdate) {
      const updateRes = await client.query(
        "UPDATE articles SET category = $1, status = 'PUBLISHED', updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [item.to, item.id]
      );
      updatedCategories += updateRes.rowCount || 0;
    }

    // 사전 계산된 예상치와 일치하는지 엄격히 검증
    console.log("\n🔍 [안전성 검증] 트랜잭션 내 실행 결과 대조 중...");
    console.log(`- DRAFT 전환: 예상 ${plan.actions.statusToDraft.length}건 vs 실제 ${updatedToDraft}건`);
    console.log(`- 카테고리 정규화: 예상 ${plan.actions.categoryUpdate.length}건 vs 실제 ${updatedCategories}건`);

    if (
      updatedToDraft !== plan.actions.statusToDraft.length ||
      updatedCategories !== plan.actions.categoryUpdate.length
    ) {
      console.error("\n❌ [오류 발생] 변경 건수가 예상치와 일치하지 않아 트랜잭션을 롤백합니다!");
      await client.query("ROLLBACK");
      throw new Error("트랜잭션 실행 결과와 계획 수치 불일치로 인한 안전 롤백");
    }

    await client.query("COMMIT");
    console.log("🎉 [트랜잭션 커밋 완료] 운영 DB 콘텐츠 정리가 성공적으로 완료되었습니다!");

    // 자동 발행 무조건 재개 방지 안내
    console.log("\n🔒 [자동 발행 상태 안내]");
    console.log("• 정리 완료 후에도 자동 발행 상태는 안전을 위해 [🚨 PAUSED (중지)] 상태를 유지합니다.");
    console.log("• 비관련 기사 재유입 방지 기능을 확인하고 별도 승인을 얻은 후 다음 명령으로 재개하십시오:");
    console.log("  npx tsx scripts/emergency-stop-cli.ts resume");
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (_) {}
    console.error("❌ 처리 중 오류 발생 (롤백 완료):", err);
    process.exit(1);
  } finally {
    client.release();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Fatal Error:", err);
    process.exit(1);
  });
}
