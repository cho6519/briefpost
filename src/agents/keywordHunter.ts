import Parser from "rss-parser";
import { KeywordHunterInput, KeywordHunterOutput, HuntedKeyword, SearchIntentType } from "./types";
import { pipelineStore } from "./pipelineStore";
import { RSS_FEEDS } from "../config/rssFeeds";
import { extractKeywordTitle } from "../lib/catchphraseExtractor";

const parser = new Parser({ timeout: 4500 });

/** Collects observed public signals. It never fabricates volume, CPC, or fallback topics. */
export class KeywordHunterAgent {
  public readonly name = "KEYWORD_HUNTER";

  public async hunt(input: KeywordHunterInput = {}): Promise<KeywordHunterOutput> {
    const domain = input.domain || "대한민국 소상공인 정책·지원 정보";
    const count = Math.max(1, Math.min(input.count || 6, 20));
    const seeds = input.seedKeywords || [];
    const discoveredAt = new Date().toISOString();
    const candidates = new Map<string, HuntedKeyword>();

    const add = (phrase: string, source: string, context: string, intent: SearchIntentType) => {
      const normalizedPhrase = phrase.replace(/\s+/g, " ").trim();
      const keyword = source.startsWith("Google News RSS")
        ? extractKeywordTitle(normalizedPhrase)
        : normalizedPhrase;
      const key = keyword.toLocaleLowerCase("ko-KR");
      if (keyword.length < 3 || candidates.has(key)) return;
      const category = classify(keyword);
      if (!category) return;
      candidates.set(key, {
        id: `hunt_${Buffer.from(key).toString("base64url").slice(0, 32)}`,
        keyword,
        category,
        source,
        context,
        // Trend score is a relative signal count, not a search-volume estimate.
        trendScore: 0,
        searchIntent: intent,
        searchVolume: null,
        isSearchVolumeEstimate: true,
        cpc: null,
        isCpcEstimate: true,
        discoveredAt,
      });
    };

    const policyFeed = RSS_FEEDS.find((feed) => feed.id === "policy-korea-kr-briefing");
    const financeFeed = RSS_FEEDS.find((feed) => feed.id === "finance-fsc-fss-official");
    const taxFeed = RSS_FEEDS.find((feed) => feed.id === "policy-bizinfo-welfare");
    const feedsToCollect = [
      {
        url: "https://trends.google.com/trending/rss?geo=KR",
        source: "Google Trends Korea RSS (아침 실시간 트렌드)",
      },
      ...(policyFeed ? [{
        url: policyFeed.url,
        source: "Google News RSS (korea.kr 공식 도메인 검색)",
      }] : []),
      ...(financeFeed ? [{
        url: financeFeed.url,
        source: "Google News RSS (금융위·금감원 공식 발표)",
      }] : []),
      ...(taxFeed ? [{
        url: taxFeed.url,
        source: "Google News RSS (정부지원·바우처 공고)",
      }] : []),
    ];
    const feeds = await Promise.allSettled(feedsToCollect.map(({ url }) => parser.parseURL(url)));
    for (let i = 0; i < feeds.length; i++) {
      const result = feeds[i];
      if (result.status !== "fulfilled") {
        const feedUrl = new URL(feedsToCollect[i].url);
        console.warn(`[KeywordHunter] feed unavailable: ${feedUrl.hostname}${feedUrl.pathname}`);
        continue;
      }
      const source = feedsToCollect[i].source;
      for (const item of (result.value.items || []).slice(0, count * 3)) {
        if (!item.title) continue;
        add(item.title, source, [item.link, item.pubDate].filter(Boolean).join(" · "), "INFORMATIONAL");
      }
    }

    // Existing Google Suggest integration expands only observed autocomplete suggestions.
    const { fetchGoogleSuggestions } = await import("./dataSources/googleSuggest");
    const domainCategory = classify(domain);
    const domainEvergreenSeeds: string[] = [
      "근로장려금 자녀장려금 소득 재산 요건 신청 방법",
      "청년월세 지원사업 계속사업 신청 자격 보증금 환산",
      "2026년 부모급여 아동수당 확대 기준 어린이집 차액",
      "에너지바우처 신청 자격 지원 금액 사용 방법",
      "희망리턴패키지 점포철거비 지원 자격 사전 신청",
      "국민내일배움카드 지원 한도 자영업자 구직자 발급",
      "개인사업자 현금영수증 의무발행 업종 가산세",
      "개인사업자 업무용승용차 경비처리 한도 운행일지",
      "부가가치세 예정고지 감액 예정신고 기준",
      "개인사업자 연금저축 IRP 세액공제 한도",
      "개인사업자 성실신고확인제도 매출 기준 세액공제",
      "소상공인 정책자금 이차보전 대출 신청 절차",
      "신용보증기금 창업기업 특례보증 서류 한도",
      "영세 소상공인 매출채권 보험료 지원 조건",
      "5인 이상 사업장 연차유급휴가 수당 계산",
      "소상공인 단기 알바 퇴직금 지급 기준 주 15시간",
      "직원 해고예고수당 30일 전 통지 예외 사유",
      "스마트스토어 정산대사 부가세 매출 누락 방지",
      "소상공인 전자근로계약서 무료 작성 발급 방법",
      "네이버 예약 노쇼 방지 예약금 결제 연동 기준",
    ];
    for (const s of seeds) {
      add(
        s,
        "Google Suggest 에버그린 자동완성 (슬롯 시드)",
        `지정 슬롯(${domain}) 실무 시드 키워드`,
        inferIntent(s)
      );
    }
    const evergreenSeeds = domainEvergreenSeeds;
    const suggestSeeds = seeds.length
      ? [
          ...seeds,
          ...seeds.slice(0, 2).map((s) => `${s} 신청 방법`),
          ...seeds.slice(0, 1).map((s) => `${s} 탈락`),
        ]
      : [
          ...Array.from(candidates.values()).filter((item) => item.source.startsWith("Google News RSS")),
          ...Array.from(candidates.values()).filter((item) => item.source.startsWith("Google Trends Korea RSS")),
        ]
          .map((item) => item.keyword)
          .slice(0, 4)
          .concat(evergreenSeeds);
    const evergreenSeedStart = seeds.length ? seeds.length : Math.max(0, suggestSeeds.length - evergreenSeeds.length);
    const suggestions = await Promise.allSettled(suggestSeeds.map((seed) => fetchGoogleSuggestions(seed)));
    for (let index = 0; index < suggestions.length; index++) {
      const result = suggestions[index];
      if (result.status !== "fulfilled") continue;
      for (const suggestion of result.value) {
        const isEvergreenSeed = index >= evergreenSeedStart;
        add(
          suggestion,
          isEvergreenSeed ? "Google Suggest 에버그린 자동완성 (검색량 미제공)" : "Google Suggest 자동완성 (검색량 미제공)",
          `자동완성에서 관측된 검색 후보이며 검색량은 확인되지 않음${isEvergreenSeed ? " · 지속형 정보 검색어 시드" : " · 검색 주제 연관 확장"}`,
          inferIntent(suggestion)
        );
      }
    }

    const candidateList = Array.from(candidates.values());
    const explicitSlotSeeds = candidateList.filter((item) => item.source.includes("슬롯 시드"));
    const domainMatched = domainCategory
      ? candidateList.filter((item) => item.category === domainCategory || item.source.includes("슬롯 시드"))
      : candidateList;
    const pool = domainMatched.length >= Math.min(3, count) ? domainMatched : candidateList;

    const evergreenCandidates = pool.filter((item) => item.source.startsWith("Google Suggest 에버그린"));
    const timelyCandidates = pool.filter((item) => !item.source.startsWith("Google Suggest 에버그린"));
    const prioritizedEvergreen = [
      ...explicitSlotSeeds,
      ...evergreenCandidates.filter((item) => !item.source.includes("슬롯 시드")),
    ];
    const huntedKeywords = (
      input.preferEvergreen && prioritizedEvergreen.length > 0
        ? prioritizedEvergreen
        : [
            ...prioritizedEvergreen.slice(0, Math.min(prioritizedEvergreen.length, Math.ceil(count * 0.7))),
            ...timelyCandidates.slice(
              0,
              Math.max(0, count - Math.min(prioritizedEvergreen.length, Math.ceil(count * 0.7)))
            ),
            ...prioritizedEvergreen.slice(Math.min(prioritizedEvergreen.length, Math.ceil(count * 0.7))),
          ]
    ).slice(0, count);
    if (huntedKeywords.length === 0) {
      throw new Error("NO_VERIFIABLE_KEYWORD_SIGNALS: 공식 피드 또는 검색 자동완성에서 후보를 확인하지 못했습니다.");
    }
    await pipelineStore.saveHuntedKeywordsAsync(huntedKeywords);
    return { query: domain, huntedKeywords, timestamp: discoveredAt };
  }
}

function classify(keyword: string): string | null {
  if (/스마트상점|키오스크|테이블오더|스마트플레이스|스마트스토어|배달앱|AI|디지털|자동화|온라인|마케팅|소상공인365|ERP|SaaS|CRM|예약|전자근로/i.test(keyword)) return "AI·디지털 경영 자동화";
  if (/정부\s*지원금|지원금|바우처|보조금|장려금|전기요금|난방비|고효율\s*설비|희망리턴|점포\s*철거|두루누리|청년\s*월세|월세\s*지원|청년\s*도약계좌|내일배움카드|부모급여|아동수당|출산\s*지원|육아\s*지원|긴급복지|주거급여|생계급여|기초연금|문화누리|민생회복|국비\s*지원/i.test(keyword)) return "정부지원금·바우처";
  if (/세금|세제|절세|부가세|부가가치세|종합소득|소득세|연말정산|노란우산|공제|환급|세무|간이과세|법인\s*전환|세금계산서|가산세|현금영수증|성실신고|승용차|예정고지|연금저축|IRP/i.test(keyword)) return "세무·절세 실무";
  if (/폐업|폐점|재기|사업정리|고용|보험|인건비|근로자|4대보험|주휴수당|일자리|최저임금|노동|임대료|임대차|권리금|건강보험|산재보험|피부양자|퇴직금|국민연금|연차|해고|알바/.test(keyword)) return "노무·1인사업자 운영";
  if (/대출|정책자금|융자|보증|금리|금융지원|자금|지원|수당|급여|정책|소상공인|자영업자|중소기업|창업|중장년|시니어/.test(keyword)) return "사업자 금융·정책자금";
  return null;
}

function inferIntent(keyword: string): SearchIntentType {
  if (/신청|접수|방법|서류/.test(keyword)) return "TRANSACTIONAL";
  if (/비교|금리|비용/.test(keyword)) return "COMMERCIAL";
  if (/사이트|누리집|홈페이지/.test(keyword)) return "NAVIGATIONAL";
  return "INFORMATIONAL";
}
