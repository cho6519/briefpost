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
    title: "현금영수증·신용카드 발급거부(미발급) 신고 및 가산세 안내",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2472&cntntsId=7797",
  },
  {
    patterns: [/부가가치세/, /예정고지/, /예정신고/, /간이과세/, /매입세액/, /세금계산서/, /스마트스토어.*부가/],
    organization: "국세청 (NTS)",
    title: "부가가치세 개요 및 신고·과세유형 안내",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2272&cntntsId=7693",
  },
  {
    patterns: [/근로장려금/, /근로·자녀장려금/, /장려금\s*신청자격/, /자녀장려금/],
    organization: "국세청 (NTS)",
    title: "근로장려금·자녀장려금 제도 소개 및 지급 기준",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2450&cntntsId=7781",
  },
  {
    patterns: [/근로장려금/, /자녀장려금/, /장려금\s*자격/],
    organization: "국세청 (NTS)",
    title: "근로·자녀장려금 소득·재산 신청자격 기준",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2452&cntntsId=7783",
  },
  {
    patterns: [/자녀장려금/],
    organization: "국세청 (NTS)",
    title: "자녀장려금 소개 및 가구별 지급 기준",
    url: "https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2451&cntntsId=7782",
  },
  {
    patterns: [/청년\s*월세/, /월세\s*특별지원/, /월세\s*지원사업/],
    organization: "대한민국 정책브리핑·국토교통부",
    title: "청년월세 지원사업 계속사업 전환 및 신청 접수 안내",
    url: "https://www.korea.kr/news/policyNewsView.do?newsId=148961039",
  },
  {
    patterns: [/부모급여/, /영아기\s*지원/, /출산\s*육아\s*지원/],
    organization: "대한민국 정책브리핑·보건복지부",
    title: "2026년 부모급여 지원 기준 안내",
    url: "https://www.korea.kr/news/policyFocusView.do?newsId=148957936&pkgId=49500831",
  },
  {
    patterns: [/아동수당/],
    organization: "대한민국 정책브리핑·보건복지부",
    title: "2026년 아동수당 확대 지원 안내",
    url: "https://www.korea.kr/multi/visualNewsView.do?newsId=148963446",
  },
  {
    patterns: [/희망리턴패키지/, /점포\s*철거/, /철거비\s*지원/, /원스톱\s*폐업/],
    organization: "대한민국 정책브리핑·중소벤처기업부",
    title: "폐업 소상공인 재기 지원 및 점포 철거비 최대 600만 원 안내",
    url: "https://www.korea.kr/news/policyNewsView.do?newsId=148946818",
  },
  {
    patterns: [/에너지바우처/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "에너지바우처 지원 기준 안내",
    url: "https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=1963&csmfldClsfSeq=13&itrfldNo=2&itritmNo=3&itrrlNo=1&lang=ko",
  },
  {
    patterns: [
      /정책자금/,
      /이차보전/,
      /특례보증/,
      /신용보증/,
      /기술보증/,
      /매출채권/,
      /경영안정/,
      /대환대출/,
      /소상공인.*(?:지원|자금|대출|보증|창업|융자)/,
    ],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "소상공인 지원 제도 안내",
    url: "https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=1973&itrfldNo=3&itritmNo=1&itrrlNo=1&lang=ko",
  },
  {
    patterns: [/건강보험/, /보수월액/, /소득월액/, /피부양자/, /4대보험/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "국민건강보험 직장가입자·보수월액 보험료 산정 안내",
    url: "https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=1063&csmfldClsfSeq=13&itrfldNo=4&itritmNo=1&itrrlNo=1&lang=ko",
  },
  {
    patterns: [/퇴직금/, /주\s*15시간/, /단기\s*알바/, /단기\s*아르바이트/, /아르바이트/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "아르바이트·단시간 근로자 퇴직금 지급 기준 안내",
    url: "https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=1381&csmfldClsfSeq=2&itrfldNo=6&itritmNo=1&itrrlNo=2&lang=ko",
  },
  {
    patterns: [/해고예고/, /해고근로자/, /5인\s*미만/, /5인\s*이상/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "해고근로자 및 해고예고 기준 안내",
    url: "https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=514&csmfldClsfSeq=12&itrfldNo=4&itritmNo=2&itrrlNo=1&lang=ko",
  },
  {
    patterns: [/상가/, /임대차/, /갱신청구권/, /환산보증금/, /권리금/, /보증금/],
    organization: "법제처 찾기쉬운 생활법령정보",
    title: "상가건물 임대차 법령 안내",
    url: "https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=627&csmfldClsfSeq=3&itrfldNo=4&itritmNo=1&itrrlNo=1&lang=ko",
  },
  {
    patterns: [/노쇼/, /예약금/, /위약금/, /소비자분쟁해결기준/, /네이버\s*예약/],
    organization: "대한민국 정책브리핑·공정거래위원회",
    title: "음식점 노쇼 위약금·예약 취소 소비자분쟁해결기준 개정 시행",
    url: "https://www.korea.kr/news/policyNewsView.do?newsId=148956738",
  },
];

function isPortalLandingFallback(url: string, plainText: string): boolean {
  if (url.includes("easylaw.go.kr")) {
    return (
      plainText.includes("생활법령 포털 | 찾기 쉬운 생활법령") &&
      !plainText.includes("생활법령 상세정보")
    );
  }
  return false;
}

function extractBodyText(html: string, url: string): string {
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

  if (isPortalLandingFallback(url, plain)) {
    return "";
  }

  // Jump directly to substantive body marker on known government portals
  if (url.includes("easylaw.go.kr")) {
    const markerIdx = plain.indexOf("생활법령 상세정보");
    if (markerIdx !== -1) {
      return plain.slice(markerIdx, markerIdx + 4950);
    }
  }
  if (url.includes("nts.go.kr")) {
    const printMarker = plain.indexOf("글자크기");
    if (printMarker !== -1) {
      return plain.slice(printMarker, printMarker + 4950);
    }
  }
  if (url.includes("korea.kr")) {
    const bodyMarker = plain.indexOf("글자크기 설정 닫기");
    if (bodyMarker !== -1) {
      return plain.slice(bodyMarker, bodyMarker + 4950);
    }
  }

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
  const matched = VERIFIED_OFFICIAL_SOURCES.filter((entry) =>
    entry.patterns.some((rx) => rx.test(keyword))
  );

  let selected: OfficialSourceEntry[] = [];
  if (matched.length > 0) {
    selected = matched.slice(0, 2);
  } else if (category.includes("세무") && /세금|세제|절세|부가|소득|연말정산|법인|경비|승용차|간이과세/.test(keyword)) {
    selected = [VERIFIED_OFFICIAL_SOURCES[1]];
  } else if (category.includes("노무") && /해고|연차|5인/.test(keyword)) {
    selected = [VERIFIED_OFFICIAL_SOURCES[13]];
  } else if (/정책자금|보증|대출|융자|경영안정|바우처|전기요금|지원금|보조금/.test(keyword)) {
    selected = [VERIFIED_OFFICIAL_SOURCES[10]];
  }

  if (selected.length === 0) {
    return [];
  }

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
        const excerptText = extractBodyText(html, item.url);
        if (excerptText.length < 200) {
          console.warn(`[LiveOfficialSources] Skipping portal/empty page: ${item.url}`);
          return;
        }
        const fullClean = html
          .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;|&#160;/gi, " ")
          .replace(/&amp;/gi, "&")
          .replace(/\s+/g, " ")
          .trim();
        results.push({
          organization: item.organization,
          title: item.title,
          url: item.url,
          excerptText,
          fullTextLower: fullClean.toLocaleLowerCase("ko-KR"),
        });
      } catch {
        // Skip unreachable source gracefully
      }
    })
  );

  return results;
}
