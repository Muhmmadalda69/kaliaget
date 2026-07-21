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
  Loader2,
  CreditCard,
  XCircle,
} from "lucide-react";
import Swal from "sweetalert2";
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
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const savedToken = initialToken || window.localStorage.getItem(`kaliaget_event_order_token_${orderNumber}`) || "";
    setToken(savedToken);
    if (!savedToken) { setLoading(false); return; }

    let active = true;
    let timer: NodeJS.Timeout;

    const checkStatus = async () => {
      try {
        const response = await fetch(`/api/events/orders/${encodeURIComponent(orderNumber)}`, {
          headers: { "x-order-token": savedToken },
          cache: "no-store",
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error);
        if (active) {
          setOrder(payload.order);
          // Stop polling if the status is resolved
          if (
            payload.order.paymentStatus === "paid" ||
            ["approved", "payment_expired", "payment_failed"].includes(payload.order.status)
          ) {
            return;
          }
          // Poll every 5 seconds
          timer = setTimeout(checkStatus, 5000);
        }
      } catch (error) {
        if (active) {
          setOrder(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void checkStatus();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [initialToken, orderNumber]);

  async function startPayment() {
    if (!order || !token) return;
    setProcessing(true);
    try {
      const response = await fetch(`/api/events/orders/${encodeURIComponent(order.orderNumber)}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-order-token": token },
        body: "{}",
      });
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
        onSuccess: () => {
          void fetch(`/api/events/orders/${encodeURIComponent(orderNumber)}`, {
            headers: { "x-order-token": token },
            cache: "no-store",
          })
            .then(async (res) => {
              const data = await res.json();
              if (res.ok) setOrder(data.order);
            })
            .finally(() => setProcessing(false));
        },
        onPending: () => {
          setProcessing(false);
        },
        onError: () => {
          void Swal.fire({
            icon: "error",
            title: "Pembayaran gagal",
            text: "Midtrans tidak dapat menyelesaikan pembayaran.",
            confirmButtonColor: "#15803D",
          });
          setProcessing(false);
        },
        onClose: () => setProcessing(false),
      });
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "Pembayaran tidak dapat dibuka",
        text: error instanceof Error ? error.message : "Silakan coba kembali.",
        confirmButtonColor: "#15803D",
      });
      setProcessing(false);
    }
  }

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
  const isExpired = order.paymentStatus === "expired" || order.status === "payment_expired";
  const isFailed = order.paymentStatus === "failed" || order.status === "payment_failed";

  let statusHeader = "Selesaikan pembayaran";
  let statusDesc = "Segera lakukan pembayaran via Midtrans untuk mengamankan tiket Anda sebelum batas waktu berakhir.";

  if (approved) {
    statusHeader = "Tiket siap digunakan";
    statusDesc = "Tunjukkan QR masing-masing peserta saat check-in.";
  } else if (order.paymentStatus === "paid") {
    statusHeader = "Pembayaran sudah diterima";
    statusDesc = "Invoice dikirim setelah pembayaran. Tiket dan QR baru diterbitkan setelah admin menyetujui peserta.";
  } else if (order.paymentStatus === "not_required") {
    statusHeader = "Registrasi menunggu persetujuan";
    statusDesc = "Registrasi menunggu persetujuan admin sebelum tiket diterbitkan.";
  } else if (isExpired) {
    statusHeader = "Batas waktu pembayaran habis";
    statusDesc = "Pesanan Anda telah dibatalkan secara otomatis karena pembayaran tidak diselesaikan tepat waktu. Silakan lakukan registrasi ulang.";
  } else if (isFailed) {
    statusHeader = "Pembayaran gagal / dibatalkan";
    statusDesc = "Transaksi pembayaran dibatalkan atau gagal. Silakan lakukan registrasi ulang jika kuota masih tersedia.";
  }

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
              {approved ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              ) : isExpired || isFailed ? (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
              ) : (
                <Clock3 className="mt-0.5 h-6 w-6 shrink-0 text-accent" />
              )}
              <div>
                <h2 className="font-semibold text-primary-dark">{statusHeader}</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink/55">{statusDesc}</p>
              </div>
            </div>
            {order.invoiceNumber && (
              <a href={`/api/events/orders/${encodeURIComponent(order.orderNumber)}/invoice?token=${encodeURIComponent(token)}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white px-4 py-2.5 text-xs font-bold text-primary-dark"><Download className="h-4 w-4" /> Unduh invoice · {order.invoiceNumber}</a>
            )}

            {order.pricingMode === "paid" && order.paymentStatus === "pending" && !["payment_expired", "payment_failed"].includes(order.status) && (
              <div className="mt-6 rounded-2xl border border-violet-100 bg-violet-50 p-4 text-left">
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
                  <div>
                    <strong className="text-sm text-violet-800">Selesaikan Pembayaran via Midtrans</strong>
                    <p className="mt-1 text-xs text-violet-700/70">
                      Selesaikan transaksi Anda untuk mengamankan tiket. Status akan terupdate secara otomatis.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startPayment}
                  disabled={processing}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-violet-600 px-5 py-3 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-50 transition-colors duration-200"
                >
                  {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  Bayar sekarang
                </button>
              </div>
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
