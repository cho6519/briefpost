/**
 * ==============================================================================
 * [AI 기사 재가공 및 SEO 최적화 서비스 모듈]
 * 원본 기사의 팩트를 기반으로 저작권 및 검색엔진 중복 패널티를 완벽히 우회하는
 * 100% 패러프레이징(Paraphrasing) 전문 에디터 프롬프트를 실행합니다.
 * ==============================================================================
 */

import fs from "fs";
import path from "path";
import {
  verifyAndSanitizeArticle,
  normalizeThreeLineSummary,
  sanitizePlainText,
  extractTitleKeywords,
  cleanseHeadline,
  cleanseCardTitle,
  stripMediaAndPortalTags,
} from "./articleValidator";
import { detectImageTheme, ImageTheme } from "../utils/imageMapper";
import { extractCardBadge } from "./cardBadgeExtractor";
import { extractKeywordTitle } from "./catchphraseExtractor";
import { reserveAiCall } from "./automationSettings";

/**
 * 로컬 CLI/스크립트 환경에서도 .env.local 파일의 키를 안전하게 로드
 */
function ensureEnvLoaded() {
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) return;
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim();
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    }
  } catch {
    // 무시
  }
}

ensureEnvLoaded();

function isUsableApiKey(value: string | undefined): value is string {
  return Boolean(value?.trim() && !/^(your_|replace_me|changeme)/i.test(value.trim()));
}

export interface ArticleFaqItem {
  question: string;
  answer: string;
}

export interface RewrittenArticleResult {
  title: string;
  card_title: string;
  slug: string;
  summary: string;
  content: string;
  category: string;
  metaTitle: string;
  metaDescription: string;
  faq?: ArticleFaqItem[];
  ctaType?: "subsidy" | "general";
  imageTheme?: ImageTheme;
  highlightBadge?: string;
}

interface AiRewritePayload {
  title?: string;
  content?: string;
  summary?: string;
  category?: string;
  faq?: unknown;
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
  ctaType?: string;
  imageTheme?: string;
  highlightBadge?: string;
  card_title?: string;
}

/**
 * 기사 카테고리, 제목, 본문 키워드를 분석하여 액션 CTA 버튼 타입('subsidy' vs 'general')을 스마트하게 판별
 * - 오직 '정책·지원금' 카테고리 기사만 'subsidy'(공식 접수처/신청)로 판별될 수 있으며, 타 카테고리는 무조건 'general'
 */
export function determineCtaType(category?: string, title?: string, content?: string): "subsidy" | "general" {
  // 정책·지원금 카테고리가 아니면 절대로 subsidy가 될 수 없음 (정부24 등 오연결 방지)
  const isPolicySubsidy = category === "정책·지원금" || category?.includes("정책") || category?.includes("지원금");
  if (!isPolicySubsidy) {
    return "general";
  }

  const text = `${category || ""} ${title || ""} ${content || ""}`;

  // 실제 신청, 접수, 수혜, 대상자 모집이 수반되는 키워드 패턴
  const subsidyRegex = /지원금|보조금|장려금|수당|환급|바우처|청약|분양|감면|모집|접수|신청|혜택|대출\s*지원|지원\s*신청|장학금|지원사업/i;

  if (subsidyRegex.test(text)) {
    return "subsidy";
  }

  return "general";
}

export interface RawArticleInput {
  title: string;
  content: string;
  category?: string;
  link?: string;
}

export const ALLOWED_CATEGORIES = [
  "정책·지원금",
  "부동산·세제",
  "금융·경제",
  "테크·IT",
  "사회·문화",
] as const;

export type ArticleCategory = (typeof ALLOWED_CATEGORIES)[number];

/**
 * AI 응답 또는 외부 입력 카테고리를 허용된 5대 카테고리 중 하나로 안전하게 정규화
 */
export function normalizeCategory(input?: string): ArticleCategory {
  if (!input) return "정책·지원금";
  const trimmed = input.trim();

  if ((ALLOWED_CATEGORIES as readonly string[]).includes(trimmed)) {
    return trimmed as ArticleCategory;
  }

  // 매핑 처리 (영문 및 유사 키워드 정규화)
  if (/정책|지원금|복지|보조금|혜택|환급|바우처|청년|고용|노동|장려금|지원|급여|연금/i.test(trimmed)) {
    return "정책·지원금";
  }
  if (/부동산|세제|세금|양도세|취득세|종부세|청약|아파트|주택|분양|재건축|전세|월세|공간/i.test(trimmed)) {
    return "부동산·세제";
  }
  if (/금융|경제|business|finance|금리|대출|증시|주식|투자|은행|환율|코인|가상자산|채권|기업/i.test(trimmed)) {
    return "금융·경제";
  }
  if (/테크|it|tech|ai|기술|소프트웨어|모바일|인공지능|과학|반도체|플랫폼|하드웨어|게임/i.test(trimmed)) {
    return "테크·IT";
  }
  if (/사회|문화|연예|컬처|culture|entertainment|엔터|방송|영화|음악|스타|드라마|이슈|생활|교육|환경|건강/i.test(trimmed)) {
    return "사회·문화";
  }

  return "정책·지원금";
}

const SYSTEM_PROMPT = `당신은 세무·지원금·정책자금·노무 공고를 먼저 꼼꼼히 읽어 보고, 독자 옆에서 차분하고 솔직하게 풀어 주는 BriefPost의 한국어 에디터입니다.
주어지는 원본 팩트(Fact)를 바탕으로, 공문서나 AI 양산형 글이 아닌 사람이 직접 쓴 듯한 블로그 글(공백 제외 최소 1,500자 ~ 2,200자 이상)로 재작성하십시오.

[CRITICAL 0: BriefPost 휴먼 터치 문체 규칙 (connect-ai-writer 기준)]
1. 말투는 **해요체(~해요, ~돼요, ~거든요, ~해 보세요, ~예요)** 하나로 끝까지 통일하십시오.
   - 한 글 안에서 합니다체(~합니다, ~됩니다, ~입니다)와 해요체를 섞지 마십시오. (인용한 법령 원문과 표의 명사구만 예외)
2. 도입부 첫 문단은 "본 글에서는 ~에 대해 알아보겠습니다" 같은 공지문 대신, 독자가 실제로 겪는 헷갈림이나 상황으로 가볍게 시작하고 2~3문장 안에 핵심 답을 먼저 건네십시오.
3. 딱딱한 조건이나 표 뒤에는 "쉽게 풀면 이런 뜻이에요", "여기서 많이들 헷갈리더라고요", "막상 신청해 보면 이 부분에서 시간이 걸려요" 같은 짧은 해설을 덧붙이십시오.
   - 단, 원문에 없는 숫자·허위 사실·거짓 개인 후기는 절대 지어내지 마십시오. 팩트는 원문에 100% 고정하고 말투만 부드럽게 푸십시오.
4. 문장 길이를 섞어 리듬을 살리십시오. 15~30자짜리 짧은 문장과 45~75자짜리 문장을 번갈아 쓰고, 같은 어미가 4문장 연속 나오지 않게 하십시오.
5. 아래 표현은 절대 쓰지 마십시오:
   - 번역투: ~에 대해, ~을 통해, ~에 있어서, 되어지다/보여지다, ~에 의해, ~하는 것이 가능합니다, 검토를 진행하다, ~로 이어진다, ~인 것으로 나타났다
   - 상투 문구: 살펴보겠습니다, 알아보겠습니다, 결론적으로, 요약하자면, 정리하자면, 마무리하며, 도움이 되셨길, 다음과 같습니다, 본 글에서는
   - 부풀리기·모호한 주어: 혁신적, 획기적, 극대화, 시너지, 패러다임, 놀라운, 게임 체인저, 다양한, 많은 분들이, 전문가들은, 업계에서는
   - 연출·접속어: "단순히 X가 아니라 Y", "핵심은:", "왜일까요?", 문장 첫머리 "또한,", "뿐만 아니라,", "더불어,", "아울러,", "특히,", "~지만," / "~는데," 뒤 쉼표
   - 템플릿·기호: [30초 컷], 3분 컷, 꿀팁, 필독, 무조건, 완벽 가이드, 완벽 정리, 총정리, 본문 이모지(⚡🔥💡📌🔍), 긴 대시(—), 굵은 글씨(**...**) 도배 (본문 전체 5개 안팎만 꼭 필요한 곳에!)
6. 표나 체크리스트는 실제로 비교하거나 확인할 항목이 있을 때만 깔끔하게 넣으십시오. 모든 글에 똑같은 4가지 장치를 억지로 끼워 넣지 마십시오.

[CRITICAL 1: 제목 생성 규칙 (Title Rule) - 절대 준수]
1. [심층 분석], [속보], [단독], [기획], [해설], [칼럼], [사설], [오피니언], [부산소식] 같은 대괄호 태그를 절대 사용하지 마십시오.
2. 언론사명이나 ': 핵심 쟁점과 향후 전망' 같은 기계적 접미사를 절대 붙이지 마십시오.
3. '완벽 가이드', '완벽 정리', '실무 가이드', '신청 가이드', '총정리', '꿀팁', '3분 컷', '30초 컷', '필독', 'A to Z' 같은 반복·과장형 수식어를 금지하고, 글마다 자연스러운 서술형·질문형·비교형 헤드라인(20~38자 내외)으로 작성하십시오.
   - 좋은 예: "2026 소상공인 경영안정자금 자격 조건과 신청 시 반려되는 이유"
   - 좋은 예: "청년 주택드림 청약통장, 일반 통장에서 전환하면 금리가 얼마나 달라질까"

[CRITICAL 1-1: 카드뉴스 전용 헤드라인 규칙 (card_title Rule) - 절대 준수]
1. 카드 이미지 중앙에 들어갈 "card_title" 필드를 반드시 온전한 완성형 문장 헤드라인으로 생성하십시오.
2. 괄호, 대괄호 없이 핵심 주제가 명확히 완결되는 "20자~35자 내외의 자연스러운 헤드라인"으로 작성하십시오. (문장 중간 절삭 및 단어 파편화 절대 금지)

[CRITICAL 1-2: 영문 슬러그 규칙 (slug Rule) - 절대 준수]
1. 무의미한 해시 문자열 및 '-guide', '-total', '-summary', '-complete-guide', '-perfect-guide' 같은 반복 접미사 금지. 핵심 주제어만 담은 간결한 kebab-case 슬러그를 생성하십시오.

[CRITICAL 1-3: 도입부 핵심 지원 대상 뱃지 (highlightBadge) - 절대 준수]
1. 독자가 본인 해당 여부를 바로 파악할 수 있는 담백한 한 줄 문구를 작성하십시오. (예: "대상: 연 매출 10억 원 이하 소상공인·자영업자")

[CRITICAL 2: 메인 목록용 3줄 요약 규칙 (Summary Rule) - 절대 준수]
1. 딱딱한 공문체 대신 해요체로 핵심만 담은 완성형 3줄로 작성하십시오:
   - 1. 무엇에 관한 소식인지
   - 2. 누가 얼마나 받거나 바뀌는지 (확인된 수치만)
   - 3. 언제 어떻게 챙기면 되는지

[CRITICAL 3: 상세 페이지용 본문 (Content Rule) - 공백 제외 최소 1,500자 ~ 2,200자]
- 본문 분량: 공백 제외 최소 1,500자 ~ 2,200자 이상.
- 각 소제목(##) 아래에는 2~3개 문단을 두되, 한 문단은 2~3문장으로 끊어 읽기 편하게 쓰십시오.
- 소제목(##)에는 번호나 기계적 표현('1. 개요 및 배경', '결론 및 시사점', '3분 컷!', '나도 받을 수 있을까?', '이것 모르면 탈락!')을 붙이지 말고, 독자의 실제 질문이나 핵심 조건이 보이는 자연스러운 문장을 쓰십시오.
  * 예: "## 우리 가게도 신청 대상에 들어가나요", "## 한 달에 실제로 얼마나 줄어드나요", "## 서류 떼기 전에 먼저 챙길 것"
- 비교할 수치나 변경 전후가 있으면 마크다운 표(| 항목 | 기존 | 바뀐 기준 | 비고 |)를 넣으십시오.
- 확인되지 않은 금액·대출 한도·금리·가상 수령 사례(A씨 시뮬레이션 등)는 원문에 없을 때 절대 지어내지 마십시오. 원문에 사례가 있을 때만 부드럽게 풀어 쓰십시오.
- 공식 사이트가 언급되면 실제로 확인된 공식 URL만 '[사이트명](URL)' 형태로 연결하십시오.

[CRITICAL 4: 독자 궁금증 해결 FAQ]
독자가 실제로 물어볼 법한 질문 2~3개와 해요체의 간결한 답변을 "faq" 필드에 생성하십시오.

[CRITICAL 5: CTA 버튼 타입 (ctaType)]
- "subsidy": 실제 신청/접수가 수반되는 정책·지원금 포스팅
- "general": 그 외 정보성 분석 포스팅

[CRITICAL 6: 실사 썸네일 테마 태그 (imageTheme)]
- "housing" | "finance" | "youth" | "policy" | "economy" 중 하나 지정.

반드시 다른 설명 없이 아래 JSON 규격 하나만을 엄격히 출력하십시오:
{
  "title": "20~38자 내외의 자연스러운 헤드라인 (대괄호 태그나 완벽 가이드 같은 접미사 금지)",
  "card_title": "20~35자 내외의 카드뉴스 전용 완결형 헤드라인",
  "slug": "topic-specific-english-slug-2026",
  "highlightBadge": "대상: 연 매출 10억 원 이하 소상공인",
  "summary": "1. 첫 번째 핵심 내용이에요.\n2. 두 번째 조건과 수치예요.\n3. 세 번째 신청 일정과 확인 팁이에요.",
  "content": "## (자연스러운 첫 소제목)\n\n(짧은 문장과 중간 문장을 섞어 2~3문단 작성)\n\n## (구체적 기준·일정이 보이는 소제목)\n\n...\n\n| 항목 | 기존 | 바뀐 기준 | 비고 |\n| :--- | :--- | :--- | :--- |\n| 핵심 항목 | 기존 수치 | 변경 수치 | 메모 |\n\n## (신청 순서나 챙길 점이 보이는 소제목)\n\n...",
  "category": "['정책·지원금', '부동산·세제', '금융·경제', '테크·IT', '사회·문화'] 중 하나",
  "metaTitle": "검색 결과용 60자 내외 SEO 타이틀",
  "metaDescription": "검색 결과 클릭률을 높이는 130자 내외 자연스러운 해요체 메타 설명",
  "ctaType": "['subsidy', 'general'] 중 하나",
  "imageTheme": "['housing', 'finance', 'youth', 'policy', 'economy'] 중 하나",
  "faq": [
    {
      "question": "핵심 관련 질문 1?",
      "answer": "원문 팩트에 근거한 해요체 2~3문장 답변이에요."
    },
    {
      "question": "핵심 관련 질문 2?",
      "answer": "원문 팩트에 근거한 해요체 2~3문장 답변이에요."
    }
  ]
}`;

/**
 * AI API(Google Gemini / Claude / OpenAI)를 호출하여 기사 재가공 수행
 */
export async function rewriteArticleWithAI(raw: RawArticleInput): Promise<RewrittenArticleResult> {
  const geminiKey = [process.env.GEMINI_API_KEY, process.env.GOOGLE_API_KEY].find(isUsableApiKey);
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const openaiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;

  // 1. API 키가 없는 경우: 카테고리별 맞춤형 지능형 Fallback 엔진 작동
  if (!geminiKey && !openaiKey && !anthropicKey) {
    console.warn(
      "[AI] API 키가 설정되지 않아 로컬 지능형 맞춤 패러프레이징 엔진으로 처리합니다."
    );
    return generateFallbackParaphrase(raw);
  }

  // 원문 텍스트 내 언론사/포털 태그 및 HTML 사전 완벽 정제
  const cleanInputTitle = cleanseHeadline(sanitizePlainText(raw.title));
  const cleanInputContent = stripMediaAndPortalTags(sanitizePlainText(raw.content));

  const userPrompt = `[원본 기사 정보]
- 원문 제목: ${cleanInputTitle}
- 원문 카테고리/성격: ${raw.category || "정책·지원금"}
- 원문 내용:
${cleanInputContent}

[작성 지침 - 공백 제외 최소 1,500자 ~ 2,200자]
0. 말투는 끝까지 자연스러운 해요체(~해요, ~돼요, ~거든요, ~해 보세요) 하나로 통일하십시오. 합니다체(~합니다, ~됩니다)를 섞지 말고, 이모지·긴 대시(—)·굵은 글씨(**...**) 도배·번역투(~에 대해, ~을 통해, 되어지다)도 피하십시오.
1. 제목(title): 대괄호 태그나 '완벽 가이드·총정리·꿀팁' 같은 수식어 없이, 독자가 궁금해하는 핵심을 담은 20~38자 내외 자연스러운 제목으로 작성하십시오.
2. 영문 슬러그(slug): 무의미한 해시나 '-guide/-total/-summary' 접미사 없이 핵심 주제어만 담은 kebab-case로 생성하십시오.
3. 핵심 대상 한 줄(highlightBadge): 이모지 없이 담백한 한 줄로 대상자를 적으십시오.
4. 요약(summary): 해요체 완성형 3줄(무엇이 바뀌는지 / 누가 해당되는지 / 언제 어떻게 확인하는지).
5. 본문(content):
   - 공백 제외 최소 1,500자 ~ 2,200자 이상으로 쓰되, 한 문단은 2~3문장으로 짧게 끊어 호흡을 살리십시오.
   - 소제목(##)은 번호나 뻔한 템플릿('개요 및 배경', '3분 컷!', '나도 받을 수 있을까?') 없이 기사의 실제 팩트와 독자 질문으로 작성하십시오.
   - 접수 시작·마감 일시, 운영 방식(선착순 여부 등), 사전 필수 요건처럼 원문에 있는 운영 팩트는 빠짐없이 담으십시오.
   - 공식 사이트가 언급되면 확인된 URL만 '[사이트명](URL)' 형태로 연결하십시오.
   - 비교할 수치가 있으면 마크다운 표(| 항목 | 기존 | 바뀐 기준 | 비고 |)를 넣되, 원문에 없는 숫자나 가상 수령 사례는 절대 지어내지 마십시오.
6. FAQ: 실제로 궁금해할 질문 2~3개와 해요체 답변을 "faq" 배열에 작성하십시오.
7. ctaType: 실제 신청/접수가 있으면 "subsidy", 일반 정보 글이면 "general".
8. imageTheme: 'housing' | 'finance' | 'youth' | 'policy' | 'economy' 중 하나.
반드시 지정된 JSON 규격 하나만 출력하십시오.`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90000);

  try {
    let rawContent = "";

    // 2-A. Google Gemini API 분기 처리
    if (geminiKey) {
      const configuredGeminiModel = process.env.GEMINI_MODEL || process.env.AI_MODEL;
      const preferredModel = configuredGeminiModel?.startsWith("gemini-") ? configuredGeminiModel : "gemini-flash-lite-latest";
      const candidateModels = Array.from(
        new Set([
          preferredModel,
          "gemini-flash-lite-latest",
          "gemini-3.5-flash-lite",
          "gemini-3.1-flash-lite",
          "gemini-3.5-flash",
          "gemini-3.8-flash",
          "gemini-3.7-flash",
          "gemini-flash-latest",
          "gemini-pro-latest",
        ].filter((m) => m !== "gemini-2.5-flash" && m !== "gemini-2.5-flash-lite" && m !== "gemini-2.0-flash"))
      );

      let lastError: Error | null = null;

      for (const model of candidateModels) {
        const reqController = new AbortController();
        const reqTimeout = setTimeout(() => reqController.abort(), 25000);

        try {
          await reserveAiCall();
          console.log(`[AI GEMINI] API 호출 시작 - 모델: ${model} | 대상 기사: "${cleanInputTitle.slice(0, 40)}"`);
          const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;

          const response = await fetch(geminiEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [{ text: `${SYSTEM_PROMPT}\n\n${userPrompt}` }],
                },
              ],
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 8192,
                responseMimeType: "application/json",
              },
            }),
            signal: reqController.signal,
          });

          clearTimeout(reqTimeout);

          if (response.ok) {
            const data = await response.json();
            rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
            if (rawContent) {
              console.log(`[AI GEMINI SUCCESS] API 응답 수신 성공 (모델: ${model})`);
              break;
            }
          } else {
            const errText = await response.text();
            console.warn(
              `[AI GEMINI WARNING] 모델 ${model} 호출 실패 (${response.status}): ${errText.slice(0, 100)}... 다음 대체 모델로 전환`
            );
            lastError = new Error(`Google Gemini API error (${response.status}): ${errText.slice(0, 150)}`);

            if (response.status === 503 || response.status === 429) {
              await new Promise((resolve) => setTimeout(resolve, 1500));
            }
          }
        } catch (modelErr: unknown) {
          clearTimeout(reqTimeout);
          const msg = modelErr instanceof Error ? modelErr.message : String(modelErr);
          console.warn(`[AI GEMINI WARNING] 모델 ${model} 예외 발생: ${msg}... 다음 대체 모델로 전환`);
          lastError = modelErr instanceof Error ? modelErr : new Error(msg);
          if (msg.includes("DAILY_AI_CALL_LIMIT_REACHED") || msg.includes("NEON_REQUIRED")) break;
        }
      }

      if (!rawContent && lastError) {
        throw lastError;
      }
    }
    // 2-B. Anthropic Claude API 분기 처리
    else if (anthropicKey || (openaiKey && openaiKey.startsWith("sk-ant-"))) {
      await reserveAiCall();
      const apiKey = anthropicKey || openaiKey;
      const model = process.env.AI_MODEL || "claude-3-5-sonnet-20241022";

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey!,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 2000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Anthropic API error (${response.status}): ${errText.slice(0, 200)}`);
      }

      const data = await response.json();
      rawContent = data.content?.[0]?.text || "";
    }
    // 2-C. OpenAI API 분기 처리
    else {
      await reserveAiCall();
      const apiKey = openaiKey;
      const baseUrl = process.env.AI_API_BASE_URL || "https://api.openai.com/v1";
      const model = process.env.AI_MODEL || "gpt-4o-mini";

      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.7,
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API error (${response.status}): ${errorText.slice(0, 200)}`);
      }

      const data = await response.json();
      rawContent = data.choices?.[0]?.message?.content || "";
    }

    if (!rawContent) {
      throw new Error("AI 응답 본문이 비어 있습니다.");
    }

    let cleanedJson = rawContent
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const firstBrace = cleanedJson.indexOf("{");
    const lastBrace = cleanedJson.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleanedJson = cleanedJson.slice(firstBrace, lastBrace + 1);
    }

    let parsed: AiRewritePayload;
    try {
      parsed = JSON.parse(cleanedJson) as AiRewritePayload;
    } catch {
      // JSON 문자열 리터럴(큰따옴표 내부)에 언이스케이프된 실제 개행/탭 문자가 있는 경우 자동 복원
      let inString = false;
      let isEscaped = false;
      let repaired = "";
      for (let i = 0; i < cleanedJson.length; i++) {
        const char = cleanedJson[i];
        if (char === '"' && !isEscaped) {
          inString = !inString;
          repaired += char;
        } else if (inString && char === "\n") {
          repaired += "\\n";
        } else if (inString && char === "\r") {
          repaired += "\\r";
        } else if (inString && char === "\t") {
          repaired += "\\t";
        } else {
          repaired += char;
        }
        isEscaped = char === "\\" && !isEscaped;
      }

      // 후행 콤마(trailing commas) 정리
      repaired = repaired.replace(/,\s*([\]}])/g, "$1");
      parsed = JSON.parse(repaired) as AiRewritePayload;
    }

    if (!parsed || !parsed.title || !parsed.content || !parsed.summary) {
      throw new Error("AI 응답에 필수 필드(title, content, summary)가 누락되었습니다.");
    }

    const assignedCategory = (raw.category && (ALLOWED_CATEGORIES as readonly string[]).includes(raw.category))
      ? (raw.category as ArticleCategory)
      : normalizeCategory(parsed.category || raw.category);

    // 품질 검증 게이트 통과 및 자동 정제 (고정 태그 및 언론사 찌꺼기 100% 제거)
    const sanitizedAiTitle = cleanseHeadline(parsed.title);
    const sanitizedAiSummary = stripMediaAndPortalTags(parsed.summary);
    const sanitizedAiContent = stripMediaAndPortalTags(parsed.content);

    // FAQ 구조화 데이터 안전 파싱 및 정제
    let parsedFaq: ArticleFaqItem[] | undefined = undefined;
    if (Array.isArray(parsed.faq) && parsed.faq.length > 0) {
      parsedFaq = parsed.faq
        .filter((item: unknown) => item && typeof item === "object" && "question" in item && "answer" in item)
        .map((item: { question: string; answer: string }) => ({
          question: stripMediaAndPortalTags(String(item.question)).trim(),
          answer: stripMediaAndPortalTags(String(item.answer)).trim(),
        }))
        .filter((item: { question: string; answer: string }) => item.question.length > 3 && item.answer.length > 5);
    }

    // 슬러그 안정화: AI가 생성한 슬러그가 유효하지 않거나 무의미한 해시(brief-xxx 등)인 경우 지능형 슬러그로 강제 보정
    let finalSlug = "";
    if (parsed.slug && typeof parsed.slug === "string") {
      const candidate = parsed.slug
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
      const isMeaningful =
        !candidate.startsWith("brief-") &&
        !candidate.startsWith("article-") &&
        !candidate.startsWith("news-") &&
        candidate.length >= 6 &&
        candidate.split("-").length >= 2 &&
        !/^[a-z0-9]{4,8}$/.test(candidate);
      if (isMeaningful) {
        finalSlug = candidate;
      }
    }
    if (!finalSlug) {
      finalSlug = createEnglishSlug(sanitizedAiTitle, assignedCategory);
    }

    const validated = verifyAndSanitizeArticle({
      title: sanitizedAiTitle,
      slug: finalSlug,
      summary: sanitizedAiSummary,
      content: sanitizedAiContent,
      category: assignedCategory,
      metaTitle: parsed.metaTitle ? cleanseHeadline(parsed.metaTitle) : null,
      metaDescription: parsed.metaDescription ? stripMediaAndPortalTags(parsed.metaDescription) : null,
    });

    // CTA 버튼 성격 결정: 오직 '정책·지원금' 카테고리 기사만 'subsidy' 가능, 그 외는 무조건 'general'
    const isPolicySubsidyCat = assignedCategory === "정책·지원금" || assignedCategory.includes("정책") || assignedCategory.includes("지원금");
    const finalCtaType: "subsidy" | "general" = isPolicySubsidyCat
      ? (parsed.ctaType === "subsidy" || parsed.ctaType === "general"
          ? parsed.ctaType
          : determineCtaType(assignedCategory, sanitizedAiTitle, sanitizedAiContent))
      : "general";

    // 대표 실사 이미지 테마 태그 결정 ('housing' | 'finance' | 'youth' | 'policy' | 'economy')
    let finalImageTheme: ImageTheme = "policy";
    const validThemes: ImageTheme[] = ["housing", "finance", "youth", "policy", "economy", "tech", "society"];
    if (parsed.imageTheme && validThemes.includes(parsed.imageTheme as ImageTheme)) {
      finalImageTheme = parsed.imageTheme as ImageTheme;
    } else {
      finalImageTheme = detectImageTheme(undefined, assignedCategory, sanitizedAiTitle, sanitizedAiContent);
    }

    // 핵심 지원 대상 뱃지 결정 (AI 응답 뱃지 우선, 미응답 시 자동 추출기)
    let finalHighlightBadge = "";
    if (parsed.highlightBadge && typeof parsed.highlightBadge === "string" && parsed.highlightBadge.trim().length >= 4) {
      finalHighlightBadge = stripMediaAndPortalTags(parsed.highlightBadge).replace(/^💡\s*/, "").trim();
    } else {
      const cardBadge = extractCardBadge(
        validated.sanitized.title,
        validated.sanitized.content,
        validated.sanitized.category
      );
      finalHighlightBadge = cardBadge.badgeText.replace(/^💡\s*/, "").trim();
    }

    // 카드뉴스 전용 헤드라인 card_title 추출 및 정제 (12~16자 내외, 괄호/잡음 완전 제거)
    let finalCardTitle = "";
    if (parsed.card_title && typeof parsed.card_title === "string") {
      finalCardTitle = cleanseCardTitle(parsed.card_title);
    }
    if (!finalCardTitle || finalCardTitle.length < 4) {
      finalCardTitle = cleanseCardTitle(validated.sanitized.title);
    }

    return {
      title: validated.sanitized.title,
      card_title: finalCardTitle,
      slug: validated.sanitized.slug,
      summary: validated.sanitized.summary,
      content: validated.sanitized.content,
      category: validated.sanitized.category,
      metaTitle: validated.sanitized.metaTitle || `${validated.sanitized.title} | Brief Post`,
      metaDescription: validated.sanitized.metaDescription || validated.sanitized.summary.replace(/\n/g, " ").slice(0, 130),
      faq: parsedFaq && parsedFaq.length > 0 ? parsedFaq : undefined,
      ctaType: finalCtaType,
      imageTheme: finalImageTheme,
      highlightBadge: finalHighlightBadge,
    };
  } catch (error: unknown) {
    clearTimeout(timeoutId);
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[AI Error] AI 기사 재작성 호출 실패, 카테고리별 맞춤 폴백 엔진으로 자동 전환:", msg);
    return generateFallbackParaphrase(raw);
  }
}

/**
 * AI API 미설정 또는 장애 시 가동되는 카테고리별 맞춤형 지능형 패러프레이징 폴백 엔진
 * 기사 제목 및 카테고리에 완벽히 일치하는 소제목과 문맥을 지능적으로 합성
 */
export function generateFallbackParaphrase(raw: RawArticleInput): RewrittenArticleResult {
  const cleanTitle = stripMediaAndPortalTags(cleanseHeadline(sanitizePlainText(raw.title || "")));
  const finalCategory = normalizeCategory(raw.category);

  // 자연스러운 정통 경제·정책 완결형 헤드라인 (말줄임표 절삭 없는 온전한 문장 보존)
  const title = cleanTitle;

  const slug = createEnglishSlug(cleanTitle, finalCategory);

  // 본문 및 언론사/포털 태그 정제
  const pureText = stripMediaAndPortalTags(sanitizePlainText(raw.content || ""));
  const sentences = pureText
    .split(/(?<=[.?!])\s+/)
    .map((s) => stripMediaAndPortalTags(s).trim())
    .filter((s) => s.length >= 15 && /[가-힣]/.test(s) && !s.includes("http"));

  // 3줄 요약 문장 (1. 핵심 내용 -> 2. 세부 내용/수치 -> 3. 확인·일정)
  let rawS1 = sentences[0] || `${cleanTitle} 관련 새 공식 안내가 나왔어요.`;
  // 만약 s1에 도메인이나 불완전한 문장 끝단이 남아있다면 정제
  rawS1 = stripMediaAndPortalTags(rawS1).replace(/[a-zA-Z0-9.-]+\.(?:com|co\.kr|net|org|kr)/gi, "").trim();
  if (!/[.?!]$/.test(rawS1)) {
    rawS1 += ".";
  }

  const s1 = rawS1;
  const s2 =
    sentences[1] ||
    "자격 기준과 적용 범위가 구체적으로 정리돼 있어 해당 여부를 미리 가려 볼 수 있어요.";
  const s3 =
    sentences[2] ||
    "세부 일정과 제출 서류는 공식 공고문 기준으로 한 번 더 확인해 두는 편이 안전해요.";

  // 3줄 요약 정규화
  const { summary } = normalizeThreeLineSummary(`${s1}\n${s2}\n${s3}`, pureText, title);

  // 카테고리별 맞춤 4단계 블로그형 심층 롱폼 본문 구성 (최소 1,300자 ~ 1,800자 보장)
  let content = "";

  if (finalCategory === "정책·지원금") {
    content = `
## 먼저 핵심만 짚어 볼게요

${s1}

지원금 공고가 나올 때마다 서류가 복잡해 보여서 미루다가 기한을 놓치는 경우가 적지 않아요. 그래서 ${cleanTitle} 공고에서 꼭 봐야 할 자격 기준과 신청 순서, 반려되기 쉬운 부분만 추려 정리했어요.

예산이 정해진 사업은 접수 시점에 따라 일찍 닫히기도 하거든요. 신청 날짜와 제외 조건을 미리 체크해 두면 훨씬 수월해요.

### 신청 전 가볍게 확인해 볼 항목
- [ ] 공고일 기준으로 영업 또는 거주 요건을 채우고 있는지
- [ ] 소득·매출이 해당 사업 기준 안에 들어오는지
- [ ] 최근 1년 안에 같은 목적의 지원금을 받지 않았는지
- [ ] 주민등록등본, 사업자등록증명원 같은 서류를 바로 뗄 수 있는지

## 누가 신청할 수 있나요

자격은 소득이나 매출, 연령, 사업장 상태처럼 몇 가지 기준으로 나뉘어요. 여기서 많이들 헷갈리더라고요.

- 소득 및 매출 기준: 중위소득 구간이나 최근 분기 매출 증빙이 기준 안에 들어가야 해요.
- 계층별 조건: 청년, 소상공인, 신혼부부, 고령자 등 사업마다 대상이 달라요.
- 등록 요건: 공고일 현재 관할 지자체나 국내에 정상 등록되어 있어야 해요.
- 중복 수급 확인: 비슷한 지원금을 이미 받고 있다면 일부 감액되거나 제외될 수 있어요.

${s2} 행정정보 공동이용에 동의하면 전산으로 자동 조회되는 항목이 많아 서류 부담이 줄어요.

## 어떤 점이 달라지고 얼마나 줄어드나요

세부 한도와 금리, 기간은 공고 회차와 업종에 따라 달라요. 이전 기준과 나란히 놓고 보면 흐름을 잡기 쉬워요.

| 항목 | 이전 기준 | 바뀐 기준 | 비고 |
| :--- | :--- | :--- | :--- |
| 지원 한도 | 회당 최대 1,000만 원 | 공고별 상향 구간 확인 필요 | 업종·규모별 차등 |
| 금리·조건 | 일반 시중 조건 대비 우대 | 정책 우대 기준 적용 | 심사 결과별 상이 |
| 이용 기간 | 단기 위주 | 거치·분할상환 병행 | 공고문 확인 |

막상 계산해 보면 한도 숫자보다 거치 기간과 상환 조건에서 체감 차이가 더 커요. 내 상황에 맞는 실제 조건은 반드시 최신 공고문과 기관 안내에서 다시 확인해 주세요.

## 어디서 어떻게 신청하나요

온라인 포털에서 대부분 접수할 수 있어요.

- 온라인 접수: [정부24](https://www.gov.kr), [복지로](https://www.bokjiro.go.kr), [소상공인정책자금](https://ols.semas.or.kr) 등 해당 기관 누리집
- 연동 서류: 행정정보 연계에 동의하면 등본·사업자등록증명원 일부가 자동으로 불러와져요.
- 방문 접수: 온라인이 어렵다면 거주지 행정복지센터나 소상공인 지역센터에서 안내받을 수 있어요.

${s3}

## 접수할 때 반려되기 쉬운 부분

서류 하나 때문에 며칠이 밀리는 일이 잦아요. 내기 전에 네 가지만 짚어 보세요.

- 서류 발급일: 등본·납부확인서 등은 보통 신청일 기준 1개월 이내 발급분만 인정해요.
- 중복 수급: 같은 목적의 타 지원사업을 받고 있으면 보류되거나 반려돼요.
- 마이데이터 동의: 정보제공 동의를 빠뜨리면 전산 조회가 멈춰 심사가 늦어져요.
- 마감일 접속 몰림: 마감 당일에는 사이트가 느려지기 쉬우니 하루 이틀 전에 먼저 내 두는 편이 좋아요.
    `.trim();

  } else if (finalCategory === "부동산·세제") {
    content = `
## 먼저 핵심만 짚어 볼게요

${s1}

세법과 청약 기준은 한 줄 차이로 부담 금액이 크게 달라지곤 해요. ${cleanTitle} 관련 내용에서 놓치기 쉬운 조건과 신고 기한을 차분하게 정리했어요.

### 내 상황 먼저 점검하기
- [ ] 본인 및 세대원이 무주택자인지, 1세대 1주택자인지
- [ ] 대상 주택의 공시가격이나 실거래가가 기준선 안에 있는지
- [ ] 청약통장 가입 기간과 납입 횟수가 요건을 채우는지
- [ ] DSR·LTV 한도 안에서 자금 계획이 서 있는지

## 적용 대상은 어떻게 나뉘나요

주택 보유 수와 취득 가액, 보유 기간에 따라 세율과 자격이 달라져요.

- 무주택 실수요자: 생애 최초 구입 여부와 무주택 기간이 주요 기준이에요.
- 1주택 갈아타기 세대: 일시적 2주택 처분 기한 안에 기존 집을 파는지 확인해야 해요.
- 청약 기준: 무주택 기간, 부양가족 수, 통장 가입 기간으로 가점과 추첨이 나뉘어요.
- 정책 대출: 부부합산 소득과 주택 가격 기준이 함께 들어가요.

${s2} 부양가족의 주소 분리 여부나 세대원 주택 소유 이력 때문에 부적격이 나는 일이 많으니 계약 전에 꼭 확인해 보세요.

## 어떤 기준으로 신고하고 확인하나요

청약과 세금 감면은 공식 전산망에서 처리해요.

- 청약 조회·접수: [청약홈](https://www.applyhome.co.kr)
- 취득세·지방세 신고: 취득 후 60일 이내 관할 지자체 세무과 또는 [위택스](https://www.wetax.go.kr)
- 정책 대출 안내: 주택도시기금과 한국주택금융공사 공식 누리집

${s3}

## 계약 전에 놓치기 쉬운 점

- 계약일과 잔금일 기준: 개정 세법 시행일 전에 계약한 물건은 종전 규정이 적용될 수 있어요.
- 세대 분리 여부: 부모님과 같은 세대로 되어 있으면 다주택으로 잡힐 수 있어요.
- 감면 후 실거주 의무: 전입 기한이나 매도 제한 기간을 어기면 감면세액이 추징돼요.
- 자금조달계획서 증빙: 잔액증명서나 차용증 같은 소명 자료를 미리 챙겨 두면 깔끔해요.
    `.trim();

  } else if (finalCategory === "금융·경제") {
    content = `
## 먼저 핵심만 짚어 볼게요

${s1}

금리나 대출 조건이 바뀔 때 막상 내 통장과 이자에 어떤 영향이 있는지부터 궁금해지잖아요. ${cleanTitle} 소식에서 챙겨야 할 기준과 유의할 점을 알기 쉽게 풀었어요.

### 내 대출·예금 점검 항목
- [ ] 지금 쓰는 대출이 변동금리인지 고정금리인지 알고 있는지
- [ ] 최근 6개월 동안 연체 없이 정상 거래를 이어 왔는지
- [ ] 대환대출 비교 창구에서 실제 갈아타기 금리를 확인해 봤는지
- [ ] 서민금융이나 정책금융 지원 대상에 들어가는지

## 가계와 사업자 지갑에 닿는 변화

금리 조건이 움직이면 이자 부담과 예적금 선택 기준도 함께 바뀌어요.

- 이자 비용: 대출 금리 조정이나 대환 상품으로 월 상환 부담을 줄일 여지가 생겨요.
- 예적금 이동: 수신 금리가 달라지면 파킹통장과 정기예금 사이에서 조건을 다시 비교하게 돼요.
- 신용 관리: 성실 상환 이력과 우대 조건을 함께 보는 상품이 늘고 있어요.

${s2} 변동금리와 고정금리 차이를 꼼꼼히 따져 보고 상환 계획을 잡는 편이 좋아요.

## 어디서 조회하고 상담할 수 있나요

- 금리 비교: 금융결제원 대환대출 인프라, 주요 핀테크 공식 앱
- 공공 상담: [서민금융진흥원](https://www.kinfa.or.kr), 1397 서민금융콜센터
- 은행 창구: 주거래 시중은행 모바일 앱 정책 금융 메뉴

${s3}

## 갈아타기 전에 꼭 볼 것

- 사칭 문자 주의: 정부나 금융기관은 문자·전화로 앱 설치나 선입금을 요구하지 않아요.
- 중도상환수수료 계산: 남은 기간 수수료와 줄어드는 이자를 나란히 빼 보세요.
- DSR 한도 점검: 안 쓰는 카드론이나 마이너스통장 한도가 새 대출 한도를 깎기도 해요.
    `.trim();

  } else if (finalCategory === "테크·IT") {
    content = `
## 먼저 핵심만 짚어 볼게요

${s1}

새 기능이나 도구 소식이 쏟아질 때는 결국 내 작업 시간을 줄여 주는지, 지금 쓰는 환경에서 잘 돌아가는지가 가장 궁금하잖아요. ${cleanTitle} 내용에서 실제로 써먹을 수 있는 부분만 골라 정리했어요.

### 도입 전에 볼 항목
- [ ] 지금 쓰는 기기나 OS가 새 기능을 지원하는지
- [ ] 매주 반복하는 작업 가운데 자동화할 구간이 있는지
- [ ] 월 구독료나 인프라 비용이 예산 안에 들어오는지
- [ ] 보안 업데이트와 백업 준비가 되어 있는지

## 실제로 달라지는 점

- 작업 흐름 단순화: 반복 정리나 수작업 단계가 줄어 실무 시간이 남아요.
- 진입 장벽 완화: 복잡한 명령어 대신 자연어나 버튼으로 처리하는 구간이 넓어져요.
- 연동성: 기존에 쓰던 업무 도구와 API로 묶기 쉬워지고 있어요.
- 보안과 권한: 암호화와 접근 권한 관리가 기본 옵션으로 들어가요.

${s2} 환경마다 설정 방법이 조금씩 다르니 공식 문서의 권장 사양부터 확인하는 편이 안전해요.

## 업데이트와 설치 경로

- 공식 스토어: App Store, Google Play 또는 개발사 공식 웹사이트
- 권장 환경: 최신 보안 패치가 적용된 OS
- 변경 내역: 공식 블로그와 릴리스 노트

${s3}

## 업데이트 전에 챙길 것

- 파일 백업: 큰 업데이트 전에는 중요 작업 파일을 클라우드나 외장 저장장치에 먼저 옮겨 두세요.
- 확장 기능 호환성: 기존 플러그인과 충돌이 없는지 릴리스 노트를 확인하세요.
- 권한 정리: 꼭 필요하지 않은 백그라운드 권한과 알림은 꺼 두는 편이 깔끔해요.
    `.trim();

  } else {
    content = `
## 먼저 핵심만 짚어 볼게요

${s1}

생활과 맞닿은 공공·문화 안내일수록 일정과 대상 기준을 놓치기 쉬워요. ${cleanTitle}에서 확인해야 할 내용만 간결하게 정리했어요.

### 확인해 볼 항목
- [ ] 내가 살거나 일하는 지역에서 해당되는 안내인지
- [ ] 정해진 접수 기간이나 운영 일정이 맞는지
- [ ] 필요한 신분증이나 증빙 서류가 준비되어 있는지
- [ ] 공식 누리집에서 최신 공지를 확인했는지

## 생활에서 체감되는 부분

- 접근성: 행정 서비스나 문화 프로그램 이용 절차가 예전보다 간결해져요.
- 대상별 지원: 어르신, 다문화 가구, 1인 가구 등을 위한 별도 안내가 함께 붙어요.
- 현장 기준: 안전과 위생 점검 항목이 더 분명해져요.

${s2}

## 어디서 신청하고 문의하나요

- 공식 창구: 관할 시·도청 누리집과 공공 예약 포털
- 문의: 120 다산콜센터 또는 담당 지자체 부서

${s3}

## 방문 전에 챙길 것

- 신분증 준비: 현장 확인이 필요한 경우가 많으니 모바일 신분증이나 실물 신분증을 챙겨 가세요.
    `.trim();
  }


  // 최종 무결성 검증 통과
  const validated = verifyAndSanitizeArticle({
    title,
    slug,
    summary,
    content,
    category: finalCategory,
    metaTitle: `${title} | Brief Post`,
    metaDescription: `${s1.slice(0, 90)} 핵심 기준과 신청 시 챙길 점을 알기 쉽게 정리했어요.`,
  });

  // 카테고리별 맞춤 FAQ 구성 (구글 FAQPage 스키마 대응)
  let defaultFaq: ArticleFaqItem[] = [];

  if (finalCategory === "정책·지원금" || finalCategory === "부동산·세제") {
    defaultFaq = [
      {
        question: `${title.slice(0, 25)}의 지원 대상은 어떻게 되나요?`,
        answer: "공고된 연령, 소득, 가구 요건에 맞는 대상자를 기준으로 선발해요. 자세한 기준은 공식 신청처와 담당 기관 안내에서 확인해 보세요.",
      },
      {
        question: "신청 방법과 준비할 서류는 무엇인가요?",
        answer: "공식 웹사이트에서 온라인으로 신청하거나 관할 기관에 방문해 접수할 수 있어요. 신분증과 자격 증빙 서류를 미리 챙겨 두면 편해요.",
      },
      {
        question: "심사 진행 상황은 어디서 보나요?",
        answer: "접수 마감 뒤 서류 심사를 거쳐 개별 안내해요. 공식 포털 마이페이지에서 실시간 상태를 조회할 수 있어요.",
      },
    ];
  } else if (finalCategory === "금융·경제") {
    defaultFaq = [
      {
        question: `${title.slice(0, 25)} 이슈가 가계와 금융에 어떤 영향을 주나요?`,
        answer: "대출 금리와 이자 부담, 예적금 수익률에 직접 닿는 변화예요. 지금 쓰는 상품 조건과 나란히 비교해 보는 편이 좋아요.",
      },
      {
        question: "소비자가 먼저 챙겨야 할 유의점은 무엇인가요?",
        answer: "확인되지 않은 소문보다 중앙은행과 금융당국 공식 발표를 먼저 보고, 금리 변동에 맞춰 상환 계획을 점검해 두세요.",
      },
    ];
  } else if (finalCategory === "테크·IT") {
    defaultFaq = [
      {
        question: `${title.slice(0, 25)}에서 예전과 가장 크게 달라진 점은 무엇인가요?`,
        answer: "작업 단계를 줄이고 기존 도구와 연동하기 쉽게 다듬은 점이 가장 큰 차이예요. 권장 사양과 보안 설정을 함께 확인해 보세요.",
      },
      {
        question: "언제부터 써 볼 수 있나요?",
        answer: "개발사 일정에 따라 순차 배포돼요. 공식 블로그와 개발자 문서에서 적용 일정을 확인할 수 있어요.",
      },
    ];
  } else {
    defaultFaq = [
      {
        question: `${title.slice(0, 25)}에서 가장 많이 헷갈리는 부분은 무엇인가요?`,
        answer: "적용 지역과 운영 기간, 신분 확인 기준이 자주 달라져요. 방문이나 접수 전에 공식 누리집 공지를 먼저 확인해 두세요.",
      },
      {
        question: "자세한 문의는 어디로 하면 되나요?",
        answer: "관할 시·도청 누리집이나 담당 부서, 120 다산콜센터로 문의하면 가장 정확하게 안내받을 수 있어요.",
      },
    ];
  }

  const cardBadge = extractCardBadge(
    validated.sanitized.title,
    validated.sanitized.content,
    validated.sanitized.category
  );

  return {
    title: validated.sanitized.title,
    card_title: cleanseCardTitle(validated.sanitized.title),
    slug: validated.sanitized.slug,
    summary: validated.sanitized.summary,
    content: validated.sanitized.content,
    category: validated.sanitized.category,
    metaTitle: validated.sanitized.metaTitle || `${title} | Brief Post`,
    metaDescription: validated.sanitized.metaDescription || `${s1.slice(0, 90)} 심층 분석`,
    faq: defaultFaq,
    ctaType: determineCtaType(finalCategory, title, content),
    imageTheme: detectImageTheme(undefined, finalCategory, title, content),
    highlightBadge: cardBadge.badgeText,
  };
}

const KOREAN_KEYWORD_MAP: Array<{ regex: RegExp; en: string }> = [
  // 지역
  { regex: /부산/g, en: "busan" },
  { regex: /서울/g, en: "seoul" },
  { regex: /경기/g, en: "gyeonggi" },
  { regex: /인천/g, en: "incheon" },
  { regex: /대구/g, en: "daegu" },
  { regex: /대전/g, en: "daejeon" },
  { regex: /광주/g, en: "gwangju" },
  { regex: /울산/g, en: "ulsan" },
  { regex: /강원/g, en: "gangwon" },
  { regex: /충북|충청북도/g, en: "chungbuk" },
  { regex: /충남|충청남도/g, en: "chungnam" },
  { regex: /전북|전라북도/g, en: "jeonbuk" },
  { regex: /전남|전라남도/g, en: "jeonnam" },
  { regex: /경북|경상북도/g, en: "gyeongbuk" },
  { regex: /경남|경상남도/g, en: "gyeongnam" },
  { regex: /제주/g, en: "jeju" },
  { regex: /세종/g, en: "sejong" },

  // 수혜 대상
  { regex: /소상공인|자영업자|소진공|골목상권/g, en: "small-business" },
  { regex: /중소기업|중기부/g, en: "sme" },
  { regex: /벤처기업|스타트업/g, en: "startup" },
  { regex: /청년|대학생/g, en: "youth" },
  { regex: /신혼부부/g, en: "newlywed" },
  { regex: /고령자|어르신|노인/g, en: "senior" },
  { regex: /구직자|취업준비|실업/g, en: "job-seeker" },
  { regex: /근로자|직장인|노동자/g, en: "worker" },
  { regex: /무주택/g, en: "non-homeowner" },
  { regex: /임차인|세입자/g, en: "tenant" },
  { regex: /임대인/g, en: "landlord" },
  { regex: /다자녀/g, en: "multi-child" },

  // 지원 및 정책 키워드
  { regex: /에너지\s*바우처/g, en: "energy-voucher" },
  { regex: /바우처/g, en: "voucher" },
  { regex: /에너지/g, en: "energy" },
  { regex: /지원금|보조금|장려금/g, en: "subsidy" },
  { regex: /정책자금|경영안정자금/g, en: "policy-fund" },
  { regex: /환급(?:금)?/g, en: "refund" },
  { regex: /장학금/g, en: "scholarship" },
  { regex: /우대\s*금리|저리/g, en: "low-rate" },
  { regex: /대출/g, en: "loan" },
  { regex: /금리/g, en: "rate" },
  { regex: /감면|면제/g, en: "reduction" },
  { regex: /복지/g, en: "welfare" },
  { regex: /수당/g, en: "allowance" },
  { regex: /패스/g, en: "pass" },
  { regex: /연금/g, en: "pension" },
  { regex: /일자리|고용/g, en: "employment" },

  // 부동산 & 세제
  { regex: /아파트/g, en: "apartment" },
  { regex: /주택|주거/g, en: "housing" },
  { regex: /청약/g, en: "subscription" },
  { regex: /분양/g, en: "presale" },
  { regex: /전세/g, en: "jeonse" },
  { regex: /월세/g, en: "monthly-rent" },
  { regex: /재건축/g, en: "reconstruction" },
  { regex: /재개발/g, en: "redevelopment" },
  { regex: /양도세/g, en: "capital-gains-tax" },
  { regex: /취득세/g, en: "acquisition-tax" },
  { regex: /종부세/g, en: "real-estate-tax" },
  { regex: /세금|세제/g, en: "tax" },

  // 경제 & 금융
  { regex: /기준금리/g, en: "base-rate" },
  { regex: /물가/g, en: "inflation" },
  { regex: /주식|증시|코스피/g, en: "stock" },
  { regex: /환율/g, en: "exchange-rate" },
  { regex: /한국은행/g, en: "bok" },
  { regex: /수출/g, en: "export" },
  { regex: /투자/g, en: "investment" },
  { regex: /가상자산|코인|비트코인/g, en: "crypto" },

  // 테크 & IT
  { regex: /인공지능|생성형\s*ai/g, en: "ai" },
  { regex: /반도체/g, en: "semiconductor" },
  { regex: /클라우드/g, en: "cloud" },
  { regex: /보안/g, en: "security" },
  { regex: /소프트웨어/g, en: "software" },
  { regex: /플랫폼/g, en: "platform" },
  { regex: /모바일/g, en: "mobile" },

  // 행정 & 액션
  { regex: /공고|발표|개시/g, en: "notice" },
  { regex: /신청|접수/g, en: "apply" },
  { regex: /모집/g, en: "recruit" },
  { regex: /확대|개편/g, en: "expand" },
];

/**
 * 한글/혼합 제목을 기반으로 안정적이고 의미 있는 영문 슬러그를 생성
 * - 기사 핵심 키워드를 기반으로 한 의미 있는 영문 슬러그(예: busan-small-business-energy-voucher-2026) 우선 생성
 * - 변환 실패 시에도 category-date-keyword 형태의 규칙적인 슬러그 생성 (무의미한 brief-yr4y5 등 해시 원천 차단)
 */
export function createEnglishSlug(title: string, category?: string): string {
  const clean = sanitizePlainText(title);

  // 1. 연도 추출 (예: 2026, 2025 등)
  const yearMatch = clean.match(/\b(202[4-9]|203[0-9])\b/);
  const year = yearMatch ? yearMatch[1] : "";

  // 2. 제목 내 기존 영문 단어 추출
  const existingEnglishWords = clean
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !["the", "and", "for", "with", "this", "that", "from"].includes(w));

  // 3. 한글 키워드 사전 매핑
  const mappedTokens: string[] = [];
  for (const item of KOREAN_KEYWORD_MAP) {
    if (item.regex.test(clean)) {
      if (!mappedTokens.includes(item.en)) {
        mappedTokens.push(item.en);
      }
    }
  }

  // 4. 결합 및 우선순위 토큰 구성
  const allTokens = [...mappedTokens, ...existingEnglishWords];
  const uniqueTokens = Array.from(new Set(allTokens)).filter(Boolean);

  // 연도가 있고 아직 토큰에 없다면 추가
  if (year && !uniqueTokens.includes(year)) {
    uniqueTokens.push(year);
  }

  // 의미 있는 토큰이 2개 이상 모인 경우: 결합하여 안정적 슬러그 반환
  if (uniqueTokens.length >= 2) {
    const slugBase = uniqueTokens.slice(0, 5).join("-");
    return slugBase.toLowerCase();
  }

  // 5. 토큰이 부족할 경우: 규칙적인 category-date-keyword 형태 생성
  const catKey = (category || "").trim();
  let categorySlug = "policy-subsidy";
  if (catKey.includes("부동산") || catKey.includes("세제")) categorySlug = "real-estate-tax";
  else if (catKey.includes("금융") || catKey.includes("경제")) categorySlug = "finance-economy";
  else if (catKey.includes("테크") || catKey.includes("IT")) categorySlug = "tech-it";
  else if (catKey.includes("사회") || catKey.includes("문화")) categorySlug = "society-culture";
  else if (catKey.includes("정책") || catKey.includes("지원금")) categorySlug = "policy-subsidy";

  // 날짜 생성 (YYYYMMDD)
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;

  const fallbackKeyword = uniqueTokens[0] || (clean.length > 0 ? "guide" : "notice");
  return `${categorySlug}-${dateStr}-${fallbackKeyword}`;
}
