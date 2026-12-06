import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neonDb";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      type?: string;
      relatedUrl?: string;
      message?: string;
      company?: string;
    };

    // 허니팟 스팸 필터
    if (body.company && body.company.trim().length > 0) {
      return NextResponse.json({ success: true });
    }

    const name = (body.name || "").trim();
    const email = (body.email || "").trim();
    const type = (body.type || "other").trim();
    const relatedUrl = (body.relatedUrl || "").trim();
    const message = (body.message || "").trim();

    if (name.length < 1 || name.length > 60) {
      return NextResponse.json({ success: false, error: "이름을 1~60자 이내로 입력해 주세요." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      return NextResponse.json({ success: false, error: "올바른 이메일 주소를 입력해 주세요." }, { status: 400 });
    }
    if (message.length < 10 || message.length > 2000) {
      return NextResponse.json({ success: false, error: "문의 내용을 10~2000자 이내로 입력해 주세요." }, { status: 400 });
    }

    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (sql) {
        try {
          await sql`
            CREATE TABLE IF NOT EXISTS contact_inquiries (
              id SERIAL PRIMARY KEY,
              name TEXT NOT NULL,
              email TEXT NOT NULL,
              inquiry_type TEXT NOT NULL,
              related_url TEXT,
              message TEXT NOT NULL,
              created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
            )
          `;
          await sql`
            INSERT INTO contact_inquiries (name, email, inquiry_type, related_url, message)
            VALUES (${name}, ${email}, ${type}, ${relatedUrl || null}, ${message})
          `;
        } catch (dbErr) {
          console.warn("[Contact API] DB 저장 건너뜀:", dbErr);
        }
      }
    }

    console.info(`[Contact API] 문의 접수 완료 (type=${type}, len=${message.length})`);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "요청 형식이 올바르지 않습니다." },
      { status: 400 }
    );
  }
}
