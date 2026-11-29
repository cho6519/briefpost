"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

interface CategoryNavProps {
  categories: string[];
}

function CategoryNavList({ categories }: CategoryNavProps) {
  const searchParams = useSearchParams();
  const currentCategory = searchParams.get("category");

  return (
    <nav aria-label="소상공인 전문 카테고리 탐색" className="flex items-center justify-start gap-1.5 sm:gap-2 overflow-x-auto overscroll-x-contain scrollbar-none w-full px-0.5 py-1">
      <Link
        href="/"
        className={`whitespace-nowrap rounded-full px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs sm:text-xs font-semibold transition-all duration-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          !currentCategory
            ? "bg-slate-900 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
        }`}
      >
        전체
      </Link>
      {categories.map((category) => {
        const isActive =
          currentCategory === category ||
          (Boolean(currentCategory) &&
            currentCategory?.replace(/[·\/]/g, "") === category.replace(/[·\/]/g, ""));
        return (
          <Link
            key={category}
            href={`/?category=${encodeURIComponent(category)}`}
            className={`whitespace-nowrap rounded-full px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs sm:text-xs font-semibold transition-all duration-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              isActive
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
          >
            {category}
          </Link>
        );
      })}
    </nav>
  );
}

export default function CategoryNav({ categories }: CategoryNavProps) {
  return (
    <Suspense
      fallback={
        <nav aria-label="소상공인 전문 카테고리 탐색" className="flex items-center justify-start gap-1.5 sm:gap-2 overflow-x-auto overscroll-x-contain scrollbar-none w-full px-0.5 py-1">
          <span className="whitespace-nowrap rounded-full px-2.5 sm:px-3 py-1 sm:py-1.5 text-[12px] sm:text-xs font-semibold bg-slate-900 text-white shadow-xs">
            전체
          </span>
          {categories.map((cat) => (
            <span
              key={cat}
              className="whitespace-nowrap rounded-full px-2.5 sm:px-3 py-1 sm:py-1.5 text-[12px] sm:text-xs text-slate-600"
            >
              {cat}
            </span>
          ))}
        </nav>
      }
    >
      <CategoryNavList categories={categories} />
    </Suspense>
  );
}
