import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getAdminActor, writeAudit } from "@/lib/event-core";
import { EventCheckInLogModel } from "@/lib/models/EventCheckInLog";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
const schema = z.object({ eventId: z.string(), ticketCode: z.string().trim().min(4), reason: z.string().trim().min(3).max(500) });

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data?.eventId || "")) return NextResponse.json({ error: "Data pembatalan check-in tidak valid." }, { status: 400 });
  await connectDB();
  const actor = await getAdminActor(req);
  if (!actor || !mongoose.Types.ObjectId.isValid(actor)) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const order = await EventOrderModel.findOne({ event: parsed.data.eventId, "participants.ticketCode": parsed.data.ticketCode.toUpperCase() }).exec();
  const participant = order?.participants.find((item: any) => item.ticketCode === parsed.data.ticketCode.toUpperCase());
  if (!order || !participant?.checkedInAt) return NextResponse.json({ error: "Tiket belum check-in." }, { status: 409 });
  participant.checkedInAt = null;
  participant.checkedInBy = null;
  await order.save();
  await EventCheckInLogModel.create({ event: order.event, order: order._id, participantId: participant._id, ticketCode: participant.ticketCode, action: "undo", actor, reason: parsed.data.reason });
  await writeAudit({ actor, action: "event_ticket.check_in_undone", entityType: "EventOrder", entityId: String(order._id), metadata: { ticketCode: participant.ticketCode, reason: parsed.data.reason } });
  return NextResponse.json({ ok: true });
}
