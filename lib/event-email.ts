import { connectDB } from "@/lib/mongodb";
import { generateInvoicePdf, generateTicketsPdf } from "@/lib/event-documents";
import { EventEmailJobModel } from "@/lib/models/EventEmailJob";
import { EventInvoiceModel } from "@/lib/models/EventInvoice";
import { EventOrderModel } from "@/lib/models/EventOrder";
import { EventSettingModel } from "@/lib/models/EventSetting";
import { createOrderViewToken } from "@/lib/event-core";

export type EventEmailType =
  | "free_registration_pending"
  | "payment_pending"
  | "payment_invoice"
  | "tickets_approved"
  | "registration_rejected"
  | "paid_rejected_refund";

function base64Url(value: Buffer | string) {
  return Buffer.from(value).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function wrapBase64(value: Buffer) {
  return value.toString("base64").match(/.{1,76}/g)?.join("\r\n") || "";
}

async function getGmailAccessToken() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("OAuth Gmail belum dikonfigurasi.");
  }
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.access_token) throw new Error("Gagal mengautentikasi akun Gmail.");
  return String(json.access_token);
}

async function sendGmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
  attachments?: { filename: string; contentType: string; data: Buffer }[];
}) {
  const fromAddress = process.env.EVENT_EMAIL_FROM_ADDRESS || "info.ruangcode@gmail.com";
  const setting = await EventSettingModel.findOne({ key: "main" }).lean<any>().exec();
  const fromName = String(setting?.emailFromName || process.env.EVENT_EMAIL_FROM_NAME || "Kaliaget Event");
  const replyTo = String(setting?.emailReplyTo || process.env.EVENT_EMAIL_REPLY_TO || fromAddress);
  const boundary = `kaliaget-${Date.now().toString(36)}`;
  const alternative = `${boundary}-alt`;
  const headers = [
    `From: ${fromName} <${fromAddress}>`,
    `To: ${input.to}`,
    `Reply-To: ${replyTo}`,
    `Subject: =?UTF-8?B?${Buffer.from(input.subject).toString("base64")}?=`,
    "MIME-Version: 1.0",
    `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@kaliaget.local>`,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
  ];
  const parts = [
    headers.join("\r\n"),
    "",
    `--${boundary}`,
    `Content-Type: multipart/alternative; boundary="${alternative}"`,
    "",
    `--${alternative}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(Buffer.from(input.text)),
    `--${alternative}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(Buffer.from(input.html)),
    `--${alternative}--`,
  ];
  for (const attachment of input.attachments || []) {
    parts.push(
      `--${boundary}`,
      `Content-Type: ${attachment.contentType}; name="${attachment.filename}"`,
      "Content-Transfer-Encoding: base64",
      `Content-Disposition: attachment; filename="${attachment.filename}"`,
      "",
      wrapBase64(attachment.data)
    );
  }
  parts.push(`--${boundary}--`, "");
  const accessToken = await getGmailAccessToken();
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: base64Url(parts.join("\r\n")) }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.id) {
    console.error("Gmail API Error:", json);
    throw new Error("Gmail gagal mengirim email transaksi: " + (json.error?.message || "Unknown error"));
  }
  return String(json.id);
}

function emailContent(type: EventEmailType, order: Record<string, any>) {
  const appUrl = process.env.EVENT_APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const statusUrl = `${appUrl}/events/order/${encodeURIComponent(order.orderNumber)}?token=${encodeURIComponent(createOrderViewToken(order.orderNumber))}`;
  const common = `Pesanan ${order.orderNumber} untuk ${order.eventTitle}.`;
  const contents: Record<EventEmailType, { subject: string; lead: string; note: string }> = {
    free_registration_pending: { subject: `Registrasi diterima - ${order.eventTitle}`, lead: "Registrasi Anda sudah kami terima dan menunggu persetujuan admin.", note: "Tiket akan dikirim melalui email setelah disetujui." },
    payment_pending: { subject: `Menunggu pembayaran - ${order.orderNumber}`, lead: "Registrasi Anda berhasil dibuat. Segera selesaikan pembayaran untuk mengamankan tiket Anda.", note: "Klik tombol di bawah ini untuk melihat detail status pembayaran dan menyelesaikan transaksi Anda sebelum batas waktu berakhir." },
    payment_invoice: { subject: `Pembayaran diterima - ${order.orderNumber}`, lead: "Pembayaran Anda sudah terverifikasi. Invoice terlampir.", note: "Registrasi masih menunggu persetujuan admin. Tiket dikirim setelah disetujui." },
    tickets_approved: { subject: `Tiket event Anda - ${order.eventTitle}`, lead: "Registrasi Anda telah disetujui. Tiket QR setiap peserta terlampir.", note: "Simpan tiket dan tunjukkan QR kepada petugas saat datang." },
    registration_rejected: { subject: `Pembaruan registrasi - ${order.eventTitle}`, lead: "Registrasi Anda belum dapat kami setujui.", note: order.rejectionReason || "Silakan balas email ini bila memerlukan informasi lebih lanjut." },
    paid_rejected_refund: { subject: `Registrasi ditolak dan perlu refund - ${order.orderNumber}`, lead: "Registrasi berbayar Anda ditolak oleh admin.", note: "Pengembalian dana diproses manual di luar sistem. Tim kami akan menghubungi Anda." },
  };
  const value = contents[type];
  const buttonText = type === "payment_pending" ? "Selesaikan Pembayaran" : "Lihat status pesanan";
  return {
    subject: value.subject,
    text: `${value.lead}\n\n${common}\n${value.note}\n\nLihat status: ${statusUrl}\n\nKaliaget`,
    html: `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#173023"><h2 style="color:#156b3b">Kaliaget Event</h2><p>${value.lead}</p><p><strong>${order.eventTitle}</strong><br>Nomor transaksi: ${order.orderNumber}</p><p>${value.note}</p><p><a href="${statusUrl}" style="display:inline-block;background:#156b3b;color:white;padding:11px 18px;border-radius:999px;text-decoration:none">${buttonText}</a></p><p style="font-size:12px;color:#68776d">Email transaksi ini dikirim karena alamat ini digunakan untuk registrasi event Kaliaget.</p></div>`,
  };
}

export async function getOrCreateInvoice(order: Record<string, any>) {
  const existing = await EventInvoiceModel.findOne({ order: order._id }).lean<any>().exec();
  if (existing) return Buffer.from(existing.data.buffer || existing.data);
  const data = await generateInvoicePdf(order);
  try {
    await EventInvoiceModel.create({ order: order._id, invoiceNumber: order.invoiceNumber, data, issuedAt: new Date() });
  } catch (error: any) {
    if (error?.code !== 11000) throw error;
  }
  return data;
}

export async function enqueueEventEmail(orderId: string, type: EventEmailType, force = false) {
  await connectDB();
  const order = await EventOrderModel.findById(orderId).lean<any>().exec();
  if (!order) throw new Error("Pesanan event tidak ditemukan.");
  const suffix = force ? `:${Date.now()}` : "";
  return EventEmailJobModel.findOneAndUpdate(
    { idempotencyKey: `${order._id}:${type}${suffix}` },
    { $setOnInsert: { order: order._id, event: order.event, type, recipient: order.email, idempotencyKey: `${order._id}:${type}${suffix}` } },
    { new: true, upsert: true }
  ).exec();
}

export async function processEventEmailJob(jobId: string) {
  await connectDB();
  const job = await EventEmailJobModel.findOneAndUpdate(
    { _id: jobId, status: { $in: ["queued", "failed"] } },
    { $set: { status: "processing" }, $inc: { attempts: 1 } },
    { new: true }
  ).exec();
  if (!job) return null;
  try {
    const order = await EventOrderModel.findById(job.order).lean<any>().exec();
    if (!order) throw new Error("Pesanan email tidak ditemukan.");
    const content = emailContent(job.type as EventEmailType, order as any);
    const attachments: { filename: string; contentType: string; data: Buffer }[] = [];
    if (job.type === "payment_invoice") {
      attachments.push({ filename: `${order.invoiceNumber}.pdf`, contentType: "application/pdf", data: await getOrCreateInvoice(order as any) });
    }
    if (job.type === "tickets_approved") {
      attachments.push({ filename: `Tiket-${order.orderNumber}.pdf`, contentType: "application/pdf", data: await generateTicketsPdf(order as any) });
    }
    const providerMessageId = await sendGmail({ to: job.recipient, ...content, attachments });
    job.status = "sent";
    job.providerMessageId = providerMessageId;
    job.sentAt = new Date();
    job.lastError = "";
    await job.save();
    return job;
  } catch (error) {
    job.status = "failed";
    job.lastError = error instanceof Error ? error.message.slice(0, 1000) : "Kesalahan email tidak diketahui.";
    job.nextAttemptAt = new Date(Date.now() + Math.min(60, 2 ** job.attempts) * 60_000);
    await job.save();
    throw error;
  }
}

export async function enqueueAndProcessEventEmail(orderId: string, type: EventEmailType, force = false) {
  const job = await enqueueEventEmail(orderId, type, force);
  if (job.status === "sent") return job;
  try {
    return await processEventEmailJob(String(job._id));
  } catch (error) {
    console.error(`[event email ${type}]`, error);
    return job;
  }
}
