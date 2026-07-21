import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { AuditLogModel } from "@/lib/models/AuditLog";
import { EventModel } from "@/lib/models/Event";
import { EventTicketTypeModel } from "@/lib/models/EventTicketType";
import { EventOrderModel } from "@/lib/models/EventOrder";
import { SESSION_COOKIE, verifyToken } from "@/lib/session";
import type { NextRequest } from "next/server";

export type TicketSelection = { ticketTypeId: string; quantity: number };

export async function getAdminActor(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifyToken(token) : null;
  return session?.sub || null;
}

export function serializeMongo<T extends Record<string, unknown>>(value: T) {
  const result = { ...value } as Record<string, unknown>;
  if (result._id) result._id = String(result._id);
  if (result.event) result.event = String(result.event);
  return result;
}

export async function serializeEventDocument(event: Record<string, unknown>) {
  const tickets = await EventTicketTypeModel.find({ event: event._id })
    .sort({ sortOrder: 1, name: 1 })
    .lean<any>()
    .exec();
  const serializedEvent = JSON.parse(JSON.stringify(event)) as Record<string, unknown>;
  return {
    ...serializeMongo(serializedEvent),
    id: String(event._id),
    ticketTypes: tickets.map((ticket: any) => ({
      ...serializeMongo(JSON.parse(JSON.stringify(ticket))),
      id: String(ticket._id),
      remaining: Math.max(Number(ticket.quota) - Number(ticket.reserved), 0),
    })),
  };
}

export async function getPublishedEvents() {
  await connectDB();
  const events = await EventModel.find({ lifecycle: "published" })
    .sort({ startAt: 1 })
    .lean<any>()
    .exec();
  return Promise.all(events.map((event: any) => serializeEventDocument(event)));
}

export async function getPublishedEventBySlug(slug: string) {
  await connectDB();
  const event = await EventModel.findOne({ slug, lifecycle: "published" })
    .lean<any>()
    .exec();
  return event ? serializeEventDocument(event) : null;
}

export function createOrderIdentity() {
  const now = new Date();
  const stamp = [
    String(now.getFullYear()).slice(-2),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `EVT-${stamp}-${suffix}`;
}

export function createAccessToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashAccessToken(token) };
}

export function hashAccessToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function accessTokenMatches(token: string, expectedHash: string) {
  return hashAccessToken(token) === expectedHash;
}

function orderSecret() {
  const value = process.env.EVENT_ORDER_SECRET || process.env.AUTH_SECRET;
  if (!value) throw new Error("EVENT_ORDER_SECRET atau AUTH_SECRET belum diatur.");
  return value;
}

export function createOrderViewToken(orderNumber: string) {
  return createHmac("sha256", orderSecret()).update(orderNumber).digest("base64url");
}

export function orderTokenMatches(orderNumber: string, token: string, accessTokenHash?: string) {
  if (accessTokenHash && accessTokenMatches(token, accessTokenHash)) return true;
  const expected = createOrderViewToken(orderNumber);
  if (expected.length !== token.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

export function createInvoiceNumber(orderNumber: string) {
  return `INV-${orderNumber}`;
}

export function createTicketCode(orderNumber: string, index: number) {
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `KAG-${orderNumber.slice(-6)}-${index + 1}-${suffix}`;
}

function qrSecret() {
  const value = process.env.EVENT_QR_SECRET || process.env.AUTH_SECRET;
  if (!value) throw new Error("EVENT_QR_SECRET atau AUTH_SECRET belum diatur.");
  return value;
}

export function createQrPayload(ticketCode: string) {
  const signature = createHmac("sha256", qrSecret())
    .update(ticketCode)
    .digest("base64url");
  return `KAGTICKET:${ticketCode}:${signature}`;
}

export function verifyQrPayload(payload: string) {
  const [prefix, ticketCode, signature] = payload.trim().split(":");
  if (prefix !== "KAGTICKET" || !ticketCode || !signature) return null;
  const expected = createHmac("sha256", qrSecret())
    .update(ticketCode)
    .digest("base64url");
  return signature === expected ? ticketCode : null;
}

export async function reserveInventory(
  eventId: mongoose.Types.ObjectId,
  selections: TicketSelection[]
) {
  const acquired: { ticketTypeId: mongoose.Types.ObjectId; quantity: number }[] = [];
  const tickets: Record<string, unknown>[] = [];
  try {
    for (const selection of selections) {
      if (
        !mongoose.Types.ObjectId.isValid(selection.ticketTypeId) ||
        !Number.isInteger(selection.quantity) ||
        selection.quantity < 1
      ) {
        throw new Error("Pilihan tiket tidak valid.");
      }
      const ticketId = new mongoose.Types.ObjectId(selection.ticketTypeId);
      const ticket = await EventTicketTypeModel.findOneAndUpdate(
        {
          _id: ticketId,
          event: eventId,
          active: true,
          $expr: {
            $lte: [{ $add: ["$reserved", selection.quantity] }, "$quota"],
          },
        },
        { $inc: { reserved: selection.quantity } },
        { new: true }
      )
        .lean<any>()
        .exec();
      if (!ticket) throw new Error("Kuota tiket tidak mencukupi.");
      acquired.push({ ticketTypeId: ticketId, quantity: selection.quantity });
      tickets.push(ticket as unknown as Record<string, unknown>);
    }
    return tickets;
  } catch (error) {
    await Promise.all(
      acquired.map((item) =>
        EventTicketTypeModel.updateOne(
          { _id: item.ticketTypeId },
          { $inc: { reserved: -item.quantity } }
        ).exec()
      )
    );
    throw error;
  }
}

export async function releaseOrderInventory(orderId: string | mongoose.Types.ObjectId) {
  const order = await EventOrderModel.findOneAndUpdate(
    { _id: orderId, inventoryReserved: true, inventoryReleased: false },
    { $set: { inventoryReleased: true } },
    { new: false }
  )
    .lean<any>()
    .exec();
  if (!order) return false;

  const counts = new Map<string, number>();
  for (const participant of order.participants) {
    const id = String(participant.ticketType);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  await Promise.all(
    [...counts.entries()].map(([ticketTypeId, quantity]) =>
      EventTicketTypeModel.updateOne(
        { _id: ticketTypeId },
        { $inc: { reserved: -quantity } }
      ).exec()
    )
  );
  return true;
}

export async function writeAudit(input: {
  actor?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeStatus?: string;
  afterStatus?: string;
  metadata?: Record<string, unknown>;
}) {
  await AuditLogModel.create({
    actor:
      input.actor && mongoose.Types.ObjectId.isValid(input.actor)
        ? new mongoose.Types.ObjectId(input.actor)
        : null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    beforeStatus: input.beforeStatus ?? "",
    afterStatus: input.afterStatus ?? "",
    metadata: input.metadata ?? {},
  });
}

export function orderToJson(order: Record<string, any>) {
  return {
    ...order,
    _id: String(order._id),
    id: String(order._id),
    event: String(order.event),
    eventId: String(order.event),
    accessTokenHash: undefined,
    paidAt: order.payment?.paidAt || undefined,
    participants: (order.participants ?? []).map((participant: Record<string, any>) => ({
      ...participant,
      _id: String(participant._id),
      id: String(participant._id),
      ticketType: String(participant.ticketType),
      ticketTypeId: String(participant.ticketType),
      qrPayload: participant.ticketCode ? createQrPayload(participant.ticketCode) : undefined,
    })),
  };
}

export async function updateOrderPayment(order: any, notification: Record<string, unknown>) {
  const previousStatus = order.status;
  const grossAmount = Number(notification.gross_amount || 0);

  if (!order.payment) order.payment = {};
  order.payment.transactionId = String(notification.transaction_id || order.payment.transactionId || "");
  order.payment.transactionStatus = String(notification.transaction_status || "");
  order.payment.fraudStatus = String(notification.fraud_status || "");
  order.payment.paymentType = String(notification.payment_type || "");
  order.payment.grossAmount = grossAmount;
  order.payment.lastNotificationAt = new Date();

  const isPaid = (status: string, fraud: string) => {
    return status === "settlement" || (status === "capture" && (!fraud || fraud === "accept"));
  };

  const status = String(notification.transaction_status || "");
  const fraud = String(notification.fraud_status || "");

  if (isPaid(status, fraud)) {
    if (order.paymentStatus !== "paid") {
      order.paymentStatus = "paid";
      order.status = "paid_pending_approval";
      order.payment.paidAt = new Date(
        (notification.settlement_time as string) || 
        (notification.transaction_time as string) || 
        Date.now()
      );
      order.invoiceNumber = order.invoiceNumber || createInvoiceNumber(order.orderNumber);
    }
    await order.save();
    await writeAudit({
      action: "midtrans.payment_paid",
      entityType: "EventOrder",
      entityId: String(order._id),
      beforeStatus: previousStatus,
      afterStatus: order.status,
      metadata: { transactionId: order.payment.transactionId }
    });
    const { enqueueAndProcessEventEmail } = await import("./event-email");
    void enqueueAndProcessEventEmail(String(order._id), "payment_invoice");
    return true;
  }

  if (["expire", "cancel", "deny", "failure"].includes(status) && order.paymentStatus !== "paid") {
    order.paymentStatus = status === "expire" ? "expired" : "failed";
    order.status = status === "expire" ? "payment_expired" : "payment_failed";
    await order.save();
    await releaseOrderInventory(order._id);
    await writeAudit({
      action: "midtrans.payment_closed",
      entityType: "EventOrder",
      entityId: String(order._id),
      beforeStatus: previousStatus,
      afterStatus: order.status,
      metadata: { transactionStatus: status }
    });
    return true;
  }

  await order.save();
  return false;
}
