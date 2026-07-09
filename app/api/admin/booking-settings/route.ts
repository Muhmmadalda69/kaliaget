import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getBookingSettings } from "@/lib/booking";
import { BookingSettingModel } from "@/lib/models/BookingSetting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  whatsapp: z.string().max(40).optional().default(""),
  confirmationMessage: z.string().min(1).max(500),
});

export async function GET() {
  try {
    await connectDB();
    const settings = await getBookingSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error("[admin booking-settings GET]", err);
    return NextResponse.json(
      { error: "Gagal memuat pengaturan booking." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Pengaturan tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const settings = await BookingSettingModel.findOneAndUpdate(
      { key: "main" },
      { key: "main", ...parsed.data },
      { upsert: true, new: true }
    )
      .lean()
      .exec();

    return NextResponse.json({ ok: true, settings });
  } catch (err) {
    console.error("[admin booking-settings PUT]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan booking." },
      { status: 500 }
    );
  }
}
