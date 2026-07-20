import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { createInvoiceNumber, releaseOrderInventory, writeAudit } from "@/lib/event-core";
import { enqueueAndProcessEventEmail, processEventEmailJob } from "@/lib/event-email";
import { getMidtransStatus } from "@/lib/midtrans";
import { EventEmailJobModel } from "@/lib/models/EventEmailJob";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: NextRequest) {
  const secret = process.env.EVENT_MAINTENANCE_SECRET;
  return Boolean(secret && req.headers.get("authorization") === `Bearer ${secret}`);
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  const orders = await EventOrderModel.find({ status: "payment_pending", paymentStatus: "pending", reservationExpiresAt: { $lte: new Date() } }).sort({ reservationExpiresAt: 1 }).limit(100).exec();
  let paid = 0;
  let released = 0;
  let pending = 0;
  let errors = 0;

  for (const order of orders) {
    try {
      if (!order.payment.snapToken) {
        const before = order.status;
        order.paymentStatus = "expired";
        order.status = "payment_expired";
        await order.save();
        await releaseOrderInventory(order._id);
        await writeAudit({ action: "event_order.expired_before_payment", entityType: "EventOrder", entityId: String(order._id), beforeStatus: before, afterStatus: order.status });
        released++;
        continue;
      }
      const status = await getMidtransStatus(order.payment.midtransOrderId || order.orderNumber);
      if (Math.round(Number(status.gross_amount || 0)) !== Math.round(order.total)) throw new Error("Nominal Midtrans tidak sesuai.");
      const transactionStatus = String(status.transaction_status || "");
      const fraudStatus = String(status.fraud_status || "");
      const isPaid = transactionStatus === "settlement" || (transactionStatus === "capture" && (!fraudStatus || fraudStatus === "accept"));
      if (isPaid) {
        const before = order.status;
        order.paymentStatus = "paid";
        order.status = "paid_pending_approval";
        order.payment.transactionId = String(status.transaction_id || "");
        order.payment.transactionStatus = transactionStatus;
        order.payment.grossAmount = Number(status.gross_amount || 0);
        order.payment.paidAt = new Date(String(status.settlement_time || status.transaction_time || Date.now()));
        order.invoiceNumber = order.invoiceNumber || createInvoiceNumber(order.orderNumber);
        await order.save();
        await writeAudit({ action: "event_order.reconciled_paid", entityType: "EventOrder", entityId: String(order._id), beforeStatus: before, afterStatus: order.status });
        await enqueueAndProcessEventEmail(String(order._id), "payment_invoice");
        paid++;
      } else if (["expire", "cancel", "deny", "failure"].includes(transactionStatus)) {
        const before = order.status;
        order.paymentStatus = transactionStatus === "expire" ? "expired" : "failed";
        order.status = transactionStatus === "expire" ? "payment_expired" : "payment_failed";
        order.payment.transactionStatus = transactionStatus;
        await order.save();
        await releaseOrderInventory(order._id);
        await writeAudit({ action: "event_order.reconciled_closed", entityType: "EventOrder", entityId: String(order._id), beforeStatus: before, afterStatus: order.status });
        released++;
      } else pending++;
    } catch (error) {
      errors++;
      console.error(`[event maintenance ${order.orderNumber}]`, error);
    }
  }

  await EventEmailJobModel.updateMany({ status: "processing", updatedAt: { $lte: new Date(Date.now() - 15 * 60_000) } }, { $set: { status: "failed", nextAttemptAt: new Date(), lastError: "Job processing melewati batas waktu dan dijadwalkan ulang." } }).exec();
  const jobs = await EventEmailJobModel.find({ status: { $in: ["queued", "failed"] }, nextAttemptAt: { $lte: new Date() }, $expr: { $lt: ["$attempts", "$maxAttempts"] } }).sort({ nextAttemptAt: 1 }).limit(25).select("_id").lean<any>().exec();
  let retriedEmails = 0;
  for (const job of jobs) {
    try { await processEventEmailJob(String(job._id)); retriedEmails++; } catch { /* error persisted on the job */ }
  }

  return NextResponse.json({ ok: true, checked: orders.length, paid, released, pending, errors, retriedEmails });
}
