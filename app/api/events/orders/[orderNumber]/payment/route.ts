import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { orderTokenMatches, releaseOrderInventory } from "@/lib/event-core";
import { createSnapTransaction, publicMidtransConfig } from "@/lib/midtrans";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  try {
    await connectDB();
    const { orderNumber } = await context.params;
    const body = await req.json().catch(() => ({}));
    const token = req.headers.get("x-order-token") || String(body.accessToken || "");
    const order = await EventOrderModel.findOne({ orderNumber }).select("+accessTokenHash").exec();
    if (!order || !token || !orderTokenMatches(orderNumber, token, order.accessTokenHash)) return NextResponse.json({ error: "Token pesanan tidak valid." }, { status: 403 });
    if (order.pricingMode !== "paid") return NextResponse.json({ error: "Event ini tidak memerlukan pembayaran." }, { status: 409 });
    if (order.paymentStatus === "paid") return NextResponse.json({ error: "Pesanan sudah dibayar." }, { status: 409 });
    if (["payment_expired", "payment_failed", "rejected", "rejected_refund_required", "refunded_manual"].includes(order.status)) return NextResponse.json({ error: "Pesanan tidak dapat dibayar." }, { status: 409 });
    if (order.reservationExpiresAt && new Date(order.reservationExpiresAt) <= new Date()) {
      order.paymentStatus = "expired";
      order.status = "payment_expired";
      await order.save();
      await releaseOrderInventory(order._id);
      return NextResponse.json({ error: "Masa reservasi pembayaran telah berakhir." }, { status: 409 });
    }
    if (order.payment.snapToken) return NextResponse.json({ token: order.payment.snapToken, redirectUrl: order.payment.redirectUrl, ...publicMidtransConfig() });
    const snap = await createSnapTransaction({
      orderNumber: order.orderNumber,
      total: order.total,
      buyerName: order.buyerName,
      email: order.email,
      whatsapp: order.whatsapp,
      participants: order.participants.map((participant: any) => ({ ticketTypeName: participant.ticketTypeName, price: participant.price })),
    });
    order.payment.snapToken = snap.token;
    order.payment.redirectUrl = snap.redirectUrl;
    order.reservationExpiresAt = snap.expiresAt;
    await order.save();
    return NextResponse.json(snap);
  } catch (error) {
    console.error("[event payment POST]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Gagal membuat pembayaran." }, { status: 500 });
  }
}
