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
    const { evaluatedKeyword, revisionFeedback, previousDraft, policySourcePack, liveOfficialSources } = input;
    if (!evaluatedKeyword || !evaluatedKeyword.keyword) {
      throw new Error("CONTENT_WRITER_ERROR: 전달된 키워드 정보가 유효하지 않습니다.");
    }

    const isRevision = Boolean(revisionFeedback && revisionFeedback.length > 0);
    const searchIntent = evaluatedKeyword.searchIntent || "INFORMATIONAL";
    const hasVerifiedPackEvidence = Boolean(
      policySourcePack?.evidenceEngineOutput &&
        policySourcePack.evidenceEngineOutput.evidences.length > 0
    );
    const hasLiveSources = Boolean(liveOfficialSources && liveOfficialSources.length > 0);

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
${
  hasLiveSources && !hasVerifiedPackEvidence
    ? `1. ⚠️ 현재 POLICY SOURCE PACK의 세부 원문 검증(evidences)이 0건이므로, **구체적 수치(금액·대출 한도·상환기간·거치기간·금리·비율·상시근로자 수 기준·매출 상한·날짜)는 반드시 아래 [LIVE OFFICIAL SOURCES] 원문에 실제로 존재하는 내용만 단정적으로 작성하십시오.**
2. [POLICY SOURCE PACK]에만 적혀 있고 [LIVE OFFICIAL SOURCES] 원문에는 없는 수치를 단정하면 팩트체크에서 UNVERIFIABLE로 탈락합니다. 원문에 없는 한도·금리·기간·세부 자격은 임의로 적지 말고, 공식 포털(예: 소상공인정책자금 누리집 ols.semas.or.kr 등)의 최신 공고에서 확인하도록 안내하십시오.
3. officialSources에는 반드시 [LIVE OFFICIAL SOURCES]의 전체 상세 URL을 그대로 포함하십시오.`
    : `1. 본문의 날짜/금액/자격/기간/비율/예외조건은 위 SOURCE PACK의 수치를 100% 최우선 근거로 작성하십시오.
2. Writer의 기존 학습 지식과 SOURCE PACK이 충돌하면 반드시 SOURCE PACK의 최신 공식 자료를 우선하십시오.
3. 확인되지 않은 정보를 임의로 지어내거나 과거 수치를 혼용하지 마십시오.`
}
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
  liveOfficialSources && liveOfficialSources.length > 0
    ? `[🌐 실시간 수집 공식 정부/공공기관 원문 (LIVE OFFICIAL SOURCES — 수치·법령·URL 최우선 인용)]
아래 URL과 발췌 원문은 지금 실시간으로 조회한 대한민국 공식 기관 페이지입니다. 본문의 모든 수치·기준·절차는 아래 원문에서 확인된 사실만 인용하고, officialSources에도 반드시 아래 exact URL을 그대로 포함하십시오.
${liveOfficialSources
  .map(
    (s, i) => `--- 공식 자료 ${i + 1}: ${s.organization} / ${s.title}
URL: ${s.url}
원문 발췌: ${s.excerptText}`
  )
  .join("\n\n")}
`
    : ""
}
${
  isRevision
    ? `[🚨 팩트 검증(FACT CHECK) 및 에디터 재작성/수정 요청 사항 (반드시 100% 반영할 것)]
${revisionFeedback!.map((fb, idx) => `${idx + 1}. ${fb}`).join("\n")}
[이전 초안 제목]: ${previousDraft?.draftTitle || "없음"}
지침: 위 피드백에 명시된 사실 불일치나 보완 요청을 정부/공공기관 공식 발표 기준으로 정확히 수정하십시오. 특히 [UNVERIFIABLE] 또는 [REVISE]로 지적된 수치·기간·한도·자격 문장은 [POLICY SOURCE PACK]에 적혀 있더라도 [LIVE OFFICIAL SOURCES] 원문에 없으면 다시 쓰지 말고 반드시 삭제하거나 "공식 홈페이지/공고에서 확인 필요" 표현으로 완화하십시오.
`
    : ""
}

[사람이 직접 쓴 듯한 블로그 문체 원칙 — BriefPost Voice Sheet]
- 공문서·보도자료·교과서 같은 딱딱한 AI 문체 대신, **먼저 공고문을 꼼꼼히 읽어 본 실무 선배가 옆에서 차분하게 풀어 주는 해요체(~해요, ~돼요, ~거든요, ~해 보세요, ~예요)** 하나로 끝까지 통일하십시오.
- **말투 혼용 절대 금지:** 한 글 안에서 '~합니다'/'~됩니다'/'~입니다'와 '~해요'를 섞어 쓰지 마십시오. (법령·공고 원문 인용구와 표 셀의 짧은 명사구만 예외)
- **도입부 첫 문장**은 "본 글에서는 ~에 대해 알아보겠습니다" 대신 독자가 실제로 겪는 상황이나 헷갈리는 지점으로 가볍게 시작하고, 2~3문장 안에 바로 핵심 답을 건네십시오.
- 딱딱한 규정·표 뒤에는 **"쉽게 풀면 이런 뜻이에요"**, **"여기서 많이들 헷갈리더라고요"**, **"막상 신청해 보면 이 부분에서 시간이 걸려요"**처럼 사람이 옆에서 짚어 주는 짧은 해설을 덧붙이십시오. (단, 없는 숫자·허위 사실·거짓 개인 수령 후기는 절대 지어내지 마십시오. 팩트는 공식 원문에 100% 고정하고 말투만 부드럽게 푸십시오.)
- **[관점·판단력(Information Gain) 필수 구성 — docs/voice.md 7절]**:
  * 단순 정보 요약으로 끝내지 말고, 본문 안에 **'> **에디터 시선:** ...'** 인용 콜아웃을 정확히 1개 넣어 누가 먼저 움직이고 누가 굳이 서두를 필요 없는지 2~3문장으로 분명한 판단 기준을 적으십시오.
  * 공고문 표면만 보면 놓치기 쉬운 **행간 함정(반직관적 손해·누락 포인트)**을 최소 1개 짚고, 모든 독자에게 같은 답 대신 **조건별 A vs B 선택 갈림길**(이런 분은 지금 / 이런 분은 보류·대안)을 반드시 담으십시오.
  * 이 판단은 반드시 공식 원문·수치·구조에서 도출하고, 지어낸 1인칭 후기나 없는 수치를 붙이지 마십시오.
- **소제목(H2/H3)**은 "1. 개요 및 배경", "결론 및 실무 시사점", "주요 내용", "지원 대상 및 자격 요건" 같은 번호 붙은 기계적 목차 대신, 독자의 질문과 상황이 드러나는 자연스러운 표현을 쓰십시오.
  * 예: "우리 집 기준으로 실제로 얼마를 받나요?"
  * 예: "어린이집 보낼 때 차액은 이렇게 계산해요"
  * 예: "신청 전에 빠뜨리기 쉬운 서류"
- **connect-ai-writer 휴머나이즈 금지 규칙(사용 절대 금지)**:
  * 번역투: "~에 대해", "~을 통해", "~에 있어서", "되어지다/보여지다", "~에 의해", "~하는 것이 가능합니다", "검토를 진행하다/분석을 수행하다", "~로 이어진다", "~인 것으로 나타났습니다", "그녀/그것은/그들은"
  * 상투 도입·마무리: "살펴보겠습니다", "알아보겠습니다", "본 글에서는", "결론적으로", "요약하자면", "정리하자면", "마무리하며", "도움이 되셨길"
  * 부풀리기·모호한 주어: "혁신적", "획기적", "극대화", "시너지", "패러다임", "게임 체인저", "놀라운", "다양한", "많은 분들이", "전문가들은", "업계에서는", "일각에서는"
  * 연출·접속어 남발: "단순히 X가 아니라 Y", "핵심은:", "왜일까요?", 문장 첫머리 "또한,", "뿐만 아니라,", "더불어,", "아울러,", "특히,", 어미 뒤 쉼표("~지만,", "~는데,", "~면서,")
  * 서식·문장부호: 긴 대시(—), 본문 이모지(⚡/🔥/💡/📌/🔍), 굵은 글씨(**...**) 도배 (본문 전체 5개 안팎, 꼭 필요한 곳에만!)
  * 템플릿 문구: "[30초 컷]", "3분 컷", "완벽 가이드", "완벽 정리", "실무 가이드", "핵심 가이드", "총정리", "꿀팁", "필독", "A to Z", "무조건", "다음과 같습니다", "반드시 확인하시기 바랍니다"
- **문장 호흡을 다양하게** 쓰십시오. 모든 문단을 똑같은 길이로 맞추지 말고, 15~30자짜리 짧은 문장과 45~75자짜리 설명을 번갈아 섞으십시오. 같은 어미가 4문장 연속 이어지지 않게 변화를 주십시오.
- 제목은 글마다 문장 구조를 달리해 자연스러운 서술형·질문형·비교형·기준 명시형으로 작성하십시오. '[부산소식]' 같은 대괄호 말머리도 금지합니다.
  * 예(질문형): "2026년 부모급여 월 100만 원, 어린이집 이용 시 차액은 얼마나 받을까"
  * 예(기준형): "개인사업자 현금영수증 의무발행 업종과 미발행 가산세 기준"
  * 예(비교형): "소진공 직접대출과 지역신보 특례보증, 금리·보증료 차이 비교"
- 영문 slug에는 '-guide', '-total', '-summary', '-complete-guide', '-perfect-guide', '-overview' 같은 반복 접미사를 절대 붙이지 말고, 핵심 주제어만 담아 간결하게 작성하십시오 (예: parents-allowance-daycare-difference-2026, child-allowance-age-region-rates).
- 마크다운 링크는 실제 확인된 도메인 URL이 있을 때만 '[기관명](https://example.go.kr)' 형식으로 작성하십시오. URL이 비어 있는 '[바로가기](https://)' 형태나 중복 화살표('↗ ↗')는 절대 작성하지 마십시오.
- 제목과 첫 문단에서 검색 질문에 직접 답하고, 상세 설명·단계별 절차·비교표·체크리스트·주의사항·FAQ 중 주제에 꼭 필요한 요소만 선별해 구성하십시오.
- 공식 원문으로 확인되지 않은 날짜, 금액, 자격, 통계, 처리 기간을 임의로 만들지 마십시오. 확인이 어려운 내용은 공식 확인 경로를 안내하십시오.
- sections 배열은 주제에 맞춰 4~5개로 나누어 각 섹션마다 400자 내외로 구체적으로 작성해 공백 제외 총 분량 2,000~2,800자 이상을 충족하십시오. 비교표나 체크리스트는 정말 필요한 경우에만 깔끔하게 넣으십시오.
- [시각 자료 자동 생성 호환 규칙 — docs/visual-policy.md]
  * 상세 페이지가 자동으로 대표 썸네일 + 글별 맞춤형 요약 도식(EditorialInfographic) + 본문 중간 주제 매칭 실사(ArticleInlinePhoto) + 관련 계산기 실제 캡처(tool-*.png)를 삽입합니다.
  * 요약 도식이 깔끔하게 뽑히도록 각 섹션 소제목(subheading)은 번호 없이 22자 안팎의 분명한 문장으로 작성하고, 확인된 금액·비율·기한 수치는 공식 표기(예: 1억 400만 원, 80%, 최대 36개월)로 정확히 적으십시오.
  * 본문 마크다운 안에 임의의 외부 이미지 URL이나 깨진 이미지 마크다운, 가짜 스크린샷을 절대 삽입하지 마십시오.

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
    "slug": "topic-specific-english-slug-2026",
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
      const ymylNotice = `\n\n> **정보 이용 안내:** 이 글은 일반적인 정보 참고용으로 정리했어요. 지원 조건이나 세법, 신청 일정은 수시로 바뀔 수 있으니 신청·계약 전에는 연결된 공식 원문과 담당 기관의 최신 공고를 꼭 한 번 더 확인해 주세요.`;
      let finalConclusion = parsed.draft.conclusion || "";
      if (!finalConclusion.includes("정보 이용 안내") && !finalConclusion.includes("면책 고지") && !finalConclusion.includes("YMYL")) {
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
      const rawCause = err instanceof Error ? err.message : String(err);
      const safeCause = rawCause.replace(/key=[^&\s"']+/gi, "key=[REDACTED]").slice(0, 180);
      throw new Error(`CONTENT_WRITER_API_ERROR (${safeCause}): live content generation failed; no draft was created.`, { cause: err });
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
