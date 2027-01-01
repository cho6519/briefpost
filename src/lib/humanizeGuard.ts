/**
 * BriefPost Humanize Guard
 *
 * connect-ai-writer (MIT, CONNECT AI LAB) 의 humanize.json / banned.json / lib/humanize.mjs
 * 규칙을 Next.js / TypeScript 런타임에서 외부 파일 의존성 없이 실행할 수 있도록 이식한 모듈입니다.
 *
 * 측정 항목:
 * - 한국어 번역투 (~에 대해, ~을 통해, ~에 있어서, 이중 피동, 명사+진행하다 등)
 * - AI 연출/상투 문구/부풀리기/모호한 주어/흐리기/접속어/쉼표 습관
 * - 장식용 볼드 도배(bold-pile), 본문 이모지, 긴 대시(—)
 * - 금지 표현(banned.ko.banned)
 * - 리듬(문장 길이 균일, 같은 어미 4연속, 합니다/해요/한다 말투 혼용)
 * - 재작성 전후 팩트 보존 검증 (숫자·큰따옴표 인용구)
 */

export interface HumanizePattern {
  id: string;
  family: string;
  severity: "strong" | "medium";
  rx: RegExp;
  hint: string;
  minCount?: number;
}

export interface HumanizeFinding {
  line: number;
  col: number;
  match: string;
  id: string;
  family: string;
  severity: "strong" | "medium";
  hint: string;
}

export interface HumanizeRhythmIssue {
  id: "flat-rhythm" | "same-ending" | "mixed-register";
  family: string;
  severity: "medium";
  hint: string;
}

export interface HumanizeReport {
  findings: HumanizeFinding[];
  rhythm: HumanizeRhythmIssue[];
  bannedHits: string[];
  score: number;
  grade: "human" | "some-tells" | "ai";
  stats: {
    chars: number;
    sentences: number;
    meanLength: number;
    spread: number;
    registers: { formal: number; polite: number; plain: number };
    boldCount: number;
  };
}

export interface FactPreservationResult {
  kept: boolean;
  missingNumbers: string[];
  addedNumbers: string[];
  missingQuotes: string[];
}

const WEIGHT = { strong: 3, medium: 1 } as const;

export const KO_BANNED_PHRASES: readonly string[] = [
  "에 대해 알아보겠습니다",
  "에 대해서 알아보겠습니다",
  "알아보도록 하겠습니다",
  "살펴보도록 하겠습니다",
  "살펴보겠습니다",
  "알아보겠습니다",
  "이를 통해",
  "이를 통해서",
  "함으로써",
  "에 있어서",
  "되어집니다",
  "되어진",
  "하는 것이 가능합니다",
  "혁신적인",
  "획기적인",
  "강력한 기능",
  "놀라운",
  "게임 체인저",
  "게임체인저",
  "차원이 다른",
  "극대화",
  "시너지",
  "여정",
  "세계로 초대합니다",
  "지금 바로",
  "결론적으로",
  "요약하자면",
  "정리하자면",
  "핵심 포인트",
  "당신",
  "여러분의 성공을 응원합니다",
  "많은 분들이 어려움을 겪",
  "필자",
  "본 글에서는",
  "본 포스팅에서는",
  "다음과 같습니다",
  "중요한 역할을 합니다",
  "빼놓을 수 없는",
  "한 단계 더 나아가",
  "인사이트를 얻",
  "새로운 지평",
  "패러다임",
  "꿀팁 대방출",
  "반드시 확인하시기 바랍니다",
];

const PATTERNS: HumanizePattern[] = [
  { id: "ko-about", family: "번역투", severity: "strong", rx: /에\s?대(해|한|하여)(서)?/gu, hint: "~에 대해 → 무엇을 말하는지 바로 풀기" },
  { id: "ko-through", family: "번역투", severity: "strong", rx: /(을|를)\s?통(해|하여)(서)?/gu, hint: "~을 통해 → ~로, ~해서, ~에서" },
  { id: "ko-in-regard", family: "번역투", severity: "strong", rx: /(함|음|기)에\s?있어(서)?|에\s?있어서|와\s?관련하여|과\s?관련하여|에\s?관하여/gu, hint: "덜어 내고 바로 말하기" },
  { id: "ko-double-particle", family: "번역투", severity: "medium", rx: /(에서의|으로부터의|로부터의|에의|으로의)\s/gu, hint: "~에서의 → 문장으로 풀기" },
  { id: "ko-double-passive", family: "번역투", severity: "strong", rx: /되어지|되어진|되어져|되어졌|지어지|보여지|보여진/gu, hint: "이중 피동 → 능동이나 짧은 피동" },
  { id: "ko-by-agent", family: "번역투", severity: "medium", rx: /에\s?의(해|하여|하면|한)(서)?/gu, hint: "누가 했는지를 주어로" },
  { id: "ko-light-verb", family: "번역투", severity: "medium", rx: /(회의|대화|논의|시간|관심|검토|분석)(을|를)\s?(가지|수행|진행)/gu, hint: "명사 + 진행하다 → 동사 하나로" },
  { id: "ko-possible", family: "번역투", severity: "strong", rx: /는\s?것이\s?(가능|필요|중요)(합니다|해요|하다)/gu, hint: "하는 것이 가능합니다 → 할 수 있어요" },
  { id: "ko-pronoun", family: "번역투", severity: "medium", rx: /그녀|그것은|그것이|그들은|그들이/gu, hint: "대명사 생략하거나 이름 쓰기" },
  { id: "ko-lead-to", family: "번역투", severity: "medium", rx: /(으로|로)\s?이어(집니다|진다|져요|졌습니다|졌다)/gu, hint: "무엇이 무엇을 바꿨는지 직접 쓰기" },
  { id: "ko-thing-says", family: "번역투", severity: "medium", rx: /(데이터|결과|숫자|연구|기술|도구)(는|가|이)\s?[^.。\n]{0,12}(말해\s?줍|말해\s?주|보여\s?줍|가능하게\s?하|가능케)/gu, hint: "사물이 말하게 하지 않기" },
  { id: "ko-turned-out", family: "번역투", severity: "medium", rx: /(인\s?것으로|한\s?것으로)\s?(나타났|드러났|확인됐|보입)/gu, hint: "기사체 대신 자연스럽게 말하기" },
  { id: "ko-not-but", family: "연출", severity: "strong", rx: /(단순히|그저|단지)\s?[^.。\n]{0,24}(이|가)?\s?아니라/gu, hint: "단순히 X가 아니라 Y 연출 빼기" },
  { id: "ko-not-x-y", family: "연출", severity: "medium", rx: /(이|가)\s?아닙니다\.\s?\S+[^.]{0,30}(입니다|이에요|예요)\./gu, hint: "X가 아닙니다. Y입니다. 반전 연출 빼기" },
  { id: "ko-self-q", family: "연출", severity: "medium", rx: /(왜일까요|무엇일까요|어떨까요)\?|그렇다면\s[^.?\n]{0,30}(까요|나요)\?/gu, hint: "혼자 묻고 답하기 빼기" },
  { id: "ko-colon-reveal", family: "연출", severity: "medium", rx: /(정답은|비밀은|핵심은|이유는|결론은)\s?(바로)?\s?:/gu, hint: "'핵심은:' 대신 바로 말하기" },
  { id: "ko-opener", family: "상투 문구", severity: "strong", rx: /오늘은\s?[^.\n]{0,20}(알아보|살펴보)|지금까지\s?[^.\n]{0,24}(알아보|살펴보)|도움이\s?되셨(길|으면)|마무리하며|결론적으로|정리하자면|요약하자면/gu, hint: "상투적 도입·마무리 빼기" },
  { id: "ko-hype", family: "부풀리기", severity: "strong", rx: /혁신적|획기적|게임\s?체인저|패러다임|새로운\s?지평|무궁무진|차원이\s?다른|놀라운|극대화|시너지|여정/gu, hint: "부풀린 표현 대신 구체적 사실로" },
  { id: "ko-vague-many", family: "부풀리기", severity: "medium", rx: /다양한|많은\s?분들이|전문가들은|업계에서는|일각에서는/gu, hint: "모호한 주어 대신 구체적으로" },
  { id: "ko-hedge", family: "흐리기", severity: "medium", rx: /(것\s?같습니다|수도\s?있습니다|할\s?수\s?있을\s?것|(이라고|라고)\s?할\s?수\s?있습니다)/gu, hint: "흐리는 말 줄이기" },
  { id: "ko-connector", family: "리듬", severity: "medium", rx: /(^|[.!?]\s)(또한|뿐만\s?아니라|더불어|아울러|나아가|특히),?\s/gu, hint: "문장 첫머리 접속어 줄이기" },
  { id: "ko-comma-after-ending", family: "리듬", severity: "medium", rx: /(지만|는데|면서|어서|아서),\s/gu, hint: "어미 뒤 불필요한 쉼표 빼기" },
  { id: "emdash", family: "punctuation", severity: "strong", rx: /[—―]/gu, hint: "긴 대시 대신 쉼표나 마침표" },
  { id: "emoji", family: "punctuation", severity: "medium", rx: /(?![©®™])\p{Extended_Pictographic}/gu, hint: "본문 이모지 빼기" },
  { id: "bold-pile", family: "formatting", severity: "medium", rx: /\*\*[^*\n]{1,40}\*\*/gu, hint: "굵은 글씨 남발 줄이기", minCount: 3 },
];

function splitSentences(t: string): string[] {
  return t
    .replace(/\r/g, "")
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.replace(/[#*>\-\s|]/g, "").length > 1);
}

function detectRegister(s: string): "formal" | "polite" | "plain" | null {
  const e = s.replace(/[\s"'”’)\]]+$/, "").replace(/[.!?。]+$/, "");
  if (/(습니다|습니까|ㅂ니다|입니다|됩니다|합니다|십시오)$/.test(e)) return "formal";
  if (/(요|죠|세요|에요|예요|래요|네요|거든요|잖아요)$/.test(e)) return "polite";
  if (/(다|까|라|자|냐|지)$/.test(e) && /[가-힣]$/.test(e)) return "plain";
  return null;
}

function quotedRanges(line: string): Array<[number, number]> {
  return Array.from(line.matchAll(/"[^"\n]+"|“[^”\n]+”/g)).map((m) => [
    m.index ?? 0,
    (m.index ?? 0) + m[0].length,
  ]);
}

function isInsideRanges(ranges: Array<[number, number]>, a: number, b: number): boolean {
  return ranges.some(([s, e]) => a >= s && b <= e);
}

function stripMarkdownTablesAndUrls(text: string): string {
  return text
    .replace(/^\|.*\|$/gm, "")
    .replace(/https?:\/\/[^\s)]+/g, "")
    .replace(/`[^`]+`/g, "");
}

export function analyzeHumanize(text: string): HumanizeReport {
  const findings: HumanizeFinding[] = [];
  const lines = (text || "").replace(/\r/g, "").split("\n");
  const qr = lines.map(quotedRanges);

  let boldCount = 0;

  for (const p of PATTERNS) {
    const hits: HumanizeFinding[] = [];
    lines.forEach((line, i) => {
      // 표 행과 URL-only 라인은 제외해 실제 문장 위주로 검사
      if (/^\|.*\|$/.test(line.trim())) return;
      const rx = new RegExp(p.rx.source, p.rx.flags);
      for (const m of line.matchAll(rx)) {
        const col = (m.index ?? 0) + 1;
        const matchText = m[0].trim();
        if (isInsideRanges(qr[i], m.index ?? 0, (m.index ?? 0) + m[0].length)) continue;
        hits.push({ line: i + 1, col, match: matchText, id: p.id, family: p.family, severity: p.severity, hint: p.hint });
      }
    });
    if (p.id === "bold-pile") boldCount = hits.length;
    if (hits.length >= (p.minCount || 1)) {
      findings.push(...hits);
    }
  }

  const bannedHits: string[] = [];
  const proseOnly = stripMarkdownTablesAndUrls(text || "");
  for (const phrase of KO_BANNED_PHRASES) {
    if (proseOnly.includes(phrase)) bannedHits.push(phrase);
  }

  const sents = splitSentences(proseOnly.replace(/^#.*$/gm, ""));
  const lens = sents.map((s) => Array.from(s).length);
  const mean = lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length);
  const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, lens.length));

  const registers = { formal: 0, polite: 0, plain: 0 };
  for (const s of sents) {
    const reg = detectRegister(s);
    if (reg) registers[reg]++;
  }
  const known = registers.formal + registers.polite + registers.plain;

  const rhythm: HumanizeRhythmIssue[] = [];
  if (sents.length >= 6 && mean > 12 && sd / mean < 0.3) {
    rhythm.push({
      id: "flat-rhythm",
      family: "리듬",
      severity: "medium",
      hint: `문장 길이가 거의 같아요(평균 ${Math.round(mean)}자, 편차 ${Math.round((sd / mean) * 100)}%). 짧은 문장을 섞어 주세요.`,
    });
  }

  let run = 1;
  let worst = 1;
  let worstEnd = "";
  for (let i = 1; i < sents.length; i++) {
    const a = sents[i - 1].replace(/[.!?。\s]+$/, "").slice(-3);
    const b = sents[i].replace(/[.!?。\s]+$/, "").slice(-3);
    run = a === b && /[가-힣]/.test(b) ? run + 1 : 1;
    if (run > worst) {
      worst = run;
      worstEnd = b;
    }
  }
  if (worst >= 4) {
    rhythm.push({
      id: "same-ending",
      family: "리듬",
      severity: "medium",
      hint: `"${worstEnd}" 어미가 ${worst}문장 연속 나와요. 어미를 바꿔 주세요.`,
    });
  }

  const levels = Object.entries(registers).filter(([, n]) => known > 0 && n / known >= 0.2);
  if (known >= 5 && levels.length >= 2) {
    const labels: Record<string, string> = { formal: "합니다", polite: "해요", plain: "한다" };
    rhythm.push({
      id: "mixed-register",
      family: "말투",
      severity: "medium",
      hint: `말투가 섞여 있어요(${levels.map(([k, n]) => `${labels[k]} ${n}`).join(", ")}). 해요체로 통일해 주세요.`,
    });
  }

  const chars = Array.from(text || "").length;
  const weight =
    findings.reduce((sum, f) => sum + WEIGHT[f.severity], 0) +
    rhythm.reduce((sum, r) => sum + WEIGHT[r.severity], 0) +
    bannedHits.length * 2;
  const score = Math.round((weight / Math.max(1, chars)) * 1000 * 10) / 10;
  const grade = score <= 2 ? "human" : score <= 8 ? "some-tells" : "ai";

  return {
    findings,
    rhythm,
    bannedHits,
    score,
    grade,
    stats: {
      chars,
      sentences: sents.length,
      meanLength: Math.round(mean),
      spread: mean ? Math.round((sd / mean) * 100) : 0,
      registers,
      boldCount,
    },
  };
}

/**
 * AI가 쓴 글의 과도한 마크다운 볼드(**...**)나 반복적인 AI 접속/문체만
 * 사실을 바꾸지 않는 선에서 안전하게 정리하는 경량 후처리기
 * (표와 링크 URL, 인용구 내부는 건드리지 않음)
 */
export function buildHumanizeFeedbackLines(report: HumanizeReport, limit = 8): string[] {
  const lines: string[] = [];
  if (report.bannedHits.length > 0) {
    lines.push(`금지 표현 제거: ${report.bannedHits.slice(0, 6).map((p) => `"${p}"`).join(", ")}`);
  }
  for (const r of report.rhythm) {
    lines.push(`리듬/말투 수정: ${r.hint}`);
  }
  const byFamily = new Map<string, string[]>();
  for (const f of report.findings) {
    if (f.id === "bold-pile") continue;
    const arr = byFamily.get(f.family) || [];
    if (arr.length < 3 && !arr.includes(f.match)) arr.push(f.match);
    byFamily.set(f.family, arr);
  }
  for (const [family, samples] of byFamily.entries()) {
    lines.push(`${family} 다듬기: ${samples.map((s) => `"${s}"`).join(", ")}`);
  }
  if (report.stats.boldCount >= 6) {
    lines.push(`굵은 글씨(**...**)가 ${report.stats.boldCount}개예요. 꼭 필요한 핵심 몇 곳만 남기고 풀어 써 주세요.`);
  }
  return lines.slice(0, limit);
}

function extractNormalizedNumbers(text: string): Set<string> {
  const cleaned = text
    .replace(/https?:\/\/[^\s)]+/g, " ")
    // 마크다운 소제목 번호(## 1., ### 2.)와 Q1./A1. 라벨은 팩트 수치가 아니므로 제외
    .replace(/^#{1,6}\s*\d+[.)]\s*/gm, "")
    .replace(/\b[QA]\d+[.)]?\s*/g, "");
  const matches = cleaned.match(/\d[\d,.]*\s*(?:%|%p|만원|만\s*원|억원|억\s*원|원|명|인|개월|년|일|시간|회|배|건|호|㎡|세|점|km|m|W)?/g) || [];
  const nums = new Set<string>();
  for (const m of matches) {
    const raw = m.match(/\d[\d,.]*/)?.[0]?.replace(/,/g, "").replace(/\.+$/, "");
    if (!raw || raw.length === 0) continue;
    nums.add(raw);
  }
  return nums;
}

function extractDoubleQuotes(text: string): string[] {
  return Array.from(text.matchAll(/"([^"\n]{4,})"|“([^”\n]{4,})”/g)).map((m) => m[1] || m[2] || "");
}

export function verifyFactsPreserved(before: string, after: string): FactPreservationResult {
  const nb = extractNormalizedNumbers(before);
  const na = extractNormalizedNumbers(after);
  const missingNumbers = Array.from(nb).filter((n) => !na.has(n));
  const addedNumbers = Array.from(na).filter((n) => !nb.has(n));
  const normalizedAfter = after.replace(/\s+/g, " ");
  const missingQuotes = extractDoubleQuotes(before).filter(
    (q) => !normalizedAfter.includes(q.replace(/\s+/g, " "))
  );
  return {
    kept: missingNumbers.length === 0 && addedNumbers.length === 0 && missingQuotes.length === 0,
    missingNumbers,
    addedNumbers,
    missingQuotes,
  };
}
