import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import {
  DATE_RE,
  getVenueAvailability,
  isValidTimeRange,
} from "@/lib/booking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z
  .object({
    date: z.string().regex(DATE_RE),
    startTime: z.string(),
    endTime: z.string(),
  })
  .refine((v) => isValidTimeRange(v.startTime, v.endTime), {
    message: "Rentang jam tidak valid.",
    path: ["endTime"],
  });

export async function GET(req: NextRequest) {
  const parsed = querySchema.safeParse({
    date: req.nextUrl.searchParams.get("date"),
    startTime: req.nextUrl.searchParams.get("startTime"),
    endTime: req.nextUrl.searchParams.get("endTime"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Tanggal atau jam tidak valid." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const venues = await getVenueAvailability(parsed.data);
    return NextResponse.json({ venues });
  } catch (err) {
    console.error("[availability GET]", err);
    return NextResponse.json(
      { error: "Gagal memuat ketersediaan." },
      { status: 500 }
    );
  }
}
