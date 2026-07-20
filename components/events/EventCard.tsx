import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import {
  eventStartingPrice,
  formatEventDate,
  formatRupiah,
  remainingTicket,
  type KaliagetEvent,
} from "@/lib/events";

export function EventCard({ event, compact = false }: { event: KaliagetEvent; compact?: boolean }) {
  const remaining = event.ticketTypes.reduce(
    (total, ticket) => total + remainingTicket(ticket),
    0
  );

  return (
    <article className="group overflow-hidden rounded-[28px] border border-primary/10 bg-white shadow-glass transition-all duration-300 hover:-translate-y-1 hover:shadow-natural">
      <a href={`/events/${event.slug}`} className="block overflow-hidden">
        <div className={`relative overflow-hidden ${compact ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
          <img
            src={event.banner}
            alt={event.bannerAlt}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/80 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-primary-dark shadow-sm">
              {event.pricingMode === "free" ? "Gratis" : `Mulai ${formatRupiah(eventStartingPrice(event))}`}
            </span>
            {event.featured && (
              <span className="rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                Pilihan Kaliaget
              </span>
            )}
          </div>
          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <Users className="h-4 w-4" /> {remaining} kursi tersedia
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary transition-transform group-hover:rotate-12">
              <ArrowUpRight className="h-5 w-5" />
            </span>
          </div>
        </div>
      </a>
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
          <Ticket className="h-4 w-4" /> Event Kaliaget
        </div>
        <h3 className="mt-3 text-balance font-heading text-xl font-semibold text-primary-dark sm:text-2xl">
          <a href={`/events/${event.slug}`} className="hover:text-primary">
            {event.title}
          </a>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink/60">
          {event.summary}
        </p>
        <div className="mt-5 grid gap-2 border-t border-primary/10 pt-4 text-xs font-medium text-ink/65">
          <span className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            {formatEventDate(event.startAt, event.endAt)}
          </span>
          <span className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-primary" /> {event.location}
          </span>
        </div>
      </div>
    </article>
  );
}
