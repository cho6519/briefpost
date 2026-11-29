import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/adminAuth";
import { callGemini } from "@/agents/geminiClient";

export const dynamic = "force-dynamic";

type Draft = {
  searchIntent: string;
  sources: Array<{ title: string; url: string; evidence?: string }>;
  title: string;
  metaDescription: string;
  outline: Array<{ level: 2 | 3; heading: string; content: string }>;
  faq: Array<{ question: string; answer: string }>;
  quality: string[];
};

export async function POST(req: NextRequest) {
  const auth = verifyAdminAuth(req);
  if (!auth.authorized) return auth.response!;

  const body = await req.json().catch(() => ({}));
  const keyword = typeof body.keyword === "string" ? body.keyword.trim() : "";
  const approved = body.approveGemini === true;
  if (!keyword || keyword.length > 120) {
    return NextResponse.json({ success: false, error: "유효한 키워드를 선택해주세요." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!approved || !apiKey || apiKey === "your_gemini_api_key_here") {
    const draft: Draft = {
      searchIntent: "확인 필요 (모의 응답)",
      sources: [],
      title: `${keyword}: 검색 의도와 공식 자료 확인이 필요한 초안`,
      metaDescription: `${keyword} 관련 정보성 글의 모의 초안입니다. 공식 출처와 사실관계를 확인한 뒤 작성해야 합니다.`,
      outline: [
        { level: 2, heading: `${keyword}의 핵심 개념`, content: "모의 응답입니다. 실제 정의와 범위는 공식 자료 확인 후 작성합니다." },
        { level: 3, heading: "먼저 확인할 기준", content: "확인되지 않은 세부 정보는 채우지 않았습니다." },
        { level: 2, heading: "공식 자료에서 확인할 내용", content: "관련 기관의 원문 자료를 수집하고 기준일과 적용 범위를 확인해야 합니다." },
        { level: 2, heading: "정리 및 다음 단계", content: "실제 출처 검증을 마치기 전에는 게시할 수 없습니다." },
      ],
      faq: [{ question: `이 글은 ${keyword}의 사실을 확인한 글인가요?`, answer: "아닙니다. 모의 응답이며 출처 수집이나 사실 검증을 수행하지 않았습니다." }],
      quality: ["모의 응답: Gemini API 미호출", "공식 출처 미확인: 게시 불가", "사실관계 및 최신성 검토 미실행"],
    };
    return NextResponse.json({ success: true, mode: "mock", publishable: false, draft });
  }

  const prompt = `한국어 정보성 콘텐츠 편집자입니다. 키워드 "${keyword}"에 대해 검색 의도를 분석하고, 확인 가능한 공식 기관의 구체적인 자료 페이지를 찾아 출처로 제시한 뒤 SEO 제목, 메타 설명, H2/H3 구성과 본문, FAQ를 만드세요. 과장하거나 확인되지 않은 사실을 단정하지 마세요. 자료가 없으면 sources를 빈 배열로 두고 사실 주장을 쓰지 마세요. JSON만 출력하세요. 형식: {"searchIntent":string,"sources":[{"title":string,"url":string,"evidence":string}],"title":string,"metaDescription":string,"outline":[{"level":2|3,"heading":string,"content":string}],"faq":[{"question":string,"answer":string}],"quality":string[]}`;
  try {
    const raw = await callGemini(prompt, { temperature: 0.3 });
    const parsed = JSON.parse(raw) as Draft;
    const sources = Array.isArray(parsed.sources) ? parsed.sources : [];
    const checkedSources = await Promise.all(sources.map(async (source) => {
      try {
        const url = new URL(source.url);
        const officialHost = /(^|\.)(go\.kr|gov\.kr|korea\.kr|ac\.kr|or\.kr)$/.test(url.hostname);
        if (url.protocol !== "https:" || !officialHost || url.pathname === "/") return null;
        const response = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(7000) });
        const finalUrl = new URL(response.url);
        if (!response.ok || !/(^|\.)(go\.kr|gov\.kr|korea\.kr|ac\.kr|or\.kr)$/.test(finalUrl.hostname)) return null;
        const page = (await response.text()).slice(0, 1_000_000)
          .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;|&#160;/gi, " ")
          .replace(/&amp;/gi, "&")
          .replace(/\s+/g, " ").toLocaleLowerCase("ko-KR");
        const evidence = typeof source.evidence === "string" ? source.evidence.trim() : "";
        const normalizedEvidence = evidence.toLocaleLowerCase("ko-KR").replace(/\s+/g, " ");
        if (!normalizedEvidence || !page.includes(normalizedEvidence) || !page.includes(keyword.toLocaleLowerCase("ko-KR"))) return null;
        return { title: source.title, url: response.url, evidence };
      } catch { return null; }
    }));
    parsed.sources = checkedSources.filter((source): source is NonNullable<typeof source> => source !== null);
    const publishable = parsed.sources.length > 0 && Array.isArray(parsed.outline) && parsed.outline.length > 0;
    if (!publishable) parsed.quality = [...(parsed.quality || []), "확인 가능한 공식 출처가 없어 게시 불가"];
    return NextResponse.json({ success: true, mode: "gemini", publishable, draft: parsed });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : String(error) }, { status: 502 });
  }
}
