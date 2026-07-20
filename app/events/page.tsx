import type { Metadata } from "next";
import { CalendarHeart, Sparkles } from "lucide-react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import { EventCard } from "@/components/events/EventCard";
import { getContent } from "@/lib/content";
import { getPublishedEvents } from "@/lib/event-core";
import type { KaliagetEvent } from "@/lib/events";

export const metadata: Metadata = {
  title: "Event Kaliaget",
  description: "Festival, kelas, pasar tani, dan ruang perjumpaan di Kaliaget Organik Farm.",
};

export default async function EventsPage() {
  const content = await getContent();
  const events = (await getPublishedEvents()) as KaliagetEvent[];
  return (
    <>
      <Navbar content={content} />
      <main className="min-h-screen bg-cream/55 pb-20 pt-32">
        <section className="container-page">
          <div className="relative overflow-hidden rounded-[34px] bg-primary-dark px-6 py-14 text-white sm:px-10 lg:px-14">
            <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/25 blur-3xl" />
            <span className="relative inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent-light"><CalendarHeart className="h-4 w-4" /> Agenda Kaliaget</span>
            <h1 className="relative mt-4 max-w-3xl text-balance font-heading text-4xl font-semibold sm:text-5xl">Temukan ruang baru untuk belajar, merayakan, dan bertumbuh</h1>
            <p className="relative mt-5 max-w-2xl leading-relaxed text-white/70">Daftar tanpa akun, pilih tiket sesuai kebutuhan, dan dapatkan QR personal setelah persetujuan admin.</p>
            <div className="relative mt-8 flex flex-wrap gap-3 text-xs font-semibold text-white/75"><span className="rounded-full bg-white/10 px-4 py-2">{events.length} event tersedia</span><span className="rounded-full bg-white/10 px-4 py-2">Gratis & berbayar</span><span className="rounded-full bg-white/10 px-4 py-2">Tiket QR via email</span></div>
          </div>

          <div className="mt-12 flex items-end justify-between gap-4"><div><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent"><Sparkles className="h-4 w-4" /> Pilih agenda</span><h2 className="mt-2 text-3xl font-semibold text-primary-dark">Event mendatang</h2></div></div>
          <div className="mt-7 grid gap-6 md:grid-cols-2 xl:grid-cols-3">{events.length ? events.map((event) => <EventCard key={event.id} event={event} />) : <div className="md:col-span-2 xl:col-span-3 rounded-[28px] border border-dashed border-primary/20 bg-white p-10 text-center text-ink/50">Belum ada event yang dipublikasikan.</div>}</div>
        </section>
      </main>
      <Footer content={content} />
    </>
  );
}
