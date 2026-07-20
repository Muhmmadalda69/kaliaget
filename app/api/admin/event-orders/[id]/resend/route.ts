import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { enqueueAndProcessEventEmail, type EventEmailType } from "@/lib/event-email";
import { getAdminActor, writeAudit } from "@/lib/event-core";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
const schema = z.object({ type: z.enum(["payment_invoice", "tickets_approved"]) });

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Jenis email tidak valid." }, { status: 400 });
  await connectDB();
  const { id } = await context.params;
  const order = await EventOrderModel.findById(id).lean<any>().exec();
  if (!order) return NextResponse.json({ error: "Registrasi tidak ditemukan." }, { status: 404 });
  if (parsed.data.type === "payment_invoice" && order.paymentStatus !== "paid") return NextResponse.json({ error: "Invoice hanya tersedia untuk pembayaran lunas." }, { status: 409 });
  if (parsed.data.type === "tickets_approved" && order.status !== "approved") return NextResponse.json({ error: "Tiket hanya dapat dikirim untuk registrasi approved." }, { status: 409 });
  const job = await enqueueAndProcessEventEmail(id, parsed.data.type as EventEmailType, true);
  await writeAudit({ actor: await getAdminActor(req), action: "event_email.resent", entityType: "EventOrder", entityId: id, metadata: { type: parsed.data.type } });
  return NextResponse.json({ ok: true, jobStatus: job?.status || "queued" });
}
