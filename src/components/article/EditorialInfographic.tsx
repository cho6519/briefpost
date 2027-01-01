import { resolveBlogCategory } from "@/config/categories";

interface EditorialInfographicProps {
  category: string;
  title: string;
  content?: string;
}

function extractKeyFigures(text: string): string[] {
  const plain = (text || "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^#{1,6}.*$/gm, " ")
    .replace(/\b202[4-9]년?(?:\s*\d{1,2}월(?:\s*\d{1,2}일)?)?/g, " ")
    .replace(/\b[1-9]\d?월\s*\d{1,2}일/g, " ");

  const patterns = [
    /(?:최대|최소|연|월|약)?\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?\s*(?:억\s*\d{1,4}만\s*원|억\s*원|만\s*원|천\s*원|원)/g,
    /(?:최대|최소|연|월)?\s*\d+(?:\.\d+)?\s*(?:%p|%)/g,
    /(?:최대|최장)?\s*\d+\s*(?:개월|년|일|시간|명|인|세)\s*(?:이내|이상|미만|이하|연장)?/g,
  ];

  const seen = new Set<string>();
  const picked: string[] = [];

  for (const rx of patterns) {
    const matches = plain.match(rx) || [];
    for (const raw of matches) {
      const clean = raw.replace(/\s+/g, " ").trim();
      if (clean.length < 2 || clean.length > 18) continue;
      if (/^(?:1년|1일|2년|1개월|1명|1인)$/.test(clean)) continue;
      const coreNum = clean.match(/\d[\d,.]*/)?.[0] || "";
      if (!coreNum || seen.has(coreNum)) continue;
      seen.add(coreNum);
      picked.push(clean);
      if (picked.length >= 3) return picked;
    }
  }
  return picked;
}

function extractH2Steps(content: string): string[] {
  const matches = Array.from((content || "").matchAll(/^##\s+(.+)$/gm)).map((m) =>
    m[1]
      .replace(/^\d+[.)]\s*/, "")
      .replace(/\*\*/g, "")
      .replace(/\(.*?\)/g, "")
      .trim()
  );
  const filtered = matches.filter(
    (h) => h.length >= 3 && !/^(자주 묻는 질문|FAQ|참고 안내|함께 읽어볼|같이 읽어|문의할 곳|공식 출처)/i.test(h)
  );
  return filtered.slice(0, 4);
}

/**
 * 글별 실제 수치(금액·비율·기한)와 H2 흐름을 자동으로 시각화하는 맞춤형 도식 카드
 * 카테고리 공통 고정 카드 대신 63편 전부가 고유한 시각 자료를 갖도록 설계했어요.
 */
export default function EditorialInfographic({
  category,
  title,
  content = "",
}: EditorialInfographicProps) {
  const resolved = resolveBlogCategory(category, title);
  const figures = extractKeyFigures(`${title} ${content}`);
  const steps = extractH2Steps(content);

  const fallbackSteps: Record<string, string[]> = {
    tax: ["과세유형·대상 확인", "적격증빙·수치 점검", "공제·감면 항목 대조", "기한 내 신고 완료"],
    subsidy: ["자격·소득 요건 대조", "중복 수급 여부 확인", "증빙 서류 미리 준비", "공식 누리집 접수"],
    finance: ["체납·연체 여부 확인", "기본 자격 서류 준비", "금리·보증료 비교", "온라인 심사 신청"],
    operations: ["근로·계약 조건 확인", "법정 수치·기한 점검", "증빙·기록물 정리", "분쟁·누락 예방"],
    "digital-work": ["현재 작업 시간 측정", "무료·공공 도구 점검", "정산·고객 흐름 연결", "비용 대비 효과 검증"],
  };

  const displaySteps = steps.length >= 2 ? steps : fallbackSteps[resolved.slug] || fallbackSteps.finance;

  const accentBorder: Record<string, string> = {
    tax: "border-emerald-200/80 dark:border-emerald-900/60",
    subsidy: "border-teal-200/80 dark:border-teal-900/60",
    finance: "border-blue-200/80 dark:border-slate-800",
    operations: "border-amber-200/80 dark:border-amber-900/60",
    "digital-work": "border-indigo-200/80 dark:border-indigo-900/60",
  };
  const accentText: Record<string, string> = {
    tax: "text-emerald-700 dark:text-emerald-400",
    subsidy: "text-teal-700 dark:text-teal-400",
    finance: "text-blue-600 dark:text-sky-400",
    operations: "text-amber-700 dark:text-amber-400",
    "digital-work": "text-indigo-700 dark:text-indigo-400",
  };
  const accentChip: Record<string, string> = {
    tax: "bg-emerald-50/80 dark:bg-emerald-950/50 border-emerald-200/70 dark:border-emerald-900/60",
    subsidy: "bg-teal-50/80 dark:bg-teal-950/50 border-teal-200/70 dark:border-teal-900/60",
    finance: "bg-blue-50/80 dark:bg-blue-950/40 border-blue-200/70 dark:border-slate-700",
    operations: "bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-900/60",
    "digital-work": "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200/70 dark:border-indigo-900/60",
  };

  return (
    <figure className={`my-8 rounded-2xl border ${accentBorder[resolved.slug] || accentBorder.finance} bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className={`text-[11px] font-extrabold tracking-wide ${accentText[resolved.slug] || accentText.finance}`}>
            이 글 한눈에 보기
          </span>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5 break-keep">
            {title}
          </h3>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${resolved.badgeBg} ${resolved.badgeText}`}>
          {resolved.shortName}
        </span>
      </div>

      {figures.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-4">
          {figures.map((fig, idx) => (
            <div
              key={`${fig}-${idx}`}
              className={`rounded-xl border ${accentChip[resolved.slug] || accentChip.finance} px-3.5 py-3`}
            >
              <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                본문 핵심 수치 {idx + 1}
              </span>
              <strong className="mt-0.5 block text-base sm:text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                {fig}
              </strong>
            </div>
          ))}
        </div>
      )}

      <div className={`grid grid-cols-1 ${displaySteps.length >= 4 ? "sm:grid-cols-4" : displaySteps.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"} gap-3 pt-4`}>
        {displaySteps.map((stepTitle, idx) => (
          <div
            key={`${stepTitle}-${idx}`}
            className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 p-3.5 space-y-1"
          >
            <span className={`inline-block font-mono text-[11px] font-extrabold ${accentText[resolved.slug] || accentText.finance}`}>
              0{idx + 1}
            </span>
            <p className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-100 leading-snug break-keep">
              {stepTitle}
            </p>
          </div>
        ))}
      </div>

      <figcaption className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
        * 위 요약 카드는 이 글 본문에 적힌 실제 수치와 목차를 바탕으로 자동 정리했어요.
      </figcaption>
    </figure>
  );
}
