import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getAdminActor, verifyQrPayload, writeAudit } from "@/lib/event-core";
import { EventCheckInLogModel } from "@/lib/models/EventCheckInLog";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
const schema = z.object({ eventId: z.string(), code: z.string().trim().min(4).max(1000) });

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data?.eventId || "")) return NextResponse.json({ error: "Event dan kode tiket wajib diisi." }, { status: 400 });
  const ticketCode = parsed.data.code.startsWith("KAGTICKET:") ? verifyQrPayload(parsed.data.code) : parsed.data.code.toUpperCase();
  if (!ticketCode) return NextResponse.json({ error: "QR tiket tidak valid." }, { status: 400 });
  await connectDB();
  const order = await EventOrderModel.findOne({ event: parsed.data.eventId, status: "approved", participants: { $elemMatch: { ticketCode, ticketRevokedAt: null } } }).exec();
  if (!order) return NextResponse.json({ error: "Tiket tidak ditemukan pada event terpilih." }, { status: 404 });
  const participant = order.participants.find((item: any) => item.ticketCode === ticketCode);
  if (!participant) return NextResponse.json({ error: "Peserta tidak ditemukan." }, { status: 404 });
  if (participant.checkedInAt) return NextResponse.json({ error: "Tiket sudah digunakan.", participant: { id: String(participant._id), name: participant.name, checkedInAt: participant.checkedInAt } }, { status: 409 });
  const actor = await getAdminActor(req);
  if (!actor || !mongoose.Types.ObjectId.isValid(actor)) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const checkedInAt = new Date();
  const result = await EventOrderModel.updateOne({ _id: order._id, participants: { $elemMatch: { _id: participant._id, checkedInAt: null } } }, { $set: { "participants.$.checkedInAt": checkedInAt, "participants.$.checkedInBy": new mongoose.Types.ObjectId(actor) } }).exec();
  if (!result.modifiedCount) return NextResponse.json({ error: "Tiket sudah digunakan." }, { status: 409 });
  const log = await EventCheckInLogModel.create({ event: order.event, order: order._id, participantId: participant._id, ticketCode, action: "check_in", actor });
  await writeAudit({ actor, action: "event_ticket.checked_in", entityType: "EventOrder", entityId: String(order._id), metadata: { ticketCode, participantId: String(participant._id) } });
  return NextResponse.json({ ok: true, logId: String(log._id), participant: { id: String(participant._id), name: participant.name, ticketTypeName: participant.ticketTypeName, ticketCode, checkedInAt } });
}
