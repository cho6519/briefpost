import Link from "next/link";

interface AuthorBioCardProps {
  category: string;
  sourceName?: string;
  createdAt: string;
}

export default function AuthorBioCard({ category, sourceName, createdAt }: AuthorBioCardProps) {
  const formattedDate = new Date(createdAt).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <section className="editorial-note">
      <div className="editorial-mark" aria-hidden="true">B</div>
      <div className="editorial-copy">
        <div className="editorial-heading">
          <h3>Brief Post 편집팀</h3>
          <span>{category}</span>
        </div>
        <p>공식 자료와 확인 가능한 근거를 바탕으로 정책·지원 정보를 이해하기 쉽게 정리합니다. 신청 조건과 최신 내용은 공식 안내에서 다시 확인해 주세요.</p>
        <div className="editorial-meta">
          <span>발행일: {formattedDate}</span>
          {sourceName && <span>참고 자료: {sourceName}</span>}
          <Link href="/about">편집 원칙 보기 →</Link>
        </div>
      </div>
    </section>
  );
}
