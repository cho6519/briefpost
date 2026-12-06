"use client";

import { useEffect, useMemo, useState } from "react";

interface TocItem {
  id: string;
  title: string;
  level: number;
}

interface StickyTocSidebarProps {
  content: string;
}

export default function StickyTocSidebar({ content }: StickyTocSidebarProps) {
  const [activeId, setActiveId] = useState<string>("");

  const items: TocItem[] = useMemo(() => {
    if (!content) return [];
    const results: TocItem[] = [];
    for (const line of content.split("\n")) {
      const match = line.trim().match(/^(#{2})\s+(.+)$/);
      if (!match) continue;
      const cleanTitle = match[2].replace(/^[0-9]+[.)]\s*/, "").trim();
      if (!cleanTitle || cleanTitle.length < 2 || cleanTitle.includes("<") || cleanTitle.includes("http")) {
        continue;
      }
      const slugId =
        "heading-" +
        cleanTitle
          .toLowerCase()
          .replace(/[^\w\uAC00-\uD7A3]+/g, "-")
          .replace(/^-+|-+$/g, "");
      results.push({ id: slugId, title: cleanTitle, level: 2 });
    }
    return results;
  }, [content]);

  useEffect(() => {
    if (items.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0 }
    );

    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  function jumpTo(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 92;
    window.scrollTo({ top: y, behavior: "smooth" });
    setActiveId(id);
  }

  return (
    <nav
      aria-label="글 목차"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
    >
      <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        목차 (Contents)
      </h2>
      <ol className="space-y-2 text-xs">
        {items.map((item, idx) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => jumpTo(item.id)}
                className={`w-full text-left flex items-start gap-2 py-1 transition-colors cursor-pointer ${
                  isActive
                    ? "text-blue-600 dark:text-blue-400 font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium"
                }`}
              >
                <span className="shrink-0 font-mono text-[11px] opacity-70">{String(idx + 1).padStart(2, "0")}</span>
                <span className="leading-snug">{item.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
