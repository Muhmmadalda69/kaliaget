import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getOrCreateInvoice } from "@/lib/event-email";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await context.params;
  const order = await EventOrderModel.findById(id).lean<any>().exec();
  if (!order) return NextResponse.json({ error: "Registrasi tidak ditemukan." }, { status: 404 });
  if (order.paymentStatus !== "paid" || !order.invoiceNumber) return NextResponse.json({ error: "Invoice belum tersedia." }, { status: 409 });
  const pdf = await getOrCreateInvoice(order);
  return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${order.invoiceNumber}.pdf"`, "Cache-Control": "private, no-store" } });
}
