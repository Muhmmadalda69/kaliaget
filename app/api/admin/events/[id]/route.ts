import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAdminActor, serializeEventDocument, writeAudit } from "@/lib/event-core";
import { eventSchema } from "@/lib/event-validation";
import { EventModel } from "@/lib/models/Event";
import { EventOrderModel } from "@/lib/models/EventOrder";
import { EventTicketTypeModel } from "@/lib/models/EventTicketType";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ error: "ID event tidak valid." }, { status: 400 });
  const event = await EventModel.findById(id).lean<any>().exec();
  return event ? NextResponse.json({ event: await serializeEventDocument(event as any) }) : NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const parsed = eventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data event tidak valid.", issues: parsed.error.issues }, { status: 400 });
  try {
    await connectDB();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ error: "ID event tidak valid." }, { status: 400 });
    const current = await EventModel.findById(id).lean<any>().exec();
    if (!current) return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
    const { ticketTypes, ...eventData } = parsed.data;
    const keptIds: mongoose.Types.ObjectId[] = [];
    for (let index = 0; index < ticketTypes.length; index++) {
      const ticket = ticketTypes[index];
      if (ticket.id && mongoose.Types.ObjectId.isValid(ticket.id)) {
        const existing = await EventTicketTypeModel.findOne({ _id: ticket.id, event: id }).lean<any>().exec();
        if (!existing) return NextResponse.json({ error: "Kategori tiket tidak ditemukan." }, { status: 404 });
        if (ticket.quota < Number(existing.reserved)) return NextResponse.json({ error: `Kuota ${ticket.name} tidak boleh di bawah ${existing.reserved} registrasi aktif.` }, { status: 409 });
        await EventTicketTypeModel.updateOne({ _id: ticket.id, event: id }, { $set: { ...ticket, id: undefined, price: eventData.pricingMode === "free" ? 0 : ticket.price, sortOrder: index } }).exec();
        keptIds.push(new mongoose.Types.ObjectId(ticket.id));
      } else {
        const created = await EventTicketTypeModel.create({ ...ticket, id: undefined, event: id, price: eventData.pricingMode === "free" ? 0 : ticket.price, reserved: 0, sortOrder: index });
        keptIds.push(created._id);
      }
    }
    await EventTicketTypeModel.updateMany({ event: id, _id: { $nin: keptIds } }, { $set: { active: false } }).exec();
    const event = await EventModel.findByIdAndUpdate(id, { $set: eventData }, { new: true }).lean<any>().exec();
    await writeAudit({ actor: await getAdminActor(req), action: "event.updated", entityType: "Event", entityId: id, beforeStatus: current.lifecycle, afterStatus: event?.lifecycle });
    return NextResponse.json({ event: await serializeEventDocument(event as any) });
  } catch (error: any) {
    return NextResponse.json({ error: error?.code === 11000 ? "Slug event sudah digunakan." : "Gagal memperbarui event." }, { status: error?.code === 11000 ? 409 : 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ error: "ID event tidak valid." }, { status: 400 });
  const orderCount = await EventOrderModel.countDocuments({ event: id }).exec();
  if (orderCount) {
    const event = await EventModel.findByIdAndUpdate(id, { $set: { lifecycle: "archived", featured: false, popupEligible: false } }, { new: true }).exec();
    if (!event) return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
    await writeAudit({ actor: await getAdminActor(req), action: "event.archived", entityType: "Event", entityId: id, afterStatus: "archived", metadata: { orderCount } });
    return NextResponse.json({ ok: true, archived: true });
  }
  const event = await EventModel.findByIdAndDelete(id).exec();
  if (!event) return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
  await EventTicketTypeModel.deleteMany({ event: id }).exec();
  await writeAudit({ actor: await getAdminActor(req), action: "event.deleted", entityType: "Event", entityId: id });
  return NextResponse.json({ ok: true, archived: false });
}
