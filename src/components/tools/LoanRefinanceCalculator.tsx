"use client";

import { useMemo, useState } from "react";

function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

function calcMonthlyPayment(principalWon: number, annualRate: number, months: number, type: "amortized" | "bullet") {
  if (principalWon <= 0 || months <= 0) return { monthly: 0, totalInterest: 0 };
  const monthlyRate = annualRate / 100 / 12;
  if (type === "bullet") {
    const monthlyInterest = principalWon * monthlyRate;
    return { monthly: monthlyInterest, totalInterest: monthlyInterest * months };
  }
  if (monthlyRate === 0) {
    return { monthly: principalWon / months, totalInterest: 0 };
  }
  const factor = Math.pow(1 + monthlyRate, months);
  const monthly = (principalWon * (monthlyRate * factor)) / (factor - 1);
  return { monthly, totalInterest: Math.max(0, monthly * months - principalWon) };
}

export default function LoanRefinanceCalculator() {
  const [principalMan, setPrincipalMan] = useState(5000);
  const [oldRate, setOldRate] = useState(7.8);
  const [newRate, setNewRate] = useState(4.5);
  const [months, setMonths] = useState(36);
  const [repayType, setRepayType] = useState<"amortized" | "bullet">("amortized");

  const result = useMemo(() => {
    const principalWon = Math.max(0, principalMan) * 10000;
    const oldCalc = calcMonthlyPayment(principalWon, oldRate, months, repayType);
    const newCalc = calcMonthlyPayment(principalWon, newRate, months, repayType);
    return {
      oldMonthly: oldCalc.monthly,
      newMonthly: newCalc.monthly,
      monthlySaving: Math.max(0, oldCalc.monthly - newCalc.monthly),
      totalSaving: Math.max(0, oldCalc.totalInterest - newCalc.totalInterest),
    };
  }, [principalMan, oldRate, newRate, months, repayType]);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            FINANCE CALCULATOR
          </span>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            대환대출 이자 절감 계산기
          </h3>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setRepayType("amortized")}
            className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
              repayType === "amortized"
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            원리금균등
          </button>
          <button
            type="button"
            onClick={() => setRepayType("bullet")}
            className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
              repayType === "bullet"
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            만기일시
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">대출 잔액 (만 원)</span>
          <input
            type="number"
            min={100}
            step={100}
            value={principalMan}
            onChange={(e) => setPrincipalMan(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">기존 연 금리 (%)</span>
          <input
            type="number"
            min={0.1}
            max={30}
            step={0.1}
            value={oldRate}
            onChange={(e) => setOldRate(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">대환 후 연 금리 (%)</span>
          <input
            type="number"
            min={0.1}
            max={30}
            step={0.1}
            value={newRate}
            onChange={(e) => setNewRate(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">잔여 기간 (개월)</span>
          <input
            type="number"
            min={6}
            max={120}
            step={6}
            value={months}
            onChange={(e) => setMonths(Number(e.target.value) || 1)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">기존 월 납입액</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {formatWon(result.oldMonthly)}
          </div>
        </div>
        <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900 p-4">
          <div className="text-xs text-blue-700 dark:text-blue-300 font-semibold">대환 후 월 절감액</div>
          <div className="mt-1 text-lg font-extrabold text-blue-700 dark:text-blue-300">
            -{formatWon(result.monthlySaving)} / 월
          </div>
        </div>
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-900 p-4">
          <div className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">총 이자 절감 예상</div>
          <div className="mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
            {formatWon(result.totalSaving)}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        * 중도상환수수료와 보증료는 금융기관·상품별로 다르므로 실제 대환 전 잔여 수수료를 함께 비교하세요.
      </p>
    </section>
  );
}
