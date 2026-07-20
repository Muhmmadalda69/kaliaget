import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getAdminActor, orderToJson, writeAudit } from "@/lib/event-core";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
const schema = z.object({ note: z.string().trim().min(3).max(1000) });

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Catatan refund wajib diisi." }, { status: 400 });
  await connectDB();
  const { id } = await context.params;
  const actor = await getAdminActor(req);
  const order = await EventOrderModel.findOne({ _id: id, status: "rejected_refund_required" }).exec();
  if (!order) return NextResponse.json({ error: "Pesanan tidak menunggu refund manual." }, { status: 409 });
  order.status = "refunded_manual";
  order.refundCompletedAt = new Date();
  order.refundNote = parsed.data.note;
  if (actor && mongoose.Types.ObjectId.isValid(actor)) order.refundCompletedBy = new mongoose.Types.ObjectId(actor);
  await order.save();
  await writeAudit({ actor, action: "event_order.manual_refund_completed", entityType: "EventOrder", entityId: id, beforeStatus: "rejected_refund_required", afterStatus: "refunded_manual", metadata: { note: parsed.data.note } });
  return NextResponse.json({ order: orderToJson(order.toObject()) });
}
