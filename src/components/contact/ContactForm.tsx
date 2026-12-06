"use client";

import { FormEvent, useState } from "react";

type InquiryType = "correction" | "topic" | "partnership" | "other";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState<InquiryType>("correction");
  const [relatedUrl, setRelatedUrl] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setFeedback("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, type, relatedUrl, message, company: honeypot }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatus("error");
        setFeedback(data.error || "문의 전송 중 오류가 발생했습니다. 이메일을 이용해 주세요.");
        return;
      }
      setStatus("success");
      setFeedback("문의가 정상적으로 접수되었습니다. 영업일 기준 24~48시간 내에 확인 후 안내해 드리겠습니다.");
      setName("");
      setEmail("");
      setRelatedUrl("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback("네트워크 오류가 발생했습니다. 잠시 후 다시 시도하거나 이메일로 문의해 주세요.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 space-y-5 shadow-xs"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">온라인 문의 및 정보 정정 접수</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          글 내용의 수정 요청, 다루었으면 하는 주제 제안, 협업 문의를 아래 양식으로 보내실 수 있습니다.
        </p>
      </div>

      {/* 스팸 방지 허니팟 */}
      <input
        type="text"
        name="company"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">이름 또는 닉네임 *</span>
          <input
            type="text"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="홍길동"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">회신 받을 이메일 *</span>
          <input
            type="email"
            required
            maxLength={120}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">문의 유형 *</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as InquiryType)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
          >
            <option value="correction">정보 정정·업데이트 요청</option>
            <option value="topic">새 가이드 주제 제안</option>
            <option value="partnership">콘텐츠·비즈니스 제휴</option>
            <option value="other">기타 문의</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">관련 글 주소 (선택)</span>
          <input
            type="text"
            maxLength={300}
            value={relatedUrl}
            onChange={(e) => setRelatedUrl(e.target.value)}
            placeholder="https://www.briefpost.kr/blog/..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">문의 내용 *</span>
        <textarea
          required
          rows={5}
          minLength={10}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="수정이 필요한 항목, 참고할 공식 링크 또는 문의 내용을 구체적으로 적어 주세요."
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-hidden"
        />
      </label>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium ${
            status === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
              : "bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800"
          }`}
        >
          {feedback}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          접수된 이메일과 내용은 문의 회신 목적으로만 사용되며 완료 후 파기됩니다.
        </p>
        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {status === "submitting" ? "전송 중..." : "문의 접수하기"}
        </button>
      </div>
    </form>
  );
}
