import { NextRequest, NextResponse } from "next/server";
import { getContent, saveContent } from "@/lib/content";
import { contentSchema } from "@/lib/validation";
import type { SiteContent } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Both routes are protected by middleware (valid admin session required).

export async function GET() {
  const content = await getContent();
  return NextResponse.json(content);
}

export async function PUT(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = contentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Struktur konten tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const saved = await saveContent(parsed.data as unknown as SiteContent);
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    console.error("[content PUT]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan konten." },
      { status: 500 }
    );
  }
}
