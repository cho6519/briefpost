"use client";

import { useState } from "react";
import Link from "next/link";

interface ShareAndActionsBarProps {
  title: string;
  url: string;
  mode?: "header" | "footer";
}

export default function ShareAndActionsBar({ title, url, mode = "header" }: ShareAndActionsBarProps) {
  const [copied, setCopied] = useState(false);
  const [helpfulVote, setHelpfulVote] = useState<"yes" | "no" | null>(null);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // 클립보드 권한 거부 시 무시
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // 사용자 취소
      }
    }
    handleCopy();
  }

  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;

  if (mode === "footer") {
    return (
      <section className="my-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            이 가이드가 실무에 도움이 되었나요?
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {helpfulVote === "yes"
              ? "긍정적인 의견 감사합니다. 최신 기준으로 계속 업데이트하겠습니다."
              : helpfulVote === "no"
              ? "보완할 내용이 있다면 정정 요청을 통해 바로 알려 주세요."
              : "바뀐 제도나 보완할 부분이 있다면 언제든 제보해 주세요."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setHelpfulVote("yes")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              helpfulVote === "yes"
                ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-blue-400"
            }`}
          >
            도움이 됐어요
          </button>
          <button
            type="button"
            onClick={() => setHelpfulVote("no")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              helpfulVote === "no"
                ? "border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-amber-400"
            }`}
          >
            보완이 필요해요
          </button>
          <Link
            href="/contact"
            className="rounded-lg px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 hover:border-blue-400 transition-colors"
          >
            수정 제보 →
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
      >
        <span>{copied ? "링크 복사됨" : "링크 복사"}</span>
      </button>
      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
      >
        <span>공유하기</span>
      </button>
      <a
        href={xShareHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
      >
        <span>X 공유</span>
      </a>
    </div>
  );
}
