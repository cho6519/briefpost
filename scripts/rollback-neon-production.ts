import fs from "fs";
import path from "path";
import { isNeonConfigured, getNeonPool } from "../src/lib/neonDb";

/**
 * ==============================================================================
 * [P0 Rollback] Neon PostgreSQL 운영 DB 원상복구(Rollback) 스크립트
 * ==============================================================================
 * 
 * [동작 방식]
 * 1. data/backups/ 디렉토리의 가장 최신(또는 지정된) 백업 스냅샷 JSON을 로드
 * 2. 백업 파일 내의 기사별 status 및 category를 읽어 원래 상태로 100% 복원
 * 3. 기본 모드는 DRY-RUN (시뮬레이션만 수행)
 * 4. 실제 복구 실행은 --execute 플래그 및 CONFIRM_P0_ROLLBACK=true 환경변수 필요
 * 5. 트랜잭션 기반으로 안전하게 수행
 * ==============================================================================
 */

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

interface BackupFileContent {
  metadata: {
    createdAt: string;
    totalArticles: number;
    publishedCount: number;
    draftCount: number;
  };
  articles: Array<{
    id: number;
    title: string;
    slug: string;
    category: string;
    status: string;
    updated_at: string;
  }>;
}

/**
 * 최신 백업 파일 찾기
 */
export function getLatestBackupPath(customFile?: string): string {
  const backupDir = path.join(process.cwd(), "data", "backups");
  if (!fs.existsSync(backupDir)) {
    throw new Error(`백업 디렉토리가 존재하지 않습니다: ${backupDir}`);
  }

  if (customFile) {
    const full = path.join(backupDir, customFile);
    if (!fs.existsSync(full)) {
      throw new Error(`지정된 백업 파일이 존재하지 않습니다: ${full}`);
    }
    return full;
  }

  const files = fs
    .readdirSync(backupDir)
    .filter((f) => f.startsWith("neon-articles-backup-") && f.endsWith(".json"))
    .sort()
    .reverse();

  if (files.length === 0) {
    throw new Error("사용 가능한 백업 파일이 없습니다.");
  }

  return path.join(backupDir, files[0]);
}

async function main() {
  loadEnvSafely();

  const isExecuteRequested = process.argv.includes("--execute");
  const isEnvConfirmed = process.env.CONFIRM_P0_ROLLBACK === "true";
  const isDryRun = !(isExecuteRequested && isEnvConfirmed);

  // --file 옵션 파싱
  const fileArgIdx = process.argv.indexOf("--file");
  const customFilename = fileArgIdx !== -1 ? process.argv[fileArgIdx + 1] : undefined;

  console.log("================================================================================");
  console.log("🔄 [BRIEFPOST P0 Rollback] Neon DB 콘텐츠 원상복구(롤백) 프로세스");
  console.log(`• 실행 모드: ${isDryRun ? "🔍 DRY-RUN (시뮬레이션)" : "⚠️ LIVE ROLLBACK (실제 DB 복원)"}`);
  console.log(`• 시작 일시: ${new Date().toISOString()}`);
  console.log("================================================================================");

  const backupPath = getLatestBackupPath(customFilename);
  console.log(`📦 백업 파일 로드: ${path.basename(backupPath)}`);

  const backupData: BackupFileContent = JSON.parse(fs.readFileSync(backupPath, "utf-8"));
  console.log(`• 백업 생성 일시: ${backupData.metadata.createdAt}`);
  console.log(`• 백업 기사 총수: ${backupData.metadata.totalArticles}건`);
  console.log(`  - 당시 PUBLISHED: ${backupData.metadata.publishedCount}건`);
  console.log(`  - 당시 DRAFT: ${backupData.metadata.draftCount}건`);

  if (!isNeonConfigured()) {
    console.error("\n❌ [연결 실패] DATABASE_URL 환경변수가 설정되지 않았습니다.");
    process.exit(1);
  }

  const pool = getNeonPool();
  if (!pool) {
    console.error("❌ Neon Pool 초기화 실패");
    process.exit(1);
  }

  const client = await pool.connect();

  try {
    // 현재 DB 상태 확인
    const currentRes = await client.query<{ id: number; status: string; category: string }>(
      "SELECT id, status, category FROM articles ORDER BY id ASC"
    );
    const currentMap = new Map(currentRes.rows.map((r) => [r.id, r]));

    // 복원할 변경 계획 계산
    const restorePlan: Array<{
      id: number;
      title: string;
      currentStatus: string;
      restoreStatus: string;
      currentCategory: string;
      restoreCategory: string;
    }> = [];

    for (const item of backupData.articles) {
      const cur = currentMap.get(item.id);
      if (cur) {
        if (cur.status !== item.status || cur.category !== item.category) {
          restorePlan.push({
            id: item.id,
            title: item.title,
            currentStatus: cur.status,
            restoreStatus: item.status,
            currentCategory: cur.category,
            restoreCategory: item.category,
          });
        }
      }
    }

    console.log(`\n📋 원상복구 대상 기사: 총 ${restorePlan.length}건`);
    if (restorePlan.length === 0) {
      console.log("✅ 현재 DB 상태가 이미 백업 시점과 동일합니다. 추가 조치 불필요.");
      return;
    }

    console.log("샘플 복원 목록 (처음 5건):");
    restorePlan.slice(0, 5).forEach((p) => {
      console.log(
        `  [ID ${p.id}] 상태: ${p.currentStatus} ➔ ${p.restoreStatus} | 카테고리: ${p.currentCategory} ➔ ${p.restoreCategory} | ${p.title.slice(0, 40)}`
      );
    });

    if (isDryRun) {
      console.log("\n================================================================================");
      console.log("🔒 [DRY-RUN 완료] 운영 DB에 아무런 변경이 가해지지 않았습니다.");
      console.log("• 실제 복구를 원하시면 다음을 실행하세요:");
      console.log("  CONFIRM_P0_ROLLBACK=true npx tsx scripts/rollback-neon-production.ts --execute");
      console.log("================================================================================");
      return;
    }

    // 실제 복구 실행
    console.log("\n⚠️ [LIVE ROLLBACK] 트랜잭션을 시작하고 원래 상태로 복원합니다...");
    await client.query("BEGIN");

    let restoredCount = 0;
    for (const item of restorePlan) {
      const uRes = await client.query(
        "UPDATE articles SET status = $1, category = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3",
        [item.restoreStatus, item.restoreCategory, item.id]
      );
      restoredCount += uRes.rowCount || 0;
    }

    if (restoredCount !== restorePlan.length) {
      await client.query("ROLLBACK");
      throw new Error(`복원 실행 건수 불일치: 계획 ${restorePlan.length}건 vs 실제 ${restoredCount}건`);
    }

    await client.query("COMMIT");
    console.log(`🎉 [롤백 완료] 총 ${restoredCount}건 기사가 백업 시점 상태로 안전하게 복원되었습니다!`);
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (_) {}
    console.error("❌ 롤백 실패:", err);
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

