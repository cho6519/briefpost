import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { buildCleanupPlan, createAndVerifyBackup } from "../clean-neon-production";

/**
 * ==============================================================================
 * [운영 스키마 재현 최종 격리 E2E 테스트]
 * 1) 203건 라이브 데이터 적재
 * 2) 203건 전체 분류: KEEP 69건, TO_DRAFT 134건, MANUAL_REVIEW 0건 단언
 * 3) 스냅샷 백업 생성 및 무결성 검증
 * 4) 트랜잭션 변경 실행 (DRAFT 134건, 카테고리 갱신 19건)
 * 5) 변경 후 공개 69건 / 비공개 134건 엄격 단언
 * 6) 재실행 시 변경 0건 (멱등성 100%) 단언
 * 7) 백업 파일 기반 롤백 실행 및 203건 전수 원상 복원 100% 검증
 * 8) 트랜잭션 에러 발생 시 자동 롤백 및 DB 불변성 단언
 * ==============================================================================
 */

async function runIsolationE2ETest() {
  console.log("================================================================================");
  console.log("🛡️  [E2E 최종 격리 테스트] 69건 공개 / 134건 비공개 / 0건 수동검토 최종 검증");
  console.log("================================================================================");

  const testDbDir = path.join(process.cwd(), "data", "test_isolation");
  if (!fs.existsSync(testDbDir)) fs.mkdirSync(testDbDir, { recursive: true });
  const testDbPath = path.join(testDbDir, "isolation_articles.db");
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

  const db = new Database(testDbPath);

  db.exec(`
    CREATE TABLE articles (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      content TEXT NOT NULL,
      summary TEXT,
      category TEXT NOT NULL,
      meta_title TEXT,
      meta_description TEXT,
      thumbnail_url TEXT,
      source_url TEXT,
      cta_type TEXT DEFAULT 'general',
      image_theme TEXT,
      highlight_badge TEXT,
      card_title TEXT,
      status TEXT DEFAULT 'PUBLISHED',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const dumpPath = path.join(process.cwd(), "scripts", "__verify_data", "classification-all.json");
  if (!fs.existsSync(dumpPath)) {
    throw new Error(`분류 덤프 파일이 없습니다: ${dumpPath}`);
  }
  const liveRows = JSON.parse(fs.readFileSync(dumpPath, "utf-8"));

  const insertStmt = db.prepare(`
    INSERT INTO articles (id, title, slug, content, category, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const txInsert = db.transaction((rows: any[]) => {
    for (const r of rows) {
      insertStmt.run(
        r.id,
        r.title,
        `slug-${r.id}`,
        "가상 본문 텍스트입니다. " + "소상공인 정책자금 지원금 관련 상세 가이드 안내 문장입니다. ".repeat(70),
        r.currentCategory,
        r.currentStatus
      );
    }
  });
  txInsert(liveRows);

  const initialCount = db.prepare("SELECT COUNT(*) as c FROM articles").get() as { c: number };
  console.log(`[단계 1] 격리 DB 초기화: 총 ${initialCount.c}건 기사 적재`);
  if (initialCount.c !== 203) throw new Error(`초기 기사 수 불일치: ${initialCount.c} !== 203`);

  // [검증 1] 203건 전체 분류 수치 단언
  const articlesInDb = db.prepare("SELECT id, title, slug, category, status, length(content) as len, updated_at FROM articles ORDER BY id ASC").all() as any[];
  const { plan } = buildCleanupPlan(articlesInDb);

  console.log(`\n[단계 2] 분류 결과 엄격 단언:`);
  console.log(`  - KEEP: ${plan.keepCount}건 (기대치: 69건)`);
  console.log(`  - TO_DRAFT: ${plan.toDraftCount}건 (기대치: 134건)`);
  console.log(`  - MANUAL_REVIEW: ${plan.manualReviewCount}건 (기대치: 0건)`);

  if (plan.keepCount !== 69) throw new Error(`KEEP 건수 불일치: ${plan.keepCount} !== 69`);
  if (plan.toDraftCount !== 134) throw new Error(`TO_DRAFT 건수 불일치: ${plan.toDraftCount} !== 134`);
  if (plan.manualReviewCount !== 0) throw new Error(`MANUAL_REVIEW 건수 불일치: ${plan.manualReviewCount} !== 0`);
  console.log("  ✅ 203건 전체 분류 (공개 69건 / 비공개 134건 / 수동검토 0건) 완벽 일치!");

  // [검증 2] 백업 생성 및 무결성 검증
  const backupPath = createAndVerifyBackup(articlesInDb);
  console.log(`\n[단계 3] 스냅샷 백업 생성 및 무결성 검증 통과: ${path.basename(backupPath)}`);

  // [검증 3] 트랜잭션 내에서 변경 실행
  const updateToDraftStmt = db.prepare("UPDATE articles SET status = 'DRAFT', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'PUBLISHED'");
  const updateCatStmt = db.prepare("UPDATE articles SET category = ?, status = 'PUBLISHED', updated_at = CURRENT_TIMESTAMP WHERE id = ?");

  let actualDraftUpdates = 0;
  let actualCatUpdates = 0;

  const runCleanupTx = db.transaction(() => {
    for (const item of plan.actions.statusToDraft) {
      const res = updateToDraftStmt.run(item.id);
      actualDraftUpdates += res.changes;
    }
    for (const item of plan.actions.categoryUpdate) {
      const res = updateCatStmt.run(item.to, item.id);
      actualCatUpdates += res.changes;
    }
  });
  runCleanupTx();

  console.log(`\n[단계 4] 트랜잭션 실행 결과 대조:`);
  console.log(`  - DRAFT 전환: 계획 ${plan.actions.statusToDraft.length}건 vs 실제 ${actualDraftUpdates}건`);
  console.log(`  - 카테고리 갱신: 계획 ${plan.actions.categoryUpdate.length}건 vs 실제 ${actualCatUpdates}건`);

  if (actualDraftUpdates !== 134 || actualCatUpdates !== plan.actions.categoryUpdate.length) {
    throw new Error(`트랜잭션 실행 수치 불일치: DRAFT ${actualDraftUpdates} !== 134`);
  }

  const postPublished = db.prepare("SELECT COUNT(*) as c FROM articles WHERE status = 'PUBLISHED'").get() as { c: number };
  const postDraft = db.prepare("SELECT COUNT(*) as c FROM articles WHERE status = 'DRAFT'").get() as { c: number };
  console.log(`  - 변경 후 최종 상태: PUBLISHED ${postPublished.c}건 (기대치: 69) / DRAFT ${postDraft.c}건 (기대치: 134)`);
  if (postPublished.c !== 69 || postDraft.c !== 134) {
    throw new Error(`최종 상태 수치 불일치: PUB ${postPublished.c} !== 69, DRAFT ${postDraft.c} !== 134`);
  }
  console.log("  ✅ 최종 상태 단언 통과 (공개 69건 / 비공개 134건)");

  // [검증 4] 중복 실행 시 불필요한 변경 0건 (멱등성)
  const articlesPostCleanup = db.prepare("SELECT id, title, slug, category, status, length(content) as len, updated_at FROM articles ORDER BY id ASC").all() as any[];
  const { plan: secondPlan } = buildCleanupPlan(articlesPostCleanup);
  console.log(`\n[단계 5] 멱등성 검증 (재실행 시 변경 0건):`);
  console.log(`  - statusToDraft: ${secondPlan.actions.statusToDraft.length}건 (0이어야 함)`);
  console.log(`  - categoryUpdate: ${secondPlan.actions.categoryUpdate.length}건 (0이어야 함)`);
  if (secondPlan.actions.statusToDraft.length !== 0 || secondPlan.actions.categoryUpdate.length !== 0) {
    throw new Error("❌ 멱등성 실패: 재실행 시 불필요한 변경 발생");
  }
  console.log("  ✅ 멱등성 100% 만족");

  // [검증 5] 백업 파일 기반 롤백 실행 및 203건 전수 일치 검증
  console.log(`\n[단계 6] 원상복구(롤백) 테스트 시작:`);
  const backupData = JSON.parse(fs.readFileSync(backupPath, "utf-8"));
  const restoreStmt = db.prepare("UPDATE articles SET status = ?, category = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?");

  let restoredRows = 0;
  const rollbackTx = db.transaction(() => {
    for (const item of backupData.articles) {
      const res = restoreStmt.run(item.status, item.category, item.id);
      restoredRows += res.changes;
    }
  });
  rollbackTx();

  const finalArticles = db.prepare("SELECT id, title, category, status FROM articles ORDER BY id ASC").all() as any[];
  let mismatchCount = 0;
  for (let i = 0; i < liveRows.length; i++) {
    const orig = liveRows[i];
    const curr = finalArticles.find((a) => a.id === orig.id);
    if (!curr || curr.status !== orig.currentStatus || curr.category !== orig.currentCategory) {
      mismatchCount++;
    }
  }
  if (mismatchCount !== 0) throw new Error(`롤백 후 불일치 기사 발견: ${mismatchCount}건`);
  console.log(`  ✅ 203건 전수 기사 원상 복구 100% 일치 확인`);

  // [검증 6] 트랜잭션 실패 시 전체 롤백 (실제 존재하는 첫 번째 기사 ID 사용)
  const firstId = liveRows[0].id;
  const originalFirstStatus = liveRows[0].currentStatus;
  console.log(`\n[단계 7] 트랜잭션 실패 시 전체 롤백 검증 (대상 ID: ${firstId}):`);
  let errorCaught = false;
  try {
    const failTx = db.transaction(() => {
      db.prepare("UPDATE articles SET status = 'DRAFT' WHERE id = ?").run(firstId);
      db.prepare("INVALID SQL SYNTAX THAT THROWS ERROR").run();
    });
    failTx();
  } catch (e) {
    errorCaught = true;
  }
  const checkFirst = db.prepare("SELECT status FROM articles WHERE id = ?").get(firstId) as any;
  if (!errorCaught || checkFirst.status !== originalFirstStatus) {
    throw new Error("트랜잭션 롤백 실패");
  }
  console.log("  ✅ 예외 발생 시 전체 롤백 및 원본 상태 불변 확인");

  // 정리
  db.close();
  fs.unlinkSync(testDbPath);
  fs.rmdirSync(testDbDir);
  fs.unlinkSync(backupPath);

  console.log("\n================================================================================");
  console.log("🎉 [E2E 최종 테스트 완료] 모든 요구사항 (공개 69 / 비공개 134 / 수동 0) 100% 검증 성공!");
  console.log("================================================================================");
}

runIsolationE2ETest().catch((err) => {
  console.error("Fatal E2E Error:", err);
  process.exit(1);
});
