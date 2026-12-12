import Parser from "rss-parser";
import { KeywordHunterInput, KeywordHunterOutput, HuntedKeyword, SearchIntentType } from "./types";
import { pipelineStore } from "./pipelineStore";
import { RSS_FEEDS } from "../config/rssFeeds";
import { extractKeywordTitle } from "../lib/catchphraseExtractor";

const parser = new Parser({ timeout: 8000 });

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
    const evergreenSeeds = [
      "개인사업자 부가가치세 매입세액 불공제 항목",
      "국민연금 수령 중 개인사업자 등록 건강보험료",
      "1인 법인 전환 손익분기점 세율 비교",
      "소상공인 정책자금 정책우선도평가 서류 준비",
      "소상공인 저금리 대환대출 보증료 비교",
      "간이과세자 부가세 면제 및 세금계산서 기준",
      "노란우산공제 소득공제 한도와 퇴직소득세 절세",
      "두루누리 4대보험 지원 신청 조건",
      "1인 사업자 건강보험료 소득 정산 신청",
      "2026 최저임금 주휴수당 계산 및 근로계약서",
      "소상공인365 AI 상권분석 경영진단 활용법",
      "1인 사업자 영수증 세무 정리 AI 자동화",
      "상가 임대차 계약갱신청구권 환산보증금 기준",
    ];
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
    const evergreenCandidates = candidateList.filter((item) => item.source.startsWith("Google Suggest 에버그린"));
    const timelyCandidates = candidateList.filter((item) => !item.source.startsWith("Google Suggest 에버그린"));
    const evergreenQuota = Math.min(evergreenCandidates.length, Math.ceil(count / 2));
    const huntedKeywords = [
      ...evergreenCandidates.slice(0, evergreenQuota),
      ...timelyCandidates.slice(0, count - evergreenQuota),
      ...evergreenCandidates.slice(evergreenQuota),
    ].slice(0, count);
    if (huntedKeywords.length === 0) {
      throw new Error("NO_VERIFIABLE_KEYWORD_SIGNALS: 공식 피드 또는 검색 자동완성에서 후보를 확인하지 못했습니다.");
    }
    await pipelineStore.saveHuntedKeywordsAsync(huntedKeywords);
    return { query: domain, huntedKeywords, timestamp: discoveredAt };
  }
}

function classify(keyword: string): string | null {
  if (/세금|세제|절세|부가세|부가가치세|종합소득|소득세|연말정산|노란우산|공제|환급|세무|간이과세|법인\s*전환|세금계산서|가산세/.test(keyword)) return "세무·절세 실무";
  if (/스마트상점|키오스크|테이블오더|스마트플레이스|스마트스토어|배달앱|AI|디지털|자동화|온라인|마케팅|소상공인365|ERP|SaaS|CRM/i.test(keyword)) return "AI·디지털 경영 자동화";
  if (/폐업|폐점|재기|철거|희망리턴|사업정리|고용|보험|인건비|근로자|4대보험|주휴수당|일자리|최저임금|노동|임대료|임대차|권리금|건강보험|산재보험|피부양자|퇴직금|국민연금/.test(keyword)) return "노무·1인사업자 운영";
  if (/대출|정책자금|융자|보증|금리|금융지원|자금|지원|바우처|보조금|전기요금|난방비|장려금|수당|급여|정책|소상공인|자영업자|중소기업|창업|중장년|시니어/.test(keyword)) return "사업자 금융·정책자금";
  return null;
}

function inferIntent(keyword: string): SearchIntentType {
  if (/신청|접수|방법|서류/.test(keyword)) return "TRANSACTIONAL";
  if (/비교|금리|비용/.test(keyword)) return "COMMERCIAL";
  if (/사이트|누리집|홈페이지/.test(keyword)) return "NAVIGATIONAL";
  return "INFORMATIONAL";
}
