import { NextResponse } from "next/server";
import { getPublishedEventBySlug } from "@/lib/event-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const event = await getPublishedEventBySlug(slug);
    if (!event) return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ event });
  } catch (error) {
    console.error("[event detail GET]", error);
    return NextResponse.json({ error: "Gagal memuat event." }, { status: 500 });
  }
}
