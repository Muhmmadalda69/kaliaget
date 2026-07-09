import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { serializeDoc } from "@/lib/booking";
import { VenueModel } from "@/lib/models/Venue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const venueSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(1200).optional().default(""),
  location: z.string().max(200).optional().default(""),
  capacity: z.number().int().nonnegative().nullable().optional().default(null),
  active: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

export async function GET() {
  try {
    await connectDB();
    const venues = await VenueModel.find({})
      .sort({ sortOrder: 1, name: 1 })
      .lean()
      .exec();
    return NextResponse.json({ venues: venues.map(serializeDoc) });
  } catch (err) {
    console.error("[admin venues GET]", err);
    return NextResponse.json(
      { error: "Gagal memuat tempat." },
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

  const parsed = venueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data tempat tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const venue = await VenueModel.create(parsed.data);
    return NextResponse.json(
      { ok: true, venue: serializeDoc(venue.toObject()) },
      { status: 201 }
    );
  } catch (err) {
    console.error("[admin venues POST]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan tempat." },
      { status: 500 }
    );
  }
}
