import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getBookingSettings, serializeDoc } from "@/lib/booking";
import { VenueModel } from "@/lib/models/Venue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    const [venues, settings] = await Promise.all([
      VenueModel.find({ active: true }).sort({ sortOrder: 1, name: 1 }).lean().exec(),
      getBookingSettings(),
    ]);

    return NextResponse.json({
      venues: venues.map(serializeDoc),
      settings,
    });
  } catch (err) {
    console.error("[venues GET]", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar tempat." },
      { status: 500 }
    );
  }
}
