import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { createInvoiceNumber, releaseOrderInventory, writeAudit } from "@/lib/event-core";
import { enqueueAndProcessEventEmail } from "@/lib/event-email";
import { verifyMidtransSignature } from "@/lib/midtrans";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isPaid(notification: Record<string, unknown>) {
  const status = String(notification.transaction_status || "");
  const fraud = String(notification.fraud_status || "");
  return status === "settlement" || (status === "capture" && (!fraud || fraud === "accept"));
}

export async function POST(req: NextRequest) {
  const notification = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!notification || (process.env.NODE_ENV === 'production' && !verifyMidtransSignature(notification))) return NextResponse.json({ error: "Signature webhook tidak valid." }, { status: 401 });
  try {
    await connectDB();
    const orderNumber = String(notification.order_id || "");
    const order = await EventOrderModel.findOne({ $or: [{ orderNumber }, { "payment.midtransOrderId": orderNumber }] }).exec();
    if (!order) return NextResponse.json({ ok: true, ignored: "order_not_found" });
    const grossAmount = Number(notification.gross_amount || 0);
    if (Math.round(grossAmount) !== Math.round(order.total)) {
      await writeAudit({ action: "midtrans.amount_mismatch", entityType: "EventOrder", entityId: String(order._id), beforeStatus: order.status, metadata: { received: grossAmount, expected: order.total } });
      return NextResponse.json({ error: "Nominal transaksi tidak sesuai." }, { status: 409 });
    }

    const previousStatus = order.status;
    if (!order.payment) order.payment = {};
    order.payment.transactionId = String(notification.transaction_id || order.payment.transactionId || "");
    order.payment.transactionStatus = String(notification.transaction_status || "");
    order.payment.fraudStatus = String(notification.fraud_status || "");
    order.payment.paymentType = String(notification.payment_type || "");
    order.payment.grossAmount = grossAmount;
    order.payment.lastNotificationAt = new Date();

    if (isPaid(notification)) {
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
      await writeAudit({ action: "midtrans.payment_paid", entityType: "EventOrder", entityId: String(order._id), beforeStatus: previousStatus, afterStatus: order.status, metadata: { transactionId: order.payment.transactionId } });
      void enqueueAndProcessEventEmail(String(order._id), "payment_invoice");
      return NextResponse.json({ ok: true });
    }

    const transactionStatus = String(notification.transaction_status || "");
    if (["expire", "cancel", "deny", "failure"].includes(transactionStatus) && order.paymentStatus !== "paid") {
      order.paymentStatus = transactionStatus === "expire" ? "expired" : "failed";
      order.status = transactionStatus === "expire" ? "payment_expired" : "payment_failed";
      await order.save();
      await releaseOrderInventory(order._id);
      await writeAudit({ action: "midtrans.payment_closed", entityType: "EventOrder", entityId: String(order._id), beforeStatus: previousStatus, afterStatus: order.status, metadata: { transactionStatus } });
      return NextResponse.json({ ok: true });
    }

    await order.save();
    return NextResponse.json({ ok: true, pending: true });
  } catch (error) {
    console.error("[midtrans webhook]", error);
    return NextResponse.json({ error: "Gagal memproses webhook." }, { status: 500 });
  }
}
