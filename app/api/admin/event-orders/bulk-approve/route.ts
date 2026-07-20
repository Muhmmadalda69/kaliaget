import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { approveEventOrder } from "@/lib/event-admin";
import { getAdminActor } from "@/lib/event-core";
import { connectDB } from "@/lib/mongodb";
import { EventOrderModel } from "@/lib/models/EventOrder";

export const runtime = "nodejs";

const schema = z.object({ eventId: z.string(), status: z.enum(["pending_approval", "paid_pending_approval"]) });

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data?.eventId || "")) return NextResponse.json({ error: "Pilih satu event dan status sumber yang valid." }, { status: 400 });
  await connectDB();
  const orders = await EventOrderModel.find({ event: parsed.data.eventId, status: parsed.data.status }).select("_id").lean().exec();
  const actor = await getAdminActor(req);
  let approved = 0;
  const errors: string[] = [];
  for (const order of orders) {
    try { await approveEventOrder(String(order._id), actor); approved++; } catch (error) { errors.push(error instanceof Error ? error.message : String(order._id)); }
  }
  return NextResponse.json({ ok: true, matched: orders.length, approved, failed: errors.length, errors: errors.slice(0, 10) });
}
