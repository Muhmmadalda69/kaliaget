import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAdminActor, serializeEventDocument, writeAudit } from "@/lib/event-core";
import { EventModel } from "@/lib/models/Event";
import { EventTicketTypeModel } from "@/lib/models/EventTicketType";
import { eventSchema } from "@/lib/event-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    const events = await EventModel.find({}).sort({ startAt: -1 }).lean<any>().exec();
    return NextResponse.json({ events: await Promise.all(events.map((event: any) => serializeEventDocument(event))) });
  } catch (error) {
    console.error("[admin events GET]", error);
    return NextResponse.json({ error: "Gagal memuat event." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const parsed = eventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data event tidak valid.", issues: parsed.error.issues }, { status: 400 });
  try {
    await connectDB();
    const { ticketTypes, ...eventData } = parsed.data;
    const event = await EventModel.create(eventData);
    try {
      await EventTicketTypeModel.insertMany(ticketTypes.map((ticket, index) => ({ ...ticket, id: undefined, event: event._id, price: eventData.pricingMode === "free" ? 0 : ticket.price, reserved: 0, sortOrder: index })));
    } catch (error) {
      await EventModel.deleteOne({ _id: event._id }).exec();
      throw error;
    }
    await writeAudit({ actor: await getAdminActor(req), action: "event.created", entityType: "Event", entityId: String(event._id), afterStatus: event.lifecycle });
    return NextResponse.json({ event: await serializeEventDocument(event.toObject()) }, { status: 201 });
  } catch (error: any) {
    const duplicate = error?.code === 11000;
    return NextResponse.json({ error: duplicate ? "Slug event sudah digunakan." : "Gagal membuat event." }, { status: duplicate ? 409 : 500 });
  }
}
