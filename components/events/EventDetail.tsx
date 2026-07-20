import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import type { KaliagetEvent } from "@/lib/events";
import { formatEventDate, formatRupiah, eventStartingPrice } from "@/lib/events";
import { EventCheckout } from "@/components/events/EventCheckout";

export function EventDetail({ event }: { event: KaliagetEvent }) {
  return (
    <main className="bg-cream/50 pb-20 pt-28 sm:pt-32">
      <section className="container-page">
        <div className="relative min-h-[420px] overflow-hidden rounded-[34px] bg-primary-dark shadow-natural sm:min-h-[520px]">
          <img src={event.banner} alt={event.bannerAlt} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-dark via-primary-dark/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-10 lg:p-12">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-accent px-4 py-2 text-xs font-bold uppercase tracking-wide">
                {event.pricingMode === "free" ? "Event Gratis" : `Mulai ${formatRupiah(eventStartingPrice(event))}`}
              </span>
              <span className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold backdrop-blur">
                Registrasi dibuka
              </span>
            </div>
            <h1 className="mt-5 max-w-4xl text-balance font-heading text-4xl font-semibold sm:text-5xl lg:text-6xl">
              {event.title}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">{event.summary}</p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px] lg:items-start">
          <div className="space-y-6">
            <section className="rounded-[28px] border border-primary/10 bg-white p-6 shadow-glass sm:p-8">
              <div className="grid gap-4 sm:grid-cols-3">
                <Info icon={CalendarDays} label="Tanggal & waktu" value={formatEventDate(event.startAt, event.endAt)} />
                <Info icon={MapPin} label="Lokasi" value={`${event.location} · ${event.address}`} />
                <Info icon={Ticket} label="Tiket" value={event.pricingMode === "free" ? "Gratis · Perlu persetujuan" : "Midtrans Sandbox · Perlu persetujuan"} />
              </div>
            </section>

            <section className="rounded-[28px] border border-primary/10 bg-white p-6 shadow-glass sm:p-8">
              <p className="text-xs font-bold uppercase tracking-wider text-accent">Tentang event</p>
              <h2 className="mt-2 font-heading text-3xl font-semibold text-primary-dark">Ruang untuk berjumpa dan bertumbuh</h2>
              <p className="mt-5 leading-8 text-ink/65">{event.description}</p>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {event.highlights.map((highlight) => (
                  <div key={highlight} className="flex items-start gap-3 rounded-2xl bg-cream/70 p-4 text-sm font-medium text-ink/70">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> {highlight}
                  </div>
                ))}
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[24px] border border-primary/10 bg-primary-dark p-6 text-white">
                <Clock3 className="h-6 w-6 text-accent-light" />
                <h3 className="mt-4 text-xl font-semibold">Batas registrasi</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">Daftar sebelum {new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(event.registrationEnd))} WIB atau sebelum kuota penuh.</p>
              </div>
              <div className="rounded-[24px] border border-primary/10 bg-white p-6 shadow-glass">
                <ShieldCheck className="h-6 w-6 text-primary" />
                <h3 className="mt-4 text-xl font-semibold text-primary-dark">Tiket setelah approval</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/60">Setiap peserta mendapat satu tiket dan QR melalui email setelah disetujui admin.</p>
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-28">
            <EventCheckout event={event} />
          </aside>
        </div>
      </section>
    </main>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof CalendarDays; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
      <div><p className="text-[11px] font-bold uppercase tracking-wide text-ink/35">{label}</p><p className="mt-1 text-sm font-semibold leading-relaxed text-primary-dark">{value}</p></div>
    </div>
  );
}
