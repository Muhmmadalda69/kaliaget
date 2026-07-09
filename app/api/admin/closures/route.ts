import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { DATE_RE, isValidTimeRange, serializeDoc } from "@/lib/booking";
import { VenueClosureModel } from "@/lib/models/VenueClosure";
import { VenueModel } from "@/lib/models/Venue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const closureSchema = z
  .object({
    venueId: z.string().nullable().optional(),
    date: z.string().regex(DATE_RE),
    startTime: z.string(),
    endTime: z.string(),
    reason: z.string().min(1).max(300),
  })
  .refine((v) => isValidTimeRange(v.startTime, v.endTime), {
    message: "Rentang jam tidak valid.",
    path: ["endTime"],
  });

function serializeClosure(closure: Record<string, unknown>, venueName = "") {
  return {
    ...serializeDoc(closure as { _id: unknown }),
    venue: closure.venue ? String(closure.venue) : null,
    venueName,
  };
}

export async function GET() {
  try {
    await connectDB();
    const [closures, venues] = await Promise.all([
      VenueClosureModel.find({}).sort({ date: -1, startTime: 1 }).lean().exec(),
      VenueModel.find({}).select({ name: 1 }).lean().exec(),
    ]);
    const venueNames = new Map(venues.map((venue) => [String(venue._id), venue.name]));

    return NextResponse.json({
      closures: closures.map((closure) =>
        serializeClosure(
          closure,
          closure.venue ? venueNames.get(String(closure.venue)) ?? "" : "Semua tempat"
        )
      ),
    });
  } catch (err) {
    console.error("[admin closures GET]", err);
    return NextResponse.json(
      { error: "Gagal memuat jadwal tutup." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = closureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data jadwal tutup tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (parsed.data.venueId && !mongoose.Types.ObjectId.isValid(parsed.data.venueId)) {
    return NextResponse.json({ error: "Tempat tidak valid." }, { status: 400 });
  }

  const venue = parsed.data.venueId
    ? new mongoose.Types.ObjectId(parsed.data.venueId)
    : null;

  try {
    await connectDB();
    const closure = await VenueClosureModel.create({
      venue,
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      reason: parsed.data.reason,
    });

    return NextResponse.json(
      { ok: true, closure: serializeDoc(closure.toObject()) },
      { status: 201 }
    );
  } catch (err) {
    console.error("[admin closures POST]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan jadwal tutup." },
      { status: 500 }
    );
  }
}
