import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { createTicketCode, releaseOrderInventory, writeAudit } from "@/lib/event-core";
import { enqueueAndProcessEventEmail } from "@/lib/event-email";
import { EventOrderModel } from "@/lib/models/EventOrder";

export async function approveEventOrder(orderId: string, actor: string | null) {
  await connectDB();
  const order = await EventOrderModel.findById(orderId).exec();
  if (!order) throw new Error("Registrasi tidak ditemukan.");
  if (!["pending_approval", "paid_pending_approval"].includes(order.status)) throw new Error("Status registrasi tidak dapat disetujui.");
  if (order.pricingMode === "paid" && order.paymentStatus !== "paid") throw new Error("Registrasi berbayar belum lunas.");
  const before = order.status;
  order.participants.forEach((participant: any, index: number) => {
    if (!participant.ticketCode) participant.ticketCode = createTicketCode(order.orderNumber, index);
    participant.ticketIssuedAt = participant.ticketIssuedAt || new Date();
    participant.ticketRevokedAt = null;
  });
  order.status = "approved";
  order.approvedAt = new Date();
  if (actor && mongoose.Types.ObjectId.isValid(actor)) order.approvedBy = new mongoose.Types.ObjectId(actor);
  await order.save();
  await writeAudit({ actor, action: "event_order.approved", entityType: "EventOrder", entityId: String(order._id), beforeStatus: before, afterStatus: order.status });
  void enqueueAndProcessEventEmail(String(order._id), "tickets_approved");
  return order;
}

export async function rejectEventOrder(orderId: string, actor: string | null, reason: string) {
  await connectDB();
  const order = await EventOrderModel.findById(orderId).exec();
  if (!order) throw new Error("Registrasi tidak ditemukan.");
  if (!["pending_approval", "paid_pending_approval", "approved"].includes(order.status)) throw new Error("Status registrasi tidak dapat ditolak.");
  const before = order.status;
  const paid = order.paymentStatus === "paid";
  order.status = paid ? "rejected_refund_required" : "rejected";
  order.rejectedAt = new Date();
  order.rejectionReason = reason;
  if (paid) order.refundRequiredAt = new Date();
  if (actor && mongoose.Types.ObjectId.isValid(actor)) order.rejectedBy = new mongoose.Types.ObjectId(actor);
  order.participants.forEach((participant: any) => {
    if (participant.ticketCode) participant.ticketRevokedAt = new Date();
  });
  await order.save();
  await releaseOrderInventory(order._id);
  await writeAudit({ actor, action: "event_order.rejected", entityType: "EventOrder", entityId: String(order._id), beforeStatus: before, afterStatus: order.status, metadata: { reason } });
  void enqueueAndProcessEventEmail(String(order._id), paid ? "paid_rejected_refund" : "registration_rejected");
  return order;
}
