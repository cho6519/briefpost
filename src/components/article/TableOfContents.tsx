"use client";

import { useMemo, useState } from "react";

interface TocItem {
  id: string;
  slugId: string;
  title: string;
  level: number;
}

interface TableOfContentsProps {
  content: string;
}

/**
 * 글 상단 목차(TOC: Table of Contents) 네비게이션
 * - 본문의 5단 핵심 소제목들을 추출하여 직관적인 네비게이션 카드 제공
 * - 원하는 항목으로 원클릭 스크롤 이동하여 사용자 탐색 경험 및 체류 만족도 증대
 */
export default function TableOfContents({ content }: TableOfContentsProps) {
  const [isOpen, setIsOpen] = useState(true);

  // 본문 마크다운에서 ## 소제목 추출
  const tocItems: TocItem[] = useMemo(() => {
    if (!content) return [];

    const lines = content.split("\n");
    const items: TocItem[] = [];
    let sectionIdx = 1;

    for (const line of lines) {
      const trimmed = line.trim();
      const match = trimmed.match(/^(#{2,3})\s+(.+)$/);
      if (match) {
        const level = match[1].length;
        const rawTitle = match[2].trim();
        // 헤딩 텍스트 정제
        const cleanTitle = rawTitle.replace(/^[0-9]+[.)]\s*/, "").trim();
        if (cleanTitle && cleanTitle.length >= 2 && !cleanTitle.includes("<") && !cleanTitle.includes("http")) {
          const slugId = "heading-" + cleanTitle.toLowerCase().replace(/[^\w\uAC00-\uD7A3]+/g, "-").replace(/^-+|-+$/g, "");
          items.push({
            id: `toc-heading-${sectionIdx}`,
            slugId,
            title: cleanTitle,
            level,
          });
          sectionIdx++;
        }
      }
    }

    return items;
  }, [content]);

  if (tocItems.length < 2) return null;

  const scrollToHeading = (slugId: string, id: string) => {
    const el = document.getElementById(slugId) || document.getElementById(id);
    if (el) {
      const yOffset = -80; // 헤더 높이 여백 고려
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  return (
    <nav
      aria-label="본문 목차"
      className="lg:hidden my-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 text-left group focus:outline-hidden cursor-pointer"
          aria-expanded={isOpen}
        >
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 transition-colors">
            목차 한눈에 보기
          </span>
          <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-full">
            {tocItems.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1 rounded-md transition-colors cursor-pointer"
        >
          {isOpen ? "접기 ▲" : "펼치기 ▼"}
        </button>
      </div>

      {isOpen && (
        <ol className="mt-3 space-y-2 text-sm">
          {tocItems.map((item, idx) => (
            <li key={item.id} className={`flex items-start gap-2.5 ${item.level === 3 ? "ml-5" : ""}`}>
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-700 text-[11px] font-bold shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <button
                type="button"
                onClick={() => scrollToHeading(item.slugId, item.id)}
                className="text-left text-slate-700 dark:text-slate-300 font-medium hover:text-blue-600 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors leading-snug cursor-pointer"
              >
                {item.title}
              </button>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}
