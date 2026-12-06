"use client";

import { useMemo, useState } from "react";

function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export default function DurunuriCalculator() {
  const [monthlySalaryMan, setMonthlySalaryMan] = useState(220);
  const [workersCount, setWorkersCount] = useState(2);
  const [isNewSubscriber, setIsNewSubscriber] = useState(true);

  const result = useMemo(() => {
    const salaryWon = Math.max(0, monthlySalaryMan) * 10000;
    const underSalaryCap = salaryWon > 0 && salaryWon < 2700000;
    const underWorkerCap = workersCount >= 1 && workersCount < 10;
    const eligible = underSalaryCap && underWorkerCap && isNewSubscriber;

    // 국민연금 4.5%(근로자) + 4.5%(사업주), 고용보험 실업급여 0.9%(근로자) + 0.9%(사업주)의 80% 지원
    const perPersonEmployerRaw = salaryWon * (0.045 + 0.009);
    const perPersonWorkerRaw = salaryWon * (0.045 + 0.009);
    const employerSaving = eligible ? perPersonEmployerRaw * 0.8 * workersCount : 0;
    const workerSaving = eligible ? perPersonWorkerRaw * 0.8 * workersCount : 0;
    const annualTotalSaving = (employerSaving + workerSaving) * 12;

    return {
      eligible,
      underSalaryCap,
      underWorkerCap,
      employerSaving,
      workerSaving,
      annualTotalSaving,
    };
  }, [monthlySalaryMan, workersCount, isNewSubscriber]);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
          INSURANCE SUPPORT CALCULATOR
        </span>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          두루누리 4대보험 80% 지원금 계산기
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">월 평균보수 (만 원)</span>
          <input
            type="number"
            min={50}
            max={500}
            step={10}
            value={monthlySalaryMan}
            onChange={(e) => setMonthlySalaryMan(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">지원 대상 근로자 수 (명)</span>
          <input
            type="number"
            min={1}
            max={20}
            value={workersCount}
            onChange={(e) => setWorkersCount(Number(e.target.value) || 1)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="flex items-center gap-2.5 pt-5 cursor-pointer">
          <input
            type="checkbox"
            checked={isNewSubscriber}
            onChange={(e) => setIsNewSubscriber(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            신규가입자 (직전 6개월 가입이력 없음)
          </span>
        </label>
      </div>

      {!result.eligible && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
          {!result.underWorkerCap
            ? "상시근로자 10인 이상 사업장은 두루누리 지원 대상에서 제외됩니다."
            : !result.underSalaryCap
            ? "월 평균보수 270만 원 이상 근로자는 지원 대상에서 제외됩니다."
            : "신규 가입 요건(직전 6개월 이내 피보험자격 취득 이력 없음)을 충족해야 지원됩니다."}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">사업주 월 지원액</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {formatWon(result.employerSaving)}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">근로자 월 지원액</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {formatWon(result.workerSaving)}
          </div>
        </div>
        <div className="rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-100 dark:border-violet-900 p-4">
          <div className="text-xs text-violet-700 dark:text-violet-300 font-semibold">연간 합계 지원 예상</div>
          <div className="mt-1 text-lg font-extrabold text-violet-700 dark:text-violet-300">
            {formatWon(result.annualTotalSaving)}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        * 재산세 과세표준·종합소득 요건 충족 여부에 따라 최종 지원 여부가 결정되며 최대 36개월 한도가 적용됩니다.
      </p>
    </section>
  );
}
