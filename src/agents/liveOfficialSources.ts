import type { LiveOfficialSourceExcerpt } from "./types";

interface OfficialSourceEntry {
  patterns: RegExp[];
  organization: string;
  title: string;
  url: string;
}

const VERIFIED_OFFICIAL_SOURCES: OfficialSourceEntry[] = [
  {
    patterns: [/현금영수증/, /의무발행/, /미발행\s*가산세/],
    organization: "국세청 (NTS)",
    title: "현금영수증 의무발행제도 및 미발급 가산세 안내",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2472&cntntsId=7797",
  },
  {
    patterns: [/부가가치세/, /예정고지/, /예정신고/, /간이과세/, /매입세액/, /세금계산서/],
    organization: "국세청 (NTS)",
    title: "부가가치세 신고·예정고지 및 과세유형 안내",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2272&cntntsId=7693",
  },
  {
    patterns: [/업무용\s*승용차/, /승용차\s*경비/, /운행일지/, /운행기록부/],
    organization: "국세청 (NTS)",
    title: "업무용승용차 관련비용 세무처리 기준 안내",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2254&cntntsId=7679",
  },
  {
    patterns: [/소상공인/, /창업/, /정책자금/, /이차보전/, /특례보증/, /매출채권/, /경영안정/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "소상공인 지원 및 사업자 운영 관련 법령 안내",
    url: "https://www.easylaw.go.kr/CSP/CnpClsMain.laf?popMenu=ov&csmSeq=1227&ccfNo=2&cciNo=1&cnpClsNo=1",
  },
  {
    patterns: [/연차/, /해고예고/, /근로계약/, /퇴직금/, /주\s*15시간/, /최저임금/, /5인\s*미만/, /5인\s*이상/, /알바/, /근로기준/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "근로기준·임금·퇴직·해고 관련 법령 기준 안내",
    url: "https://www.easylaw.go.kr/CSP/CnpClsMain.laf?popMenu=ov&csmSeq=1358&ccfNo=2&cciNo=1&cnpClsNo=1",
  },
  {
    patterns: [/상가/, /임대차/, /갱신청구권/, /환산보증금/, /권리금/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "상가건물 임대차보호법 핵심 기준 안내",
    url: "https://www.easylaw.go.kr/CSP/CnpClsMain.laf?popMenu=ov&csmSeq=566&ccfNo=2&cciNo=1&cnpClsNo=1",
  },
];

function extractBodyText(html: string): string {
  const plain = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, " ")
    .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();

  // Skip leading portal navigation chrome so substantive guide text stays inside excerpt
  if (plain.length > 2000) {
    return plain.slice(250, 5200);
  }
  return plain.slice(0, 4800);
}

/**
 * Fetches live official Korean government webpage text matching the topic BEFORE drafting and fact-checking.
 */
export async function findLiveOfficialSources(
  keyword: string,
  category: string
): Promise<LiveOfficialSourceExcerpt[]> {
  const haystack = `${keyword} ${category}`;
  const matched = VERIFIED_OFFICIAL_SOURCES.filter((entry) =>
    entry.patterns.some((rx) => rx.test(haystack))
  );

  const selected =
    matched.length > 0
      ? matched.slice(0, 2)
      : category.includes("세무")
        ? [VERIFIED_OFFICIAL_SOURCES[1]]
        : category.includes("노무")
          ? [VERIFIED_OFFICIAL_SOURCES[4]]
          : [VERIFIED_OFFICIAL_SOURCES[3]];

  const results: LiveOfficialSourceExcerpt[] = [];

  await Promise.all(
    selected.map(async (item) => {
      try {
        const res = await fetch(item.url, {
          signal: AbortSignal.timeout(4500),
          headers: {
            "User-Agent": "Mozilla/5.0 BriefPost-Verifier/1.0",
            Accept: "text/html,application/xhtml+xml",
          },
        });
        if (!res.ok) return;
        const html = await res.text();
        const fullClean = html
          .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;|&#160;/gi, " ")
          .replace(/&amp;/gi, "&")
          .replace(/\s+/g, " ")
          .trim();
        const excerptText = extractBodyText(html);
        if (excerptText.length >= 200) {
          results.push({
            organization: item.organization,
            title: item.title,
            url: item.url,
            excerptText,
            fullTextLower: fullClean.toLocaleLowerCase("ko-KR"),
          });
        }
      } catch {
        // Skip unreachable source gracefully
      }
    })
  );

  return results;
}
