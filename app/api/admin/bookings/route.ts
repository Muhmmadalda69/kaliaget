import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { serializeDoc } from "@/lib/booking";
import { BOOKING_STATUSES, BookingModel } from "@/lib/models/Booking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status");
  const query =
    status && BOOKING_STATUSES.includes(status as (typeof BOOKING_STATUSES)[number])
      ? { status }
      : {};

  try {
    await connectDB();
    const bookings = await BookingModel.find(query)
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return NextResponse.json({ bookings: bookings.map(serializeDoc) });
  } catch (err) {
    console.error("[admin bookings GET]", err);
    return NextResponse.json(
      { error: "Gagal memuat booking." },
      { status: 500 }
    );
  }
}
