import { NextResponse } from "next/server";
import { isNeonConfigured } from "./neonDb";

/** Publishing flag check independent of database connectivity. */
export function isPublishingFlagEnabled(): boolean {
  return process.env.PUBLISHING_ENABLED?.trim().toLowerCase() === "true";
}

/** Publishing is opt-in. An unset or unrecognized value keeps production read-only. */
export function isPublishingEnabled(): boolean {
  return isPublishingFlagEnabled() && isNeonConfigured();
}

export function publishingDisabledResponse() {
  return NextResponse.json(
    {
      success: false,
      code: "PUBLISHING_DISABLED",
      error: "콘텐츠 저장과 발행이 읽기 전용 운영 모드에서 비활성화되어 있습니다.",
    },
    { status: 503 }
  );
}
