"use client";

import { useMemo, useState } from "react";

function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export default function AiRoiCalculator() {
  const [weeklyManualHours, setWeeklyManualHours] = useState(8);
  const [hourlyValueWon, setHourlyValueWon] = useState(25000);
  const [automationRate, setAutomationRate] = useState(60);
  const [monthlyToolCostWon, setMonthlyToolCostWon] = useState(45000);

  const result = useMemo(() => {
    const savedHoursPerMonth = Math.max(0, weeklyManualHours) * 4.345 * (automationRate / 100);
    const grossMonthlyValue = savedHoursPerMonth * Math.max(0, hourlyValueWon);
    const netMonthlyGain = grossMonthlyValue - Math.max(0, monthlyToolCostWon);
    const annualNetGain = netMonthlyGain * 12;
    const roiPercent =
      monthlyToolCostWon > 0 ? ((grossMonthlyValue - monthlyToolCostWon) / monthlyToolCostWon) * 100 : 0;

    return {
      savedHoursPerMonth,
      grossMonthlyValue,
      netMonthlyGain,
      annualNetGain,
      roiPercent,
    };
  }, [weeklyManualHours, hourlyValueWon, automationRate, monthlyToolCostWon]);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5 shadow-2xs">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
          AX PRODUCTIVITY CALCULATOR
        </span>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          AI 업무 자동화 시간·비용 절감 계산기
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            주당 반복 행정·정리 시간 (시간)
          </span>
          <input
            type="number"
            min={1}
            max={60}
            value={weeklyManualHours}
            onChange={(e) => setWeeklyManualHours(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            사장님·직원 시간당 기회비용 (원)
          </span>
          <input
            type="number"
            min={10320}
            step={1000}
            value={hourlyValueWon}
            onChange={(e) => setHourlyValueWon(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            예상 자동화 절감률 (%)
          </span>
          <input
            type="number"
            min={10}
            max={90}
            step={5}
            value={automationRate}
            onChange={(e) => setAutomationRate(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            월 AI·SaaS 구독료 (원)
          </span>
          <input
            type="number"
            min={0}
            step={5000}
            value={monthlyToolCostWon}
            onChange={(e) => setMonthlyToolCostWon(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">월 확보 시간</div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
            약 {result.savedHoursPerMonth.toFixed(1)}시간 / 월
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">비용 차감 후 월 순절감 가치</div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
            {formatWon(result.netMonthlyGain)}
          </div>
        </div>
        <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900 p-4">
          <div className="text-xs text-indigo-800 dark:text-indigo-300 font-semibold">연간 기대 절감 효과</div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-indigo-900 dark:text-indigo-200">
            {formatWon(result.annualNetGain)}
          </div>
          <div className="text-[11px] text-indigo-700/80 dark:text-indigo-400 tabular-nums mt-0.5">
            구독료 대비 ROI {Math.round(result.roiPercent).toLocaleString("ko-KR")}%
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        * 영수증 분류, 세금계산서 대사, 리뷰 답글, 단골 안내 등 반복 작업 시간 기준으로 계산되며, 초기 세팅 기간(1~2주)을 감안해 보수적 절감률(40~60%) 적용을 권장합니다.
      </p>
    </section>
  );
}
