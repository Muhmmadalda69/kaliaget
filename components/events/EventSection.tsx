import { ArrowRight, CalendarHeart } from "lucide-react";
import { getPublishedEvents } from "@/lib/event-core";
import type { KaliagetEvent } from "@/lib/events";
import { EventCard } from "@/components/events/EventCard";

export async function EventSection() {
  const catalog = (await getPublishedEvents()) as KaliagetEvent[];
  const events = catalog.filter((event) => event.featured).slice(0, 2);

  return (
    <section id="events" className="relative overflow-hidden bg-white/60 py-20 sm:py-24">
      <div className="pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-accent/10 blur-3xl" />
      <div className="container-page relative">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-accent">
              <CalendarHeart className="h-4 w-4" /> Agenda Kaliaget
            </span>
            <h2 className="mt-3 text-balance font-heading text-3xl font-semibold text-primary-dark sm:text-4xl">
              Datang, belajar, dan tumbuh bersama
            </h2>
            <p className="mt-4 text-ink/65">
              Temukan festival, kelas, pasar tani, dan ruang perjumpaan yang kami siapkan untuk komunitas.
            </p>
          </div>
          <a
            href="/events"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-white px-5 py-3 text-sm font-semibold text-primary-dark transition-all hover:-translate-y-0.5 hover:bg-primary hover:text-white"
          >
            Lihat semua event <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {events.length > 0 && <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} compact />
          ))}
        </div>}
      </div>
    </section>
  );
}
