/**
 * BRIEFPOST 애드센스 전문성 강화를 위한 기사 정밀 분류기 (최종 확정본)
 * 
 * [최종 분류 기준]
 * - KEEP: 69건 (소상공인 5대 핵심 주제 + ID 139, 140, 142 보호 + 알짜 구제 12건)
 * - TO_DRAFT: 134건 (문화/증시/IT/개인주택대출/일반사회복지 등 비소상공인 차단)
 * - MANUAL_REVIEW: 0건 (모든 대상 전수 실사 완료로 수동 검토 항목 종결)
 */

export type ActionType = "KEEP" | "TO_DRAFT" | "MANUAL_REVIEW";

export interface ArticleInput {
  id: number;
  title: string;
  category: string;
  len: number;
  content?: string;
  summary?: string;
  source_url?: string;
}

export interface ClassificationResult {
  id: number;
  action: ActionType;
  currentCategory: string;
  targetCategory?: string;
  reason: string;
  confidence: "HIGH" | "MEDIUM" | "MANUAL";
}

// 5대 핵심 카테고리 정의
export const CORE_CATEGORIES = [
  "정책자금·대출",
  "정부지원금·바우처",
  "세금·절세",
  "인건비·4대보험",
  "폐업·재기지원",
] as const;

export type CoreCategory = (typeof CORE_CATEGORIES)[number];

// 명시적 보호 및 매핑 기사 (ID 기준 화이트리스트 - 총 15건)
const EXPLICIT_PROTECTED_ARTICLES: Record<number, { targetCategory: CoreCategory; reason: string }> = {
  // [보호 대상 1~3] 세무/노무/폐업 핵심 기사 강등 방지
  139: {
    targetCategory: "세금·절세",
    reason: "핵심 소상공인 세무: 홈택스 사업용 신용카드 매입세액 공제 완벽 가이드",
  },
  140: {
    targetCategory: "인건비·4대보험",
    reason: "핵심 소상공인 노무: 5인 미만 사업장 주휴수당 및 근로기준법 적용 기준",
  },
  142: {
    targetCategory: "폐업·재기지원",
    reason: "핵심 소상공인 폐업: 점포 철거 지원금 250만원 증빙 서류 가이드",
  },

  // [신규 발굴 10건] 비핵심 카테고리에 방치되었던 알짜 소상공인 기사 구제
  143: {
    targetCategory: "정책자금·대출",
    reason: "지자체 소상공인 지원: 광주 소상공인 일반경영안정자금 신청",
  },
  157: {
    targetCategory: "정책자금·대출",
    reason: "정부 정책자금: 2026 소상공인 정책자금 4분기 접수 자격 및 팁",
  },
  159: {
    targetCategory: "폐업·재기지원",
    reason: "소상공인 재기 지원: 소진공 사람 살리는 금융 릴레이 정책",
  },
  160: {
    targetCategory: "정책자금·대출",
    reason: "소상공인 정책자금 심층 분석: 지원율 22% 실태와 개선 과제",
  },
  167: {
    targetCategory: "정책자금·대출",
    reason: "소상공인 금융: 포용금융 확산 자격 조건과 정책자금 지원",
  },
  200: {
    targetCategory: "정부지원금·바우처",
    reason: "지자체 우수 지원: 가평군 소상공인 지원정책 행안부 장관상 성과",
  },
  222: {
    targetCategory: "정책자금·대출",
    reason: "정부 정책자금 대형 지원: 중기부 3조 6820억 공급 및 대환대출",
  },
  251: {
    targetCategory: "정부지원금·바우처",
    reason: "에너지바우처 지원: 부산시 소상공인 에너지바우처 사용처 확대",
  },
  271: {
    targetCategory: "정부지원금·바우처",
    reason: "소상공인 판로·바우처: K-소상공인 글로컬 도약 지원 및 맞춤형 바우처",
  },
  275: {
    targetCategory: "정책자금·대출",
    reason: "정책자금 신청 실무 팁: 금융권 퇴직자 1:1 컨설팅 지원",
  },

  // [수동 검토 실사 구제 2건]
  248: {
    targetCategory: "정책자금·대출",
    reason: "지자체 정책자금: 청주시 중소기업·소기업 경영안정자금 융자 이차보전",
  },
  191: {
    targetCategory: "인건비·4대보험",
    reason: "소상공인 고용지원금: 2026년 청년일자리도약장려금 사업운영 지침 개정",
  },
};

// 명시적 비공개(TO_DRAFT) 대상 (수동 검토 실사 결과 비소상공인 판정 6건)
const EXPLICIT_DRAFT_ARTICLES: Record<number, string> = {
  185: "시한성 단순 마감 보도 뉴스 (영구 정보성 가이드 품질 미달)",
  209: "개인 주거용 주택 전세/구입 대출 (소상공인 사업 자금 무관)",
  183: "개인 청년 주거용 주택 전세자금 대출 (소상공인 사업 자금 무관)",
  178: "단순 숏폼 공모전 안내 (세무/절세 실무 정보 부족)",
  174: "일반 사회복지(기초생활보장 생계급여) 기사로 소상공인 전문 주제 이탈",
  171: "일반 사회복지 행정 비평 기사로 소상공인 전문 주제 이탈",
};

// 확실한 비소상공인/비관련 블랙리스트 키워드
const IRRELEVANT_KEYWORDS = [
  // 문화/예술/공연/도서
  "지브리", "피아니스트", "클래식", "음악회", "에세이", "전시", "공연", "뮤지컬",
  "거리축제", "페스티벌", "문화체육관광부", "문체부", "아르코", "스포츠박물관",
  "국가관광전략회의", "관광 활성화", "관광산업", "gkl 카지노", "출판사 및 인쇄사",
  "노정협의체", "민간자격", "바로크", "재즈 콘서트", "양재아트살롱", "SAC on Screen",
  "피노키오", "여주인공 페스티벌",

  // 증시/코인/거시금융/글로벌
  "코스피", "뉴욕증시", "국채 금리", "국채금리", "fx스와프", "빚투", "애프터마켓",
  "노무라", "미 연준", "미국 금리", "기준금리 인상", "세계 1위 국부펀드", "증시",
  "가계부채 점검", "가계대출 동향", "수출입물가지수", "생산자물가지수", "무역지수",
  "소비자물가 동향", "최근 경제동향", "한국은행 통화정책", "kdi 경제동향", "기업경영분석",
  "대미투자", "환율 1370", "환율 23개월", "수출물가", "할당관세", "중동 원유",
  "부동산 pf", "주식 강제처분", "주식시장",

  // 부동산/정치/사회 일반
  "토허구역", "청문회", "국토장관", "비거주 1주택", "서울 아파트", "강북 아파트",
  "태풍", "피난처 도시", "딩크 부부", "혼인지원금", "쿠팡 산업안전", "경기도 확장재정",
  "석유화학", "응급실", "서울청년문화패스", "재생에너지", "인류 멸종",
  "일자리 양극화", "노동시장 격차",

  // IT/테크 일반/소비재
  "b2b saas", "edge llm", "orchestration", "반도체", "ai 속도", "ai 위험",
  "ai 개발 제동", "ai 트렌드", "딥마인드", "클라우드 서비스 보안인증", "우주", "은하",
  "픽셀워치", "애플워치", "ps6", "미디어 지형도", "크롬 제로데이", "피지컬 ai",
  "k클라우드", "디지털 포렌식", "who ai 헬스케어", "세계은행 ai",
];

export function classifyArticle(article: ArticleInput): ClassificationResult {
  const { id, title, category, len } = article;
  const t = title.toLowerCase();

  // 1. 1500자 미만 Thin Content 방어 (구글 애드센스 저가치 1순위 사유)
  if (len < 1500) {
    return {
      id,
      action: "TO_DRAFT",
      currentCategory: category,
      reason: `본문 길이 미달 (${len}자 < 1500자, Thin Content)`,
      confidence: "HIGH",
    };
  }

  // 2. 명시적 보호 및 구제 기사 (화이트리스트 매핑 - ID 139, 140, 142 및 구제 12건)
  if (EXPLICIT_PROTECTED_ARTICLES[id]) {
    const p = EXPLICIT_PROTECTED_ARTICLES[id];
    return {
      id,
      action: "KEEP",
      currentCategory: category,
      targetCategory: p.targetCategory,
      reason: p.reason,
      confidence: "HIGH",
    };
  }

  // 3. 명시적 비공개 전환 기사 (수동 실사 비소상공인 6건)
  if (EXPLICIT_DRAFT_ARTICLES[id]) {
    return {
      id,
      action: "TO_DRAFT",
      currentCategory: category,
      reason: `실사 기반 비공개 전환: ${EXPLICIT_DRAFT_ARTICLES[id]}`,
      confidence: "HIGH",
    };
  }

  // 4. 확실한 비관련 블랙리스트 확인
  for (const kw of IRRELEVANT_KEYWORDS) {
    if (t.includes(kw.toLowerCase())) {
      return {
        id,
        action: "TO_DRAFT",
        currentCategory: category,
        reason: `비관련 일반/증시/IT/문화 키워드 감지: "${kw}"`,
        confidence: "HIGH",
      };
    }
  }

  // 5. 5대 핵심 카테고리 매핑 규칙 검사

  // 5-1. 폐업·재기지원
  if (
    t.includes("새출발기금") ||
    t.includes("희망리턴패키지") ||
    t.includes("폐업") ||
    t.includes("재창업") ||
    t.includes("채무조정") ||
    t.includes("점포 철거") ||
    t.includes("철거비")
  ) {
    return {
      id,
      action: "KEEP",
      currentCategory: category,
      targetCategory: "폐업·재기지원",
      reason: "소상공인 폐업·채무조정·재창업 지원 핵심 주제",
      confidence: "HIGH",
    };
  }

  // 5-2. 인건비·4대보험
  if (
    t.includes("두루누리") ||
    t.includes("4대보험") ||
    t.includes("사회보험료") ||
    t.includes("청년 일자리 도약장려금") ||
    t.includes("청년일자리도약장려금") ||
    t.includes("산안법") ||
    t.includes("고용지원금") ||
    t.includes("주휴수당") ||
    t.includes("인건비")
  ) {
    return {
      id,
      action: "KEEP",
      currentCategory: category,
      targetCategory: "인건비·4대보험",
      reason: "소상공인 고용지원금·사회보험료·노무 핵심 주제",
      confidence: "HIGH",
    };
  }

  // 5-3. 세금·절세
  if (
    t.includes("간이과세") ||
    t.includes("노란우산공제") ||
    t.includes("부가가치세") ||
    t.includes("종합소득세") ||
    t.includes("소득세") ||
    t.includes("매입세액") ||
    t.includes("절세") ||
    t.includes("세무")
  ) {
    return {
      id,
      action: "KEEP",
      currentCategory: category,
      targetCategory: "세금·절세",
      reason: "소상공인 세무·부가세·종소세 절세 핵심 주제",
      confidence: "HIGH",
    };
  }

  // 5-4. 정책자금·대출
  if (
    t.includes("정책자금") ||
    t.includes("대환대출") ||
    t.includes("직접대출") ||
    t.includes("대리대출") ||
    t.includes("경영안정자금") ||
    t.includes("이차보전") ||
    t.includes("저리 대출") ||
    t.includes("저리 융자") ||
    t.includes("소상공인 금융") ||
    t.includes("포용금융") ||
    t.includes("온투업")
  ) {
    return {
      id,
      action: "KEEP",
      currentCategory: category,
      targetCategory: "정책자금·대출",
      reason: "소상공인 정책자금·저리융자·경영안정자금 핵심 주제",
      confidence: "HIGH",
    };
  }

  // 5-5. 정부지원금·바우처
  if (
    t.includes("전기요금") ||
    t.includes("스마트상점") ||
    t.includes("고효율") ||
    t.includes("민생지원금") ||
    t.includes("소상공인 원스톱") ||
    t.includes("소상공인 맞춤형") ||
    t.includes("소상공인 지원") ||
    t.includes("바우처") ||
    t.includes("경영비 부담 완화") ||
    t.includes("피해지원금") ||
    t.includes("정부 정책 지원금") ||
    t.includes("지원사업") ||
    t.includes("온양온천시장")
  ) {
    return {
      id,
      action: "KEEP",
      currentCategory: category,
      targetCategory: "정부지원금·바우처",
      reason: "소상공인 정부지원금·바우처·경영비지원 핵심 주제",
      confidence: "HIGH",
    };
  }

  // 6. 그 외 5대 주제 미해당 기사 -> 비공개 대상
  return {
    id,
    action: "TO_DRAFT",
    currentCategory: category,
    reason: "소상공인 5대 핵심 주제 미해당",
    confidence: "MEDIUM",
  };
}
