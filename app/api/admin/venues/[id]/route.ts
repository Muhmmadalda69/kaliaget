import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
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

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Tempat tidak valid." }, { status: 400 });
  }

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
    const venue = await VenueModel.findByIdAndUpdate(id, parsed.data, {
      new: true,
    })
      .lean()
      .exec();

    if (!venue) {
      return NextResponse.json(
        { error: "Tempat tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      venue: serializeDoc(venue as { _id: unknown }),
    });
  } catch (err) {
    console.error("[admin venues PUT]", err);
    return NextResponse.json(
      { error: "Gagal mengubah tempat." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Tempat tidak valid." }, { status: 400 });
  }

  try {
    await connectDB();
    await VenueModel.findByIdAndDelete(id).exec();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin venues DELETE]", err);
    return NextResponse.json(
      { error: "Gagal menghapus tempat." },
      { status: 500 }
    );
  }
}
