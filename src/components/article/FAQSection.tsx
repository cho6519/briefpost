import React from "react";
import { ArticleFaqItem } from "@/lib/ai";

interface FAQSectionProps {
  faqItems: ArticleFaqItem[];
}

export default function FAQSection({ faqItems }: FAQSectionProps) {
  if (!faqItems || faqItems.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="자주 묻는 질문 FAQ"
      className="my-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-2xs"
    >
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5 mb-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-black">
            ?
          </span>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            자주 묻는 질문 (FAQ)
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
          핵심 Q&amp;A
        </span>
      </div>

      <div className="space-y-4">
        {faqItems.map((item, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-5"
          >
            <div className="flex items-start gap-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white text-[11px] font-extrabold mt-0.5">
                Q
              </span>
              <h4 className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {item.question}
              </h4>
            </div>

            <div className="mt-2.5 flex items-start gap-2.5 pl-0 sm:pl-7">
              <span className="hidden sm:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-white text-[11px] font-extrabold mt-0.5">
                A
              </span>
              <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300 font-normal">
                {item.answer}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
