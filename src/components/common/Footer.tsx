import Link from "next/link";
import { getAllCategories } from "@/lib/articles";

export default function Footer() {
  const categories = getAllCategories();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-main">
          <div className="footer-brand">
            <Link href="/" className="brand-lockup">
              <span className="brand-mark" aria-hidden="true">B</span>
              <span className="brand-copy"><strong>BRIEFPOST</strong><small>소상공인 실전 정보 가이드</small></span>
            </Link>
            <p>공공 정책과 제도를 사업 현장에서 이해하고 활용할 수 있도록 정리합니다.</p>
          </div>
          <div className="footer-link-group">
            <h2>탐색</h2>
            <nav aria-label="푸터 카테고리">
              {categories.map((category) => <Link key={category} href={`/?category=${encodeURIComponent(category)}`}>{category}</Link>)}
            </nav>
          </div>
          <div className="footer-link-group">
            <h2>BRIEFPOST</h2>
            <nav aria-label="서비스 안내">
              <Link href="/about">서비스 소개</Link>
              <Link href="/contact">문의 및 정정 요청</Link>
              <Link href="/privacy">개인정보처리방침</Link>
              <Link href="/terms">이용약관</Link>
            </nav>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {currentYear} Brief Post. All rights reserved.</p>
          <a href="mailto:contact.briefpost@gmail.com">contact.briefpost@gmail.com</a>
        </div>
      </div>
    </footer>
  );
}
