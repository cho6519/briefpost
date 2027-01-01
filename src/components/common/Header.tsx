import Link from "next/link";
import { BLOG_CATEGORIES } from "@/config/categories";
import ThemeToggle from "@/components/blog/ThemeToggle";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/" className="inline-flex items-center gap-2.5 shrink-0" aria-label="BriefPost 홈">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xs shadow-blue-600/25">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 4h9a3 3 0 0 1 3 3v13l-6-3-6 3V7a3 3 0 0 1 0-3z" />
                  <path d="M9.5 9h5" />
                  <path d="M9.5 12.5h3.5" />
                </svg>
              </span>
              <span className="flex flex-col leading-none">
                <strong className="text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                  BriefPost
                </strong>
                <small className="text-[10px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                  사업자·생활자 실무 블로그
                </small>
              </span>
            </Link>

            <nav aria-label="주요 블로그 카테고리" className="hidden lg:flex items-center gap-0.5">
              <Link
                href="/blog"
                className="rounded-lg px-2.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-blue-50/70 dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap"
              >
                전체 글
              </Link>
              {BLOG_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-blue-50/70 dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap"
                >
                  {cat.shortName}
                </Link>
              ))}
              <Link
                href="/tools"
                className="rounded-lg px-2.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
              >
                실무 계산기
              </Link>
              <Link
                href="/editorial-policy"
                className="rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap"
              >
                작성 기준
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <form
              action="/blog"
              role="search"
              className="hidden md:flex items-center h-9 w-52 lg:w-60 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 focus-within:border-blue-600 focus-within:bg-white"
            >
              <label htmlFor="header-blog-search" className="sr-only">블로그 검색</label>
              <input
                id="header-blog-search"
                type="search"
                name="q"
                placeholder="부가세, 정부지원금, 정책자금"
                className="w-full min-w-0 bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden"
              />
              <button type="submit" aria-label="검색" className="text-slate-500 hover:text-blue-600 cursor-pointer pl-1">
                ⌕
              </button>
            </form>

            <ThemeToggle />

            <details className="lg:hidden relative">
              <summary
                aria-label="메뉴 열기"
                className="list-none inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="sr-only">메뉴</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </summary>
              <div className="absolute right-0 top-12 w-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xl space-y-3 z-50">
                <form action="/blog" role="search" className="flex gap-1.5">
                  <label htmlFor="mobile-header-search" className="sr-only">블로그 검색</label>
                  <input
                    id="mobile-header-search"
                    type="search"
                    name="q"
                    placeholder="실무 가이드 검색"
                    className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button type="submit" className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white">
                    검색
                  </button>
                </form>
                <nav aria-label="모바일 내비게이션" className="grid divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  <Link href="/blog" className="py-2.5 font-bold text-slate-900 dark:text-slate-100">전체 블로그 글</Link>
                  {BLOG_CATEGORIES.map((cat) => (
                    <Link key={cat.slug} href={`/category/${cat.slug}`} className="py-2.5 font-medium text-slate-700 dark:text-slate-300">
                      {cat.name}
                    </Link>
                  ))}
                  <Link href="/tools" className="py-2.5 font-bold text-emerald-700 dark:text-emerald-400">실무 계산기 6종</Link>
                  <Link href="/editorial-policy" className="py-2.5 text-slate-600 dark:text-slate-400 text-xs">콘텐츠 작성·검증 기준</Link>
                  <Link href="/about" className="py-2.5 text-slate-600 dark:text-slate-400 text-xs">BriefPost 소개</Link>
                  <Link href="/contact" className="py-2.5 text-slate-600 dark:text-slate-400 text-xs">정정 요청 및 문의</Link>
                </nav>
              </div>
            </details>
          </div>
        </div>
      </div>
    </header>
  );
}
