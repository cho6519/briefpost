import { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "문의하기",
  description: "BriefPost 블로그 글 내용 정정 요청, 신규 주제 제안 및 협업 문의를 접수하는 공식 창구입니다.",
};

export default function ContactPage() {
  return (
    <article className="mx-auto max-w-2xl py-6 sm:py-10 space-y-8">
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/60 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800">
          CONTACT BRIEFPOST
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
          독자 피드백 및 문의하기
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
          정책 변경, 오탈자·정보 정정 요청, 필요한 계산기나 가이드 주제 제안은 아래 온라인 문의 양식 또는 공식 이메일을 통해 남겨 주세요.
        </p>
      </header>

      <ContactForm />

      <section className="rounded-2xl border border-blue-100 dark:border-slate-800 bg-blue-50/50 dark:bg-slate-900 p-6 space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
            ✉
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">직접 이메일 발송</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">영업일 기준 24~48시간 이내 회신드립니다.</p>
          </div>
        </div>
        <a
          href="mailto:contact.briefpost@gmail.com"
          className="inline-block text-base sm:text-lg font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline"
        >
          contact.briefpost@gmail.com
        </a>
        <div className="pt-2 flex flex-wrap items-center gap-4 text-xs border-t border-blue-100 dark:border-slate-800">
          <Link href="/about" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
            블로그 소개 보기
          </Link>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <Link href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
            개인정보처리방침
          </Link>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <Link href="/terms" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
            이용약관
          </Link>
        </div>
      </section>
    </article>
  );
}
