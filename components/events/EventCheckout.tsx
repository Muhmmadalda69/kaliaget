"use client";

import { useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import type { EventOrder, KaliagetEvent } from "@/lib/events";
import { formatRupiah, remainingTicket } from "@/lib/events";

type Buyer = {
  name: string;
  email: string;
  whatsapp: string;
  community: string;
};

const EMPTY_BUYER: Buyer = { name: "", email: "", whatsapp: "", community: "" };

export function EventCheckout({ event }: { event: KaliagetEvent }) {
  const [step, setStep] = useState(1);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [buyer, setBuyer] = useState(EMPTY_BUYER);
  const [participantNames, setParticipantNames] = useState<string[]>([]);
  const [agree, setAgree] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [order, setOrder] = useState<EventOrder | null>(null);
  const [accessToken, setAccessToken] = useState("");

  const selection = useMemo(
    () =>
      event.ticketTypes.flatMap((ticket) =>
        Array.from({ length: quantities[ticket.id] ?? 0 }, (_, itemIndex) => ({
          ticket,
          itemIndex,
        }))
      ),
    [event.ticketTypes, quantities]
  );
  const quantity = selection.length;
  const total = selection.reduce((sum, item) => sum + item.ticket.price, 0);

  function updateQuantity(ticketId: string, next: number, max: number) {
    setQuantities((current) => ({
      ...current,
      [ticketId]: Math.max(0, Math.min(next, max, 6)),
    }));
  }

  function continueToData() {
    if (!quantity) return;
    setParticipantNames((current) =>
      Array.from({ length: quantity }, (_, index) => current[index] ?? "")
    );
    setStep(2);
  }

  async function submitOrder() {
    if (!agree || participantNames.some((name) => !name.trim())) return;
    setProcessing(true);
    try {
      let participantIndex = 0;
      const selections = event.ticketTypes.flatMap((ticket) => {
        const count = quantities[ticket.id] || 0;
        if (!count) return [];
        const names = participantNames.slice(participantIndex, participantIndex + count);
        participantIndex += count;
        return [{ ticketTypeId: ticket.id, participantNames: names }];
      });
      const response = await fetch(`/api/events/${encodeURIComponent(event.slug)}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyer, selections, agreed: true }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Gagal membuat registrasi.");
      const createdOrder = payload.order as EventOrder;
      setAccessToken(payload.accessToken);
      window.localStorage.setItem(`kaliaget_event_order_token_${createdOrder.orderNumber}`, payload.accessToken);
      setOrder(createdOrder);
      setStep(4);
    } catch (error) {
      await Swal.fire({ icon: "error", title: "Registrasi gagal", text: error instanceof Error ? error.message : "Silakan coba kembali.", confirmButtonColor: "#15803D" });
    } finally {
      setProcessing(false);
    }
  }

  async function startPayment() {
    if (!order || !accessToken) return;
    setProcessing(true);
    try {
      const response = await fetch(`/api/events/orders/${encodeURIComponent(order.orderNumber)}/payment`, { method: "POST", headers: { "Content-Type": "application/json", "x-order-token": accessToken }, body: "{}" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Gagal membuka pembayaran.");
      await new Promise<void>((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(`script[src="${payload.snapJsUrl}"]`);
        if (existing && (window as any).snap) return resolve();
        const script = existing || document.createElement("script");
        script.src = payload.snapJsUrl;
        script.dataset.clientKey = payload.clientKey;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Gagal memuat Midtrans Snap."));
        if (!existing) document.head.appendChild(script);
      });
      (window as any).snap.pay(payload.token, {
        onSuccess: () => window.location.assign(`/events/order/${order.orderNumber}?token=${encodeURIComponent(accessToken)}`),
        onPending: () => window.location.assign(`/events/order/${order.orderNumber}?token=${encodeURIComponent(accessToken)}`),
        onError: () => void Swal.fire({ icon: "error", title: "Pembayaran gagal", text: "Midtrans tidak dapat menyelesaikan pembayaran.", confirmButtonColor: "#15803D" }),
        onClose: () => setProcessing(false),
      });
    } catch (error) {
      await Swal.fire({ icon: "error", title: "Pembayaran tidak dapat dibuka", text: error instanceof Error ? error.message : "Silakan coba kembali.", confirmButtonColor: "#15803D" });
      setProcessing(false);
    }
  }

  const steps = ["Pilih tiket", "Data peserta", "Konfirmasi"];

  return (
    <div className="overflow-hidden rounded-[28px] border border-primary/10 bg-white shadow-glass">
      <div className="border-b border-primary/10 bg-cream/70 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          {steps.map((label, index) => {
            const number = index + 1;
            const active = step === number;
            const done = step > number;
            return (
              <div key={label} className="flex min-w-0 flex-1 items-center gap-2">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${active ? "bg-primary text-white" : done ? "bg-primary/15 text-primary" : "bg-white text-ink/35"}`}>
                  {done ? <Check className="h-4 w-4" /> : number}
                </span>
                <span className={`hidden truncate text-[11px] font-bold sm:block ${active ? "text-primary-dark" : "text-ink/35"}`}>{label}</span>
                {index < steps.length - 1 && <span className="ml-auto h-px flex-1 bg-primary/10" />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {step === 1 && (
          <div>
            <div className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-primary" />
              <h2 className="font-heading text-xl font-semibold text-primary-dark">Pilih tiket</h2>
            </div>
            <p className="mt-1 text-sm text-ink/50">Maksimal 6 tiket per transaksi.</p>
            <div className="mt-5 grid gap-3">
              {event.ticketTypes.filter((ticket) => ticket.active).map((ticket) => {
                const remaining = remainingTicket(ticket);
                const count = quantities[ticket.id] ?? 0;
                return (
                  <div key={ticket.id} className="rounded-2xl border border-primary/10 bg-cream/45 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-primary-dark">{ticket.name}</h3>
                        <p className="mt-1 text-sm font-bold text-accent">{formatRupiah(ticket.price)}</p>
                        <p className="mt-1 text-xs text-ink/45">Tersisa {remaining} dari {ticket.quota}</p>
                      </div>
                      <div className="flex items-center gap-2 rounded-full border border-primary/15 bg-white p-1">
                        <button type="button" onClick={() => updateQuantity(ticket.id, count - 1, remaining)} disabled={!count} aria-label={`Kurangi ${ticket.name}`} className="flex h-8 w-8 items-center justify-center rounded-full text-primary hover:bg-primary/10 disabled:opacity-25">
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold text-primary-dark">{count}</span>
                        <button type="button" onClick={() => updateQuantity(ticket.id, count + 1, remaining)} disabled={count >= remaining || quantity >= 6} aria-label={`Tambah ${ticket.name}`} className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-dark disabled:opacity-25">
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-primary-dark p-4 text-white">
              <div><p className="text-xs text-white/60">Total sementara</p><p className="mt-1 text-lg font-bold">{formatRupiah(total)}</p></div>
              <button type="button" onClick={continueToData} disabled={!quantity} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">
                Lanjut <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={(eventForm) => { eventForm.preventDefault(); setStep(3); }}>
            <div className="flex items-center gap-2"><Users className="h-5 w-5 text-primary" /><h2 className="font-heading text-xl font-semibold text-primary-dark">Data pembeli & peserta</h2></div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Nama pembeli"><input required value={buyer.name} onChange={(e) => setBuyer({ ...buyer, name: e.target.value })} className="input-event" /></Field>
              <Field label="Email"><input required type="email" value={buyer.email} onChange={(e) => setBuyer({ ...buyer, email: e.target.value })} className="input-event" placeholder="nama@email.com" /></Field>
              <Field label="Nomor WhatsApp"><input required inputMode="tel" value={buyer.whatsapp} onChange={(e) => setBuyer({ ...buyer, whatsapp: e.target.value })} className="input-event" placeholder="08xxxxxxxxxx" /></Field>
              <Field label="Nama komunitas (opsional)"><input value={buyer.community} onChange={(e) => setBuyer({ ...buyer, community: e.target.value })} className="input-event" /></Field>
            </div>
            <div className="mt-6 border-t border-primary/10 pt-5">
              <h3 className="text-sm font-bold text-primary-dark">Nama setiap peserta</h3>
              <div className="mt-3 grid gap-3">
                {selection.map((item, index) => (
                  <label key={`${item.ticket.id}-${item.itemIndex}`} className="grid gap-2 rounded-xl bg-cream/60 p-3 sm:grid-cols-[130px_1fr] sm:items-center">
                    <span className="text-xs font-semibold text-ink/55">{item.ticket.name} · #{index + 1}</span>
                    <input required value={participantNames[index] ?? ""} onChange={(e) => setParticipantNames((current) => current.map((name, nameIndex) => nameIndex === index ? e.target.value : name))} className="input-event" placeholder="Nama lengkap peserta" />
                  </label>
                ))}
              </div>
            </div>
            <div className="mt-6 flex justify-between gap-3">
              <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-2 rounded-full border border-primary/20 px-4 py-2.5 text-sm font-semibold text-primary-dark"><ArrowLeft className="h-4 w-4" /> Kembali</button>
              <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white">Periksa pesanan <ArrowRight className="h-4 w-4" /></button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div>
            <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /><h2 className="font-heading text-xl font-semibold text-primary-dark">Konfirmasi pesanan</h2></div>
            <div className="mt-5 rounded-2xl border border-primary/10 bg-cream/50 p-4 text-sm">
              <div className="flex justify-between gap-4 border-b border-primary/10 pb-3"><span className="text-ink/50">Pembeli</span><strong className="text-right text-primary-dark">{buyer.name}<br /><span className="font-normal text-ink/50">{buyer.email}</span></strong></div>
              <div className="mt-3 grid gap-2">
                {selection.map((item, index) => <div key={`${item.ticket.id}-${index}`} className="flex justify-between gap-3"><span>{participantNames[index]} · {item.ticket.name}</span><strong>{formatRupiah(item.ticket.price)}</strong></div>)}
              </div>
              <div className="mt-4 flex justify-between border-t border-primary/10 pt-4 text-base"><strong>Total</strong><strong className="text-accent">{formatRupiah(total)}</strong></div>
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-primary/10 p-3 text-xs leading-relaxed text-ink/60">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
              Saya menyetujui ketentuan event dan penggunaan data untuk registrasi, pembayaran, penerbitan tiket, serta informasi acara.
            </label>
            <div className="mt-6 flex justify-between gap-3">
              <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-2 rounded-full border border-primary/20 px-4 py-2.5 text-sm font-semibold text-primary-dark"><ArrowLeft className="h-4 w-4" /> Kembali</button>
              <button type="button" onClick={submitOrder} disabled={!agree || processing} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{processing ? <Loader2 className="h-4 w-4 animate-spin" /> : event.pricingMode === "paid" ? <CreditCard className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}{event.pricingMode === "paid" ? "Buat pesanan" : "Kirim registrasi"}</button>
            </div>
          </div>
        )}

        {step === 4 && order && (
          <div className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary"><CheckCircle2 className="h-8 w-8" /></span>
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-accent">{order.orderNumber}</p>
            <h2 className="mt-2 font-heading text-2xl font-semibold text-primary-dark">{order.paymentStatus === "paid" ? "Pembayaran diterima" : event.pricingMode === "paid" ? "Pesanan berhasil dibuat" : "Registrasi terkirim"}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink/60">{order.paymentStatus === "paid" ? "Invoice sudah disiapkan. Tiket akan dikirim setelah admin menyetujui peserta." : event.pricingMode === "paid" ? "Kuota ditahan selama transaksi Midtrans aktif. Lanjutkan pembayaran untuk mengamankan pesanan." : "Kuota sudah ditahan. Tiket akan dikirim ke email setelah persetujuan admin."}</p>
            {event.pricingMode === "paid" && order.paymentStatus !== "paid" && (
              <div className="mt-6 rounded-2xl border border-violet-100 bg-violet-50 p-4 text-left">
                <div className="flex items-start gap-3"><Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" /><div><strong className="text-sm text-violet-800">Pembayaran aman via Midtrans</strong><p className="mt-1 text-xs text-violet-700/70">Status pembayaran diperbarui otomatis setelah dikonfirmasi Midtrans.</p></div></div>
                <button type="button" onClick={startPayment} disabled={processing} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-violet-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />} Bayar sekarang</button>
              </div>
            )}
            <a href={`/events/order/${order.orderNumber}?token=${encodeURIComponent(accessToken)}`} className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/20 px-5 py-3 text-sm font-semibold text-primary-dark hover:bg-primary/5">Lihat status pesanan <ArrowRight className="h-4 w-4" /></a>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label><span className="mb-1.5 block text-xs font-bold text-ink/55">{label}</span>{children}</label>;
}
