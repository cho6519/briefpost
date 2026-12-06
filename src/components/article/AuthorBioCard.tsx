import Link from "next/link";
import { resolveBlogCategory } from "@/config/categories";

interface AuthorBioCardProps {
  category: string;
  sourceName?: string;
  createdAt: string;
  updatedAt?: string;
  title?: string;
}

export default function AuthorBioCard({
  category,
  sourceName,
  createdAt,
  updatedAt,
  title = "",
}: AuthorBioCardProps) {
  const resolved = resolveBlogCategory(category, title);
  const displayDate = new Date(updatedAt || createdAt).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 p-5 flex gap-4 items-start my-8">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 dark:bg-blue-600 text-white font-serif text-xl font-bold"
        aria-hidden="true"
      >
        B
      </div>
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">BriefPost 편집팀</h3>
          <Link
            href={`/category/${resolved.slug}`}
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${resolved.badgeBg} ${resolved.badgeText}`}
          >
            {resolved.shortName}
          </Link>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-keep">
          공식 기관 공고문과 세무·노무 실무 기준을 바탕으로 소상공인과 1인 사업자에게 필요한 해결 가이드를 작성합니다.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>기준 확인일: {displayDate}</span>
          {sourceName && <span>참고 원문: {sourceName}</span>}
          <Link href="/about" className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
            편집·검증 원칙 →
          </Link>
        </div>
      </div>
    </section>
  );
}
