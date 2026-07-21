import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { orderTokenMatches, orderToJson, updateOrderPayment } from "@/lib/event-core";
import { EventOrderModel } from "@/lib/models/EventOrder";
import { getMidtransStatus } from "@/lib/midtrans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  await connectDB();
  const { orderNumber } = await context.params;
  const token = req.headers.get("x-order-token") || req.nextUrl.searchParams.get("token") || "";
  
  const order = await EventOrderModel.findOne({ orderNumber }).select("+accessTokenHash").exec();
  if (!order || !token || !orderTokenMatches(orderNumber, token, String(order.accessTokenHash))) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan atau token tidak valid." }, { status: 404 });
  }

  if (
    order.pricingMode === "paid" &&
    order.paymentStatus === "pending" &&
    !["payment_expired", "payment_failed"].includes(order.status)
  ) {
    try {
      const midtransStatus = await getMidtransStatus(order.orderNumber);
      if (midtransStatus && midtransStatus.transaction_status) {
        await updateOrderPayment(order, midtransStatus);
      }
    } catch (err) {
      console.warn(`[sync midtrans status error for ${orderNumber}]:`, err);
    }
  }

  return NextResponse.json({ order: orderToJson(order.toObject()) });
}
