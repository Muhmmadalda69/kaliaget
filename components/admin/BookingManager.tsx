"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CalendarOff,
  CheckCircle2,
  ExternalLink,
  Leaf,
  Loader2,
  LogOut,
  MessageCircle,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
  XCircle,
} from "lucide-react";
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
  active: boolean;
  sortOrder: number;
};

type BookingStatus = "pending" | "approved" | "rejected" | "cancelled";

type Booking = {
  _id: string;
  venue: string;
  venueName: string;
  date: string;
  startTime: string;
  endTime: string;
  name: string;
  community?: string;
  whatsapp: string;
  status: BookingStatus;
  adminNote?: string;
  createdAt?: string;
};

type Closure = {
  _id: string;
  venue: string | null;
  venueName?: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
};

type Settings = {
  whatsapp: string;
  confirmationMessage: string;
};

type Tab = "venues" | "bookings" | "closures" | "settings";

const EMPTY_VENUE = {
  name: "",
  description: "",
  location: "",
  capacity: "",
  active: true,
  sortOrder: "0",
};

const EMPTY_CLOSURE = {
  venueId: "",
  date: "",
  startTime: "",
  endTime: "",
  reason: "",
};

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Menunggu approval",
  approved: "Sudah dibooking",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-yellow-50 text-yellow-700",
  approved: "bg-primary/10 text-primary",
  rejected: "bg-red-50 text-red-600",
  cancelled: "bg-ink/10 text-ink/60",
};

function todayValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function formatDate(value: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

async function readJson(res: Response) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Terjadi kesalahan.");
  return json;
}

export function BookingManager() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("bookings");
  const [venues, setVenues] = useState<Venue[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [closures, setClosures] = useState<Closure[]>([]);
  const [settings, setSettings] = useState<Settings>({
    whatsapp: "",
    confirmationMessage: "Halo, saya ingin konfirmasi booking tempat di Kaliaget.",
  });
  const [venueForm, setVenueForm] = useState(EMPTY_VENUE);
  const [closureForm, setClosureForm] = useState(EMPTY_CLOSURE);
  const [editingVenueId, setEditingVenueId] = useState("");
  const [editingClosureId, setEditingClosureId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingCount = useMemo(
    () => bookings.filter((booking) => booking.status === "pending").length,
    [bookings]
  );

  function showMessage(next: string) {
    setMessage(next);
    setError(null);
    setTimeout(() => setMessage(null), 3000);
  }

  function showError(next: string) {
    setError(next);
    setMessage(null);
    setTimeout(() => setError(null), 4500);
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [venuesJson, bookingsJson, closuresJson, settingsJson] =
        await Promise.all([
          fetch("/api/admin/venues").then(readJson),
          fetch("/api/admin/bookings").then(readJson),
          fetch("/api/admin/closures").then(readJson),
          fetch("/api/admin/booking-settings").then(readJson),
        ]);

      setVenues(venuesJson.venues ?? []);
      setBookings(bookingsJson.bookings ?? []);
      setClosures(closuresJson.closures ?? []);
      setSettings(
        settingsJson.settings ?? {
          whatsapp: "",
          confirmationMessage:
            "Halo, saya ingin konfirmasi booking tempat di Kaliaget.",
        }
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function saveVenue(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...venueForm,
        capacity: venueForm.capacity ? Number(venueForm.capacity) : null,
        sortOrder: Number(venueForm.sortOrder || 0),
      };
      const url = editingVenueId
        ? `/api/admin/venues/${editingVenueId}`
        : "/api/admin/venues";
      const method = editingVenueId ? "PUT" : "POST";
      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then(readJson);

      setVenueForm(EMPTY_VENUE);
      setEditingVenueId("");
      await loadAll();
      showMessage("Tempat tersimpan.");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Gagal menyimpan tempat.");
    } finally {
      setSaving(false);
    }
  }

  function editVenue(venue: Venue) {
    setTab("venues");
    setEditingVenueId(venue._id);
    setVenueForm({
      name: venue.name,
      description: venue.description ?? "",
      location: venue.location ?? "",
      capacity: venue.capacity ? String(venue.capacity) : "",
      active: venue.active,
      sortOrder: String(venue.sortOrder ?? 0),
    });
  }

  async function deleteVenue(id: string) {
    if (!confirm("Hapus tempat ini? Booking lama tetap tersimpan sebagai arsip.")) {
      return;
    }
    try {
      await fetch(`/api/admin/venues/${id}`, { method: "DELETE" }).then(readJson);
      await loadAll();
      showMessage("Tempat dihapus.");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Gagal menghapus tempat.");
    }
  }

  async function updateBookingStatus(
    id: string,
    status: BookingStatus,
    adminNote = ""
  ) {
    try {
      await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote }),
      }).then(readJson);
      await loadAll();
      showMessage(
        status === "approved"
          ? "Booking disetujui dan jadwal ditandai sudah dibooking."
          : "Status booking diperbarui."
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : "Gagal mengubah booking.");
    }
  }

  async function deleteBooking(id: string) {
    if (!confirm("Hapus booking ini?")) return;
    try {
      await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" }).then(
        readJson
      );
      await loadAll();
      showMessage("Booking dihapus.");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Gagal menghapus booking.");
    }
  }

  async function saveClosure(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...closureForm,
        venueId: closureForm.venueId || null,
      };
      const url = editingClosureId
        ? `/api/admin/closures/${editingClosureId}`
        : "/api/admin/closures";
      const method = editingClosureId ? "PUT" : "POST";
      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then(readJson);

      setClosureForm(EMPTY_CLOSURE);
      setEditingClosureId("");
      await loadAll();
      showMessage("Jadwal tutup tersimpan.");
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "Gagal menyimpan jadwal tutup."
      );
    } finally {
      setSaving(false);
    }
  }

  function editClosure(closure: Closure) {
    setTab("closures");
    setEditingClosureId(closure._id);
    setClosureForm({
      venueId: closure.venue ?? "",
      date: closure.date,
      startTime: closure.startTime,
      endTime: closure.endTime,
      reason: closure.reason,
    });
  }

  async function deleteClosure(id: string) {
    if (!confirm("Hapus jadwal tutup ini?")) return;
    try {
      await fetch(`/api/admin/closures/${id}`, { method: "DELETE" }).then(
        readJson
      );
      await loadAll();
      showMessage("Jadwal tutup dihapus.");
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "Gagal menghapus jadwal tutup."
      );
    }
  }

  async function saveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const json = await fetch("/api/admin/booking-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      }).then(readJson);
      setSettings(json.settings);
      showMessage("Pengaturan WhatsApp tersimpan.");
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan."
      );
    } finally {
      setSaving(false);
    }
  }

  const tabs: { key: Tab; label: string; icon: typeof Building2; count?: number }[] =
    [
      { key: "bookings", label: "Booking", icon: CalendarCheck, count: pendingCount },
      { key: "venues", label: "Tempat", icon: Building2 },
      { key: "closures", label: "Jadwal Tutup", icon: CalendarOff },
      { key: "settings", label: "WhatsApp", icon: MessageCircle },
    ];

  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-20 border-b border-primary/10 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <a href="/admin" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-lg font-semibold text-primary-dark">
              Pinjam Tempat
            </span>
          </a>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href="/admin"
              className="inline-flex cursor-pointer items-center justify-center rounded-full border border-primary/20 px-4 py-2 text-sm font-medium text-primary-dark hover:bg-primary/5"
            >
              CMS Konten
            </a>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Lihat Situs"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-primary/20 p-2 sm:px-4 sm:py-2 text-sm font-medium text-primary-dark hover:bg-primary/5"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Lihat Situs</span>
            </a>
            <button
              onClick={logout}
              aria-label="Keluar"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-ink/60 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-6 flex flex-wrap gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-primary text-white"
                    : "bg-white text-ink/70 hover:bg-primary/10"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
                {item.count ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active ? "bg-white text-primary" : "bg-accent text-white"
                    }`}
                  >
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex min-h-80 items-center justify-center rounded-organic bg-white">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {tab === "bookings" && (
              <section className="space-y-4">
                {bookings.length === 0 ? (
                  <EmptyState text="Belum ada request booking." />
                ) : (
                  bookings.map((booking) => (
                    <article
                      key={booking._id}
                      className="rounded-organic border border-primary/10 bg-white p-5 shadow-glass"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-heading text-xl font-semibold text-primary-dark">
                              {booking.venueName}
                            </h2>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[booking.status]}`}
                            >
                              {STATUS_LABELS[booking.status]}
                            </span>
                          </div>
                          <dl className="mt-3 grid gap-2 text-sm text-ink/70 sm:grid-cols-2 lg:grid-cols-4">
                            <Info label="Tanggal" value={formatDate(booking.date)} />
                            <Info
                              label="Jam"
                              value={formatHourRange(booking.startTime, booking.endTime)}
                            />
                            <Info label="Nama" value={booking.name} />
                            <Info
                              label="WhatsApp"
                              value={booking.whatsapp}
                              href={`https://wa.me/${booking.whatsapp.replace(/[^\d]/g, "")}`}
                            />
                          </dl>
                          {booking.community && (
                            <p className="mt-3 text-sm text-ink/60">
                              Komunitas: {booking.community}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 lg:justify-end">
                          <IconButton
                            label="Approve"
                            tone="primary"
                            icon={CheckCircle2}
                            onClick={() =>
                              updateBookingStatus(booking._id, "approved")
                            }
                          />
                          <IconButton
                            label="Tolak"
                            tone="danger"
                            icon={XCircle}
                            onClick={() =>
                              updateBookingStatus(booking._id, "rejected")
                            }
                          />
                          {booking.status !== "pending" && (
                            <IconButton
                              label="Pending"
                              tone="muted"
                              icon={RotateCcw}
                              onClick={() =>
                                updateBookingStatus(booking._id, "pending")
                              }
                            />
                          )}
                          <IconButton
                            label="Hapus"
                            tone="danger"
                            icon={Trash2}
                            onClick={() => deleteBooking(booking._id)}
                          />
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </section>
            )}

            {tab === "venues" && (
              <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
                <form
                  onSubmit={saveVenue}
                  className="self-start rounded-organic border border-primary/10 bg-white p-5 shadow-glass"
                >
                  <h2 className="font-heading text-xl font-semibold text-primary-dark">
                    {editingVenueId ? "Edit Tempat" : "Tambah Tempat"}
                  </h2>
                  <div className="mt-5 grid gap-4">
                    <Field label="Nama tempat">
                      <input
                        required
                        value={venueForm.name}
                        onChange={(e) =>
                          setVenueForm({ ...venueForm, name: e.target.value })
                        }
                        className="input-admin"
                      />
                    </Field>
                    <Field label="Deskripsi">
                      <textarea
                        value={venueForm.description}
                        onChange={(e) =>
                          setVenueForm({
                            ...venueForm,
                            description: e.target.value,
                          })
                        }
                        rows={3}
                        className="input-admin resize-y"
                      />
                    </Field>
                    <Field label="Lokasi">
                      <input
                        value={venueForm.location}
                        onChange={(e) =>
                          setVenueForm({ ...venueForm, location: e.target.value })
                        }
                        className="input-admin"
                      />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Kapasitas">
                        <input
                          type="number"
                          min={0}
                          value={venueForm.capacity}
                          onChange={(e) =>
                            setVenueForm({
                              ...venueForm,
                              capacity: e.target.value,
                            })
                          }
                          className="input-admin"
                        />
                      </Field>
                      <Field label="Urutan">
                        <input
                          type="number"
                          value={venueForm.sortOrder}
                          onChange={(e) =>
                            setVenueForm({
                              ...venueForm,
                              sortOrder: e.target.value,
                            })
                          }
                          className="input-admin"
                        />
                      </Field>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={venueForm.active}
                        onChange={(e) =>
                          setVenueForm({ ...venueForm, active: e.target.checked })
                        }
                        className="h-4 w-4 cursor-pointer accent-primary"
                      />
                      Aktif disewakan
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Simpan
                      </button>
                      {editingVenueId && (
                        <button
                          type="button"
                          onClick={() => {
                            setVenueForm(EMPTY_VENUE);
                            setEditingVenueId("");
                          }}
                          className="rounded-full border border-primary/20 px-5 py-2.5 text-sm font-semibold text-primary-dark hover:bg-primary/5"
                        >
                          Batal
                        </button>
                      )}
                    </div>
                  </div>
                </form>

                <div className="grid gap-4">
                  {venues.length === 0 ? (
                    <EmptyState text="Belum ada tempat. Tambahkan dari form di samping." />
                  ) : (
                    venues.map((venue) => (
                      <article
                        key={venue._id}
                        className="rounded-organic border border-primary/10 bg-white p-5 shadow-glass"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-heading text-xl font-semibold text-primary-dark">
                                {venue.name}
                              </h3>
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  venue.active
                                    ? "bg-primary/10 text-primary"
                                    : "bg-ink/10 text-ink/60"
                                }`}
                              >
                                {venue.active ? "Aktif" : "Nonaktif"}
                              </span>
                            </div>
                            {venue.description && (
                              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                                {venue.description}
                              </p>
                            )}
                            <p className="mt-3 text-sm text-ink/60">
                              {venue.location || "Lokasi belum diisi"}
                              {venue.capacity
                                ? ` - kapasitas ${venue.capacity} orang`
                                : ""}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <IconButton
                              label="Edit"
                              tone="muted"
                              icon={Pencil}
                              onClick={() => editVenue(venue)}
                            />
                            <IconButton
                              label="Hapus"
                              tone="danger"
                              icon={Trash2}
                              onClick={() => deleteVenue(venue._id)}
                            />
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            )}

            {tab === "closures" && (
              <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
                <form
                  onSubmit={saveClosure}
                  className="self-start rounded-organic border border-primary/10 bg-white p-5 shadow-glass"
                >
                  <h2 className="font-heading text-xl font-semibold text-primary-dark">
                    {editingClosureId ? "Edit Jadwal Tutup" : "Tambah Jadwal Tutup"}
                  </h2>
                  <div className="mt-5 grid gap-4">
                    <Field label="Tempat">
                      <select
                        value={closureForm.venueId}
                        onChange={(e) =>
                          setClosureForm({
                            ...closureForm,
                            venueId: e.target.value,
                          })
                        }
                        className="input-admin"
                      >
                        <option value="">Semua tempat</option>
                        {venues.map((venue) => (
                          <option key={venue._id} value={venue._id}>
                            {venue.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Tanggal">
                      <input
                        type="date"
                        min={todayValue()}
                        required
                        value={closureForm.date}
                        onChange={(e) =>
                          setClosureForm({ ...closureForm, date: e.target.value })
                        }
                        className="input-admin"
                      />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Jam mulai">
                        <select
                          required
                          value={closureForm.startTime}
                          onChange={(e) =>
                            setClosureForm({
                              ...closureForm,
                              startTime: e.target.value,
                            })
                          }
                          className="input-admin"
                        >
                          <option value="">Pilih jam</option>
                          {START_TIME_OPTIONS.map((option) => (
                            <option
                              key={option.value}
                              value={option.value}
                              disabled={
                                Boolean(closureForm.endTime) &&
                                timeToMinutes(option.value) >=
                                  timeToMinutes(closureForm.endTime)
                              }
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Jam selesai">
                        <select
                          required
                          value={closureForm.endTime}
                          onChange={(e) =>
                            setClosureForm({
                              ...closureForm,
                              endTime: e.target.value,
                            })
                          }
                          className="input-admin"
                        >
                          <option value="">Pilih jam</option>
                          {END_TIME_OPTIONS.map((option) => (
                            <option
                              key={option.value}
                              value={option.value}
                              disabled={
                                Boolean(closureForm.startTime) &&
                                timeToMinutes(option.value) <=
                                  timeToMinutes(closureForm.startTime)
                              }
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setClosureForm({
                          ...closureForm,
                          startTime: "00:00",
                          endTime: "24:00",
                        })
                      }
                      className="justify-self-start rounded-full border border-primary/20 px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-primary/5"
                    >
                      Tutup sehari penuh
                    </button>
                    <Field label="Alasan">
                      <input
                        required
                        value={closureForm.reason}
                        onChange={(e) =>
                          setClosureForm({ ...closureForm, reason: e.target.value })
                        }
                        placeholder="Renovasi, acara internal, tidak disewakan"
                        className="input-admin"
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Simpan
                      </button>
                      {editingClosureId && (
                        <button
                          type="button"
                          onClick={() => {
                            setClosureForm(EMPTY_CLOSURE);
                            setEditingClosureId("");
                          }}
                          className="rounded-full border border-primary/20 px-5 py-2.5 text-sm font-semibold text-primary-dark hover:bg-primary/5"
                        >
                          Batal
                        </button>
                      )}
                    </div>
                  </div>
                </form>

                <div className="grid gap-4">
                  {closures.length === 0 ? (
                    <EmptyState text="Belum ada jadwal tutup." />
                  ) : (
                    closures.map((closure) => (
                      <article
                        key={closure._id}
                        className="rounded-organic border border-primary/10 bg-white p-5 shadow-glass"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h3 className="font-heading text-xl font-semibold text-primary-dark">
                              {closure.venueName || "Semua tempat"}
                            </h3>
                            <p className="mt-2 text-sm text-ink/70">
                              {formatDate(closure.date)} pukul{" "}
                              {formatHourRange(closure.startTime, closure.endTime)}
                            </p>
                            <p className="mt-2 text-sm font-medium text-red-600">
                              {closure.reason}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <IconButton
                              label="Edit"
                              tone="muted"
                              icon={Pencil}
                              onClick={() => editClosure(closure)}
                            />
                            <IconButton
                              label="Hapus"
                              tone="danger"
                              icon={Trash2}
                              onClick={() => deleteClosure(closure._id)}
                            />
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            )}

            {tab === "settings" && (
              <form
                onSubmit={saveSettings}
                className="max-w-2xl rounded-organic border border-primary/10 bg-white p-5 shadow-glass"
              >
                <h2 className="font-heading text-xl font-semibold text-primary-dark">
                  Pengaturan Konfirmasi WhatsApp
                </h2>
                <div className="mt-5 grid gap-4">
                  <Field label="Nomor WhatsApp pengelola">
                    <input
                      value={settings.whatsapp}
                      onChange={(e) =>
                        setSettings({ ...settings, whatsapp: e.target.value })
                      }
                      placeholder="628xxxxxxxxxx"
                      inputMode="tel"
                      className="input-admin"
                    />
                  </Field>
                  <Field label="Pesan pembuka">
                    <textarea
                      value={settings.confirmationMessage}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          confirmationMessage: e.target.value,
                        })
                      }
                      rows={4}
                      className="input-admin resize-y"
                    />
                  </Field>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex w-fit cursor-pointer items-center gap-2 justify-self-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Simpan Pengaturan
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </main>

      {(message || error) && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-white shadow-natural"
          style={{ backgroundColor: error ? "#DC2626" : "#15803D" }}
        >
          {error ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{error || message}</span>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

function Info({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink/40">
        {label}
      </dt>
      <dd className="mt-1 font-medium text-ink/80">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer text-primary hover:text-primary-dark"
          >
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

function IconButton({
  label,
  icon: Icon,
  tone,
  onClick,
}: {
  label: string;
  icon: typeof CheckCircle2;
  tone: "primary" | "danger" | "muted";
  onClick: () => void;
}) {
  const cls =
    tone === "primary"
      ? "bg-primary text-white hover:bg-primary-dark"
      : tone === "danger"
        ? "bg-red-50 text-red-600 hover:bg-red-100"
        : "bg-primary/10 text-primary-dark hover:bg-primary/15";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold ${cls}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-organic border border-primary/10 bg-white p-8 text-center text-ink/60 shadow-glass">
      {text}
    </div>
  );
}
