"use client";

import { useMemo, useState } from "react";

function formatWon(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export default function VatEstimatorCalculator() {
  const [salesMan, setSalesMan] = useState(4000);
  const [purchaseMan, setPurchaseMan] = useState(1800);
  const [taxType, setTaxType] = useState<"general" | "simplified">("general");
  const [valueAddedRate, setValueAddedRate] = useState(15);

  const result = useMemo(() => {
    const salesWon = Math.max(0, salesMan) * 10000;
    const purchaseWon = Math.max(0, purchaseMan) * 10000;

    if (taxType === "general") {
      const salesTax = (salesWon / 1.1) * 0.1;
      const purchaseTax = (purchaseWon / 1.1) * 0.1;
      const netTax = salesTax - purchaseTax;
      return {
        salesTax,
        deduction: purchaseTax,
        netTax,
        isRefund: netTax < 0,
        exemptNote: null as string | null,
      };
    }

    const rawTax = salesWon * (valueAddedRate / 100) * 0.1;
    const purchaseDeduction = purchaseWon * 0.005;
    const netTax = Math.max(0, rawTax - purchaseDeduction);
    const annualizedSalesMan = salesMan * 2;
    const exemptNote =
      annualizedSalesMan < 4800
        ? "연 환산 공급대가 4,800만 원 미만 구간에 해당하면 부가세 납부의무 면제 대상이 될 수 있습니다."
        : null;

    return {
      salesTax: rawTax,
      deduction: purchaseDeduction,
      netTax,
      isRefund: false,
      exemptNote,
    };
  }, [salesMan, purchaseMan, taxType, valueAddedRate]);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            TAX CALCULATOR
          </span>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            부가가치세 간이 예상 계산기
          </h3>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTaxType("general")}
            className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
              taxType === "general"
                ? "bg-emerald-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            일반과세자
          </button>
          <button
            type="button"
            onClick={() => setTaxType("simplified")}
            className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
              taxType === "simplified"
                ? "bg-emerald-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            간이과세자
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {taxType === "general" ? "반기 매출액 (VAT 포함, 만 원)" : "연간 매출액 (VAT 포함, 만 원)"}
          </span>
          <input
            type="number"
            min={0}
            step={100}
            value={salesMan}
            onChange={(e) => setSalesMan(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            적격증빙 매입액 (VAT 포함, 만 원)
          </span>
          <input
            type="number"
            min={0}
            step={100}
            value={purchaseMan}
            onChange={(e) => setPurchaseMan(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
          />
        </label>
        {taxType === "simplified" && (
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">업종 부가가치율</span>
            <select
              value={valueAddedRate}
              onChange={(e) => setValueAddedRate(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-slate-100"
            >
              <option value={15}>소매·음식점·숙박(일부) 15%</option>
              <option value={20}>제조·농임어업 20%</option>
              <option value={30}>건설·운수·통신 30%</option>
              <option value={40}>서비스·임대업 40%</option>
            </select>
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">산출 매출세액</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {formatWon(result.salesTax)}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">매입세액 공제</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
            -{formatWon(result.deduction)}
          </div>
        </div>
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-900 p-4">
          <div className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
            {result.isRefund ? "예상 환급세액" : "예상 납부세액"}
          </div>
          <div className="mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
            {formatWon(Math.abs(result.netTax))}
          </div>
        </div>
      </div>

      {result.exemptNote && (
        <p className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          {result.exemptNote}
        </p>
      )}
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        * 신용카드 매출전표 발행세액공제 등 추가 공제는 제외된 단순 모의 계산이며, 최종 세액은 홈택스 신고서에서 확인하세요.
      </p>
    </section>
  );
}
