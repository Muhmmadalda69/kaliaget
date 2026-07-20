"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, MapPin, X } from "lucide-react";
import {
  DEFAULT_EVENT_SETTINGS,
  formatEventDate,
  type KaliagetEvent,
} from "@/lib/events";

const SESSION_KEY = "kaliaget_event_popup_seen";

export function EventPopup() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const [settings, setSettings] = useState(DEFAULT_EVENT_SETTINGS);
  const [event, setEvent] = useState<KaliagetEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    void fetch("/api/events", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Gagal memuat popup")))
      .then((payload) => {
        if (cancelled) return;
        const nextSettings = { ...DEFAULT_EVENT_SETTINGS, ...payload.settings };
        const selectedEvent = (payload.events as KaliagetEvent[]).find((item) => item.id === nextSettings.popupEventId) || null;
        setSettings(nextSettings);
        setEvent(selectedEvent);
        if (!nextSettings.popupEnabled || !selectedEvent || window.sessionStorage.getItem(SESSION_KEY)) return;
        timer = window.setTimeout(() => setOpen(true), 650);
      })
      .catch(() => undefined);
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape") close();
      if (keyboardEvent.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
          )
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (keyboardEvent.shiftKey && document.activeElement === first) {
          keyboardEvent.preventDefault();
          last.focus();
        } else if (!keyboardEvent.shiftKey && document.activeElement === last) {
          keyboardEvent.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    window.sessionStorage.setItem(SESSION_KEY, "1");
    setOpen(false);
  }

  if (!open || !event) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-primary-dark/50 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-popup-title"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) close();
      }}
    >
      <article ref={dialogRef} className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[30px] bg-white shadow-2xl">
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          aria-label="Tutup popup event"
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-primary-dark shadow-md hover:bg-red-50 hover:text-red-600"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="grid md:grid-cols-[1.1fr_0.9fr]">
          <div className="relative min-h-64 overflow-hidden md:min-h-[460px]">
            <img src={event.banner} alt={event.bannerAlt} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/60 to-transparent" />
            <span className="absolute bottom-5 left-5 rounded-full bg-accent px-4 py-2 text-xs font-bold uppercase tracking-wide text-white">
              Event Pilihan
            </span>
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Segera hadir</p>
            <h2 id="event-popup-title" className="mt-3 text-balance font-heading text-3xl font-semibold text-primary-dark">
              {event.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/65">{event.summary}</p>
            <div className="mt-6 grid gap-3 text-sm font-medium text-ink/70">
              <span className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {formatEventDate(event.startAt, event.endAt)}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-primary" /> {event.location}
              </span>
            </div>
            <a
              href={`/events/${event.slug}`}
              onClick={close}
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white hover:bg-primary-dark"
            >
              Lihat event & tiket <ArrowRight className="h-4 w-4" />
            </a>
            <button type="button" onClick={close} className="mt-3 text-sm font-semibold text-ink/45 hover:text-primary">
              Nanti saja
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
