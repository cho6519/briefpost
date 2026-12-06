import Link from "next/link";
import { BLOG_CATEGORIES } from "@/config/categories";
import { BUSINESS_TOOLS } from "@/config/tools";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 dark:bg-blue-600 text-white font-serif text-base font-bold">
                B
              </span>
              <strong className="text-base font-extrabold text-slate-900 dark:text-slate-100">BriefPost</strong>
            </Link>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed break-keep">
              소상공인과 1인 사업자를 위한 세무·정책자금·노무·디지털 실무 정보 블로그입니다.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              블로그 카테고리
            </h2>
            <nav aria-label="푸터 카테고리" className="grid gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Link href="/blog" className="hover:text-blue-600 dark:hover:text-blue-400">전체 블로그 글</Link>
              {BLOG_CATEGORIES.map((cat) => (
                <Link key={cat.slug} href={`/category/${cat.slug}`} className="hover:text-blue-600 dark:hover:text-blue-400">
                  {cat.name}
                </Link>
              ))}
            </nav>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              실무 계산기
            </h2>
            <nav aria-label="푸터 계산기" className="grid gap-2 text-xs text-slate-600 dark:text-slate-400">
              {BUSINESS_TOOLS.map((tool) => (
                <Link key={tool.slug} href={`/tools/${tool.slug}`} className="hover:text-blue-600 dark:hover:text-blue-400">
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
              <Link href="/about" className="hover:text-blue-600 dark:hover:text-blue-400">블로그 소개</Link>
              <Link href="/contact" className="hover:text-blue-600 dark:hover:text-blue-400">문의 및 정정 요청</Link>
              <Link href="/privacy" className="hover:text-blue-600 dark:hover:text-blue-400">개인정보처리방침</Link>
              <Link href="/terms" className="hover:text-blue-600 dark:hover:text-blue-400">서비스 이용약관</Link>
              <Link href="/rss.xml" className="hover:text-blue-600 dark:hover:text-blue-400">RSS 피드</Link>
            </nav>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500">
          <p>© {currentYear} BriefPost. All rights reserved.</p>
          <a href="mailto:contact.briefpost@gmail.com" className="hover:text-blue-600 dark:hover:text-blue-400">
            contact.briefpost@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}
