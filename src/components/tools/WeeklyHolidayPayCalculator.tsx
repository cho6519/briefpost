"use client";

import { useMemo, useState } from "react";

function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export default function WeeklyHolidayPayCalculator() {
  const [hourlyWage, setHourlyWage] = useState(10320);
  const [weeklyHours, setWeeklyHours] = useState(20);

  const result = useMemo(() => {
    const validWage = Math.max(0, hourlyWage);
    const validHours = Math.max(0, Math.min(80, weeklyHours));
    const eligible = validHours >= 15;
    // 주 40시간 이상은 최대 8시간분 주휴수당 인정
    const holidayHours = eligible ? (Math.min(validHours, 40) / 40) * 8 : 0;
    const weeklyBasePay = validHours * validWage;
    const weeklyHolidayPay = holidayHours * validWage;
    const weeklyTotal = weeklyBasePay + weeklyHolidayPay;
    const effectiveHourly = validHours > 0 ? weeklyTotal / validHours : 0;
    const monthlyEstimate = weeklyTotal * 4.345;

    return {
      eligible,
      holidayHours,
      weeklyBasePay,
      weeklyHolidayPay,
      weeklyTotal,
      effectiveHourly,
      monthlyEstimate,
    };
  }, [hourlyWage, weeklyHours]);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          LABOR CALCULATOR
        </span>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          주휴수당 · 월 인건비 계산기
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">계약 시급 (원)</span>
          <input
            type="number"
            min={0}
            step={10}
            value={hourlyWage}
            onChange={(e) => setHourlyWage(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">1주 소정근로시간 (시간)</span>
          <input
            type="number"
            min={1}
            max={60}
            step={1}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-4 py-3 text-xs font-semibold flex items-center justify-between">
        <span className="text-slate-600 dark:text-slate-300">주휴수당 지급 대상 여부 (주 15시간 이상)</span>
        <span className={result.eligible ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"}>
          {result.eligible
            ? `해당함 (주휴 ${result.holidayHours.toFixed(1)}시간분)`
            : "미해당 (주 15시간 미만)"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900 p-4">
          <div className="text-xs text-amber-800 dark:text-amber-300 font-semibold">주간 주휴수당</div>
          <div className="mt-1 text-lg font-extrabold text-amber-900 dark:text-amber-200">
            {formatWon(result.weeklyHolidayPay)}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">주휴 포함 실질 시급</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {formatWon(result.effectiveHourly)}
          </div>
        </div>
        <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900 p-4">
          <div className="text-xs text-blue-700 dark:text-blue-300 font-semibold">월 예상 인건비 (4.345주)</div>
          <div className="mt-1 text-lg font-extrabold text-blue-700 dark:text-blue-300">
            {formatWon(result.monthlyEstimate)}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        * 소정근로일 개근 시 주휴수당이 발생하며, 연장·야간·휴일 가산수당(5인 이상 사업장)은 별도입니다.
      </p>
    </section>
  );
}
