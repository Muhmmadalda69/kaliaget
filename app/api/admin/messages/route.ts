import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { serializeDoc } from "@/lib/booking";
import { ContactMessageModel } from "@/lib/models/ContactMessage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    const messages = await ContactMessageModel.find({})
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    const serialized = messages.map((message) => ({
      ...serializeDoc(message),
      read: message.read === true,
    }));

    return NextResponse.json({
      messages: serialized,
      unreadCount: serialized.filter((message) => !message.read).length,
    });
  } catch (err) {
    console.error("[admin messages GET]", err);
    return NextResponse.json(
      { error: "Gagal memuat pesan masuk." },
      { status: 500 }
    );
  }
}
