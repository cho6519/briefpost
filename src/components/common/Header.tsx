import Link from "next/link";
import { getAllCategories } from "@/lib/articles";

export default function Header() {
  const categories = getAllCategories();

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="header-main-row">
          <Link href="/" className="brand-lockup" aria-label="Brief Post 홈">
            <span className="brand-mark" aria-hidden="true">B</span>
            <span className="brand-copy"><strong>BRIEFPOST</strong><small>소상공인 실전 정보 가이드</small></span>
          </Link>
          <form action="/" role="search" className="header-search">
            <label htmlFor="site-search" className="sr-only">정보 검색</label>
            <input id="site-search" type="search" name="q" placeholder="정책·지원 정보 검색" />
            <button type="submit" aria-label="검색"><span aria-hidden="true">⌕</span></button>
          </form>
          <details className="mobile-menu">
            <summary aria-label="메뉴 열기"><span></span><span></span><span></span></summary>
            <div className="mobile-menu-panel">
              <form action="/" role="search" className="mobile-search">
                <label htmlFor="mobile-site-search" className="sr-only">정보 검색</label>
                <input id="mobile-site-search" type="search" name="q" placeholder="정책·지원 정보 검색" />
                <button type="submit">검색</button>
              </form>
              <nav aria-label="모바일 카테고리">
                <Link href="/">전체 정보</Link>
                {categories.map((category) => <Link key={category} href={`/?category=${encodeURIComponent(category)}`}>{category}</Link>)}
                <Link href="/about">서비스 소개</Link>
                <Link href="/contact">문의하기</Link>
              </nav>
            </div>
          </details>
        </div>
        <div className="header-nav-row">
          <nav aria-label="주요 카테고리">
            <Link href="/" className="nav-home">전체</Link>
            {categories.map((category) => <Link key={category} href={`/?category=${encodeURIComponent(category)}`}>{category}</Link>)}
          </nav>
          <span className="header-desk-label">PRACTICAL INFORMATION GUIDES</span>
        </div>
      </div>
    </header>
  );
}
