import {
  ContentWriterInput,
  ContentWriterOutput,
  ArticleDraft,
} from "./types";
import { callGemini } from "./geminiClient";

/**
 * STEP 5 & STEP 8. CONTENT WRITER AGENT
 * 
 * 단일 책임 (Single Responsibility):
 * - Evaluator가 선정한 키워드의 검색의도(INFORMATIONAL, COMMERCIAL 등)에 최적화된 기사 초안 작성
 * - [중요 제한] 사실 확인이 필요한 정보는 정부 공표 통계, 공식 백서, 빅테크 공식 문서 등 '공식 출처(officialSources)'를 최우선 인용
 * - STEP 8: SEO 에디터로부터 REVISE 판정을 받았을 때 피드백(revisionFeedback)을 반영하여 본문 재작성(Revision)
 * - 서론 - 본론(소주제별 상세 설명) - 결론 - 3줄 핵심 요약 - 공식 출처 목록 구성
 */
export class ContentWriterAgent {
  public readonly name = "CONTENT_WRITER";

  public async write(input: ContentWriterInput): Promise<ContentWriterOutput> {
    const { evaluatedKeyword, revisionFeedback, previousDraft, policySourcePack } = input;
    if (!evaluatedKeyword || !evaluatedKeyword.keyword) {
      throw new Error("CONTENT_WRITER_ERROR: 전달된 키워드 정보가 유효하지 않습니다.");
    }

    const isRevision = Boolean(revisionFeedback && revisionFeedback.length > 0);
    const searchIntent = evaluatedKeyword.searchIntent || "INFORMATIONAL";

    const prompt = `
당신은 검색자의 실제 문제를 정확하게 해결하는 한국어 전문 정보 블로그 콘텐츠 에디터입니다.
아래 평가 결과와 기획 가이드${policySourcePack ? ", 그리고 [공식 정책 팩(POLICY SOURCE PACK)]" : ""}를 바탕으로 검색 의도에 맞는 실용적인 정보 콘텐츠 초안을 작성하십시오.

[선정 키워드] ${evaluatedKeyword.keyword}
[카테고리] ${evaluatedKeyword.category}
[검색의도] ${searchIntent} (${this.getIntentGuideline(searchIntent)})
[선정 이유] ${evaluatedKeyword.selectionReason}
[추천 기획 앵글] ${evaluatedKeyword.recommendedAngle}
[타깃 독자] ${evaluatedKeyword.targetAudience}

${
  policySourcePack
    ? `[🏛️ 최신 정부 공표 정책 팩 (POLICY SOURCE PACK) - 최우선 반영 필수 지침]
- 공식 정책명: ${policySourcePack.officialPolicyName} (${policySourcePack.policyYear}년도 시행)
- 시행/적용일: ${policySourcePack.effectiveDate.value} (출처: ${policySourcePack.effectiveDate.source})
- 신청 접수 기간: ${policySourcePack.applicationPeriod.value} (출처: ${policySourcePack.applicationPeriod.source})
- 신청 자격: ${policySourcePack.eligibility.value}
${policySourcePack.ageCriteria ? `- 연령 기준: ${policySourcePack.ageCriteria.value}` : ""}
${policySourcePack.incomeCriteria ? `- 소득 요건: ${policySourcePack.incomeCriteria.value}` : ""}
${policySourcePack.assetCriteria ? `- 재산 요건: ${policySourcePack.assetCriteria.value}` : ""}
- 지원 금액: ${policySourcePack.supportAmount.value} (출처: ${policySourcePack.supportAmount.source})
- 지원 기간: ${policySourcePack.supportPeriod.value} (출처: ${policySourcePack.supportPeriod.source})
${policySourcePack.paymentSchedule ? `- 지급 일정: ${policySourcePack.paymentSchedule.value}` : ""}
- 신청 방법: ${policySourcePack.applicationMethod.value}
- 제출 서류: ${policySourcePack.applicationDocuments.value}
${policySourcePack.exceptions.length > 0 ? `- 결정적 예외 요건:\n${policySourcePack.exceptions.map(e => `  * ${e.value}`).join("\n")}` : ""}
${policySourcePack.exclusionCriteria.length > 0 ? `- 지원 제외 대상:\n${policySourcePack.exclusionCriteria.map(e => `  * ${e.value}`).join("\n")}` : ""}
${policySourcePack.duplicateSupportRules.length > 0 ? `- 중복 수급 규정:\n${policySourcePack.duplicateSupportRules.map(e => `  * ${e.value}`).join("\n")}` : ""}
${
  policySourcePack.comparisonWithOldPolicy && policySourcePack.comparisonWithOldPolicy.length > 0
    ? `- ⚠️ [과거 정책 대비 2026 핵심 변경점 (OLD -> CURRENT)]:
${policySourcePack.comparisonWithOldPolicy.map(c => `  * ${c.fieldName}: 과거 [${c.oldPolicyValue}] -> 2026 현재 [${c.currentPolicyValue}] (${c.changeDescription})`).join("\n")}`
    : ""
}
- 주요 변경 사항:
${policySourcePack.importantChanges.map(c => `  * ${c}`).join("\n")}
- 필수 공식 출처:
${policySourcePack.officialSources.map(s => `  * ${s.name} (${s.url})`).join("\n")}

[🚨 POLICY SOURCE PACK 절대 준수 원칙]
1. 본문의 날짜/금액/자격/기간/비율/예외조건은 위 SOURCE PACK의 수치를 100% 최우선 근거로 작성하십시오.
2. Writer의 기존 학습 지식과 SOURCE PACK이 충돌하면 반드시 SOURCE PACK의 최신 공식 자료를 우선하십시오.
3. 확인되지 않은 정보를 임의로 지어내거나 과거 수치를 혼용하지 마십시오.
4. "2차", "한시", "계속사업" 등 정책의 현재 성격을 본문 도입부에서 정확히 명시하십시오. 키워드에 '2차'가 포함되어 있다는 이유만으로 현재 공식 제도명이 '2차'라고 단정하지 말고, 한시 2차 사업을 거쳐 현재 '정례 계속사업'으로 전환·안착된 사업 형태를 정확히 서술하십시오.
5. [치명적 금지 사항 - 과거 정책 수치 현재 기준으로 단정 절대 금지]:
   - 과거 '12개월' -> 현재 '최대 24개월'
   - 과거 '총 240만 원' -> 현재 '총 최대 480만 원'
   - 과거 '환산율 2.5%' -> 현재 '환산율 5.5%'
   - 과거 '합산한도 70만 원' -> 현재 '합산한도 90만 원'
   위 과거 수치는 과거와의 비교나 제도 개편 역사 맥락에서만 언급할 수 있으며, 현재 지원 기준이나 자격 요건으로 기술하면 즉시 실패 처리됩니다.
`
    : ""
}

${
  isRevision
    ? `[🚨 팩트 검증(FACT CHECK) 및 에디터 재작성/수정 요청 사항 (반드시 100% 반영할 것)]
${revisionFeedback!.map((fb, idx) => `${idx + 1}. ${fb}`).join("\n")}
[이전 초안 제목]: ${previousDraft?.draftTitle || "없음"}
지침: 위 피드백에 명시된 사실 불일치나 보완 요청을 정부/공공기관 공식 발표 기준으로 정확히 수정하십시오.
`
    : ""
}

[검색 유입형 정보 블로그 작성 원칙]
- 한국어로 자연스럽고 정확하게 작성하십시오. 속보·보도문·언론사 헤드라인 형식 대신 독자가 바로 활용할 수 있는 정보와 가이드를 제공하십시오.
- 제목과 첫 문단에서 검색 질문에 직접 답하고, 핵심 요약과 필요할 때 목차를 제시하십시오.
- 상세 설명, 단계별 절차, 자격·비용·가격 비교, 체크리스트, 주의사항, FAQ, 공식 출처, 관련 내부 링크 중 주제에 필요한 항목만 사용하십시오. 불필요한 항목을 분량 채우기로 끼워 넣지 마십시오.
- 공식 원문으로 확인되지 않은 날짜, 금액, 자격, 통계, 처리 기간을 사실처럼 만들지 마십시오. 근거가 없으면 확인 필요 또는 공식 확인 경로를 명시하십시오.
- 에버그린 검색 질문을 우선 해결하고 최신성이 중요한 정보는 기준일을 표시하십시오. 반복되는 일반론과 키워드 반복으로 분량을 늘리지 마십시오.
- 전문적이되 이해하기 쉬운 설명체를 사용하고, 과장·확정 보장 표현을 금지하십시오. 모바일에서 읽기 쉽도록 문단을 짧게 유지하고 비교가 유용한 경우에만 표를 사용하십시오.
- 공백 제외 목표 분량은 주제의 복잡도에 맞춰 1,500~2,500자이며, 사실 정확성과 문제 해결을 분량보다 우선하십시오.

아래의 정책자금 전용 세부 구성은 키워드와 공식 자료가 실제로 해당 정책자금 주제를 다룰 때만 적용하십시오. 다른 주제에는 체크리스트 개수, 가상 사업자 사례, 대출 한도·금리 표, 신청 절차를 억지로 적용하지 말고 위의 검색 의도 기반 구조를 따르십시오.

[검색 의도에 맞는 정보 콘텐츠 구성]
검색 질문에 바로 답한 뒤 핵심 요약, H2/H3 상세 설명, 단계별 방법, 비교·체크리스트, 주의사항, FAQ, 실제 확인한 공식 출처, 관련 내부 링크 중 주제에 필요한 항목만 선택하십시오. 구체적이고 과장 없는 제목과 메타 설명을 작성하고, 사실이나 출처를 지어내지 마십시오. 정책자금 전용 예시는 해당 주제에서만 적용하고 다른 주제에 억지로 끼워 넣지 마십시오.

반드시 아래 JSON 형식으로만 응답하십시오:
{
  "draft": {
    "topicKeyword": "${evaluatedKeyword.keyword}",
    "draftTitle": "검색 의도에 정확히 답하는 콘텐츠 제목",
    "seoTitle": "핵심 질문과 정보가 드러나는 SEO 제목",
    "metaDescription": "이 콘텐츠에서 확인할 수 있는 구체적인 답과 실용 정보를 요약합니다.",
    "slug": "keyword-guide",
    "primaryKeyword": "${evaluatedKeyword.keyword}",
    "secondaryKeywords": ["실제 연관 키워드 1", "실제 연관 키워드 2"],
    "relatedKeywords": ["관련 검색어 1", "관련 검색어 2"],
    "h1": "독자의 검색 질문에 답하는 제목",
    "introduction": "검색 질문에 대한 직접적인 답과 핵심 맥락...",
    "sections": [
      {
        "subheading": "주제에 필요한 구체적인 소제목",
        "content": "공식 자료와 확인된 근거에 기반한 상세 설명, 필요한 경우 단계·표·체크리스트..."
      }
    ],
    "faq": [
      {
        "question": "검색자가 실제로 궁금해할 구체적인 질문",
        "answer": "확인 가능한 사실에 근거한 직접적인 답변"
      }
    ],
    "conclusion": "결론...",
    "keyTakeaways": ["핵심 답 1", "핵심 답 2", "실행 전 확인할 점"],
    "officialSources": ["실제로 확인한 공식 출처명과 URL"],
    "internalLinkCandidates": ["실제로 관련 있는 기존 콘텐츠"]
  }
}
`;

    try {
      const responseText = await callGemini(prompt, { temperature: isRevision ? 0.3 : 0.5 });
      let cleanJson = responseText.trim();
      if (cleanJson.startsWith("```")) {
        cleanJson = cleanJson.replace(/^```[a-z]*\r?\n/, "").replace(/\r?\n```$/, "");
      }
      const parsed = JSON.parse(cleanJson) as {
        draft: Omit<ArticleDraft, "wordCount" | "writtenAt">;
      };

      // YMYL 면책 조항 안전장치 (결론에 누락 시 자동 보완)
      const ymylNotice = `\n\n> **정보 이용 안내**\n> 본 콘텐츠는 일반적인 정보 제공을 위한 자료입니다. 조건과 절차는 변경될 수 있으므로 신청·구매·계약 전에는 연결된 공식 원문과 담당 기관의 최신 안내를 확인해 주세요.`;
      let finalConclusion = parsed.draft.conclusion || "";
      if (!finalConclusion.includes("면책 고지") && !finalConclusion.includes("YMYL")) {
        finalConclusion += ymylNotice;
      }

      const allText = [
        parsed.draft.introduction,
        ...parsed.draft.sections.map((s) => s.content),
        finalConclusion,
      ].join(" ");

      const wordCount = allText.replace(/\s+/g, "").length;

      const draft: ArticleDraft = {
        ...parsed.draft,
        conclusion: finalConclusion,
        seoTitle: parsed.draft.seoTitle || parsed.draft.draftTitle,
        metaDescription: parsed.draft.metaDescription || parsed.draft.introduction.slice(0, 150),
        primaryKeyword: parsed.draft.primaryKeyword || evaluatedKeyword.keyword,
        h1: parsed.draft.h1 || parsed.draft.draftTitle,
        officialSources: parsed.draft.officialSources || [],
        revisionNotes: isRevision
          ? parsed.draft.revisionNotes || "FACT CHECKER 및 SEO 에디터 수정 요청 사항 반영 완료"
          : undefined,
        wordCount,
        writtenAt: new Date().toISOString(),
      };

      return {
        draft,
        targetAudience: evaluatedKeyword.targetAudience,
        revisionAttempt: isRevision ? 1 : 0,
        timestamp: new Date().toISOString(),
      };
    } catch (err) {
      throw new Error("CONTENT_WRITER_API_ERROR: live content generation failed; no draft was created.", { cause: err });
    }
  }

  private getIntentGuideline(intent: string): string {
    switch (intent) {
      case "INFORMATIONAL":
        return "원리와 배경, 왜 중요한지에 대한 본질적 개념과 깊이 있는 설명에 집중";
      case "COMMERCIAL":
        return "솔루션 도입 비용, 대안 비교, ROI 및 선택 기준에 대한 실무적 분석 제공";
      case "TRANSACTIONAL":
        return "구체적인 실행 로드맵, 설정 방법, 즉각 적용 가능한 체크리스트 제공";
      default:
        return "핵심 개념과 실무 활용 방안의 균형 잡힌 심층 분석";
    }
  }
}
