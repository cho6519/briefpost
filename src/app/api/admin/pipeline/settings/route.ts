import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/adminAuth";
import { getAutomationSettings, updateAutomationSettings } from "@/lib/automationSettings";
import { ensureNeonSchemaReady, isNeonConfigured } from "@/lib/neonDb";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = verifyAdminAuth(request);
  if (!auth.authorized) return auth.response!;
  try {
    if (isNeonConfigured()) await ensureNeonSchemaReady();
    return NextResponse.json({ success: true, settings: await getAutomationSettings() });
  } catch {
    return NextResponse.json({ success: false, error: "자동화 설정 조회 실패" }, { status: 503 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = verifyAdminAuth(request);
  if (!auth.authorized) return auth.response!;
  try {
    const body = await request.json();
    if (typeof body.enabled !== "boolean") return NextResponse.json({ success: false, error: "enabled 값은 boolean이어야 합니다." }, { status: 400 });
    const settings = {
      enabled: body.enabled,
      dailyPublishLimit: Number(body.dailyPublishLimit),
      dailyApiCallLimit: Number(body.dailyApiCallLimit),
    };
    if (isNeonConfigured()) await ensureNeonSchemaReady();
    await updateAutomationSettings(settings, "admin");
    return NextResponse.json({ success: true, settings: await getAutomationSettings() });
  } catch (error) {
    const message = error instanceof Error && error.message.startsWith("NEON_REQUIRED") ? "PostgreSQL 데이터베이스 연결 설정이 필요합니다." : "자동화 설정 저장 실패";
    return NextResponse.json({ success: false, error: message }, { status: 503 });
  }
}
