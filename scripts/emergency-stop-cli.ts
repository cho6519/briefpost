import fs from "fs";
import path from "path";
import { isNeonConfigured } from "../src/lib/neonDb";
import {
  getEmergencyStopStatusAsync,
  setPublishingPausedAsync,
} from "../src/lib/emergencyStop";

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

async function main() {
  loadEnvSafely();

  const command = process.argv[2] || "status";

  console.log("================================================================================");
  console.log("🚨 [BRIEFPOST] 전역 기사 자동 발행 긴급 제어 CLI (Emergency Stop)");
  console.log(`• 명령: ${command.toUpperCase()}`);
  console.log(`• 실행 환경: ${isNeonConfigured() ? "Neon PostgreSQL + SQLite 듀얼" : "SQLite 로컬 전용"}`);
  console.log(`• 일시: ${new Date().toISOString()}`);
  console.log("================================================================================");

  if (command === "status") {
    const status = await getEmergencyStopStatusAsync();
    console.log("\n[현재 발행 상태]");
    console.log(`• 발행 차단 여부 (isPaused): ${status.isPaused ? "🚨 PAUSED (중지됨)" : "✅ RUNNING (정상 발행 허용)"}`);
    console.log(`• 사유: ${status.reason}`);
    console.log(`• 변경 일시: ${status.updatedAt}`);
    console.log(`• 변경자: ${status.updatedBy}`);
    return;
  }

  if (command === "pause") {
    const reason = process.argv[3] || "P0 운영 DB 콘텐츠 정리 작업을 위한 안전 일시 중지";
    const res = await setPublishingPausedAsync(true, reason, "p0-admin");
    if (res.success) {
      console.log("\n🚨 [완료] 전역 기사 자동 발행이 성공적으로 중지되었습니다!");
      console.log(`• 사유: ${res.status.reason}`);
      console.log("• 이제 P0 정리 스크립트를 충돌 없이 안전하게 실행할 수 있습니다.");
    } else {
      console.error("\n❌ [오류] 발행 중지 설정 실패:", res.error);
      process.exit(1);
    }
    return;
  }

  if (command === "resume") {
    const reason = process.argv[3] || "관리자 승인에 의한 정상 발행 재개";
    const res = await setPublishingPausedAsync(false, reason, "p0-admin");
    if (res.success) {
      console.log("\n✅ [완료] 전역 기사 자동 발행이 정상 재개되었습니다.");
      console.log(`• 사유: ${res.status.reason}`);
    } else {
      console.error("\n❌ [오류] 발행 재개 설정 실패:", res.error);
      process.exit(1);
    }
    return;
  }

  console.log(`\n알 수 없는 명령: ${command}`);
  console.log("사용법:");
  console.log("  npx tsx scripts/emergency-stop-cli.ts status       (상태 확인)");
  console.log("  npx tsx scripts/emergency-stop-cli.ts pause        (자동 발행 중지)");
  console.log("  npx tsx scripts/emergency-stop-cli.ts resume       (자동 발행 재개)");
}

main().catch((err) => {
  console.error("CLI 에러:", err);
  process.exit(1);
});

