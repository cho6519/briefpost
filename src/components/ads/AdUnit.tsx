"use client";

import React, { useEffect, useRef } from "react";

export type AdPlacement = "top" | "mid" | "bottom" | "sidebar" | "multiplex" | "home";

export interface AdUnitProps {
  placement?: AdPlacement;
  slotId?: string;
  format?: "auto" | "fluid" | "rectangle" | "horizontal" | "autorelaxed";
  className?: string;
  label?: string;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    adsbygoogle?: any[];
  }
}

function resolveSlotId(placement?: AdPlacement, explicitSlotId?: string): string | undefined {
  if (explicitSlotId && /^\d+$/.test(explicitSlotId.trim())) {
    return explicitSlotId.trim();
  }
  const envMap: Record<AdPlacement, string | undefined> = {
    top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP,
    mid: process.env.NEXT_PUBLIC_ADSENSE_SLOT_MID,
    bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM,
    sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR,
    multiplex: process.env.NEXT_PUBLIC_ADSENSE_SLOT_MULTIPLEX,
    home: process.env.NEXT_PUBLIC_ADSENSE_DEFAULT_SLOT_ID,
  };
  const candidate = (placement ? envMap[placement] : undefined) || process.env.NEXT_PUBLIC_ADSENSE_DEFAULT_SLOT_ID;
  return candidate && /^\d+$/.test(candidate.trim()) ? candidate.trim() : undefined;
}

/**
 * 애드센스 전용 통합 광고 컴포넌트
 * - 승인 전 또는 슬롯 ID 미설정 시 DOM에서 완전 제거(null 반환)하여 심사 감점 방지
 * - 승인 후 활성화 시 CLS(레이아웃 이동) 방지를 위한 최소 높이 컨테이너 유지
 */
export default function AdUnit({
  placement = "mid",
  slotId,
  format = "auto",
  className = "",
  label = "광고",
}: AdUnitProps) {
  const isAdsEnabled = process.env.NEXT_PUBLIC_ENABLE_ADS === "true";
  const adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const resolvedSlot = resolveSlotId(placement, slotId);
  const isLoaded = useRef(false);

  const isLiveAdSense = Boolean(
    isAdsEnabled && adClient && resolvedSlot && process.env.NODE_ENV === "production"
  );

  useEffect(() => {
    if (isLiveAdSense && typeof window !== "undefined" && !isLoaded.current) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        isLoaded.current = true;
      } catch (err) {
        console.error("[AdSense] 슬롯 초기화 에러:", err);
      }
    }
  }, [isLiveAdSense, resolvedSlot]);

  if (!isLiveAdSense || !adClient || !resolvedSlot) {
    return null;
  }

  const minHeight =
    placement === "top"
      ? "100px"
      : placement === "sidebar"
      ? "250px"
      : placement === "multiplex"
      ? "300px"
      : "280px";

  return (
    <aside
      aria-label="구글 애드센스 광고"
      className={`w-full overflow-hidden text-center my-6 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 py-2 ${className}`}
    >
      <div className="text-[10px] text-slate-400 dark:text-slate-500 tracking-wider uppercase mb-1">
        {label}
      </div>
      <ins
        className="adsbygoogle"
        style={{ display: "block", minHeight }}
        data-ad-client={adClient}
        data-ad-slot={resolvedSlot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
