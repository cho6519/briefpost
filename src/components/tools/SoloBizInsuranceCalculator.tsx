"use client";

import { useMemo, useState } from "react";

function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export default function SoloBizInsuranceCalculator() {
  const [annualIncomeMan, setAnnualIncomeMan] = useState(3600);
  const [propertyTaxBaseMan, setPropertyTaxBaseMan] = useState(0);
  const [joinEmployment, setJoinEmployment] = useState(true);
  const [joinAccident, setJoinAccident] = useState(false);

  const result = useMemo(() => {
    const monthlyIncomeWon = Math.max(0, annualIncomeMan * 10000) / 12;
    // 건강보험료(7.09% 소득분 + 기본 공제 이후 재산분 간이 추정) 및 장기요양보험료(건강보험료의 12.95%)
    const taxableMonthly = Math.max(0, monthlyIncomeWon);
    const healthRate = 0.0709;
    const propertyMonthly = Math.max(0, propertyTaxBaseMan - 10000) * 0.00018;
    const healthBase = Math.max(19780, taxableMonthly * healthRate + propertyMonthly);
    const longTermCare = healthBase * 0.1295;
    const healthTotal = healthBase + longTermCare;

    // 국민연금 지역가입자(9%, 기준소득월액 상하한 39만 ~ 617만 원 반영)
    const pensionBase = Math.min(6170000, Math.max(390000, taxableMonthly));
    const pension = taxableMonthly > 0 ? pensionBase * 0.09 : 0;

    // 자영업자 고용보험(1등급 기준 월 보수액 182만 원 * 2.25% 간이) & 중소기업 사업주 산재보험(선택 보수 260만 원 * 업종평균 0.9%)
    const employmentInsurance = joinEmployment ? 1820000 * 0.0225 : 0;
    const accidentInsurance = joinAccident ? 2600000 * 0.009 : 0;

    const monthlyTotal = healthTotal + pension + employmentInsurance + accidentInsurance;
    const annualTotal = monthlyTotal * 12;

    return {
      healthTotal,
      pension,
      employmentInsurance,
      accidentInsurance,
      monthlyTotal,
      annualTotal,
    };
  }, [annualIncomeMan, propertyTaxBaseMan, joinEmployment, joinAccident]);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5 shadow-2xs">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
          SOLO BUSINESS INSURANCE
        </span>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          1인 사업자·프리랜서 4대보험·건보료 모의 계산기
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            연간 종합소득금액 (매출-필요경비, 만 원)
          </span>
          <input
            type="number"
            min={0}
            step={100}
            value={annualIncomeMan}
            onChange={(e) => setAnnualIncomeMan(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            본인 명의 주택·토지 재산세 과세표준 (만 원)
          </span>
          <input
            type="number"
            min={0}
            step={500}
            value={propertyTaxBaseMan}
            onChange={(e) => setPropertyTaxBaseMan(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-5 pt-1">
        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={joinEmployment}
            onChange={(e) => setJoinEmployment(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          <span>자영업자 고용보험 임의가입 (실업급여 대비 1등급 기준)</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={joinAccident}
            onChange={(e) => setJoinAccident(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          <span>중소기업 사업주 산재보험 임의가입</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">월 건강+장기요양보험</div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
            {formatWon(result.healthTotal)}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">월 국민연금(9%)</div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
            {formatWon(result.pension)}
          </div>
        </div>
        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900 p-4">
          <div className="text-xs text-amber-800 dark:text-amber-300 font-semibold">월 합계 예상 보험료</div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-amber-900 dark:text-amber-200">
            {formatWon(result.monthlyTotal)}
          </div>
          <div className="text-[11px] text-amber-700/80 dark:text-amber-400 tabular-nums mt-0.5">
            연간 약 {formatWon(result.annualTotal)}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
        * 지역가입자 건보료는 기본재산공제(1억 원)·자동차 기준·소득정산제 신청 여부에 따라 달라지며, 자영업자 고용보험료는 지자체별 50~80% 환급 지원 사업이 적용될 수 있습니다.
      </p>
    </section>
  );
}
