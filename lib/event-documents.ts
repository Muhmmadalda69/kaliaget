import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { createQrPayload } from "@/lib/event-core";

type OrderLike = Record<string, any>;

const green = rgb(0.08, 0.42, 0.23);
const dark = rgb(0.09, 0.18, 0.13);
const muted = rgb(0.39, 0.45, 0.41);
const line = rgb(0.86, 0.9, 0.87);

function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function eventDate(value: Date | string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function safeText(value: unknown, fallback = "-") {
  return String(value || fallback).replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "");
}

function drawHeader(page: any, font: any, bold: any, title: string, subtitle: string) {
  page.drawRectangle({ x: 0, y: 760, width: 595, height: 82, color: green });
  page.drawText("KALIAGET", { x: 44, y: 803, size: 18, font: bold, color: rgb(1, 1, 1) });
  page.drawText(title, { x: 44, y: 779, size: 11, font, color: rgb(0.88, 0.95, 0.9) });
  page.drawText(subtitle, { x: 420, y: 794, size: 9, font, color: rgb(1, 1, 1) });
}

export async function generateInvoicePdf(order: OrderLike) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  drawHeader(page, font, bold, "Invoice registrasi event", safeText(order.invoiceNumber));

  page.drawText("DITAGIHKAN KEPADA", { x: 44, y: 724, size: 9, font: bold, color: green });
  page.drawText(safeText(order.buyerName), { x: 44, y: 703, size: 13, font: bold, color: dark });
  page.drawText(safeText(order.email), { x: 44, y: 685, size: 9, font, color: muted });
  page.drawText(safeText(order.whatsapp), { x: 44, y: 670, size: 9, font, color: muted });

  page.drawText("DETAIL EVENT", { x: 330, y: 724, size: 9, font: bold, color: green });
  page.drawText(safeText(order.eventTitle), { x: 330, y: 703, size: 11, font: bold, color: dark });
  page.drawText(safeText(eventDate(order.eventStartAt)), { x: 330, y: 685, size: 8, font, color: muted });
  page.drawText(safeText(order.eventLocation), { x: 330, y: 670, size: 8, font, color: muted });

  page.drawLine({ start: { x: 44, y: 635 }, end: { x: 551, y: 635 }, thickness: 1, color: line });
  page.drawText("PESERTA / TIKET", { x: 44, y: 612, size: 9, font: bold, color: muted });
  page.drawText("HARGA", { x: 470, y: 612, size: 9, font: bold, color: muted });

  let y = 582;
  for (const participant of order.participants || []) {
    page.drawText(safeText(participant.name), { x: 44, y, size: 10, font: bold, color: dark });
    page.drawText(safeText(participant.ticketTypeName), { x: 44, y: y - 15, size: 8, font, color: muted });
    page.drawText(safeText(rupiah(Number(participant.price || 0))), { x: 455, y, size: 9, font, color: dark });
    y -= 48;
    if (y < 180) break;
  }

  page.drawLine({ start: { x: 330, y: 160 }, end: { x: 551, y: 160 }, thickness: 1, color: line });
  page.drawText("TOTAL", { x: 330, y: 132, size: 11, font: bold, color: dark });
  page.drawText(safeText(rupiah(Number(order.total || 0))), { x: 455, y: 132, size: 12, font: bold, color: green });
  page.drawText("LUNAS", { x: 44, y: 128, size: 13, font: bold, color: green });
  page.drawText(`Nomor transaksi: ${safeText(order.orderNumber)}`, { x: 44, y: 108, size: 8, font, color: muted });
  page.drawText("Dokumen ini diterbitkan otomatis setelah pembayaran terverifikasi.", { x: 44, y: 55, size: 8, font, color: muted });
  return Buffer.from(await pdf.save());
}

export async function generateTicketsPdf(order: OrderLike) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  for (const participant of order.participants || []) {
    if (!participant.ticketCode) continue;
    const page = pdf.addPage([595, 842]);
    drawHeader(page, font, bold, "Tiket masuk event", safeText(order.orderNumber));
    page.drawText(safeText(order.eventTitle), { x: 44, y: 710, size: 22, font: bold, color: dark });
    page.drawText(safeText(eventDate(order.eventStartAt)), { x: 44, y: 680, size: 10, font, color: muted });
    page.drawText(safeText(order.eventLocation), { x: 44, y: 660, size: 10, font, color: muted });

    const qrDataUrl = await QRCode.toDataURL(createQrPayload(participant.ticketCode), {
      width: 420,
      margin: 1,
      errorCorrectionLevel: "M",
    });
    const qr = await pdf.embedPng(Buffer.from(qrDataUrl.split(",")[1], "base64"));
    page.drawImage(qr, { x: 167, y: 350, width: 260, height: 260 });
    page.drawText("Tunjukkan QR ini kepada petugas", { x: 190, y: 327, size: 9, font, color: muted });

    page.drawRectangle({ x: 44, y: 180, width: 507, height: 105, color: rgb(0.95, 0.97, 0.95) });
    page.drawText("PESERTA", { x: 64, y: 255, size: 8, font: bold, color: green });
    page.drawText(safeText(participant.name), { x: 64, y: 230, size: 16, font: bold, color: dark });
    page.drawText(safeText(participant.ticketTypeName), { x: 64, y: 207, size: 10, font, color: muted });
    page.drawText("KODE TIKET", { x: 370, y: 255, size: 8, font: bold, color: green });
    page.drawText(safeText(participant.ticketCode), { x: 370, y: 230, size: 10, font: bold, color: dark });
    page.drawText("Satu tiket berlaku untuk satu peserta dan hanya dapat check-in satu kali.", { x: 44, y: 75, size: 8, font, color: muted });
  }

  if (!pdf.getPageCount()) throw new Error("Tiket belum diterbitkan.");
  return Buffer.from(await pdf.save());
}
