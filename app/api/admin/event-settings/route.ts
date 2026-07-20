import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { getAdminActor, writeAudit } from "@/lib/event-core";
import { EventModel } from "@/lib/models/Event";
import { EventSettingModel } from "@/lib/models/EventSetting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const schema = z.object({ popupEnabled: z.boolean(), popupEventId: z.string().nullable().default(null), emailFromName: z.string().trim().min(1).max(120), emailReplyTo: z.string().trim().email().max(200).or(z.literal("")) });

function json(setting: any) {
  return { popupEnabled: Boolean(setting?.popupEnabled), popupEventId: setting?.popupEventId ? String(setting.popupEventId) : "", emailFromName: setting?.emailFromName || "Kaliaget Event", emailFromAddress: process.env.EVENT_EMAIL_FROM_ADDRESS || "info.ruangcode@gmail.com", emailReplyTo: setting?.emailReplyTo || "", emailEnvironment: process.env.NODE_ENV === "production" ? "Production" : "Sandbox" };
}

export async function GET() {
  await connectDB();
  return NextResponse.json({ settings: json(await EventSettingModel.findOne({ key: "main" }).lean<any>().exec()) });
}

export async function PUT(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Pengaturan event tidak valid.", issues: parsed.error.issues }, { status: 400 });
  await connectDB();
  let popupEventId: mongoose.Types.ObjectId | null = null;
  if (parsed.data.popupEnabled) {
    if (!parsed.data.popupEventId || !mongoose.Types.ObjectId.isValid(parsed.data.popupEventId)) return NextResponse.json({ error: "Pilih event popup yang valid." }, { status: 400 });
    const event = await EventModel.findOne({ _id: parsed.data.popupEventId, lifecycle: "published" }).lean<any>().exec();
    if (!event) return NextResponse.json({ error: "Event tidak memenuhi syarat untuk popup." }, { status: 409 });
    popupEventId = new mongoose.Types.ObjectId(parsed.data.popupEventId);
  }
  const setting = await EventSettingModel.findOneAndUpdate({ key: "main" }, { $set: { ...parsed.data, popupEventId } }, { upsert: true, new: true }).lean<any>().exec();
  await writeAudit({ actor: await getAdminActor(req), action: "event_settings.updated", entityType: "EventSetting", entityId: String(setting?._id || "main"), metadata: { popupEnabled: parsed.data.popupEnabled } });
  return NextResponse.json({ settings: json(setting) });
}
