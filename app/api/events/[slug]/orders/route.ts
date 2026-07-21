import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { createAccessToken, createOrderIdentity, orderToJson, releaseOrderInventory, reserveInventory, writeAudit } from "@/lib/event-core";
import { enqueueAndProcessEventEmail } from "@/lib/event-email";
import { EventModel } from "@/lib/models/Event";
import { EventOrderModel } from "@/lib/models/EventOrder";
import { EventTicketTypeModel } from "@/lib/models/EventTicketType";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  buyer: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(200),
    whatsapp: z.string().trim().min(8).max(40),
    community: z.string().trim().max(120).optional().default(""),
  }),
  selections: z.array(z.object({
    ticketTypeId: z.string().min(1),
    participantNames: z.array(z.string().trim().min(2).max(120)).min(1).max(6),
  })).min(1).max(6),
  agreed: z.literal(true),
});

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Data registrasi tidak valid.", issues: parsed.error.issues }, { status: 400 });
  const totalQuantity = parsed.data.selections.reduce((sum, item) => sum + item.participantNames.length, 0);
  if (totalQuantity > 6) return NextResponse.json({ error: "Maksimal 6 peserta per transaksi." }, { status: 400 });

  let createdOrderId = "";
  let reservedSelections: { ticketTypeId: string; quantity: number }[] = [];
  try {
    await connectDB();
    const { slug } = await context.params;
    const event = await EventModel.findOne({ slug, lifecycle: "published" }).lean<any>().exec();
    if (!event) return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
    const now = new Date();
    if (now < new Date(event.registrationStart) || now > new Date(event.registrationEnd)) {
      return NextResponse.json({ error: "Periode registrasi event sedang tidak dibuka." }, { status: 409 });
    }

    const selections = parsed.data.selections.map((item) => ({ ticketTypeId: item.ticketTypeId, quantity: item.participantNames.length }));
    if (new Set(selections.map((item) => item.ticketTypeId)).size !== selections.length) return NextResponse.json({ error: "Kategori tiket tidak boleh diduplikasi." }, { status: 400 });
    const ticketIds = selections.map((item) => item.ticketTypeId).filter((id) => mongoose.Types.ObjectId.isValid(id));
    const availableTickets = await EventTicketTypeModel.find({ _id: { $in: ticketIds }, event: event._id, active: true }).lean<any>().exec();
    if (availableTickets.length !== selections.length) return NextResponse.json({ error: "Kategori tiket tidak valid atau sudah tidak aktif." }, { status: 400 });
    for (const ticket of availableTickets) {
      const salesStart = ticket.salesStart ? new Date(ticket.salesStart) : null;
      const salesEnd = ticket.salesEnd ? new Date(ticket.salesEnd) : null;
      if ((salesStart && now < salesStart) || (salesEnd && now > salesEnd)) return NextResponse.json({ error: `Periode penjualan tiket ${ticket.name} sedang tidak dibuka.` }, { status: 409 });
    }
    const tickets = await reserveInventory(event._id as mongoose.Types.ObjectId, selections);
    reservedSelections = selections;
    const ticketMap = new Map(tickets.map((ticket) => [String(ticket._id), ticket]));
    const participants = parsed.data.selections.flatMap((selection) => {
      const ticket = ticketMap.get(selection.ticketTypeId);
      if (!ticket) throw new Error("Kategori tiket tidak ditemukan.");
      const price = event.pricingMode === "free" ? 0 : Number(ticket.price);
      return selection.participantNames.map((name) => ({
        name,
        ticketType: ticket._id,
        ticketTypeName: String(ticket.name),
        price,
      }));
    });
    const total = participants.reduce((sum, participant) => sum + participant.price, 0);
    if (event.pricingMode === "paid" && total < 1) throw new Error("Harga tiket berbayar tidak valid.");
    const { token, hash } = createAccessToken();
    const order = await EventOrderModel.create({
      orderNumber: createOrderIdentity(),
      accessTokenHash: hash,
      event: event._id,
      eventTitle: event.title,
      eventSlug: event.slug,
      eventStartAt: event.startAt,
      eventLocation: event.location,
      pricingMode: event.pricingMode,
      buyerName: parsed.data.buyer.name,
      email: parsed.data.buyer.email,
      whatsapp: parsed.data.buyer.whatsapp,
      community: parsed.data.buyer.community,
      participants,
      status: event.pricingMode === "paid" ? "payment_pending" : "pending_approval",
      paymentStatus: event.pricingMode === "paid" ? "pending" : "not_required",
      total,
      inventoryReserved: true,
      reservationExpiresAt: event.pricingMode === "paid" ? new Date(Date.now() + Number(process.env.MIDTRANS_EXPIRY_MINUTES || 1440) * 60_000) : null,
      payment: { midtransOrderId: "" },
    });
    createdOrderId = String(order._id);
    await EventOrderModel.updateOne({ _id: order._id }, { $set: { "payment.midtransOrderId": order.orderNumber } }).exec();
    await writeAudit({ action: "event_order.created", entityType: "EventOrder", entityId: String(order._id), afterStatus: order.status, metadata: { orderNumber: order.orderNumber } });
    if (event.pricingMode === "free") {
      void enqueueAndProcessEventEmail(String(order._id), "free_registration_pending");
    } else if (event.pricingMode === "paid") {
      void enqueueAndProcessEventEmail(String(order._id), "payment_pending");
    }
    return NextResponse.json({ ok: true, accessToken: token, order: orderToJson(order.toObject()) }, { status: 201 });
  } catch (error) {
    if (createdOrderId) await releaseOrderInventory(createdOrderId).catch(() => undefined);
    else if (reservedSelections.length) await Promise.all(reservedSelections.map((item) => EventTicketTypeModel.updateOne({ _id: item.ticketTypeId }, { $inc: { reserved: -item.quantity } }).exec())).catch(() => undefined);
    const message = error instanceof Error ? error.message : "Gagal membuat registrasi.";
    console.error("[event order POST]", error);
    return NextResponse.json({ error: message }, { status: message.includes("kuota") ? 409 : 500 });
  }
}
