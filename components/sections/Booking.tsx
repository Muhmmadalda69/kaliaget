"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Send,
  Users,
} from "lucide-react";

function VenueSkeleton() {
  return (
    <div className="min-h-[168px] animate-pulse rounded-2xl border border-primary/10 bg-white p-4 shadow-glass">
      <div className="flex items-start justify-between gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary/10" />
        <div className="h-6 w-20 rounded-full bg-primary/10" />
      </div>
      <div className="mt-4 h-5 w-3/4 rounded-lg bg-ink/8" />
      <div className="mt-2 h-4 w-full rounded-lg bg-ink/5" />
      <div className="mt-1 h-4 w-2/3 rounded-lg bg-ink/5" />
      <div className="mt-4 flex gap-2">
        <div className="h-6 w-20 rounded-full bg-primary/8" />
        <div className="h-6 w-16 rounded-full bg-primary/8" />
      </div>
    </div>
  );
}
import {
  END_TIME_OPTIONS,
  START_TIME_OPTIONS,
  formatHourRange,
  timeToMinutes,
} from "@/lib/time";

type Venue = {
  _id: string;
  name: string;
  description?: string;
  location?: string;
  capacity?: number | null;
  available?: boolean;
  unavailableReason?: string;
};

type Settings = {
  whatsapp: string;
  confirmationMessage: string;
};

type SubmitState =
  | { status: "idle" | "sending"; message?: string; whatsappUrl?: string }
  | { status: "sent"; message: string; whatsappUrl: string }
  | { status: "error"; message: string; whatsappUrl?: string };

function todayValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function getVenueStatus(venue: Venue) {
  const isKnown = typeof venue.available === "boolean";
  const isAvailable = venue.available === true;
  const reason = venue.unavailableReason || "";

  if (!isKnown) {
    return {
      label: "Pilih waktu dulu",
      tone: "muted",
      detail: "Status muncul setelah tanggal dan jam dipilih.",
    };
  }

  if (isAvailable) {
    return {
      label: "Tersedia",
      tone: "available",
      detail: "Bisa dipilih untuk slot ini.",
    };
  }

  if (reason.toLowerCase().includes("dibooking")) {
    return {
      label: "Booked",
      tone: "blocked",
      detail: reason,
    };
  }

  return {
    label: reason.toLowerCase().startsWith("ditutup") ? "Ditutup" : "Penuh",
    tone: "blocked",
    detail: reason || "Tidak tersedia untuk slot ini.",
  };
}

export default function Booking() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [settings, setSettings] = useState<Settings>({
    whatsapp: "",
    confirmationMessage: "",
  });
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [submit, setSubmit] = useState<SubmitState>({ status: "idle" });

  const selectedVenue = venues.find((venue) => venue._id === selectedVenueId);
  const hasTimeRange =
    date &&
    startTime &&
    endTime &&
    timeToMinutes(startTime) < timeToMinutes(endTime);
  const canContinue = Boolean(hasTimeRange && selectedVenue?.available);

  const dateLabel = useMemo(() => {
    if (!date) return "";
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(`${date}T00:00:00`));
  }, [date]);

  useEffect(() => {
    fetch("/api/venues")
      .then((res) => res.json())
      .then((json) => {
        setVenues(json.venues ?? []);
        setSettings(
          json.settings ?? {
            whatsapp: "",
            confirmationMessage: "",
          }
        );
      })
      .catch(() => {
        setSubmit({
          status: "error",
          message: "Gagal memuat daftar tempat.",
        });
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setSelectedVenueId("");
    setFormOpen(false);
    setSubmit({ status: "idle" });

    if (!date || !startTime || !endTime) {
      setVenues((prev) =>
        prev.map((venue) => ({
          ...venue,
          available: undefined,
          unavailableReason: "",
        }))
      );
      return;
    }

    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) return;

    const controller = new AbortController();
    const params = new URLSearchParams({ date, startTime, endTime });
    setChecking(true);

    fetch(`/api/availability?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((json) => {
        setVenues(json.venues ?? []);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setSubmit({
            status: "error",
            message: "Gagal mengecek ketersediaan.",
          });
        }
      })
      .finally(() => setChecking(false));

    return () => controller.abort();
  }, [date, startTime, endTime]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canContinue || !selectedVenue) return;

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setSubmit({ status: "sending" });

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: selectedVenue._id,
          date,
          startTime,
          endTime,
          name: data.name,
          community: data.community,
          whatsapp: data.whatsapp,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal membuat booking.");

      setSubmit({
        status: "sent",
        message:
          "Permintaan booking terkirim. Silakan hubungi pengelola agar bisa ditindaklanjuti.",
        whatsappUrl: json.whatsappUrl || "",
      });
      form.reset();
      setFormOpen(false);
    } catch (err) {
      setSubmit({
        status: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal membuat permintaan booking.",
      });
    }
  }

  return (
    <section id="booking" className="min-h-screen bg-white/50 pb-20 pt-32 lg:pb-28 lg:pt-36">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-accent">
            Pinjam Tempat
          </span>
          <h2 className="mt-3 text-balance font-heading text-3xl font-semibold text-primary-dark sm:text-4xl">
            Cek Ketersediaan Ruang Kaliaget
          </h2>
          <p className="mt-4 text-ink/70">
            Pilih tanggal, jam, dan tempat yang tersedia. Request akan masuk ke
            admin untuk dikonfirmasi.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-organic border border-primary/10 bg-cream p-6 shadow-glass">
            <div className="grid gap-4">
              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary-dark">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  Tanggal
                </span>
                <input
                  type="date"
                  value={date}
                  min={todayValue()}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-primary/20 bg-white px-4 py-3 text-ink outline-none focus:border-primary"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary-dark">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Jam Mulai
                  </span>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-primary/20 bg-white px-4 py-3 text-ink outline-none focus:border-primary"
                  >
                    <option value="">Pilih jam</option>
                    {START_TIME_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                        disabled={
                          Boolean(endTime) &&
                          timeToMinutes(option.value) >= timeToMinutes(endTime)
                        }
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary-dark">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Jam Selesai
                  </span>
                  <select
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-xl border border-primary/20 bg-white px-4 py-3 text-ink outline-none focus:border-primary"
                  >
                    <option value="">Pilih jam</option>
                    {END_TIME_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                        disabled={
                          Boolean(startTime) &&
                          timeToMinutes(option.value) <= timeToMinutes(startTime)
                        }
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {date && startTime && endTime && !hasTimeRange && (
                <p className="flex items-center gap-2 text-sm font-medium text-red-600">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  Jam selesai harus lebih besar dari jam mulai.
                </p>
              )}

              <button
                type="button"
                disabled={!canContinue}
                onClick={() => setFormOpen(true)}
                className="mt-2 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 font-semibold text-white transition-colors hover:bg-accent-light disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
                Lanjut Isi Data
              </button>
            </div>

            {formOpen && selectedVenue && (
              <form onSubmit={handleSubmit} className="mt-7 border-t border-primary/10 pt-6">
                <div className="mb-5 rounded-xl bg-white p-4 text-sm text-ink/70">
                  <p className="font-semibold text-primary-dark">
                    {selectedVenue.name}
                  </p>
                  <p>{dateLabel}</p>
                  <p>{formatHourRange(startTime, endTime)}</p>
                </div>

                <div className="grid gap-4">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-ink">
                      Nama
                    </span>
                    <input
                      name="name"
                      required
                      maxLength={120}
                      className="w-full rounded-xl border border-primary/20 bg-white px-4 py-3 text-ink outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-ink">
                      Komunitas
                    </span>
                    <input
                      name="community"
                      maxLength={120}
                      placeholder="Opsional"
                      className="w-full rounded-xl border border-primary/20 bg-white px-4 py-3 text-ink outline-none focus:border-primary"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-ink">
                      Nomor WhatsApp
                    </span>
                    <input
                      name="whatsapp"
                      required
                      maxLength={40}
                      inputMode="tel"
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-xl border border-primary/20 bg-white px-4 py-3 text-ink outline-none focus:border-primary"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submit.status === "sending"}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submit.status === "sending" ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-5 w-5" aria-hidden="true" />
                    )}
                    Pesan
                  </button>
                </div>
              </form>
            )}

            {submit.status === "sent" && (
              <div className="mt-6 rounded-xl border border-primary/20 bg-white p-4">
                <p className="flex items-start gap-2 text-sm font-medium text-primary-dark">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  {submit.message}
                </p>
                {submit.whatsappUrl ? (
                  <a
                    href={submit.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-light"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Konfirmasi Booking via WhatsApp
                  </a>
                ) : (
                  <p className="mt-3 text-sm text-ink/60">
                    Nomor WhatsApp pengelola belum diatur.
                  </p>
                )}
              </div>
            )}

            {submit.status === "error" && (
              <p className="mt-5 flex items-center gap-2 text-sm font-medium text-red-600">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                {submit.message}
              </p>
            )}

            {settings.whatsapp && (
              <a
                href={`https://wa.me/${settings.whatsapp
                  .replace(/\D/g, "")
                  .replace(/^0/, "62")}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Hubungi pengelola via WhatsApp"
                className="w-full mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-natural transition-colors duration-200 hover:bg-primary-dark"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Hubungi Pengelola
              </a>
            )}
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-heading text-xl font-semibold text-primary-dark">
                Pilih Tempat
              </h3>
              {checking && (
                <span className="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-semibold text-primary">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                  Mengecek ketersediaan...
                </span>
              )}
            </div>

            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <VenueSkeleton key={i} />
                ))}
              </div>
            ) : venues.length === 0 ? (
              <div className="rounded-organic border border-primary/10 bg-cream p-6 text-center text-ink/60">
                Belum ada tempat aktif yang bisa dipesan.
              </div>
            ) : (
              <div className={`grid gap-3 sm:grid-cols-2 transition-opacity duration-200 ${checking ? "opacity-60 pointer-events-none" : "opacity-100"}`}>
                {venues.map((venue) => {
                  const isKnown = typeof venue.available === "boolean";
                  const isAvailable = venue.available === true;
                  const selected = selectedVenueId === venue._id;
                  const status = getVenueStatus(venue);
                  const StatusIcon = isAvailable
                    ? CheckCircle2
                    : isKnown
                      ? CalendarOff
                      : Building2;

                  return (
                    <button
                      key={venue._id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {
                        setSelectedVenueId(venue._id);
                        setFormOpen(false);
                        setSubmit({ status: "idle" });
                      }}
                      className={`group relative flex min-h-[168px] cursor-pointer flex-col rounded-2xl border p-4 text-left shadow-glass transition-all disabled:cursor-not-allowed ${selected
                        ? "border-primary bg-primary text-white shadow-natural"
                        : isAvailable
                          ? "border-primary/20 bg-white hover:-translate-y-0.5 hover:border-primary/50"
                          : "border-red-100 bg-white/80"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${selected
                            ? "bg-white/20 text-white"
                            : isAvailable
                              ? "bg-primary/10 text-primary"
                              : "bg-red-50 text-red-600"
                            }`}
                        >
                          <StatusIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${selected
                            ? "bg-white text-primary"
                            : status.tone === "available"
                              ? "bg-primary/10 text-primary"
                              : status.tone === "blocked"
                                ? "bg-red-50 text-red-600"
                                : status.tone === "muted"
                                  ? "bg-red-50 text-red-600"
                                  : "bg-ink/10 text-ink/60"
                            }`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <h4
                        className={`mt-4 font-heading text-lg font-semibold leading-snug ${selected ? "text-white" : "text-primary-dark"
                          }`}
                      >
                        {venue.name}
                      </h4>

                      {venue.description && (
                        <p
                          className={`mt-1 line-clamp-2 text-sm leading-relaxed ${selected ? "text-white/80" : "text-ink/68"
                            }`}
                        >
                          {venue.description}
                        </p>
                      )}

                      <div
                        className={`mt-4 flex flex-wrap gap-2 text-xs ${selected ? "text-white/85" : "text-ink/60"
                          }`}
                      >
                        {venue.location && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${selected ? "bg-white/15" : "bg-primary/[0.06]"
                              }`}
                          >
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {venue.location}
                          </span>
                        )}
                        {venue.capacity ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${selected ? "bg-white/15" : "bg-primary/[0.06]"
                              }`}
                          >
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            {venue.capacity} orang
                          </span>
                        ) : null}
                      </div>

                      <div
                        className={`mt-auto pt-4 text-sm font-medium ${selected
                          ? "text-white"
                          : status.tone === "blocked"
                            ? "text-red-600"
                            : status.tone === "muted"
                              ? "text-red-600"
                              : "text-ink/65"
                          }`}
                      >
                        {status.detail}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
