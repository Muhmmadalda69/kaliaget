import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getUnavailableReason, serializeDoc } from "@/lib/booking";
import { BookingModel, BOOKING_STATUSES } from "@/lib/models/Booking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const statusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  adminNote: z.string().max(1000).optional().default(""),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Booking tidak valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Status booking tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const booking = await BookingModel.findById(id).exec();
    if (!booking) {
      return NextResponse.json(
        { error: "Booking tidak ditemukan." },
        { status: 404 }
      );
    }

    if (parsed.data.status === "approved") {
      const reason = await getUnavailableReason({
        venueId: String(booking.venue),
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        excludeBookingId: id,
      });
      if (reason) return NextResponse.json({ error: reason }, { status: 409 });
    }

    booking.status = parsed.data.status;
    booking.adminNote = parsed.data.adminNote;
    booking.approvedAt = parsed.data.status === "approved" ? new Date() : null;
    booking.rejectedAt = parsed.data.status === "rejected" ? new Date() : null;
    await booking.save();

    return NextResponse.json({
      ok: true,
      booking: serializeDoc(booking.toObject()),
    });
  } catch (err) {
    console.error("[admin bookings PATCH]", err);
    return NextResponse.json(
      { error: "Gagal mengubah status booking." },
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
    return NextResponse.json({ error: "Booking tidak valid." }, { status: 400 });
  }

  try {
    await connectDB();
    await BookingModel.findByIdAndDelete(id).exec();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin bookings DELETE]", err);
    return NextResponse.json(
      { error: "Gagal menghapus booking." },
      { status: 500 }
    );
  }
}
