import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { serializeDoc } from "@/lib/booking";
import { ContactMessageModel } from "@/lib/models/ContactMessage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = z.object({ read: z.boolean() });

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Pesan tidak valid." }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Status pesan tidak valid." }, { status: 400 });
  }

  try {
    await connectDB();
    const message = await ContactMessageModel.findByIdAndUpdate(
      id,
      {
        read: parsed.data.read,
        readAt: parsed.data.read ? new Date() : null,
      },
      { new: true }
    )
      .lean<{ _id: unknown; [key: string]: unknown }>()
      .exec();

    if (!message) {
      return NextResponse.json({ error: "Pesan tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, message: serializeDoc(message) });
  } catch (err) {
    console.error("[admin messages PATCH]", err);
    return NextResponse.json(
      { error: "Gagal mengubah status pesan." },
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
    return NextResponse.json({ error: "Pesan tidak valid." }, { status: 400 });
  }

  try {
    await connectDB();
    const message = await ContactMessageModel.findByIdAndDelete(id).exec();
    if (!message) {
      return NextResponse.json({ error: "Pesan tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin messages DELETE]", err);
    return NextResponse.json({ error: "Gagal menghapus pesan." }, { status: 500 });
  }
}
