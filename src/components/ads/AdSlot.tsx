"use client";

import AdUnit, { AdPlacement, AdUnitProps } from "./AdUnit";

export interface AdSlotProps extends Omit<AdUnitProps, "placement"> {
  mode?: "auto" | "adsense" | "custom";
  placement?: AdPlacement;
}

export default function AdSlot({ placement = "mid", ...props }: AdSlotProps) {
  return <AdUnit placement={placement} {...props} />;
}
