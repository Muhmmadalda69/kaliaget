import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { generateTicketsPdf } from "@/lib/event-documents";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await context.params;
  const order = await EventOrderModel.findById(id).lean<any>().exec();
  if (!order) return NextResponse.json({ error: "Registrasi tidak ditemukan." }, { status: 404 });
  if (order.status !== "approved") return NextResponse.json({ error: "Tiket belum tersedia." }, { status: 409 });
  const pdf = await generateTicketsPdf(order);
  return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="Tiket-${order.orderNumber}.pdf"`, "Cache-Control": "private, no-store" } });
}
