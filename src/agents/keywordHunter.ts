import Parser from "rss-parser";
import { KeywordHunterInput, KeywordHunterOutput, HuntedKeyword, SearchIntentType } from "./types";
import { pipelineStore } from "./pipelineStore";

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
      const keyword = phrase.replace(/\s+/g, " ").trim();
      const key = keyword.toLocaleLowerCase("ko-KR");
      if (keyword.length < 3 || candidates.has(key)) return;
      candidates.set(key, {
        id: `hunt_${Buffer.from(key).toString("base64url").slice(0, 32)}`,
        keyword,
        category: classify(keyword),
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

    const feedUrls = [
      "https://trends.google.com/trending/rss?geo=KR",
      "https://www.korea.kr/rss/policy.xml",
    ];
    const feeds = await Promise.allSettled(feedUrls.map((url) => parser.parseURL(url)));
    for (let i = 0; i < feeds.length; i++) {
      const result = feeds[i];
      if (result.status !== "fulfilled") continue;
      const source = i === 0 ? "Google Trends Korea RSS (관측 신호, 검색량 미제공)" : "대한민국 정책브리핑 RSS";
      for (const item of (result.value.items || []).slice(0, count * 3)) {
        if (!item.title) continue;
        add(item.title, source, [item.link, item.pubDate].filter(Boolean).join(" · "), "INFORMATIONAL");
      }
    }

    // Existing Google Suggest integration expands only observed autocomplete suggestions.
    const { fetchGoogleSuggestions } = await import("./dataSources/googleSuggest");
    const suggestSeeds = seeds.length ? seeds : Array.from(candidates.keys()).slice(0, 3);
    const suggestions = await Promise.allSettled(suggestSeeds.map((seed) => fetchGoogleSuggestions(seed)));
    for (const result of suggestions) {
      if (result.status !== "fulfilled") continue;
      for (const suggestion of result.value) {
        add(suggestion, "Google Suggest 자동완성 (검색량 미제공)", "실시간 자동완성 후보이며 검색량은 확인되지 않음", inferIntent(suggestion));
      }
    }

    const huntedKeywords = Array.from(candidates.values()).slice(0, count);
    if (huntedKeywords.length === 0) {
      throw new Error("NO_VERIFIABLE_KEYWORD_SIGNALS: 공식 피드 또는 검색 자동완성에서 후보를 확인하지 못했습니다.");
    }
    await pipelineStore.saveHuntedKeywordsAsync(huntedKeywords);
    return { query: domain, huntedKeywords, timestamp: discoveredAt };
  }
}

function classify(keyword: string): string {
  if (/세금|절세|부가세|종합소득|공제/.test(keyword)) return "세금·절세";
  if (/대출|정책자금|융자|보증/.test(keyword)) return "정책자금·대출";
  if (/폐업|재기|철거|희망리턴/.test(keyword)) return "폐업·재기지원";
  if (/고용|보험|인건비|근로자/.test(keyword)) return "인건비·4대보험";
  if (/지원|바우처|보조금|전기요금/.test(keyword)) return "정부지원금·바우처";
  return "정책·지원금";
}

function inferIntent(keyword: string): SearchIntentType {
  if (/신청|접수|방법|서류/.test(keyword)) return "TRANSACTIONAL";
  if (/비교|금리|비용/.test(keyword)) return "COMMERCIAL";
  if (/사이트|누리집|홈페이지/.test(keyword)) return "NAVIGATIONAL";
  return "INFORMATIONAL";
}
