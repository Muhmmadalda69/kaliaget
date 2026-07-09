import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { MediaModel } from "@/lib/models/Media";

export const runtime = "nodejs";

// Public: serves uploaded images by id. Content is immutable per id, so it is
// safe to cache aggressively.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    await connectDB();
    const doc = await MediaModel.findById(id).lean<{
      contentType: string;
      data: Buffer;
    } | null>();

    if (!doc?.data) {
      return new NextResponse("Not found", { status: 404 });
    }

    // Mongoose returns the Buffer wrapped; normalise to a Uint8Array body.
    const buf: Buffer = Buffer.isBuffer(doc.data)
      ? doc.data
      : Buffer.from((doc.data as { buffer?: ArrayBuffer }).buffer ?? doc.data);

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": doc.contentType || "application/octet-stream",
        "Content-Length": String(buf.length),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("[media]", err);
    return new NextResponse("Server error", { status: 500 });
  }
}
