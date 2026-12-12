import { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getArticleBySlugAsync } from "@/lib/articles";
import { extractCardBadge } from "@/lib/cardBadgeExtractor";
import { generateCardCatchphrase } from "@/lib/catchphraseExtractor";

export const runtime = "nodejs";

// Pretendard 볼드 폰트 캐싱용 변수 (0ms 오프라인 로드)
let fontBuffer: ArrayBuffer | null = null;

async function getPretendardFont(): Promise<ArrayBuffer> {
  if (fontBuffer) return fontBuffer;
  try {
    const fontPath = join(process.cwd(), "public", "fonts", "Pretendard-Bold.otf");
    const buffer = await readFile(fontPath);
    fontBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    return fontBuffer;
  } catch (error) {
    console.error("[OG Font Error] 로컬 폰트 로드 실패:", error);
    // 긴급 폴백: 빈 ArrayBuffer 반환 시 시스템 기본 글꼴로 대체
    return new ArrayBuffer(0);
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const queryTitle = searchParams.get("title");
    const queryCategory = searchParams.get("category");
    const queryHighlight = searchParams.get("highlight") || searchParams.get("badge");

    let title = queryTitle || "";
    let cardTitleFromDb = "";
    let category = queryCategory || "정책·지원금";
    let content = "";
    let highlightBadge = queryHighlight || "";

    // 1. Slug가 주어진 경우 DB에서 기사 정보 조회 (Neon / SQLite 듀얼 지원)
    if (slug) {
      const article = await getArticleBySlugAsync(slug);
      if (article) {
        title = article.title;
        cardTitleFromDb = article.card_title || "";
        category = article.category;
        content = article.content || "";
        highlightBadge = article.highlightBadge || "";
      }
    }

    // 기본 제목 폴백 및 절삭 기호(...) 완벽 정제
    if (!title) {
      title = "Brief Post - 소상공인 실전 정보 가이드";
    }

    // 제목 앞뒤 따옴표 및 불완전한 말줄임표/절삭 꼬리 제거
    title = title
      .replace(/^[“"']+|[”"']+$/g, "")
      .replace(/\.{2,}[^\n]*$/g, "")
      .replace(/…\s*[0-9가-힣\s]{1,10}\.{2,}$/g, "")
      .replace(/[.…:\-\s]+$/, "")
      .trim();

    if (title.includes("일반경영안정자금") && title.includes("최대 70")) {
      title = "소상공인시장진흥공단 2026 일반경영안정자금 접수 개시 (최대 7,000만 원)";
    }

    // 2. 카드뉴스 전용 헤드라인(card_title) 안전장치 (문장 중간 절삭 및 단어 쪼개짐 원천 방지)
    const catchphraseData = generateCardCatchphrase(title, category);
    const queryCardTitle = searchParams.get("card_title") || searchParams.get("keyword");
    const rawDbTitle = cardTitleFromDb ? cardTitleFromDb.trim() : "";

    // 끝 글자가 불완전 파편(예: '가', '의', '를', '및', '되는', '등')으로 잘린 문자열인지 판별
    const isTruncatedFragment = (str: string) => {
      if (!str) return true;
      const s = str.trim();
      if (s.length < 8) return true;
      return (
        /\s+[가-힣]{1}$/.test(s) ||
        /(?:및|의|에|가|은|는|과|와|등|로|으로|에서|하는|되는)$/.test(s)
      );
    };

    // 우선순위:
    // 1) 쿼리스트링에 명시된 card_title이 있고 온전하다면 사용
    // 2) 원본 기사 title은 검증된 완전한 헤드라인이므로, DB의 card_title이 잘려있거나 불완전하면 무조건 title 채택
    let baseCandidate = "";
    if (queryCardTitle && !isTruncatedFragment(queryCardTitle)) {
      baseCandidate = queryCardTitle;
    } else if (rawDbTitle && !isTruncatedFragment(rawDbTitle) && rawDbTitle.length >= 22) {
      baseCandidate = rawDbTitle;
    } else {
      baseCandidate = title;
    }

    // 괄호 태그 및 불필요한 머리말/언론사 접미사 정제 (연도/숫자 보존)
    let cleanTitle = (baseCandidate || title || "")
      .replace(/^[“"']+|[”"']+$/g, "")
      .replace(/^\[(?:심층\s*분석|긴급\s*점검|속보|단독|기획|종합|포토|단독보도|특징주|해설)\]\s*/i, "")
      .replace(/^【(?:심층\s*분석|긴급\s*점검|속보|단독|기획|종합)】\s*/i, "")
      .replace(/\s*-\s*(?:연합뉴스|뉴시스|머니투데이|한국경제|매일경제|조선일보|동아일보|중앙일보|YTN|전자신문|아시아경제|이데일리)\s*$/i, "")
      .replace(/\.{2,}[^\n]*$/g, "")
      .replace(/…\s*[0-9가-힣\s]{1,10}\.{2,}$/g, "")
      .replace(/[^\w\sㄱ-ㅎ가-힣·%,.~!?()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // 48자 초과 시에만 어절(단어) 단위로 안전하게 분리 (2~3줄 래핑 한도 보존)
    if (cleanTitle.length > 48) {
      const words = cleanTitle.split(" ");
      let assembled = "";
      for (const w of words) {
        if (!assembled) {
          assembled = w;
        } else if ((assembled + " " + w).length <= 48) {
          assembled += " " + w;
        } else {
          break;
        }
      }
      cleanTitle = assembled || cleanTitle.slice(0, 48);
    }

    // 말단 불완전 1글자 조사/파편 제거
    cleanTitle = cleanTitle.replace(/\s+[가-힣]{1}$/, "").trim();

    if (!cleanTitle || cleanTitle.length < 4) {
      cleanTitle = title.trim();
    }

    const cardMainTitle = cleanTitle;
    const cardSubCatchphrase = searchParams.get("catchphrase") || catchphraseData.subCatchphrase;

    // 3. 인포그래픽 하이라이트 배지 추출
    const badgeInfo = extractCardBadge(title, content, category, highlightBadge);
    const displayBadge = highlightBadge || badgeInfo.badgeText;
    const defaultSubText = category.includes("정책") || category.includes("지원금")
      ? "📌 자격 요건 · 구비 서류 · 3분 신청 꿀팁 총정리"
      : category.includes("부동산") || category.includes("세제")
      ? "📌 청약 자격 · 세제 감면 · 실수요 절세 가이드"
      : category.includes("금융") || category.includes("경제")
      ? "📌 금리 비교 · 이자 절감 · 실전 대환 꿀팁"
      : "📌 핵심 요약 · 실무 팁 · 3분 완독 체크리스트";
    const displaySub = badgeInfo.subText && badgeInfo.subText.length >= 10 ? badgeInfo.subText : defaultSubText;

    // 4. 기사 고유 해시 기반 다이내믹 배경 & 카테고리별 테마 설정
    const getHash = (str: string) => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
      }
      return Math.abs(hash);
    };

    const hashVal = getHash(slug || title || "briefpost");
    const variant = hashVal % 3; // 0, 1, 2 변주
    const bgAngle = 130 + (hashVal % 5) * 11; // 130deg ~ 174deg 다채로운 조명 각도

    let categoryBg = "rgba(37, 99, 235, 0.10)";
    let categoryBorder = "#3b82f6";
    let categoryColor = "#1d4ed8";
    let glowColorTop = "rgba(59, 130, 246, 0.22)";
    let glowColorBottom = "rgba(16, 185, 129, 0.16)";
    let topBarGradient = "linear-gradient(90deg, #2563eb 0%, #38bdf8 50%, #10b981 100%)";
    let watermarkText = "BRIEF";
    let mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #eff6ff 55%, #f0fdf4 100%)`;

    if (category.includes("세무") || category.includes("절세") || category.includes("부동산") || category.includes("세제")) {
      categoryBg = "rgba(16, 185, 129, 0.12)";
      categoryBorder = "#10b981";
      categoryColor = "#047857";
      watermarkText = "TAX·GUIDE";
      topBarGradient = "linear-gradient(90deg, #059669 0%, #10b981 55%, #38bdf8 100%)";

      if (variant === 0) {
        mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #ecfdf5 55%, #f0f9ff 100%)`;
        glowColorTop = "rgba(16, 185, 129, 0.20)";
        glowColorBottom = "rgba(56, 189, 248, 0.16)";
      } else if (variant === 1) {
        mainBg = `linear-gradient(${bgAngle}deg, #f0fdf4 0%, #f8fafc 50%, #ecfeff 100%)`;
        glowColorTop = "rgba(20, 184, 166, 0.20)";
        glowColorBottom = "rgba(59, 130, 246, 0.16)";
      } else {
        mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #f0fdfa 55%, #e0f2fe 100%)`;
        glowColorTop = "rgba(5, 150, 105, 0.18)";
        glowColorBottom = "rgba(16, 185, 129, 0.18)";
      }
    } else if (category.includes("금융") || category.includes("경제") || category.includes("정책") || category.includes("지원금")) {
      categoryBg = "rgba(37, 99, 235, 0.12)";
      categoryBorder = "#2563eb";
      categoryColor = "#1d4ed8";
      watermarkText = "FINANCE";
      topBarGradient = "linear-gradient(90deg, #2563eb 0%, #3b82f6 55%, #0ea5e9 100%)";

      if (variant === 0) {
        mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #eff6ff 55%, #e0f2fe 100%)`;
        glowColorTop = "rgba(37, 99, 235, 0.20)";
        glowColorBottom = "rgba(14, 165, 233, 0.16)";
      } else if (variant === 1) {
        mainBg = `linear-gradient(${bgAngle}deg, #eff6ff 0%, #f8fafc 55%, #f0fdf4 100%)`;
        glowColorTop = "rgba(59, 130, 246, 0.20)";
        glowColorBottom = "rgba(16, 185, 129, 0.15)";
      } else {
        mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #e0f2fe 55%, #eef2ff 100%)`;
        glowColorTop = "rgba(14, 165, 233, 0.20)";
        glowColorBottom = "rgba(99, 102, 241, 0.14)";
      }
    } else if (category.includes("노무") || category.includes("운영") || category.includes("소상공인") || category.includes("사회") || category.includes("문화")) {
      categoryBg = "rgba(245, 158, 11, 0.12)";
      categoryBorder = "#f59e0b";
      categoryColor = "#b45309";
      watermarkText = "LABOR·OPS";
      topBarGradient = "linear-gradient(90deg, #d97706 0%, #f59e0b 55%, #fbbf24 100%)";

      if (variant === 0) {
        mainBg = `linear-gradient(${bgAngle}deg, #fffbeb 0%, #f8fafc 55%, #eff6ff 100%)`;
        glowColorTop = "rgba(245, 158, 11, 0.20)";
        glowColorBottom = "rgba(59, 130, 246, 0.14)";
      } else if (variant === 1) {
        mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #fefce8 55%, #ecfdf5 100%)`;
        glowColorTop = "rgba(217, 119, 6, 0.18)";
        glowColorBottom = "rgba(16, 185, 129, 0.14)";
      } else {
        mainBg = `linear-gradient(${bgAngle}deg, #fef3c7 0%, #f8fafc 55%, #f0f9ff 100%)`;
        glowColorTop = "rgba(245, 158, 11, 0.20)";
        glowColorBottom = "rgba(14, 165, 233, 0.14)";
      }
    } else if (category.includes("AI") || category.includes("디지털") || category.includes("테크") || category.includes("IT")) {
      categoryBg = "rgba(99, 102, 241, 0.12)";
      categoryBorder = "#6366f1";
      categoryColor = "#4338ca";
      watermarkText = "TECH·AI";
      topBarGradient = "linear-gradient(90deg, #4f46e5 0%, #6366f1 55%, #0ea5e9 100%)";

      if (variant === 0) {
        mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #eef2ff 55%, #e0f2fe 100%)`;
        glowColorTop = "rgba(99, 102, 241, 0.20)";
        glowColorBottom = "rgba(14, 165, 233, 0.16)";
      } else if (variant === 1) {
        mainBg = `linear-gradient(${bgAngle}deg, #eef2ff 0%, #f8fafc 55%, #f5f3ff 100%)`;
        glowColorTop = "rgba(79, 70, 229, 0.20)";
        glowColorBottom = "rgba(168, 85, 247, 0.14)";
      } else {
        mainBg = `linear-gradient(${bgAngle}deg, #f8fafc 0%, #e0e7ff 55%, #f0fdfa 100%)`;
        glowColorTop = "rgba(99, 102, 241, 0.20)";
        glowColorBottom = "rgba(20, 184, 166, 0.16)";
      }
    }

    // 5. 모바일 화면 최적화 타이포그래피 (글자 수에 따른 스마트 반응형 폰트 크기)
    const titleLength = cardMainTitle.length;
    let titleFontSize = 74; // 15자 이하 단문: 74px
    let titleLineHeight = 1.18;

    if (titleLength > 44) {
      titleFontSize = 46; // 45자 이상 초장문: 46px (3줄 안정적 래핑)
      titleLineHeight = 1.25;
    } else if (titleLength > 34) {
      titleFontSize = 52; // 35~44자 장문: 52px (2~3줄 래핑)
      titleLineHeight = 1.24;
    } else if (titleLength > 24) {
      titleFontSize = 60; // 25~34자 중문: 60px (2줄 래핑)
      titleLineHeight = 1.22;
    } else if (titleLength > 15) {
      titleFontSize = 68; // 16~24자: 68px (1~2줄 래핑)
      titleLineHeight = 1.20;
    }

    const badgeFontSize = displayBadge.length > 28 ? "21px" : displayBadge.length > 20 ? "25px" : "29px";

    // 6. 폰트 로드
    const fontData = await getPretendardFont();
    const fontsOption =
      fontData.byteLength > 0
        ? [
            {
              name: "Pretendard",
              data: fontData,
              style: "normal" as const,
              weight: 700 as const,
            },
          ]
        : undefined;

    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: mainBg,
            padding: "30px 46px",
            fontFamily: "Pretendard, sans-serif",
            position: "relative",
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          {/* 1. 상단 다이내믹 컬러 바 */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "6px",
              background: topBarGradient,
            }}
          />

          {/* 2. 오로라 방사형 조명 효과 (우측 상단 + 좌측 하단 + 중앙 엠비언트) */}
          <div
            style={{
              position: "absolute",
              top: "-120px",
              right: "-80px",
              width: "720px",
              height: "720px",
              borderRadius: "50%",
              background: `radial-gradient(circle, ${glowColorTop} 0%, rgba(255, 255, 255, 0.04) 40%, transparent 70%)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: "-140px",
              left: "-60px",
              width: "680px",
              height: "680px",
              borderRadius: "50%",
              background: `radial-gradient(circle, ${glowColorBottom} 0%, rgba(255, 255, 255, 0.03) 40%, transparent 70%)`,
            }}
          />
          {/* 중앙 은은한 엠비언트 라이트로 어두운 답답함 해소 */}
          <div
            style={{
              position: "absolute",
              top: "20%",
              left: "25%",
              width: "600px",
              height: "350px",
              borderRadius: "50%",
              background: `radial-gradient(ellipse, ${glowColorTop} 0%, transparent 75%)`,
              opacity: 0.28,
            }}
          />

          {/* 3. 미세 마이크로 그리드(Grid Pattern) 오버레이 (3.5% 투명도 엔지니어링 리포트 텍스처) */}
          <svg
            width="1200"
            height="630"
            viewBox="0 0 1200 630"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              opacity: 0.035,
              pointerEvents: "none",
            }}
          >
            {Array.from({ length: 16 }).map((_, i) => (
              <line
                key={`h-${i}`}
                x1="0"
                y1={i * 42}
                x2="1200"
                y2={i * 42}
                stroke="#0f172a"
                strokeWidth="1"
              />
            ))}
            {Array.from({ length: 29 }).map((_, i) => (
              <line
                key={`v-${i}`}
                x1={i * 42}
                y1="0"
                x2={i * 42}
                y2="630"
                stroke="#0f172a"
                strokeWidth="1"
              />
            ))}
          </svg>

          {/* 4. 배경 거대 영문 카테고리 워터마크 실루엣 (opacity: 0.04) */}
          <div
            style={{
              position: "absolute",
              right: "-15px",
              bottom: "45px",
              fontSize: "175px",
              fontWeight: 900,
              letterSpacing: "-2px",
              color: "#0f172a",
              opacity: 0.04,
              userSelect: "none",
              lineHeight: 1,
            }}
          >
            {watermarkText}
          </div>

          {/* [1. 상단 헤더 영역] 카테고리 뱃지 & 최신 개정판 배지 & Brief Post 브랜드 로고 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {/* 카테고리 뱃지 */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 20px",
                  borderRadius: "30px",
                  backgroundColor: categoryBg,
                  border: `1.5px solid ${categoryBorder}`,
                  color: categoryColor,
                  fontSize: "22px",
                  fontWeight: 700,
                  letterSpacing: "-0.3px",
                }}
              >
                <span style={{ marginRight: "8px", fontSize: "14px" }}>●</span>
                {category}
              </div>

              {/* 기준 연도 에디토리얼 배지 */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 16px",
                  borderRadius: "30px",
                  backgroundColor: "rgba(255, 255, 255, 0.85)",
                  border: "1.5px solid #cbd5e1",
                  color: "#334155",
                  fontSize: "19px",
                  fontWeight: 700,
                  letterSpacing: "-0.2px",
                }}
              >
                실무 기준 가이드
              </div>
            </div>

            {/* Brief Post 공식 브랜드 로고 */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "38px",
                  height: "38px",
                  borderRadius: "11px",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  fontSize: "21px",
                  fontWeight: 800,
                  boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
                }}
              >
                B
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <span
                  style={{
                    color: "#0f172a",
                    fontSize: "22px",
                    fontWeight: 800,
                    letterSpacing: "1px",
                  }}
                >
                  BRIEF POST
                </span>
                <span
                  style={{
                    color: "#64748b",
                    fontSize: "12px",
                    fontWeight: 500,
                    letterSpacing: "0.5px",
                    marginTop: "-2px",
                  }}
                >
                  소상공인 실전 정보 가이드
                </span>
              </div>
            </div>
          </div>

          {/* [2. 중앙 메인 타이틀 영역 - 서브 캐치프레이즈 & 키워드 헤드라인 (이미지를 꽉 채우는 특대형 헤드라인)] */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              margin: "6px 0 10px 0",
              maxWidth: "100%",
            }}
          >
            {/* 세련된 서브 캐치프레이즈 & 형광펜 태그 라인 */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginBottom: "10px",
              }}
            >
              {/* 에디토리얼 리서치 뱃지 */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "6px 14px",
                  borderRadius: "8px",
                  backgroundColor: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  color: "#1d4ed8",
                  fontSize: "22px",
                  fontWeight: 800,
                  letterSpacing: "-0.3px",
                }}
              >
                BRIEFPOST BLOG
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  color: categoryColor,
                  fontSize: "30px",
                  fontWeight: 700,
                  letterSpacing: "-0.5px",
                }}
              >
                {cardSubCatchphrase}
              </div>
            </div>

            {/* 카드 중앙 메인 타이틀 (68px~96px 초특대형 볼드 폰트, 이미지를 꽉 채우는 2~3줄 헤드라인) */}
            <h1
              style={{
                color: "#0f172a",
                fontSize: `${titleFontSize}px`,
                fontWeight: 900,
                lineHeight: titleLineHeight,
                letterSpacing: "-2px",
                margin: 0,
                padding: 0,
                wordBreak: "keep-all",
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {cardMainTitle}
            </h1>
          </div>

          {/* [3. 하단 인포그래픽 하이라이트 박스 및 도메인 워터마크 - 모바일 시인성 대폭 강화] */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            {/* 인포그래픽 하이라이트 박스 */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "15px 28px",
                borderRadius: "18px",
                backgroundColor: badgeInfo.isSubsidy
                  ? "rgba(236, 253, 245, 0.92)"
                  : "rgba(255, 255, 255, 0.92)",
                border: badgeInfo.isSubsidy
                  ? "2px solid rgba(16, 185, 129, 0.55)"
                  : "2px solid rgba(37, 99, 235, 0.35)",
                boxShadow: "0 6px 20px rgba(15, 23, 42, 0.06)",
                maxWidth: "76%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  color: badgeInfo.isSubsidy ? "#047857" : "#1d4ed8",
                  fontSize: badgeFontSize,
                  fontWeight: 800,
                  letterSpacing: "-0.5px",
                  lineHeight: 1.22,
                }}
              >
                {displayBadge}
              </div>
              <div
                style={{
                  color: "#475569",
                  fontSize: "20px",
                  fontWeight: 600,
                  marginTop: "5px",
                  letterSpacing: "-0.3px",
                }}
              >
                {displaySub}
              </div>
            </div>

            {/* 도메인 워터마크 */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
              }}
            >
              <span
                style={{
                  color: "#64748b",
                  fontSize: "15px",
                  fontWeight: 600,
                  letterSpacing: "0.5px",
                }}
              >
                PRACTICAL GUIDE
              </span>
              <span
                style={{
                  color: "#2563eb",
                  fontSize: "22px",
                  fontWeight: 700,
                  letterSpacing: "0.2px",
                  marginTop: "2px",
                }}
              >
                briefpost.kr
              </span>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: fontsOption,
        headers: {
          "Cache-Control":
            process.env.NODE_ENV === "development"
              ? "no-cache, no-store, must-revalidate"
              : "public, max-age=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : String(error);
    console.error("[OG Image Generation Error]:", errMessage);
    return new Response(`OG Image generation failed: ${errMessage}`, {
      status: 500,
    });
  }
}
