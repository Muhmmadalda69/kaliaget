import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { MediaModel } from "@/lib/models/Media";

export const runtime = "nodejs";

// Protected by middleware (valid admin session required).

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/avif",
]);

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Form tidak valid." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 400 });
  }

  if (!ALLOWED.has(file.type)) {
    return NextResponse.json(
      { error: "Format tidak didukung. Gunakan JPG, PNG, WebP, GIF, SVG, atau AVIF." },
      { status: 415 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Ukuran berkas melebihi 5 MB." },
      { status: 413 }
    );
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    await connectDB();
    const doc = await MediaModel.create({
      contentType: file.type,
      size: bytes.length,
      data: bytes,
    });

    // Served publicly (no auth) via the media route.
    const url = `/api/media/${doc._id}`;
    return NextResponse.json({ ok: true, url });
  } catch (err) {
    console.error("[upload]", err);
    return NextResponse.json(
      { error: "Gagal mengunggah berkas." },
      { status: 500 }
    );
  }
}
