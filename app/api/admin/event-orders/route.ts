import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { orderToJson } from "@/lib/event-core";
import { EVENT_ORDER_STATUSES, EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const params = req.nextUrl.searchParams;
    const query: Record<string, any> = {};
    const eventId = params.get("eventId");
    const status = params.get("status");
    const search = params.get("search")?.trim();
    if (eventId && mongoose.Types.ObjectId.isValid(eventId)) query.event = eventId;
    if (status && EVENT_ORDER_STATUSES.includes(status as any)) query.status = status;
    if (search) query.$or = ["orderNumber", "buyerName", "email", "whatsapp", "community", "participants.name"].map((field) => ({ [field]: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }));
    const orders = await EventOrderModel.find(query).sort({ createdAt: -1 }).limit(1000).lean().exec();
    return NextResponse.json({ orders: orders.map((order) => orderToJson(order as any)) });
  } catch (error) {
    console.error("[admin event orders GET]", error);
    return NextResponse.json({ error: "Gagal memuat registrasi event." }, { status: 500 });
  }
}
