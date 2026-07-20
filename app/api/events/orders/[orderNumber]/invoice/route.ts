import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { orderTokenMatches } from "@/lib/event-core";
import { getOrCreateInvoice } from "@/lib/event-email";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";

export async function GET(req: NextRequest, context: { params: Promise<{ orderNumber: string }> }) {
  await connectDB();
  const { orderNumber } = await context.params;
  const token = req.headers.get("x-order-token") || req.nextUrl.searchParams.get("token") || "";
  const order = await EventOrderModel.findOne({ orderNumber }).select("+accessTokenHash").lean<any>().exec();
  if (!order || !token || !orderTokenMatches(orderNumber, token, String(order.accessTokenHash))) return NextResponse.json({ error: "Token pesanan tidak valid." }, { status: 403 });
  if (order.paymentStatus !== "paid" || !order.invoiceNumber) return NextResponse.json({ error: "Invoice belum tersedia." }, { status: 409 });
  const pdf = await getOrCreateInvoice(order as any);
  return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${order.invoiceNumber}.pdf"`, "Cache-Control": "private, no-store" } });
}
