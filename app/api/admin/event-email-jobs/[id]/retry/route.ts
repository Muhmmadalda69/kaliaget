import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { processEventEmailJob } from "@/lib/event-email";
import { EventEmailJobModel } from "@/lib/models/EventEmailJob";

export const runtime = "nodejs";

export async function POST(_req: Request, context: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await context.params;
  const job = await EventEmailJobModel.findByIdAndUpdate(id, { $set: { status: "queued", nextAttemptAt: new Date() } }, { new: true }).exec();
  if (!job) return NextResponse.json({ error: "Job email tidak ditemukan." }, { status: 404 });
  try {
    const result = await processEventEmailJob(id);
    return NextResponse.json({ ok: true, status: result?.status || "queued" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Gagal mengirim ulang email." }, { status: 502 });
  }
}
