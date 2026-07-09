import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { ContactMessageModel } from "@/lib/models/ContactMessage";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(200),
  message: z.string().min(1).max(2000),
});

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";
  // JSON = enhanced fetch submit; anything else = native form post (progressive
  // enhancement fallback when JS hasn't hydrated yet).
  const isJson = contentType.includes("application/json");

  let body: unknown;
  try {
    if (isJson) {
      body = await req.json();
    } else {
      body = Object.fromEntries(await req.formData());
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    if (isJson) {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    return NextResponse.redirect(new URL("/?contact=error#contact", req.url), 303);
  }

  try {
    await connectDB();
    await ContactMessageModel.create(parsed.data);
    if (isJson) return NextResponse.json({ ok: true });
    return NextResponse.redirect(new URL("/?contact=sent#contact", req.url), 303);
  } catch (err) {
    console.error("[contact]", err);
    if (isJson) {
      return NextResponse.json(
        { error: "Gagal mengirim pesan." },
        { status: 500 }
      );
    }
    return NextResponse.redirect(new URL("/?contact=error#contact", req.url), 303);
  }
}
