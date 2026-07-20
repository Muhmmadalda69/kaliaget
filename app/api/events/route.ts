import { NextResponse } from "next/server";
import { getPublishedEvents } from "@/lib/event-core";
import { EventSettingModel } from "@/lib/models/EventSetting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const events = await getPublishedEvents();
    const settings = await EventSettingModel.findOne({ key: "main" }).lean<any>().exec();
    return NextResponse.json({
      events,
      settings: {
        popupEnabled: Boolean(settings?.popupEnabled),
        popupEventId: settings?.popupEventId ? String(settings.popupEventId) : "",
      },
    });
  } catch (error) {
    console.error("[events GET]", error);
    return NextResponse.json({ error: "Gagal memuat event." }, { status: 500 });
  }
}
