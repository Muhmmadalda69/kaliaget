import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { orderTokenMatches, orderToJson } from "@/lib/event-core";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  await connectDB();
  const { orderNumber } = await context.params;
  const token = req.headers.get("x-order-token") || req.nextUrl.searchParams.get("token") || "";
  const order = await EventOrderModel.findOne({ orderNumber }).select("+accessTokenHash").lean<any>().exec();
  if (!order || !token || !orderTokenMatches(orderNumber, token, String(order.accessTokenHash))) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan atau token tidak valid." }, { status: 404 });
  }
  return NextResponse.json({ order: orderToJson(order as any) });
}
