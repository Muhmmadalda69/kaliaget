import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { EventEmailJobModel } from "@/lib/models/EventEmailJob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await connectDB();
  const status = req.nextUrl.searchParams.get("status");
  const query = status && ["queued", "processing", "sent", "failed"].includes(status) ? { status } : {};
  const jobs = await EventEmailJobModel.find(query).sort({ createdAt: -1 }).limit(200).lean().exec();
  return NextResponse.json({ jobs: jobs.map((job) => ({ ...job, _id: String(job._id), id: String(job._id), order: String(job.order), event: String(job.event) })) });
}
