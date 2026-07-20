"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Download,
  Mail,
  ReceiptText,
  Ticket,
} from "lucide-react";
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_STYLES,
  formatRupiah,
  type EventOrder,
} from "@/lib/events";
import { DemoQr } from "@/components/events/DemoQr";

export function EventOrderStatus({ orderNumber, initialToken = "" }: { orderNumber: string; initialToken?: string }) {
  const [order, setOrder] = useState<EventOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(initialToken);

  useEffect(() => {
    const savedToken = initialToken || window.localStorage.getItem(`kaliaget_event_order_token_${orderNumber}`) || "";
    setToken(savedToken);
    if (!savedToken) { setLoading(false); return; }
    void fetch(`/api/events/orders/${encodeURIComponent(orderNumber)}`, { headers: { "x-order-token": savedToken }, cache: "no-store" })
      .then(async (response) => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error); setOrder(payload.order); })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [initialToken, orderNumber]);

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-cream px-5 pt-24"><Clock3 className="h-8 w-8 animate-pulse text-primary" /></main>;

  if (!order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream px-5 pt-24">
        <div className="max-w-md rounded-[28px] bg-white p-8 text-center shadow-glass">
          <Ticket className="mx-auto h-10 w-10 text-ink/30" />
          <h1 className="mt-4 text-2xl font-semibold text-primary-dark">Pesanan tidak ditemukan</h1>
          <p className="mt-2 text-sm text-ink/55">Buka tautan dari email transaksi atau gunakan browser yang dipakai saat registrasi.</p>
          <a href="/events" className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white">Kembali ke event <ArrowRight className="h-4 w-4" /></a>
        </div>
      </main>
    );
  }

  const approved = order.status === "approved";
  return (
    <main className="min-h-screen bg-cream/60 pb-20 pt-28 sm:pt-32">
      <div className="container-page max-w-4xl">
        <div className="rounded-[30px] border border-primary/10 bg-white p-6 shadow-glass sm:p-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Status pesanan</p>
              <h1 className="mt-2 font-heading text-3xl font-semibold text-primary-dark">{order.orderNumber}</h1>
              <p className="mt-2 text-sm text-ink/50">{order.eventTitle}</p>
            </div>
            <span className={`inline-flex w-fit rounded-full px-4 py-2 text-xs font-bold ring-1 ${EVENT_STATUS_STYLES[order.status]}`}>{EVENT_STATUS_LABELS[order.status]}</span>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <Summary label="Pembeli" value={order.buyerName} icon={Mail} />
            <Summary label="Jumlah peserta" value={`${order.participants.length} orang`} icon={Ticket} />
            <Summary label="Total" value={formatRupiah(order.total)} icon={ReceiptText} />
          </div>

          <div className="mt-7 rounded-2xl border border-primary/10 bg-cream/60 p-5">
            <div className="flex items-start gap-3">
              {approved ? <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" /> : <Clock3 className="mt-0.5 h-6 w-6 shrink-0 text-accent" />}
              <div><h2 className="font-semibold text-primary-dark">{approved ? "Tiket siap digunakan" : order.paymentStatus === "paid" ? "Pembayaran sudah diterima" : order.paymentStatus === "not_required" ? "Registrasi menunggu persetujuan" : "Selesaikan pembayaran"}</h2><p className="mt-1 text-sm leading-relaxed text-ink/55">{approved ? "Tunjukkan QR masing-masing peserta saat check-in." : "Invoice dikirim setelah pembayaran. Tiket dan QR baru diterbitkan setelah admin menyetujui peserta."}</p></div>
            </div>
            {order.invoiceNumber && (
              <a href={`/api/events/orders/${encodeURIComponent(order.orderNumber)}/invoice?token=${encodeURIComponent(token)}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white px-4 py-2.5 text-xs font-bold text-primary-dark"><Download className="h-4 w-4" /> Unduh invoice · {order.invoiceNumber}</a>
            )}
          </div>
        </div>

        {approved && <div className="mt-6"><a href={`/api/events/orders/${encodeURIComponent(order.orderNumber)}/tickets?token=${encodeURIComponent(token)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white"><Download className="h-4 w-4" /> Unduh semua tiket PDF</a></div>}

        {approved && (
          <section className="mt-6 grid gap-5 sm:grid-cols-2">
            {order.participants.map((participant) => (
              <article key={participant.id} className="overflow-hidden rounded-[28px] border border-primary/10 bg-white shadow-glass">
                <div className="bg-primary-dark p-5 text-white"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-light">E-ticket Kaliaget</p><h2 className="mt-2 text-xl font-semibold">{participant.name}</h2><p className="mt-1 text-xs text-white/60">{participant.ticketTypeName}</p></div>
                <div className="flex flex-col items-center p-6 text-center"><DemoQr value={participant.qrPayload ?? participant.ticketCode ?? participant.id} /><p className="mt-4 font-mono text-sm font-bold text-primary-dark">{participant.ticketCode}</p><p className="mt-2 text-xs text-ink/45">Satu QR hanya berlaku untuk satu peserta.</p></div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

function Summary({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Mail }) {
  return <div className="rounded-2xl bg-cream/60 p-4"><Icon className="h-5 w-5 text-primary" /><p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-ink/35">{label}</p><p className="mt-1 truncate text-sm font-semibold text-primary-dark">{value}</p></div>;
}
