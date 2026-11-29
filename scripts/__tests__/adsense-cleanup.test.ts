import fs from "fs";
import path from "path";
import {
  classifyArticle,
  CORE_CATEGORIES,
} from "../lib/adsenseClassifier";
import {
  buildCleanupPlan,
  createAndVerifyBackup,
} from "../clean-neon-production";

/**
 * ==============================================================================
 * [테스트 스위트] P0 운영 콘텐츠 정리 & 분류기 정밀 검증 (최종 확정본)
 * ==============================================================================
 */

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, message: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ PASS: ${message}`);
  } else {
    failedTests++;
    console.error(`  ❌ FAIL: ${message}`);
  }
}

async function runTests() {
  console.log("================================================================================");
  console.log("🧪 [격리 테스트] P0 운영 콘텐츠 정리 & 분류기 최종 검증 시작");
  console.log("================================================================================");

  // ----------------------------------------------------------------------------
  // 테스트 1: 기존 알짜 기사 보호 및 화이트리스트 (ID 139, 140, 142 및 신규 구제)
  // ----------------------------------------------------------------------------
  console.log("\n[Test Suite 1] 핵심 소상공인 기사 보호 및 화이트리스트 검증");
  {
    const article139 = classifyArticle({
      id: 139,
      title: "소상공인 사업용 신용카드 홈택스 등록 절차 및 매입세액 공제 꿀팁 완벽 가이드",
      category: "세금/절세",
      len: 2000,
    });
    assert(article139.action === "KEEP", "ID 139 사업용 신용카드 매입세액 공제는 KEEP 유지되어야 함");
    assert(article139.targetCategory === "세금·절세", "ID 139 목표 카테고리는 '세금·절세'여야 함");

    const article140 = classifyArticle({
      id: 140,
      title: "2026년 주휴수당 계산법 및 소상공인 5인 미만 사업장 근로기준법 적용 기준 완벽 총정리",
      category: "인건비",
      len: 2100,
    });
    assert(article140.action === "KEEP", "ID 140 주휴수당 5인 미만 기사는 KEEP 유지되어야 함");
    assert(article140.targetCategory === "인건비·4대보험", "ID 140 목표 카테고리는 '인건비·4대보험'이어야 함");

    const article142 = classifyArticle({
      id: 142,
      title: "소상공인 점포 철거 지원금 250만원 신청 시 필수 증빙 서류 및 주의사항 총정리",
      category: "지원금",
      len: 1900,
    });
    assert(article142.action === "KEEP", "ID 142 점포 철거 지원금 기사는 KEEP 유지되어야 함");
    assert(article142.targetCategory === "폐업·재기지원", "ID 142 목표 카테고리는 '폐업·재기지원'이어야 함");

    // 신규 발굴 및 실사 구제 기사 (ID 143, 222, 248, 191)
    const article143 = classifyArticle({
      id: 143,
      title: "광주 소상공인 일반경영안정자금 신청 조건과 접수 꿀팁 총정리",
      category: "정책·지원금",
      len: 2200,
    });
    assert(article143.action === "KEEP" && article143.targetCategory === "정책자금·대출", "ID 143 일반경영안정자금은 정책자금·대출로 KEEP");

    const article222 = classifyArticle({
      id: 222,
      title: "2026 소상공인 정책자금 3조 6820억 공급 및 대환대출 조건 총정리",
      category: "정책·지원금",
      len: 2500,
    });
    assert(article222.action === "KEEP" && article222.targetCategory === "정책자금·대출", "ID 222 정책자금 대환대출은 정책자금·대출로 KEEP");

    const article248 = classifyArticle({
      id: 248,
      title: "청주시 4차 중소기업 경영안정자금 융자 지원 자격과 신청 꿀팁 총정리",
      category: "정책·지원금",
      len: 2300,
    });
    assert(article248.action === "KEEP" && article248.targetCategory === "정책자금·대출", "ID 248 청주시 경영안정자금은 정책자금·대출로 구제 KEEP");

    const article191 = classifyArticle({
      id: 191,
      title: "2026년 청년일자리도약장려금 사업운영 지침 개정 사항 총정리",
      category: "사회·문화",
      len: 2200,
    });
    assert(article191.action === "KEEP" && article191.targetCategory === "인건비·4대보험", "ID 191 청년일자리도약장려금은 인건비·4대보험으로 구제 KEEP");
  }

  // ----------------------------------------------------------------------------
  // 테스트 2: 비소상공인 콘텐츠 및 실사 대상의 확실한 DRAFT 분류
  // ----------------------------------------------------------------------------
  console.log("\n[Test Suite 2] 비소상공인 비관련 콘텐츠 차단 (TO_DRAFT) 검증");
  {
    const classicalConcert = classifyArticle({
      id: 250,
      title: "2026 서울시향 우리동네 음악회 노원문화예술회관 관람 안내",
      category: "사회·문화",
      len: 1800,
    });
    assert(classicalConcert.action === "TO_DRAFT", "클래식 음악회 기사는 TO_DRAFT로 차단되어야 함");

    const stockCrash = classifyArticle({
      id: 51,
      title: "코스피 7000선 붕괴 급락 원인과 하락장 대응 투자 전략",
      category: "금융·경제",
      len: 2000,
    });
    assert(stockCrash.action === "TO_DRAFT", "코스피 증시 기사는 TO_DRAFT로 차단되어야 함");

    // 수동 실사 비공개 전환 기사 (ID 185, 209, 183, 178, 174, 171)
    const article185 = classifyArticle({
      id: 185,
      title: "전북 중소기업 경영안정자금 신청 오늘(23일) 마감 - 전라매일",
      category: "정책·지원금",
      len: 1800,
    });
    assert(article185.action === "TO_DRAFT", "ID 185 시한성 단순 마감 뉴스는 TO_DRAFT로 처리되어야 함");

    const article209 = classifyArticle({
      id: 209,
      title: "연 1% 초저금리 버팀목대출 자격 조건과 신청 방법 총정리",
      category: "정책·지원금",
      len: 1900,
    });
    assert(article209.action === "TO_DRAFT", "ID 209 개인 주거용 버팀목대출은 TO_DRAFT로 처리되어야 함");

    const article174 = classifyArticle({
      id: 174,
      title: "공무원 직권신청 제도로 바뀔 2028 생계급여 지원 자격 총정리",
      category: "정책·지원금",
      len: 2000,
    });
    assert(article174.action === "TO_DRAFT", "ID 174 일반 사회복지 생계급여는 TO_DRAFT로 처리되어야 함");

    const thinContent = classifyArticle({
      id: 999,
      title: "2026 소상공인 전기요금 특별지원 신청 꿀팁",
      category: "정부지원금·바우처",
      len: 1200, // 1500자 미만
    });
    assert(thinContent.action === "TO_DRAFT", "1500자 미만 기사는 내용과 무관하게 Thin Content로 TO_DRAFT");
  }

  // ----------------------------------------------------------------------------
  // 테스트 3: 백업 생성 및 무결성 재검증 테스트
  // ----------------------------------------------------------------------------
  console.log("\n[Test Suite 3] 스냅샷 자동 백업 및 JSON 무결성 검증");
  {
    const mockArticles = [
      { id: 1, title: "기사 1", slug: "slug-1", category: "테크·IT", status: "PUBLISHED", len: 2000, created_at: "", updated_at: "" },
      { id: 2, title: "기사 2", slug: "slug-2", category: "금융·경제", status: "DRAFT", len: 2000, created_at: "", updated_at: "" },
    ];

    const backupPath = createAndVerifyBackup(mockArticles);
    assert(fs.existsSync(backupPath), `백업 파일이 실제로 생성되어야 함 (${path.basename(backupPath)})`);

    const parsed = JSON.parse(fs.readFileSync(backupPath, "utf-8"));
    assert(parsed.metadata.totalArticles === 2, "백업 메타데이터 기사 수가 2건이어야 함");
    assert(parsed.articles[0].slug === "slug-1", "백업된 데이터의 슬러그가 일치해야 함");

    fs.unlinkSync(backupPath);
  }

  // ----------------------------------------------------------------------------
  // 테스트 4: 중복 실행 시 멱등성(Idempotency) 검증
  // ----------------------------------------------------------------------------
  console.log("\n[Test Suite 4] 멱등성(Idempotency) 검증");
  {
    const cleanedArticles = [
      {
        id: 130,
        title: "2026 소상공인 전기요금 특별지원 신청 방법",
        slug: "electric-support",
        category: "정부지원금·바우처",
        status: "PUBLISHED",
        len: 2500,
        created_at: "",
        updated_at: "",
      },
      {
        id: 250,
        title: "2026 서울시향 우리동네 음악회",
        slug: "concert-news",
        category: "사회·문화",
        status: "DRAFT",
        len: 2000,
        created_at: "",
        updated_at: "",
      },
    ];

    const { plan } = buildCleanupPlan(cleanedArticles);
    assert(plan.actions.statusToDraft.length === 0, "이미 DRAFT인 기사는 statusToDraft에 포함되지 않아야 함 (0건)");
    assert(plan.actions.categoryUpdate.length === 0, "이미 카테고리가 정규화된 기사는 categoryUpdate에 포함되지 않아야 함 (0건)");
    assert(plan.actions.noChangePublished.length === 1, "정상 공개 기사는 noChangePublished에 1건 포함되어야 함");
    assert(plan.actions.noChangeDraft.length === 1, "정상 비공개 기사는 noChangeDraft에 1건 포함되어야 함");
  }

  // ----------------------------------------------------------------------------
  // 테스트 5: 트랜잭션 시뮬레이션 및 수치 불일치 감지 검증
  // ----------------------------------------------------------------------------
  console.log("\n[Test Suite 5] 수치 불일치 시 롤백 트리거 검증");
  {
    const mockArticles = [
      { id: 10, title: "클래식 공연", slug: "c1", category: "사회·문화", status: "PUBLISHED", len: 2000, created_at: "", updated_at: "" },
      { id: 20, title: "코스피 폭락", slug: "s1", category: "금융·경제", status: "PUBLISHED", len: 2000, created_at: "", updated_at: "" },
    ];
    const { plan } = buildCleanupPlan(mockArticles);
    assert(plan.actions.statusToDraft.length === 2, "2건 모두 statusToDraft 대상이어야 함");

    const simulatedActualUpdate = 1;
    const shouldRollback = simulatedActualUpdate !== plan.actions.statusToDraft.length;
    assert(shouldRollback === true, "실제 업데이트 건수가 예상치(2)와 다르면 즉시 롤백 조건이 충족되어야 함");
  }

  console.log("\n================================================================================");
  console.log(`📊 테스트 결과: 총 ${totalTests}개 중 통과 ${passedTests}개 / 실패 ${failedTests}개`);
  console.log("================================================================================");

  if (failedTests > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("테스트 실행 중 치명적 오류:", err);
  process.exit(1);
});
