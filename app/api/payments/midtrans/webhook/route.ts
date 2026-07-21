import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { verifyMidtransSignature } from "@/lib/midtrans";
import { EventOrderModel } from "@/lib/models/EventOrder";
import { updateOrderPayment } from "@/lib/event-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const notification = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (
    !notification ||
    (process.env.NODE_ENV === "production" && !verifyMidtransSignature(notification))
  ) {
    return NextResponse.json({ error: "Signature webhook tidak valid." }, { status: 401 });
  }

  try {
    await connectDB();
    const orderNumber = String(notification.order_id || "");
    const order = await EventOrderModel.findOne({
      $or: [{ orderNumber }, { "payment.midtransOrderId": orderNumber }],
    }).exec();
    if (!order) return NextResponse.json({ ok: true, ignored: "order_not_found" });

    const grossAmount = Number(notification.gross_amount || 0);
    if (Math.round(grossAmount) !== Math.round(order.total)) {
      return NextResponse.json({ error: "Nominal transaksi tidak sesuai." }, { status: 409 });
    }

    await updateOrderPayment(order, notification);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[midtrans webhook]", error);
    return NextResponse.json({ error: "Gagal memproses webhook." }, { status: 500 });
  }
}
