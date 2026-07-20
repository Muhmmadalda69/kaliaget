import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { approveEventOrder, rejectEventOrder } from "@/lib/event-admin";
import { getAdminActor, orderToJson } from "@/lib/event-core";

export const runtime = "nodejs";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject"), reason: z.string().trim().min(3).max(1000) }),
]);

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Aksi persetujuan tidak valid.", issues: parsed.error.issues }, { status: 400 });
  try {
    const { id } = await context.params;
    const actor = await getAdminActor(req);
    const order = parsed.data.action === "approve" ? await approveEventOrder(id, actor) : await rejectEventOrder(id, actor, parsed.data.reason);
    return NextResponse.json({ order: orderToJson(order.toObject()) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memperbarui persetujuan.";
    return NextResponse.json({ error: message }, { status: message.includes("tidak ditemukan") ? 404 : 409 });
  }
}
