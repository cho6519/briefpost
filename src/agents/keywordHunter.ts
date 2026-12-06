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
    const feedsToCollect = [
      {
        url: "https://trends.google.com/trending/rss?geo=KR",
        source: "Google Trends Korea RSS (관측 신호, 검색량 미제공)",
      },
      ...(policyFeed ? [{
        url: policyFeed.url,
        source: "Google News RSS (korea.kr 공식 도메인 검색, 검색량 미제공)",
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
      "소상공인 지원금 신청 방법",
      "소상공인 정책자금 자격 조건",
      "소상공인 대출 금리 비교",
      "소상공인 세금 신고 방법",
      "부가가치세 환급 조회 방법",
      "소상공인 고용보험 가입 방법",
      "소상공인 폐업 지원 신청",
      "소상공인 전기요금 지원 신청",
    ];
    const suggestSeeds = seeds.length
      ? seeds
      : [
          ...Array.from(candidates.values()).filter((item) => item.source.startsWith("Google News RSS")),
          ...Array.from(candidates.values()).filter((item) => item.source.startsWith("Google Trends Korea RSS")),
        ]
          .map((item) => item.keyword)
          .slice(0, 3)
          .concat(evergreenSeeds);
    const evergreenSeedStart = seeds.length ? suggestSeeds.length : Math.max(0, suggestSeeds.length - evergreenSeeds.length);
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
  if (/세금|세제|절세|부가세|부가가치세|종합소득|소득세|공제|환급|세무/.test(keyword)) return "세금·절세";
  if (/대출|정책자금|융자|보증|금리|금융지원|자금/.test(keyword)) return "정책자금·대출";
  if (/폐업|폐점|재기|철거|희망리턴|사업정리/.test(keyword)) return "폐업·재기지원";
  if (/고용|보험|인건비|근로자|4대보험|일자리|최저임금|노동/.test(keyword)) return "인건비·4대보험";
  if (/지원|바우처|보조금|전기요금|장려금|수당|급여|정책|소상공인|중소기업/.test(keyword)) return "정부지원금·바우처";
  return null;
}

function inferIntent(keyword: string): SearchIntentType {
  if (/신청|접수|방법|서류/.test(keyword)) return "TRANSACTIONAL";
  if (/비교|금리|비용/.test(keyword)) return "COMMERCIAL";
  if (/사이트|누리집|홈페이지/.test(keyword)) return "NAVIGATIONAL";
  return "INFORMATIONAL";
}
