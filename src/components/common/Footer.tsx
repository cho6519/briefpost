import Link from "next/link";
import { BLOG_CATEGORIES } from "@/config/categories";
import { BUSINESS_TOOLS } from "@/config/tools";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-stone-200 dark:border-slate-800">
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0F2942] dark:bg-sky-600 text-white font-editorial text-base font-bold">
                B
              </span>
              <strong className="text-base font-extrabold text-slate-900 dark:text-slate-100">BriefPost</strong>
            </Link>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
              1인 사업자·프리랜서·소상공인을 위한 세무, 정책금융, 노무·사회보험, AI 경영 자동화 실무 블로그입니다.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-500">
              모든 글은 법령·기관 원문 공고 기준을 대조하여 정리합니다.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              콘텐츠 분야
            </h2>
            <nav aria-label="푸터 카테고리" className="grid gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Link href="/blog" className="hover:text-[#0F2942] dark:hover:text-sky-400">전체 블로그 글</Link>
              {BLOG_CATEGORIES.map((cat) => (
                <Link key={cat.slug} href={`/category/${cat.slug}`} className="hover:text-[#0F2942] dark:hover:text-sky-400">
                  {cat.name}
                </Link>
              ))}
            </nav>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              실무 계산기 6종
            </h2>
            <nav aria-label="푸터 계산기" className="grid gap-2 text-xs text-slate-600 dark:text-slate-400">
              {BUSINESS_TOOLS.map((tool) => (
                <Link key={tool.slug} href={`/tools/${tool.slug}`} className="hover:text-[#0F2942] dark:hover:text-sky-400">
                  {tool.shortTitle}
                </Link>
              ))}
            </nav>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              안내 및 정책
            </h2>
            <nav aria-label="푸터 서비스 안내" className="grid gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Link href="/about" className="hover:text-[#0F2942] dark:hover:text-sky-400">블로그 소개</Link>
              <Link href="/editorial-policy" className="hover:text-[#0F2942] dark:hover:text-sky-400">콘텐츠 작성 기준</Link>
              <Link href="/contact" className="hover:text-[#0F2942] dark:hover:text-sky-400">오류 정정 및 문의</Link>
              <Link href="/privacy" className="hover:text-[#0F2942] dark:hover:text-sky-400">개인정보처리방침</Link>
              <Link href="/terms" className="hover:text-[#0F2942] dark:hover:text-sky-400">서비스 이용약관</Link>
              <Link href="/rss.xml" className="hover:text-[#0F2942] dark:hover:text-sky-400">RSS 피드</Link>
            </nav>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-500">
          <p>© {currentYear} BriefPost. All rights reserved.</p>
          <a href="mailto:contact.briefpost@gmail.com" className="hover:text-[#0F2942] dark:hover:text-sky-400">
            contact.briefpost@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}
