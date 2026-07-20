import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { DATE_RE, isValidTimeRange, serializeDoc } from "@/lib/booking";
import { VenueClosureModel } from "@/lib/models/VenueClosure";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const closureSchema = z
  .object({
    venueId: z.string().nullable().optional(),
    startDate: z.string().regex(DATE_RE),
    endDate: z.string().regex(DATE_RE),
    startTime: z.string(),
    endTime: z.string(),
    reason: z.string().min(1).max(300),
  })
  .refine((v) => isValidTimeRange(v.startTime, v.endTime), {
    message: "Rentang jam tidak valid.",
    path: ["endTime"],
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    path: ["endDate"],
  });

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Jadwal tidak valid." }, { status: 400 });
  }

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
    const closure = await VenueClosureModel.findByIdAndUpdate(
      id,
      {
        venue,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        reason: parsed.data.reason,
      },
      { new: true }
    )
      .lean()
      .exec();

    if (!closure) {
      return NextResponse.json(
        { error: "Jadwal tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      closure: serializeDoc(closure as { _id: unknown }),
    });
  } catch (err) {
    console.error("[admin closures PUT]", err);
    return NextResponse.json(
      { error: "Gagal mengubah jadwal tutup." },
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
    return NextResponse.json({ error: "Jadwal tidak valid." }, { status: 400 });
  }

  try {
    await connectDB();
    await VenueClosureModel.findByIdAndDelete(id).exec();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin closures DELETE]", err);
    return NextResponse.json(
      { error: "Gagal menghapus jadwal tutup." },
      { status: 500 }
    );
  }
}
