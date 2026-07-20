import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import {
  DATE_RE,
  getBookingSettings,
  getUnavailableReason,
  isValidTimeRange,
  serializeDoc,
} from "@/lib/booking";
import { makeWhatsappUrl } from "@/lib/whatsapp";
import { formatHourRange } from "@/lib/time";
import { BookingModel } from "@/lib/models/Booking";
import { VenueModel } from "@/lib/models/Venue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bookingSchema = z
  .object({
    venueId: z.string().min(1),
    date: z.string().regex(DATE_RE),
    startTime: z.string(),
    endTime: z.string(),
    name: z.string().min(1).max(120),
    community: z.string().max(120).optional().default(""),
    whatsapp: z.string().min(8).max(40),
  })
  .refine((v) => isValidTimeRange(v.startTime, v.endTime), {
    message: "Rentang jam tidak valid.",
    path: ["endTime"],
  });

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data booking tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { venueId, date, startTime, endTime, name, community, whatsapp } =
    parsed.data;

  try {
    await connectDB();
    const reason = await getUnavailableReason({ venueId, date, startTime, endTime });
    if (reason) {
      return NextResponse.json({ error: reason }, { status: 409 });
    }

    const venue = await VenueModel.findById(venueId)
      .lean<{ _id: unknown; name: string } | null>()
      .exec();
    if (!venue) {
      return NextResponse.json(
        { error: "Tempat tidak ditemukan." },
        { status: 404 }
      );
    }

    const booking = await BookingModel.create({
      venue: venue._id,
      venueName: venue.name,
      date,
      startTime,
      endTime,
      name,
      community,
      whatsapp,
      status: "pending",
    });

    const settings = await getBookingSettings();
    const message = [
      settings.confirmationMessage,
      "",
      `Nama: ${name}`,
      community ? `Komunitas: ${community}` : "",
      `Tempat: ${venue.name}`,
      `Tanggal: ${date}`,
      `Jam: ${formatHourRange(startTime, endTime)}`,
    ]
      .filter(Boolean)
      .join("\n");

    return NextResponse.json(
      {
        ok: true,
        booking: serializeDoc(booking.toObject()),
        settings,
        whatsappUrl: makeWhatsappUrl(settings.whatsapp, message),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[bookings POST]", err);
    return NextResponse.json(
      { error: "Gagal membuat permintaan booking." },
      { status: 500 }
    );
  }
}
