/**
 * ==============================================================================
 * [기사 포맷 품질 및 텍스트 정제 게이트 (Formatting & Sanitization Gate)]
 * 
 * ⚠️ [보안 및 품질 주의사항 - STEP 4.3]
 * 본 모듈은 텍스트 정제(Sanitization), 마크다운 구조 보정, 3줄 요약 포맷팅,
 * 제목-키워드 일치성 단순 검사를 수행하는 [서식·정제기]입니다.
 * 
 * ❌ 공식 출처 대조(Official Source Verification) 및
 * ❌ 개별 주장 사실 검증(Claim-Level Fact Checking)이 아닙니다!
 * 단순 제목 길이, 마크다운 정제, 3줄 요약 검사를 사실 검증으로 간주할 수 없습니다.
 * ==============================================================================
 */

export interface ArticleValidationInput {
  title: string;
  slug: string;
  summary: string;
  content: string;
  category: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  thumbnailUrl?: string | null;
  sourceUrl?: string | null;
}

export interface ValidationResult {
  isValid: boolean;
  sanitized: ArticleValidationInput;
  warnings: string[];
  repairedIssues: string[];
  rejectionReason?: string;
  /** 본 검증은 서식 정제일 뿐 사실 검증이 아니므로 항상 false */
  isFactChecked: false;
  validationType: "FORMAT_AND_SANITIZATION_ONLY";
}

/**
 * 모든 HTML 태그, URL, 엔티티, 마크다운 링크 잔여물을 완벽 제거하는 텍스트 정제기
 */
export function sanitizePlainText(input: string): string {
  if (!input) return "";
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ") // 온전한 HTML 태그 제거
    .replace(/<\/?[a-z][a-z0-9]*\b[^>]*$/gi, " ") // 뒤쪽에 잘린 불완전 태그 제거 (예: <a href="...)
    .replace(/<a\b[^>]*(\"|\')?[^>]*>/gi, " ")
    .replace(/https?:\/\/[^\s\)\"\'\<\>]+/gi, " ") // 잔류 URL 제거
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&middot;/gi, "·")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1") // 마크다운 링크를 텍스트로 치환
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 더미/플레이스홀더 문장 감지 패턴
 */
const DUMMY_PHRASES = [
  /기존의 기술적 한계와 정책적 규제를 극복/,
  /향후 산업 전반에 미칠 파급 효과와 구체적인 도입 일정/,
  /기존의 제도적 한계와 정책적 규제를 극복/,
  /향후 세부 지원 요건과 추진 일정에 대한 공식 발표/,
  /<a\b/i,
  /href=/i,
];

/**
 * 언론사명, 포털 도메인(v.daum.net 등), 대괄호 출처 태그를 완벽하게 제거하는 정제기
 */
export function stripMediaAndPortalTags(text: string): string {
  if (!text) return "";
  return text
    // 1. 대괄호 안의 언론사 및 도메인 태그 제거 (예: [연합뉴스], [v.daum.net], [한겨레], [아시아경제])
    .replace(/\[\s*(?:v\.daum\.net|연합뉴스(?:TV)?|연합인포맥스|이데일리(?:TV)?|더게임스|YTN|조선일보|중앙일보|동아일보|경향신문|한겨레|매일경제|한국경제|스포츠조선|아시아경제|전자신문|머니투데이|뉴시스|newsis(?:\.com)?|[a-zA-Z0-9.-]+\.(?:com|net|kr|co\.kr)|[가-힣]{2,6}(?:일보|신문|뉴스|경제|방송|미디어|TV))\s*\]/gi, "")
    // 2. 텍스트 중간/끝에 단독 노출되는 일반 언론사/포털 도메인(예: bplusnews.com, eanews.kr, gukjenews.com 등) 전면 제거 (공식 정부/공공기관 제외)
    .replace(/\b[a-zA-Z0-9.-]+\.(?:com|co\.kr|net|org|kr|asia|news|tv|cc)\b/gi, (match) => {
      if (/go\.kr|gov\.kr|semas\.or\.kr|bizinfo\.go\.kr|bok\.or\.kr|kostat\.go\.kr|nts\.go\.kr/i.test(match)) {
        return match; // 공공기관 공식 사이트 안내는 보존
      }
      return "";
    })
    // 3. 기사 끝자락의 ' - 언론사명' 또는 ' 언론사명:' 제거
    .replace(/[^\S\r\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * 마크다운 테이블(비교표) 구조 자동 복원 및 정규화
 * 1. 한 줄로 뭉개진 테이블 행 분리 (| ... | | :--- | -> 개행 삽입)
 * 2. 테이블 헤더 열 개수와 구분선(| :--- |) 열 개수 불일치 자동 동기화 (GFM 파서 파괴 방지)
 * 3. 테이블 시작 전 빈 줄(\n\n) 보장 및 직전 표 제목(예: 주요 ... 비교)을 H3(###)로 정상화
 * 4. 테이블 종료 후 빈 줄(\n\n) 보장
 * 5. 테이블 데이터 행의 부족한 열 자동 패딩
 */
export function repairMarkdownTables(content: string): string {
  if (!content || !content.includes("|")) return content;

  // 1. 테이블 행들이 줄바꿈 없이 한 줄로 이어진 경우 분리 (| | :--- | 또는 | | 데이터 |)
  let text = content.replace(/\|\s*\|\s*(?=[가-힣a-zA-Z0-9\:\-\s\*\#]+\|)/g, "|\n|");

  // 2. 혹시 헤더와 구분선 사이에 빈 줄이 끼어있는 경우 제거
  text = text.replace(/(\|.+?\|\n)\s*\n+(\|\s*:?-+:?\s*\|)/g, "$1$2");

  const lines = text.split("\n");
  const resultLines: string[] = [];

  let inTable = false;
  let headerColCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 파이프로 시작하고 파이프로 끝나는 테이블 행 후보
    const isTableLine = trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length >= 3;

    if (isTableLine) {
      if (!inTable) {
        // [테이블 시작]
        inTable = true;

        // 테이블 시작 직전 행 처리: 빈 줄 확보 및 직전 표 제목 H3 승격
        if (resultLines.length > 0) {
          const lastIdx = resultLines.length - 1;
          const prevLine = resultLines[lastIdx].trim();

          if (prevLine !== "") {
            // 직전 줄이 표 제목(예: "주요 금융 지원 비교", "비교표") 형태인 경우 H3로 승격
            if (
              !prevLine.startsWith("#") &&
              (prevLine.includes("비교") || prevLine.includes("표") || prevLine.includes("현황") || prevLine.includes("조건") || prevLine.includes("기준")) &&
              prevLine.length <= 40
            ) {
              resultLines[lastIdx] = `### ${prevLine}\n`;
            } else {
              resultLines.push("");
            }
          }
        }

        // 헤더 행의 열 개수 측정
        const cols = trimmed.split("|").slice(1, -1);
        headerColCount = cols.length;
        resultLines.push(trimmed);
        continue;
      }

      // [테이블 내부]
      // 구분선 행 판별 (예: | :--- | :--- | 또는 | --- | --- |)
      const isDelimiterRow = /^\|(\s*:?-{2,}:?\s*\|)+$/.test(trimmed);
      if (isDelimiterRow) {
        const delimiterCols = trimmed.split("|").slice(1, -1);
        if (delimiterCols.length !== headerColCount && headerColCount > 0) {
          // 구분선 열 개수가 헤더 열 개수와 다르면 헤더에 맞춰 재생성
          const fixedDelimiter = "| " + Array(headerColCount).fill(":---").join(" | ") + " |";
          resultLines.push(fixedDelimiter);
          continue;
        }
      } else if (headerColCount > 0) {
        // 일반 데이터 행의 열 개수 확인
        const dataCols = trimmed.split("|").slice(1, -1);
        if (dataCols.length < headerColCount) {
          // 열이 부족한 경우 빈 셀 추가
          const padding = " |".repeat(headerColCount - dataCols.length);
          resultLines.push(trimmed.slice(0, -1) + padding + "|");
          continue;
        }
      }

      resultLines.push(trimmed);
    } else {
      if (inTable) {
        // [테이블 종료 직후]
        inTable = false;
        headerColCount = 0;
        if (trimmed !== "") {
          resultLines.push("");
        }
      }
      resultLines.push(line);
    }
  }

  return resultLines.join("\n");
}

/**
 * 긴 텍스트 덩어리(벽돌글)를 2~3문장 단위로 쪼개어 가독성과 호흡을 확보
 */
export function breakLongParagraphs(text: string): string {
  if (!text) return "";
  const paragraphs = text.split(/\n{2,}/);
  const formatted = paragraphs.map((p) => {
    const trimmed = p.trim();
    // 마크다운 헤딩(#), 테이블(|), 리스트(-, *, 숫자.), 태그(<)는 건드리지 않음
    if (
      trimmed.startsWith("#") ||
      trimmed.startsWith("|") ||
      trimmed.startsWith("-") ||
      trimmed.startsWith("*") ||
      /^[0-9]+\.\s+/.test(trimmed) ||
      trimmed.startsWith("<") ||
      trimmed.length <= 150
    ) {
      return p;
    }

    // 150자 초과하고 마침표가 3개 이상 있는 긴 설명 문단은 2~3문장 단위로 분할
    const sentences = trimmed.split(/(?<=[.!?])\s+(?=[가-힣A-Z"'‘“])/);
    if (sentences.length >= 3) {
      const chunks: string[] = [];
      let current: string[] = [];
      for (const s of sentences) {
        current.push(s);
        if (current.length >= 2) {
          chunks.push(current.join(" "));
          current = [];
        }
      }
      if (current.length > 0) {
        if (chunks.length > 0 && current.length === 1) {
          chunks[chunks.length - 1] += " " + current[0];
        } else {
          chunks.push(current.join(" "));
        }
      }
      return chunks.join("\n\n");
    }

    return p;
  });

  return formatted.join("\n\n");
}

/**
 * 기사 본문 마크다운의 줄바꿈 구조 및 가독성을 복원하고 정규화
 * - ## 소제목 뒤의 줄바꿈(\n\n)을 보장하여 본문 전체가 헤딩으로 오인 렌더링되는 버그 원천 방지
 * - 불릿 리스트(-, *) 및 숫자 리스트(1.) 앞 줄바꿈 복원
 * - 서두 템플릿 찌꺼기 문장 정제
 * - 긴 벽돌글 2~3문장 단위 자동 문단 분할
 */
export function normalizeArticleContent(raw: string): string {
  if (!raw) return "";
  let text = raw;

  // 1. 대괄호 언론사 태그 등 찌꺼기 정제
  text = stripMediaAndPortalTags(text);

  // 2. 단독 빈 헤딩 정리 및 중복 해시 기호 정리
  text = text.replace(/^\s*#{1,6}\s*$/gm, "");
  text = text.replace(/#{2,}\s*#{2,}\s*/g, "### ");
  text = text.replace(/\n##\s*\n+(?=##)/g, "\n\n");
  text = text.replace(/\n##\s*(\n|$)/g, "\n\n");

  // 3. 소제목과 본문 설명 문장이 한 줄로 뭉개진 경우만 안전하게 분리 (이미 #로 시작하는 줄은 절대 쪼개지 않음)
  text = text.replace(
    /(?:^|\n)(?<!#)([0-9]+\.\s+[가-힣a-zA-Z0-9\s]{2,25}?(?:개선|가능성|의미|특징|요건|기준|절차|배경|전망|효과|대책|현황|동향|분석|방향|역할|전환|원인|구조|방법|혜택|지원|확대|축소|설계|이유|쟁점))\s+([가-힣][^\n]+?(?:다\.|습니다\.|됩니다\.|있습니다\.|합니다\.)[^\n]*)/g,
    "\n\n## $1\n\n$2"
  );

  text = text.replace(/^##\s*\n+([0-9]+\.[^\n]+)/gm, "## $1");
  text = text.replace(/^###\s*\n+([^\n]+)/gm, "### $1");

  // 4. 줄 끝의 불필요한 단독 # 및 말미 --- 정제
  text = text.replace(/\s+#(?=\n|$)/g, "");
  text = text.replace(/([^\n])\s*---\s*(?=\n|$)/g, "$1\n\n---\n\n");
  text = text.replace(/\n+---\s*\n+/g, "\n\n---\n\n");

  // 4-1. 대제목 바로 아래 줄에 대제목 말미 찌꺼기 텍스트(예: '및 수치 비교', '및 향후 일정')가 단락으로 중복 노출되는 현상 방지
  const rawLines = text.split("\n");
  const cleanedLines: string[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();

    if (trimmed && !trimmed.startsWith("#")) {
      let prevH2: string | null = null;
      for (let j = cleanedLines.length - 1; j >= 0; j--) {
        const pTrim = cleanedLines[j].trim();
        if (pTrim === "") continue;
        if (pTrim.startsWith("## ")) {
          prevH2 = pTrim;
        }
        break;
      }

      if (prevH2) {
        const headingText = prevH2.replace(/^##\s+[0-9]+\.\s*/, "").trim();
        if (headingText.includes(trimmed) && trimmed.length >= 3) {
          continue; // 중복 찌꺼기 단락 스킵
        }
        if (/^및\s+[가-힣\s]{2,15}$/.test(trimmed) && headingText.includes("및")) {
          continue;
        }
      }
    }
    cleanedLines.push(line);
  }
  text = cleanedLines.join("\n");

  // 5. 서두 템플릿 찌꺼기 문장 정제
  text = text.replace(/^[^\n]*?(?:관련\s+최신\s+주요\s+발표와\s+시장\s+동향이|이번\s+사안과\s+관련한\s+핵심\s+쟁점과)[^\n]*\n+/g, "");
  text = text.replace(/^[^\n]*:\s*핵심\s*쟁점과\s*향후\s*전망[^\n]*\n+/g, "");

  // 6. 인라인 불릿 및 숫자 리스트 앞에 줄바꿈: ' - [ ]', ' - **', ' * ', ' - ', ' 1. '
  text = text.replace(/([^\n])\s+-\s+\[\s*\]/g, "$1\n\n- [ ]");
  text = text.replace(/([^\n])\s+-\s+\*\*/g, "$1\n\n- **");
  text = text.replace(/([^\n])\s+[-*•]\s+/g, "$1\n\n- ");
  text = text.replace(/([^\n])\s+([0-9]+\.\s+\*\*)/g, "$1\n\n$2");
  text = text.replace(/([^\n])\s+([0-9]+\.\s+[가-힣a-zA-Z])/g, "$1\n\n$2");

  // 7. 알려진 정형 소제목 뒤에 줄바꿈 복원
  const knownHeaders = [
    "시장 핵심 동향 및 주요 배경",
    "거시 경제 지표 및 시장 파급 효과",
    "향후 시장 전망 및 투자자 유의점",
    "핵심 기술 및 제품 출시 배경",
    "신제품 및 핵심 기술 주요 특징",
    "주요 기술 동향 및 시장 반응",
    "시장 동향 및 핵심 배경",
    "주요 이슈 및 배경 요약",
    "누가 받을 수 있나\\? \\(지원 대상 및 자격 요건\\)",
    "누가 받을 수 있나\\?",
    "지원 대상 및 선정 기준",
    "신청 방법 및 지원 절차",
    "청정 제주 바이오 생태계, 첨단 AI 기술과 결합",
    "실제 해킹 공격에 노출된 구글 크롬의 고위험 취약점",
    "손가락 끝에서 일어난 디지털 서사의 대변혁",
    "글로벌 메모리 공급망 위기와 차세대 콘솔 가격 파동",
    "스마트워치 자가 수리의 새로운 이정표",
    "차세대 HBM4의 기술적 전환점",
    "제24호 태풍 '크로반' 경로 및 영향권 상황",
    "23개월 만에 최저치… 두 달 사이 250원 급락",
    "핵심 기술 변화: 다중 에이전트 협업 시스템",
    "향후 시장 전망 및 시사점",
    "데이터 중심의 바이오 R&D 및 공정 혁신",
    "내 크롬 브라우저, 지금 즉시 안전하게 업데이트하는 방법",
    "빠른 전개와 즉각적 몰입의 시대",
    "부품 단가 상승과 출시 일정 연기 가능성",
    "1\\. 강력 접착제 탈피와 접근성 개선",
    "1\\. 취업 및 일자리 역량 강화",
    "향후 업데이트 일정 및 로드맵",
    "해안가 및 강풍 대비 안전 대책",
    "시장의 기대와 우려: '물가 안정' vs '원화 강세 과속'",
    "사회적 반응 및 각계 목소리",
    "향후 전망 및 투자자 유의점",
    "사용자 경험 및 산업 전반의 파급 효과",
    "1\\. 핵심 개요 및 주요 쟁점",
    "1\\. 핵심 개요 및 배경",
    "1\\. 주요 동향 및 배경",
    "2\\. 지원 대상 및 자격 요건",
    "2\\. 주요 쟁점 및 파장",
    "2\\. 기술·시장적 파급 효과",
    "3\\. 세부 혜택 및 수치 비교",
    "3\\. 각계 반응 및 주요 쟁점 비교",
    "3\\. 핵심 지표 및 스펙 비교",
    "4\\. 신청 방법 및 향후 일정",
    "4\\. 향후 전망 및 관전 포인트",
    "4\\. 향후 전망 및 시사점",
    "핵심 자격 요건 및 적격성 심사 기준",
    "주요 지원 항목별 수치 및 이전 대비 비교",
    "공식 신청 절차 및 구비 서류",
    "독자 유의사항 및 마감 전 체크포인트",
    "실수요자 자격 요건 및 규제 적용 기준",
    "주요 세목별 수치 비교 및 감면 혜택",
    "신청 절차 및 공식 확인 창구",
    "시장 참여자 유의사항",
    "금융 수혜 대상 및 시장 참여자 기준",
    "주요 금융 지표 비교 및 수치 혜택",
    "신청 절차 및 공식 상담 안내",
    "금융 소비자 유의사항",
    "사용자 참여 기준 및 지원 환경 요건",
    "주요 벤치마크 수치 및 이전 세대 대비 비교",
    "이용 절차 및 공식 업데이트 일정",
    "사용자 주의사항 및 팁",
    "프로그램 참여 기준 및 수혜 자격",
    "주요 지원 규모 및 수치 혜택",
    "신청 절차 및 공식 접수처",
    "시민 참여 팁 및 주의사항",
  ];

  for (const kh of knownHeaders) {
    const reg = new RegExp(`(#{2,3}\\s*${kh})\\s+([^\\n]+)`, "g");
    text = text.replace(reg, "$1\n\n$2");
  }

  // 8. 임의의 ## 소제목에 줄바꿈이 없는 경우 정규식 분리
  const lines = text.split("\n");
  const fixedLines = lines.map((line) => {
    if (!line.startsWith("## ")) return line;
    if (line.length <= 48) return line;

    // 소제목 명사/기호 뒤에서 본문 주어/부사 분리
    const splitMatch = line.match(
      /^(##\s+[^\n]{3,40}?(?:시스템|시사점|혁신|방법|개선|강화|로드맵|대책|목소리|유의점|효과|배경|특징|반응|현황|방안|전망|가이드|포인트|이유|의의|기준|절차|상황|가능성|시대|확보|방어선|영향|변화|의미|이점|융합|유무|[\'\"?!)]))\s+([가-힣a-zA-Z0-9*•-].+)$/
    );
    if (splitMatch) {
      return `${splitMatch[1].trim()}\n\n${splitMatch[2].trim()}`;
    }

    return line;
  });

  text = fixedLines.join("\n");

  // 9. H태그 위계 구조 표준화 (SEO & 애드센스 규격 강제)
  // - 본문 어디서든 "## ### ..." 처럼 중복된 해시 태그는 "### "로 정제
  text = text.replace(/#{2,}\s*#{2,}\s*/g, "### ");

  // - "## \n\n 1. ..." 형태로 소제목이 분리된 경우 한 줄로 병합
  text = text.replace(/^##\s*\n+([0-9]+\.[^\n]+)/gm, "## $1");
  text = text.replace(/^###\s*\n+([^\n]+)/gm, "### $1");

  // - 본문 내 # (H1) 마크다운 및 <h1> 태그 절대 불가 -> ## (H2)로 자동 강등
  text = text.replace(/^#\s+([^\n]+)$/gm, "## $1");
  text = text.replace(/<h1\b[^>]*>(.*?)<\/h1>/gi, "<h2>$1</h2>");

  // - H4 이하 (####, #####, ######) 및 <h4~h6> 태그 -> ### (H3)로 자동 승격 매핑
  text = text.replace(/^#{4,6}\s+([^\n]+)$/gm, "### $1");
  text = text.replace(/<h[4-6]\b[^>]*>(.*?)<\/h[4-6]>/gi, "<h3>$1</h3>");

  // 10. 마크다운 비교표(Table) 구조 자동 복원 및 구분선 컬럼 개수 정규화 (GFM 파서 파괴 방지)
  text = repairMarkdownTables(text);

  // 11. 150자 이상 긴 설명 문단을 2~3문장 단위로 자동 쪼개기
  text = breakLongParagraphs(text);

  // 12. 빈 URL 마크다운 링크([텍스트](https://)) 및 깨진 화살표 정제
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/\s*|#?)\)/g, "$1");
  text = text.replace(/↗\s*↗/g, "↗");

  // 13. 하드코딩된 구형 YMYL 면책 블럭 제거 (상세 페이지에서 카테고리별 동적 고지 렌더링)
  text = text.replace(
    /\n*>\s*\*\*\[⚠️\s*YMYL 안내 및 법적 면책 고지\]\*\*[\s\S]*?(?=\n{2,}[^>]|\n*$)/g,
    ""
  );

  // 14. 연속 빈 줄 정리 (최대 2줄)
  text = text.replace(/[^\S\r\n]+/g, " ");
  text = text.replace(/\n{3,}/g, "\n\n").trim();

  return text;
}

/**
 * 렌더링 직전 최종 HTML에 대해 H태그 위계를 100% 불변 강제하는 정제기 (Sanitizer)
 * - <h1>: 기사 상세 페이지 메인 타이틀에만 단 1개만 존재해야 하므로 본문 내 모든 <h1>을 <h2>로 치환
 * - <h4>, <h5>, <h6>: 구글 SEO 권장 위계(h1 -> h2 -> h3) 준수를 위해 모두 <h3>로 강제 매핑
 * - <h2> 내부에 혹시 남아있을 수 있는 '###' 잔여 문자열 제거 및 비표준 H2를 <h3>로 자동 변환
 */
export function enforceHeadingHierarchy(html: string): string {
  if (!html) return "";
  return html
    // <h1> 태그가 본문에 존재할 경우 무조건 <h2>로 강등 치환
    .replace(/<h1(\s+[^>]*)?>([\s\S]*?)<\/h1>/gi, "<h2$1>$2</h2>")
    // <h2> 태그 내용 중 "### 제목" 형태로 파싱된 경우 <h3>로 정상화
    .replace(/<h2(\s+[^>]*)?>\s*#{1,3}\s*([\s\S]*?)<\/h2>/gi, "<h3$1>$2</h3>")
    // <h4>, <h5>, <h6> 태그는 위계 하한선인 <h3>로 자동 매핑
    .replace(/<h[4-6](\s+[^>]*)?>([\s\S]*?)<\/h[4-6]>/gi, "<h3$1>$2</h3>");
}



const REPETITIVE_TITLE_SUFFIX_RX =
  /\s*(?:[:：\-—·]\s*)?(?:완벽\s*가이드|완벽\s*정리|핵심\s*가이드|핵심\s*정리|실전\s*가이드|실무\s*가이드|필독\s*가이드|총정리|꿀팁\s*정리|꿀팁\s*모음|꿀팁|A\s*to\s*Z|핵심\s*쟁점과\s*향후\s*전망|향후\s*전망과\s*핵심\s*쟁점|종합\s*분석|심층\s*분석)\s*$/gi;

/**
 * 반복적인 AI/SEO 제목 접미사(완벽 가이드, 완벽 정리, 총정리, 꿀팁 등)를 제거합니다.
 * 기존 발행 글은 건드리지 않고 신규 생성/검수 단계에서만 적용합니다.
 */
export function stripRepetitiveTitleSuffix(title: string): string {
  if (!title) return "";
  let out = title.trim();
  let prev = "";
  while (out !== prev) {
    prev = out;
    out = out.replace(REPETITIVE_TITLE_SUFFIX_RX, "").trim();
    out = out.replace(/\s*(?:[:：\-—·,]+)\s*$/, "").trim();
  }
  return out || title.trim();
}

/**
 * 영문 슬러그 끝의 반복 접미사(-guide, -total, -summary 등)를 제거하고 정규화합니다.
 */
export function normalizeArticleSlug(rawSlug: string): string {
  const cleaned = (rawSlug || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!cleaned) return "";

  const stripped = cleaned
    .replace(
      /(?:-(?:ultimate|complete|perfect|full|total|comprehensive|practical|essential|detailed))?-(?:guide|summary|total|overview|all-in-one|tips)$/i,
      ""
    )
    .replace(/-(?:complete|perfect|total|guide|summary)$/i, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return stripped.length >= 6 ? stripped : cleaned;
}

/**
 * 기계적인 제목 태그([심층 분석] 등) 및 접미사(: 핵심 쟁점과 향후 전망, 완벽 가이드, 총정리 등)를 제거하고
 * 자연스러운 서술형 헤드라인으로 정제
 */
export function cleanseHeadline(title: string): string {
  if (!title) return "";
  let clean = title
    // [심층 분석], [긴급 점검], [속보], [단독], [김희철칼럼], [사설], [오피니언] 등 고정 말머리 말뚝 태그 제거
    .replace(/^\[(?:심층\s*분석|긴급\s*점검|속보|단독|기획|종합|포토|단독보도|특징주|해설|[가-힣a-zA-Z0-9\s]*칼럼|사설|오피니언|시론|기고|기자수첩|취재수첩)\]\s*/i, "")
    .replace(/^【(?:심층\s*분석|긴급\s*점검|속보|단독|기획|종합|[가-힣a-zA-Z0-9\s]*칼럼|사설|오피니언|시론|기고)】\s*/i, "")
    .replace(/^\((?:심층\s*분석|긴급\s*점검|속보|단독|[가-힣a-zA-Z0-9\s]*칼럼|사설|오피니언|시론|기고)\)\s*/i, "")
    .replace(/^(?:칼럼|사설|오피니언|시론|기고)\s*[:：]\s*/i, "");

  clean = stripRepetitiveTitleSuffix(clean);

  // 언론사/포털 태그 제거
  clean = stripMediaAndPortalTags(clean);

  // 제목 끝에 공백과 함께 붙어있는 모든 언론사명 완벽 제거
  const trailingMediaRegex = /\s+(?:v\.daum\.net|연합뉴스(?:TV)?|연합인포맥스|이데일리(?:TV)?|더게임스|게임포커스|시사저널|YTN|조선일보|중앙일보|동아일보|경향신문|한겨레|매일경제|한국경제|스포츠조선|아시아경제|전자신문|머니투데이|뉴시스|newsis(?:\.com)?|[a-zA-Z0-9.-]+\.(?:com|net|kr|co\.kr)|[가-힣]{2,6}(?:일보|신문|뉴스|경제|방송|미디어|TV|포커스|저널|타임스))\s*$/i;
  while (trailingMediaRegex.test(clean)) {
    clean = clean.replace(trailingMediaRegex, "").trim();
  }

  // 앞뒤 기호 및 불완전한 말줄임표/절삭 꼬리 정리 (예: "...최대 70...", "…최대 70...")
  clean = stripRepetitiveTitleSuffix(clean);
  clean = clean.replace(/^[.…:\-\s]+/, "").trim();
  clean = clean.replace(/\.{2,}[^\n]*$/g, "").trim();
  clean = clean.replace(/…\s*[0-9가-힣\s]{1,10}\.{2,}$/g, "").trim();
  clean = clean.replace(/[.…:\-\s]+$/, "").trim();
  return clean;
}

/**
 * 카드뉴스 전용 헤드라인(card_title) 강력 정제기
 * - 괄호, 대괄호 및 내부 텍스트 완전 제거
 * - 어절(단어)을 임의로 자르지 않고 완성된 문장형 헤드라인으로 보존 (문장 절삭/파편화 방지)
 */
export function cleanseCardTitle(rawTitle: string): string {
  if (!rawTitle) return "";
  let clean = rawTitle
    // 1. 괄호, 대괄호 및 내부 내용 완전 제거
    .replace(/[\(\[\{【<].*?[\)\]\}】>]/g, "")
    // 2. 흔한 콜론 뒤 부연 설명 정리 (: 핵심 쟁점과 향후 전망 등)
    .replace(/\s*:\s*(?:핵심\s*쟁점과\s*향후\s*전망|향후\s*전망과\s*핵심\s*쟁점|핵심\s*정리|총정리|종합\s*분석|심층\s*분석)\s*$/gi, "")
    // 3. 고정 머리말 태그 제거
    .replace(/^\[(?:심층\s*분석|긴급\s*점검|속보|단독|기획|종합|포토|단독보도|특징주|해설)\]\s*/i, "")
    // 4. 언론사명 제거
    .replace(/\s*-\s*(?:연합뉴스|뉴시스|머니투데이|한국경제|매일경제|조선일보|동아일보|중앙일보|YTN|전자신문|아시아경제|이데일리)\s*$/i, "")
    // 5. 특수문자 정리 (한글, 영문, 숫자, 공백 및 핵심 부호 보존)
    .replace(/[^\w\sㄱ-ㅎ가-힣·%]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // 45자 이하인 경우 온전한 문장이므로 임의 절삭 없이 그대로 보존
  if (clean.length <= 45) {
    return clean;
  }

  // 45자 초과 시 어절(단어) 단위로 안전하게 분리
  const words = clean.split(" ");
  let result = "";
  for (const word of words) {
    if (!result) {
      result = word;
    } else if ((result + " " + word).length <= 48) {
      result += " " + word;
    } else {
      break;
    }
  }

  if (!result || result.length < 5) {
    result = clean.slice(0, 45);
    const lastSpace = result.lastIndexOf(" ");
    if (lastSpace > 10) {
      result = result.slice(0, lastSpace);
    }
  }

  // 불완전한 말단 조사나 단어 파편 제거
  result = result.replace(/\s+(?:및|의|에|가|은|는|과|와|등)$/, "").trim();

  return result;
}

/**
 * 3줄 요약 전용 정규화 및 무결성 보정
 * HTML 태그, 마크다운 링크, 불필요한 공백, 언론사 태그를 완전히 배제하고
 * '1. ...\n2. ...\n3. ...' 포맷으로 통일
 */
export function normalizeThreeLineSummary(
  summaryRaw: string,
  fallbackContent: string,
  title: string
): { summary: string; wasRepaired: boolean } {
  let wasRepaired = false;

  const cleanTitle = cleanseHeadline(title);

  // 1. 기존 요약에서 HTML 태그 및 URL, 언론사 태그 제거
  const cleanedRaw = stripMediaAndPortalTags(sanitizePlainText(summaryRaw));

  // 2. 줄바꿈 또는 번호(1., 2., 3., - , •) 기준으로 항목 분리
  const rawLines = cleanedRaw
    .split(/(?:^|\n|\s+)(?:[1-3][.)\-]\s+|[•\-*]\s+)/)
    .map((s) => stripMediaAndPortalTags(s).trim())
    .filter((s) => s.length >= 8);

  // 3. 더미 문장 및 마크다운 헤딩(##), 잔여 태그 필터링
  const validLines = rawLines
    .map((rawLine) => {
      let line = stripMediaAndPortalTags(rawLine);
      // 언론사 나열 찌꺼기 감지 시 첫 번째 헤드라인만 정갈하게 분리
      const mediaListPattern = /\s+(?:v\.daum\.net|연합인포맥스|더게임스|YTN|조선일보|중앙일보|동아일보|경향신문|한겨레|매일경제|한국경제|스포츠조선|아시아경제|전자신문|머니투데이|newsis\.com)/i;
      if (mediaListPattern.test(line)) {
        const parts = line.split(mediaListPattern);
        if (parts[0] && parts[0].trim().length >= 10) {
          line = parts[0].trim();
        }
      }

      // 다중 기사 제목 뭉침("...받았다 \"집 살게요\"...") 감지 시 첫 번째 온전한 문장만 추출
      const multiHeadlineMatch = line.match(/^([^\n"“”]+(?:다|요|음|임|함|전망|결정|발표|추진)[.?!]?)/);
      if (multiHeadlineMatch && multiHeadlineMatch[1].trim().length >= 15 && multiHeadlineMatch[1].trim().length < line.length - 5) {
        line = multiHeadlineMatch[1].trim();
      }

      return line.trim();
    })
    .filter((line) => {
      if (line.startsWith("#") || line.startsWith("##")) return false;
      if (line.startsWith("http")) return false;
      if (DUMMY_PHRASES.some((dummy) => dummy.test(line))) return false;
      // 한글이 적어도 5자 이상 포함되어 있는지
      const hangulCount = (line.match(/[가-힣]/g) || []).length;
      return hangulCount >= 5;
    });

  let lines: string[] = [];

  if (validLines.length >= 3) {
    lines = validLines.slice(0, 3);
  } else {
    wasRepaired = true;
    // 본문에서 정제된 문장 발굴 시도
    const cleanContent = sanitizePlainText(fallbackContent);
    const contentSentences = cleanContent
      .split(/(?<=[.?!])\s+/)
      .map((s) => s.trim())
      .filter((s) => {
        if (s.length < 15 || !/[가-힣]/.test(s) || s.startsWith("#")) return false;
        if (DUMMY_PHRASES.some((dummy) => dummy.test(s))) return false;
        return true;
      });

    const l1 =
      validLines[0] ||
      contentSentences[0] ||
      `${cleanTitle} 관련 최신 공식 발표와 핵심 동향이 집중 조명되고 있습니다.`;
    const l2 =
      validLines[1] ||
      contentSentences[1] ||
      `주요 시장 지표 및 관련 업계 전반에 미칠 구체적인 영향과 쟁점이 다각도로 논의되고 있습니다.`;
    const l3 =
      validLines[2] ||
      contentSentences[2] ||
      `향후 세부 추진 일정과 공식 가이드라인 발표에 시장과 대중의 관심이 집중되고 있습니다.`;

    lines = [l1, l2, l3];
  }

  // 각 줄 끝마침표 및 글자수 정돈 (최대 110자)
  const formattedLines = lines.map((line, idx) => {
    let text = line
      .replace(/^[1-3][.)\-]\s*/, "")
      .replace(/^#{1,6}\s*/, "")
      .replace(/[*_~`]/g, "")
      .trim();

    if (text.length > 110) {
      text = text.slice(0, 107).trim() + "...";
    }
    if (!/[.!?]$/.test(text) && !text.endsWith("...")) {
      text += ".";
    }
    return `${idx + 1}. ${text}`;
  });

  return {
    summary: formattedLines.join("\n"),
    wasRepaired,
  };
}

/**
 * 제목에서 2글자 이상 의미 있는 명사/키워드 추출
 */
export function extractTitleKeywords(title: string): string[] {
  const clean = title
    .replace(/\[심층\s*분석\]|\[단독\]|\[속보\]|\[포토\]|\[종합\]/gi, " ")
    .replace(/[^\w가-힣\s]/g, " ")
    .trim();

  // 일반적인 불용어(조사/접미사 등) 제외
  const stopWords = new Set([
    "핵심", "쟁점", "향후", "전망", "관련", "대해", "대한", "위한", "통해", 
    "따라", "이번", "오늘", "내일", "어제", "출시", "발표", "분석", "논의",
    "뉴스", "기사", "보도", "브리프", "포스트", "이유", "방법", "정리"
  ]);

  const words = clean
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !stopWords.has(w));

  return Array.from(new Set(words));
}

/**
 * 카테고리별 맞춤 소제목 및 문맥 교정
 * 1. 본문 상단에 구글 뉴스 링크 목록 찌꺼기가 잔존한 경우 정상적인 기사 도입부로 정제
 * 2. 비정책 기사(테크, 금융 등)에 '누가 받을 수 있나? (지원 대상 및 자격 요건)' 같은 정책지원금 소제목이 오염된 경우 자동 교체
 */
export function repairMismatchedHeadings(
  content: string,
  category: string,
  title: string
): { content: string; wasRepaired: boolean } {
  let wasRepaired = false;
  let result = content;

  const cleanTitle = title
    .replace(/\[심층\s*분석\]/gi, "")
    .replace(/[-[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // 1. 본문 내 HTML 태그 및 엔티티 완전 정제
  if (/<[a-z][\s\S]*>/i.test(result) || /&[a-z0-9#]+;/i.test(result)) {
    wasRepaired = true;
    result = sanitizePlainText(result);
  }

  // 2. 본문 첫 H2(##) 이전의 인트로 단락 점검
  const firstHeadingIdx = result.indexOf("##");
  if (firstHeadingIdx > 0) {
    const intro = result.slice(0, firstHeadingIdx).trim();
    // 인트로가 언론사 나열이거나 너무 어색한 목록 형태인 경우 정규 기사 서두로 교체
    if (
      intro.includes("&nbsp;") ||
      intro.includes("http") ||
      (intro.includes("더게임스") || intro.includes("연합인포맥스") || intro.includes("v.daum.net"))
    ) {
      wasRepaired = true;
      const cleanIntro = `${cleanTitle} 관련 최신 주요 발표와 시장 동향이 언론과 업계의 뜨거운 주목을 받고 있습니다. 이번 사안과 관련한 핵심 쟁점과 향후 전망을 심층 분석합니다.`;
      result = `${cleanIntro}\n\n${result.slice(firstHeadingIdx).trim()}`;
    }
  } else if (firstHeadingIdx === -1) {
    // 소제목이 전혀 없는 경우 카테고리에 맞게 생성
    wasRepaired = true;
    result = `## 주요 핵심 동향\n\n${result}`;
  }

  const isPolicyCategory = category === "정책·지원금" || category === "부동산·세제";

  // 3. 정책지원금 카테고리가 아닌데 정책지원금 전용 템플릿 소제목이 들어간 경우 (신청, 반려, 커트라인 등 완전 정제)
  if (!isPolicyCategory) {
    const policyHeadingKeywords = [
      /신청\s*전\s*주의사항\s*&\s*반려\s*방지\s*체크리스트/gi,
      /반려\s*방지\s*체크리스트/gi,
      /누가\s*받을\s*수\s*있나\?/gi,
      /지원\s*대상\s*및\s*자격\s*요건/gi,
      /자격\s*조건과\s*신청/gi,
      /온라인\s*신청\s*동선/gi,
      /공식\s*신청\s*방법\s*및/gi,
      /3분\s*컷!?\s*공식\s*신청/gi,
      /이것\s*모르면\s*탈락!?/gi,
      /이것\s*모르면\s*놓쳐요!?/gi,
      /사전\s*필수\s*교육\s*이수/gi,
    ];

    const hasPolicyDummy = policyHeadingKeywords.some((reg) => reg.test(result));

    if (hasPolicyDummy) {
      wasRepaired = true;

      if (category === "금융·경제") {
        result = result
          .replace(/##\s+(?:1\.\s*)?한눈에\s*보는\s*핵심\s*요약\s*및\s*지원\s*배경/g, `## 1. 거시 경제 지표 발표 배경 및 시장 동향`)
          .replace(/##\s+(?:1\.\s*)?핵심\s*개요\s*및\s*주요\s*쟁점/g, `## 1. 주요 동향 및 거시 경제 배경`)
          .replace(/##\s+(?:2\.\s*)?(?:나도\s*받을\s*수\s*있을까\?|지원\s*대상\s*및\s*자격\s*요건|누가\s*받을\s*수\s*있나\?|구체적\s*접수\s*일정\s*및\s*지원\s*자격[^\n]*)/g, `## 2. 핵심 원인 분석 및 글로벌 금융 환경 변화`)
          .replace(/##\s+(?:3\.\s*)?(?:얼마나\s*받을\s*수\s*있을까\?|세부\s*혜택\s*및\s*수치\s*비교|무엇이\s*얼마나\s*달라지나\?|지원\s*혜택\s*비교[^\n]*)/g, `## 3. 가계 경제 및 금융 시장에 미칠 파급 영향`)
          .replace(/##\s+(?:4\.\s*)?(?:3분\s*컷!?\s*)?(?:공식\s*신청\s*방법[^\n]*|온라인[^\n]*신청[^\n]*|어떻게\s*신청하나\?|사전\s*필수[^\n]*)/g, `## 4. 향후 통화정책 방향 및 시장 전문가 전망`)
          .replace(/##\s+(?:5\.\s*)?(?:이것\s*모르면[^\n]*|신청\s*전\s*주의사항[^\n]*|반려\s*방지[^\n]*)/g, `## 5. 금융 소비자 및 투자자를 위한 실전 대응 가이드`)
          .replace(/###\s+(?:신청\s*전\s*주의사항\s*&\s*반려\s*방지\s*체크리스트|신청\s*전\s*주의사항[^\n]*)/g, `### 💡 금융 소비자를 위한 실전 자산 관리 팁`)
          .replace(/###\s+🔍\s*\[30초\s*컷\]\s*나도\s*대상자일까\?\s*자가진단\s*체크/g, `### 🔍 [30초 컷] 핵심 금융 체크포인트`);
      } else if (category === "테크·IT") {
        result = result
          .replace(/##\s+(?:1\.\s*)?한눈에\s*보는\s*핵심\s*요약\s*및\s*지원\s*배경/g, `## 1. 신기술 개발 배경 및 산업 생태계 동향`)
          .replace(/##\s+(?:1\.\s*)?핵심\s*개요\s*및\s*주요\s*쟁점/g, `## 1. 주요 기술 동향 및 개발 배경`)
          .replace(/##\s+(?:2\.\s*)?(?:나도\s*받을\s*수\s*있을까\?|지원\s*대상\s*및\s*자격\s*요건|누가\s*받을\s*수\s*있나\?|구체적\s*접수\s*일정\s*및\s*지원\s*자격[^\n]*)/g, `## 2. 핵심 기술 아키텍처 및 차별화된 기능 분석`)
          .replace(/##\s+(?:3\.\s*)?(?:얼마나\s*받을\s*수\s*있을까\?|세부\s*혜택\s*및\s*수치\s*비교|무엇이\s*얼마나\s*달라지나\?|지원\s*혜택\s*비교[^\n]*)/g, `## 3. 이전 세대·경쟁사 대비 성능 비교 및 혁신 지표`)
          .replace(/##\s+(?:4\.\s*)?(?:3분\s*컷!?\s*)?(?:공식\s*신청\s*방법[^\n]*|온라인[^\n]*신청[^\n]*|어떻게\s*신청하나\?|사전\s*필수[^\n]*|공식\s*설치\s*방법[^\n]*)/g, `## 4. 글로벌 산업 생태계 및 엔터프라이즈 파급 효과`)
          .replace(/##\s+(?:5\.\s*)?(?:이것\s*모르면[^\n]*|신청\s*전\s*주의사항[^\n]*|반려\s*방지[^\n]*|설치\s*전\s*주의사항[^\n]*)/g, `## 5. 사용자 및 개발자를 위한 도입 가이드 & 호환성 팁`)
          .replace(/###\s+(?:신청\s*전\s*주의사항\s*&\s*반려\s*방지\s*체크리스트|신청\s*전\s*주의사항[^\n]*)/g, `### 🛠️ 도입 전 확인사항 & 최적화 팁`)
          .replace(/###\s+🔍\s*\[30초\s*컷\]\s*나도\s*대상자일까\?\s*자가진단\s*체크/g, `### 🔍 [30초 컷] 나에게 필요한 기술일까? 자가진단 체크`);
      } else {
        // 사회·문화 및 일반 시사/예술/법률
        const isArtsCulture = /클래식|연주자|피아니스트|공연|예술|음악|전시|화가|뮤지컬|오페라/i.test(title);
        const isLawSafety = /법안|개정안|산안법|시행령|국회|노사|법률|의무/i.test(title);

        if (isArtsCulture) {
          result = result
            .replace(/##\s+(?:1\.\s*)?[^\n]*배경[^\n]*/g, `## 1. 문화체육관광부가 주목한 예술가와 기획 의도`)
            .replace(/##\s+(?:2\.\s*)?[^\n]*(?:하이라이트|특징|활동|조명)[^\n]*/g, `## 2. 주요 연주 레퍼토리 및 음악적 예술 세계 분석`)
            .replace(/##\s+(?:3\.\s*)?[^\n]*(?:비교|시뮬레이션|관람)[^\n]*/g, `## 3. 현장 관람 포인트 및 이전 무대와의 차별점`)
            .replace(/##\s+(?:4\.\s*)?[^\n]*(?:신청|동선|방법|예매|일정)[^\n]*/g, `## 4. 공식 연주 일정 및 문화 향유 가이드`)
            .replace(/##\s+(?:5\.\s*)?[^\n]*(?:주의사항|반려|체크리스트|꿀팁)[^\n]*/g, `## 5. 클래식 애호가를 위한 감상 팁 및 공연장 에티켓`)
            .replace(/###\s+(?:신청\s*전\s*주의사항\s*&\s*반려\s*방지\s*체크리스트|신청\s*전\s*주의사항[^\n]*)/g, `### 💡 클래식 음악 감상 팁 & 관전 포인트`)
            .replace(/###\s+🔍\s*\[30초\s*컷\]\s*나도\s*대상자일까\?\s*자가진단\s*체크/g, `### 🔍 [30초 컷] 나도 문화 예술 마니아? 자가진단 체크`);
        } else if (isLawSafety) {
          result = result
            .replace(/##\s+(?:1\.\s*)?[^\n]*배경[^\n]*/g, `## 1. 산업재해 예방을 위한 노사 책임 강화와 개정 배경`)
            .replace(/##\s+(?:2\.\s*)?[^\n]*(?:포인트|적용|조항|내용)[^\n]*/g, `## 2. 핵심 개정 조항과 사업장 현장 적용 기준`)
            .replace(/##\s+(?:3\.\s*)?[^\n]*(?:비교|체계|시뮬레이션)[^\n]*/g, `## 3. 기존 안전 관리 규정과의 전후 비교 및 개선 효과`)
            .replace(/##\s+(?:4\.\s*)?[^\n]*(?:신청|동선|교육|이행|가이드)[^\n]*/g, `## 4. 산업 현장 및 사업장별 구체적 이행 가이드`)
            .replace(/##\s+(?:5\.\s*)?[^\n]*(?:주의사항|반려|체크리스트|처분)[^\n]*/g, `## 5. 법 시행 일정 및 위반 방지 핵심 체크포인트`)
            .replace(/###\s+(?:신청\s*전\s*주의사항\s*&\s*반려\s*방지\s*체크리스트|신청\s*전\s*주의사항[^\n]*)/g, `### 💡 사업장 안전 관리 핵심 유의사항`)
            .replace(/###\s+🔍\s*\[30초\s*컷\]\s*나도\s*대상자일까\?\s*자가진단\s*체크/g, `### 🔍 [30초 컷] 우리 사업장 해당 여부 자가진단`);
        } else {
          result = result
            .replace(/##\s+(?:1\.\s*)?한눈에\s*보는\s*핵심\s*요약\s*및\s*지원\s*배경/g, `## 1. 사안의 사회적 배경 및 핵심 쟁점`)
            .replace(/##\s+(?:1\.\s*)?핵심\s*개요\s*및\s*주요\s*쟁점/g, `## 1. 핵심 개요 및 사회적 배경`)
            .replace(/##\s+(?:2\.\s*)?(?:나도\s*받을\s*수\s*있을까\?|지원\s*대상\s*및\s*자격\s*요건|누가\s*받을\s*수\s*있나\?|구체적\s*접수\s*일정\s*및\s*지원\s*자격[^\n]*)/g, `## 2. 주요 개편 내용 및 심층 특징 분석`)
            .replace(/##\s+(?:3\.\s*)?(?:얼마나\s*받을\s*수\s*있을까\?|세부\s*혜택\s*및\s*수치\s*비교|무엇이\s*얼마나\s*달라지나\?|지원\s*혜택\s*비교[^\n]*)/g, `## 3. 이전 상황과의 비교 및 실생활 체감 변화`)
            .replace(/##\s+(?:4\.\s*)?(?:3분\s*컷!?\s*)?(?:공식\s*신청\s*방법[^\n]*|온라인[^\n]*신청[^\n]*|어떻게\s*신청하나\?|사전\s*필수[^\n]*|참여\s*방법[^\n]*)/g, `## 4. 시민 참여 및 실질적 향유·이행 가이드`)
            .replace(/##\s+(?:5\.\s*)?(?:이것\s*모르면[^\n]*|신청\s*전\s*주의사항[^\n]*|반려\s*방지[^\n]*)/g, `## 5. 독자 및 시민을 위한 핵심 유의사항 & 관전 포인트`)
            .replace(/###\s+(?:신청\s*전\s*주의사항\s*&\s*반려\s*방지\s*체크리스트|신청\s*전\s*주의사항[^\n]*)/g, `### 💡 독자를 위한 실전 가이드 & 팁`)
            .replace(/###\s+🔍\s*\[30초\s*컷\]\s*나도\s*대상자일까\?\s*자가진단\s*체크/g, `### 🔍 [30초 컷] 핵심 체크리스트`);
        }
      }
    }
  }

  // 4. 줄 단위로 순회하여 오직 ## 1. ~ ## 5. 만 H2로 유지하고 나머지는 H3(###)으로 정규화
  const lines = result.replace(/\r\n/g, "\n").split("\n");
  const processedLines = lines.map((line) => {
    const trimmed = line.trim();
    if (/^##(?:\s+|$)/.test(trimmed)) {
      if (/^##\s+[1-5]\./.test(trimmed)) {
        return trimmed;
      }
      wasRepaired = true;
      return `### ${trimmed.replace(/^##\s*/, "")}`;
    }
    return line;
  });

  result = processedLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { content: result, wasRepaired };
}

/**
 * 기사 전체 품질 및 제목-내용 일치성 종합 검증
 */
export function verifyAndSanitizeArticle(input: ArticleValidationInput): ValidationResult {
  const warnings: string[] = [];
  const repairedIssues: string[] = [];

  // 1. 기본 필드 존재성 검사
  if (!input.title || input.title.trim().length < 5) {
    return {
      isValid: false,
      sanitized: input,
      warnings: ["기사 제목이 너무 짧거나 비어 있습니다."],
      repairedIssues: [],
      rejectionReason: "INVALID_TITLE",
      isFactChecked: false,
      validationType: "FORMAT_AND_SANITIZATION_ONLY",
    };
  }

  // 2. 제목 정제 (고정 말머리 말뚝 태그 제거, 기계적 접미사 제거, 언론사/포털 태그 제거)
  const cleanTitle = cleanseHeadline(sanitizePlainText(input.title));
  if (cleanTitle !== input.title) {
    repairedIssues.push("기계적인 제목 템플릿 태그([심층 분석] 등) 또는 언론사명을 제거하고 정통 헤드라인으로 정제했습니다.");
  }

  // 3. 3줄 요약 정제 및 무결성 검증
  const { summary: cleanSummary, wasRepaired: summaryRepaired } = normalizeThreeLineSummary(
    input.summary || "",
    input.content || "",
    cleanTitle
  );
  if (summaryRepaired) {
    repairedIssues.push("3줄 요약의 HTML 태그/형식 오류를 수정하여 1, 2, 3 정규 문장으로 복원했습니다.");
  }

  // 4. 본문 소제목 및 카테고리 불일치 자동 교정
  const { content: repairedContent, wasRepaired: contentRepaired } = repairMismatchedHeadings(
    input.content || "",
    input.category || "정책·지원금",
    cleanTitle
  );
  if (contentRepaired) {
    repairedIssues.push("카테고리와 어긋나는 소제목 또는 본문 내 HTML 태그를 해당 카테고리 표준 소제목으로 교정했습니다.");
  }

  // 4-1. 본문 마크다운 구조 무결성 및 2~3문장 문단 쪼개기 영구 정규화
  const cleanContent = normalizeArticleContent(repairedContent);
  if (cleanContent !== repairedContent) {
    repairedIssues.push("본문 마크다운의 줄바꿈 구조 및 문단 분할(가독성 2~3문장 규칙)을 정규화했습니다.");
  }

  // 5. 제목-내용 일치성(Consistency) 검증
  const titleKeywords = extractTitleKeywords(cleanTitle);
  const combinedBody = `${cleanSummary} ${cleanContent}`;

  if (titleKeywords.length > 0) {
    const matchedCount = titleKeywords.filter((kw) => combinedBody.includes(kw)).length;

    if (matchedCount === 0 && titleKeywords.length >= 2) {
      warnings.push(
        `[일치성 경고] 제목 핵심 키워드(${titleKeywords.slice(0, 3).join(", ")})가 본문에서 발견되지 않았습니다.`
      );
    }
  }

  // 6. 메타 데이터 정제
  const metaTitle = sanitizePlainText(input.metaTitle || `${cleanTitle} | Brief Post`);
  const metaDescription = sanitizePlainText(
    input.metaDescription || cleanSummary.replace(/\n/g, " ").slice(0, 140)
  );

  const sanitized: ArticleValidationInput = {
    ...input,
    title: cleanTitle,
    summary: cleanSummary,
    content: cleanContent,
    metaTitle,
    metaDescription,
  };

  return {
    isValid: true,
    sanitized,
    warnings,
    repairedIssues,
    isFactChecked: false,
    validationType: "FORMAT_AND_SANITIZATION_ONLY",
  };
}
