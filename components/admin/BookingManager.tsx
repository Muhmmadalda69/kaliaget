"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutDashboard,
  Loader2,
  MessageCircle,
  Pencil,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { id } from "date-fns/locale";
import {
  END_TIME_OPTIONS,
  START_TIME_OPTIONS,
  formatHourRange,
  timeToMinutes,
} from "@/lib/time";
import { Calendar, type RangeValue } from "@/components/ui/calendar";
import {
  AdminMobileNavigation,
  AdminSidebar,
} from "@/components/admin/AdminNavigation";
import { confirmDanger } from "@/lib/sweet-alert";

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
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  reason: string;
};

type Settings = {
  whatsapp: string;
  confirmationMessage: string;
};

type Tab = "dashboard" | "venues" | "bookings" | "closures" | "settings";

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
  startDate: "",
  endDate: "",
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

function formatDateRange(startDate: string, endDate: string) {
  if (!startDate) return "-";
  if (!endDate || startDate === endDate) return formatDate(startDate);
  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}

function parseDateValue(value: string) {
  return value ? new Date(`${value}T00:00:00`) : null;
}

function toDateValue(value: Date | null) {
  if (!value) return "";
  const local = new Date(value);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
}

async function readJson(res: Response) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Terjadi kesalahan.");
  return json;
}

function BookingManagerSkeleton() {
  return (
    <div className="space-y-6">
      {/* Skeleton tab pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={`h-9 animate-pulse rounded-full bg-white ${i === 0 ? "w-28" : i === 1 ? "w-24" : i === 2 ? "w-20" : i === 3 ? "w-28" : "w-24"}`} />
        ))}
      </div>

      {/* Skeleton header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="h-3 w-36 animate-pulse rounded-full bg-accent/20" />
          <div className="mt-2 h-7 w-56 animate-pulse rounded-xl bg-primary/10" />
          <div className="mt-2 h-3 w-80 animate-pulse rounded-full bg-ink/8" />
        </div>
        <div className="h-10 w-36 animate-pulse rounded-full bg-primary/15" />
      </div>

      {/* Skeleton 4 stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-primary/10 bg-white p-5 shadow-glass">
            <div className="h-11 w-11 animate-pulse rounded-full bg-primary/10" />
            <div className="mt-4 h-8 w-16 animate-pulse rounded-lg bg-ink/8" />
            <div className="mt-2 h-4 w-32 animate-pulse rounded-lg bg-ink/6" />
            <div className="mt-1 h-3 w-24 animate-pulse rounded-full bg-ink/5" />
          </div>
        ))}
      </div>

      {/* Skeleton calendar + detail panel */}
      <div className="overflow-hidden rounded-organic border border-primary/10 bg-white shadow-glass">
        {/* Calendar header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 px-5 py-4">
          <div>
            <div className="h-6 w-40 animate-pulse rounded-lg bg-ink/8" />
            <div className="mt-2 flex gap-3">
              <div className="h-4 w-20 animate-pulse rounded-full bg-ink/6" />
              <div className="h-4 w-20 animate-pulse rounded-full bg-ink/6" />
              <div className="h-4 w-20 animate-pulse rounded-full bg-ink/6" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-9 animate-pulse rounded-full bg-ink/8" />
            <div className="h-9 w-9 animate-pulse rounded-full bg-ink/8" />
          </div>
        </div>
        {/* Calendar grid */}
        <div className="p-4">
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-7 w-full animate-pulse rounded bg-ink/5" />
            ))}
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-12 w-full animate-pulse rounded-lg bg-ink/4" />
            ))}
          </div>
        </div>
      </div>

      {/* Skeleton booking list rows */}
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-organic border border-primary/10 bg-white p-5 shadow-glass">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1">
                <div className="flex gap-2">
                  <div className="h-5 w-36 animate-pulse rounded-lg bg-ink/8" />
                  <div className="h-5 w-20 animate-pulse rounded-full bg-primary/10" />
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j}>
                      <div className="h-3 w-12 animate-pulse rounded-full bg-ink/5" />
                      <div className="mt-1 h-4 w-24 animate-pulse rounded-lg bg-ink/8" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <div className="h-9 w-20 animate-pulse rounded-xl bg-primary/10" />
                <div className="h-9 w-16 animate-pulse rounded-xl bg-red-50" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BookingManager() {
  const [tab, setTab] = useState<Tab>("dashboard");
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
  const [workingId, setWorkingId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bookingSearch, setBookingSearch] = useState("");
  const [venueSearch, setVenueSearch] = useState("");

  const pendingCount = useMemo(
    () => bookings.filter((booking) => booking.status === "pending").length,
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    const query = bookingSearch.trim().toLowerCase();
    if (!query) return bookings;
    return bookings.filter((booking) =>
      [
        booking.venueName,
        booking.name,
        booking.community,
        booking.whatsapp,
        booking.date,
        STATUS_LABELS[booking.status],
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [bookingSearch, bookings]);

  const filteredVenues = useMemo(() => {
    const query = venueSearch.trim().toLowerCase();
    if (!query) return venues;
    return venues.filter((venue) =>
      [venue.name, venue.description, venue.location, venue.capacity]
        .filter((value) => value !== undefined && value !== null)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [venueSearch, venues]);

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
    const confirmed = await confirmDanger({
      title: "Hapus tempat?",
      text: "Tempat akan dihapus, tetapi booking lama tetap tersimpan sebagai arsip.",
    });
    if (!confirmed) return;
    setWorkingId(id);
    try {
      await fetch(`/api/admin/venues/${id}`, { method: "DELETE" }).then(readJson);
      await loadAll();
      showMessage("Tempat dihapus.");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Gagal menghapus tempat.");
    } finally {
      setWorkingId("");
    }
  }

  async function updateBookingStatus(
    id: string,
    status: BookingStatus,
    adminNote = ""
  ) {
    setWorkingId(id);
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
    } finally {
      setWorkingId("");
    }
  }

  async function deleteBooking(id: string) {
    const confirmed = await confirmDanger({
      title: "Hapus booking?",
      text: "Data booking ini akan dihapus permanen.",
    });
    if (!confirmed) return;
    setWorkingId(id);
    try {
      await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" }).then(
        readJson
      );
      await loadAll();
      showMessage("Booking dihapus.");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Gagal menghapus booking.");
    } finally {
      setWorkingId("");
    }
  }

  async function saveClosure(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!closureForm.startDate || !closureForm.endDate) {
      showError("Pilih tanggal mulai dan tanggal selesai.");
      return;
    }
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
      startDate: closure.startDate,
      endDate: closure.endDate,
      startTime: closure.startTime,
      endTime: closure.endTime,
      reason: closure.reason,
    });
  }

  async function deleteClosure(id: string) {
    const confirmed = await confirmDanger({
      title: "Hapus jadwal tutup?",
      text: "Rentang jadwal tutup ini akan dihapus permanen.",
    });
    if (!confirmed) return;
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
      { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { key: "bookings", label: "Booking", icon: CalendarCheck, count: pendingCount },
      { key: "venues", label: "Tempat", icon: Building2 },
      { key: "closures", label: "Jadwal Tutup", icon: CalendarOff },
      { key: "settings", label: "WhatsApp", icon: MessageCircle },
    ];

  return (
    <div className="min-h-screen bg-cream">
      <AdminSidebar current="booking" />
      <div className="min-h-screen transition-[margin] duration-300 lg:ml-[280px] peer-data-[collapsed=true]/sidebar:lg:ml-[88px]">
        <AdminMobileNavigation current="booking" />
        <main className="mx-auto max-w-[1500px] px-4 py-6 pb-32 lg:pb-6">
        <div className="mb-6 flex flex-wrap gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active
                    ? "bg-primary text-white"
                    : "bg-white text-ink/70 hover:bg-primary/10"
                  }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
                {item.count ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-white text-primary" : "bg-accent text-white"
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
          <BookingManagerSkeleton />
        ) : (
          <>
            {tab === "dashboard" && (
              <BookingDashboard
                bookings={bookings}
                venues={venues}
                closures={closures}
                onOpenBookings={() => setTab("bookings")}
              />
            )}

            {tab === "bookings" && (
              <section className="space-y-4">
                <SearchField
                  value={bookingSearch}
                  onChange={setBookingSearch}
                  placeholder="Cari nama, tempat, komunitas, WhatsApp, tanggal, atau status..."
                  resultCount={filteredBookings.length}
                />
                {filteredBookings.length === 0 ? (
                  <EmptyState
                    text={bookingSearch ? "Booking yang dicari tidak ditemukan." : "Belum ada request booking."}
                  />
                ) : (
                  filteredBookings.map((booking) => (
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
                          {booking.status !== "approved" && (
                            <IconButton
                              label="Approve"
                              tone="primary"
                              icon={CheckCircle2}
                              disabled={workingId === booking._id}
                              loading={workingId === booking._id}
                              onClick={() =>
                                updateBookingStatus(booking._id, "approved")
                              }
                            />
                          )}
                          {booking.status !== "rejected" && (
                            <IconButton
                              label="Tolak"
                              tone="danger"
                              icon={XCircle}
                              disabled={workingId === booking._id}
                              loading={workingId === booking._id}
                              onClick={() =>
                                updateBookingStatus(booking._id, "rejected")
                              }
                            />
                          )}
                          {booking.status !== "pending" && (
                            <IconButton
                              label="Pending"
                              tone="muted"
                              icon={RotateCcw}
                              disabled={workingId === booking._id}
                              loading={workingId === booking._id}
                              onClick={() =>
                                updateBookingStatus(booking._id, "pending")
                              }
                            />
                          )}
                          <IconButton
                            label="Hapus"
                            tone="danger"
                            icon={Trash2}
                            disabled={workingId === booking._id}
                            loading={workingId === booking._id}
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

                <div className="grid content-start gap-4">
                  <SearchField
                    value={venueSearch}
                    onChange={setVenueSearch}
                    placeholder="Cari nama tempat, lokasi, deskripsi, atau kapasitas..."
                    resultCount={filteredVenues.length}
                  />
                  {filteredVenues.length === 0 ? (
                    <EmptyState
                      text={venueSearch ? "Tempat yang dicari tidak ditemukan." : "Belum ada tempat. Tambahkan dari form di samping."}
                    />
                  ) : (
                    filteredVenues.map((venue) => (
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
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${venue.active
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
                              disabled={workingId === venue._id}
                              loading={workingId === venue._id}
                              onClick={() => editVenue(venue)}
                            />
                            <IconButton
                              label="Hapus"
                              tone="danger"
                              icon={Trash2}
                              disabled={workingId === venue._id}
                              loading={workingId === venue._id}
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
                    <Field label="Rentang tanggal">
                      <Calendar
                        allowClear
                        minValue={parseDateValue(todayValue()) ?? undefined}
                        value={
                          closureForm.startDate
                            ? {
                                start: parseDateValue(closureForm.startDate),
                                end: parseDateValue(closureForm.endDate),
                              }
                            : null
                        }
                        onChange={(range: RangeValue | null) =>
                          setClosureForm({
                            ...closureForm,
                            startDate: toDateValue(range?.start ?? null),
                            endDate: toDateValue(range?.end ?? null),
                          })
                        }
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
                              {formatDateRange(closure.startDate, closure.endDate)} pukul{" "}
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
      </div>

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

function SearchField({
  value,
  onChange,
  placeholder,
  resultCount,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  resultCount: number;
}) {
  return (
    <div className="rounded-2xl border border-primary/10 bg-white p-3 shadow-glass">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35"
          aria-hidden="true"
        />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-primary/15 bg-cream py-3 pl-11 pr-20 text-sm text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-primary"
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink/40">
          {resultCount} hasil
        </span>
      </div>
    </div>
  );
}

function BookingDashboard({
  bookings,
  venues,
  closures,
  onOpenBookings,
}: {
  bookings: Booking[];
  venues: Venue[];
  closures: Closure[];
  onOpenBookings: () => void;
}) {
  const today = todayValue();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(today);

  const calendarDays = useMemo(() => {
    const firstDay = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const lastDay = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    const days: Date[] = [];
    for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) {
      days.push(day);
    }
    return days;
  }, [month]);

  const calendarBookings = useMemo(
    () =>
      bookings.filter(
        (booking) => booking.status === "approved" || booking.status === "pending"
      ),
    [bookings]
  );

  const selectedBookings = calendarBookings
    .filter((booking) => booking.date === selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const selectedClosures = closures.filter(
    (closure) => closure.startDate <= selectedDate && closure.endDate >= selectedDate
  );

  const stats = [
    {
      label: "Menunggu Approval",
      value: bookings.filter((booking) => booking.status === "pending").length,
      note: "Perlu ditinjau",
      icon: Clock3,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Booking Mendatang",
      value: bookings.filter(
        (booking) => booking.status === "approved" && booking.date >= today
      ).length,
      note: "Sudah disetujui",
      icon: CalendarCheck,
      tone: "bg-primary/10 text-primary",
    },
    {
      label: "Tempat Aktif",
      value: venues.filter((venue) => venue.active).length,
      note: `Dari ${venues.length} tempat`,
      icon: Building2,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Total Pemohon",
      value: new Set(bookings.map((booking) => booking.whatsapp)).size,
      note: "Nomor WhatsApp unik",
      icon: Users,
      tone: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-accent">
            Ringkasan Pinjam Tempat
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold text-primary-dark">
            Dashboard Booking
          </h1>
          <p className="mt-1 text-sm text-ink/55">
            Pantau permintaan, tempat aktif, dan jadwal dalam satu tampilan.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenBookings}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          <CalendarCheck className="h-4 w-4" /> Kelola Booking
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.label}
              className="rounded-2xl border border-primary/10 bg-white p-5 shadow-glass"
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-full ${stat.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-3xl font-bold text-primary-dark">{stat.value}</p>
              <h2 className="mt-1 text-sm font-semibold text-ink/80">{stat.label}</h2>
              <p className="mt-1 text-xs text-ink/45">{stat.note}</p>
            </article>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-organic border border-primary/10 bg-white shadow-glass">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h2 className="font-heading text-xl font-semibold capitalize text-primary-dark">
                {format(month, "MMMM yyyy", { locale: id })}
              </h2>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-ink/55">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Disetujui
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Menunggu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400" /> Jadwal tutup
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMonth((current) => subMonths(current, 1))}
              aria-label="Bulan sebelumnya"
              className="rounded-full border border-primary/15 p-2 text-primary-dark hover:bg-primary/5"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMonth(startOfMonth(new Date()));
                setSelectedDate(today);
              }}
              className="rounded-full border border-primary/15 px-4 py-2 text-xs font-semibold text-primary-dark hover:bg-primary/5"
            >
              Hari ini
            </button>
            <button
              type="button"
              onClick={() => setMonth((current) => addMonths(current, 1))}
              aria-label="Bulan berikutnya"
              className="rounded-full border border-primary/15 p-2 text-primary-dark hover:bg-primary/5"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[820px]">
            <div className="grid grid-cols-7 border-b border-primary/10 bg-cream/70 text-center text-[11px] font-bold uppercase tracking-wide text-ink/45">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
                <div key={day} className="py-2.5">{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {calendarDays.map((day) => {
                const key = format(day, "yyyy-MM-dd");
                const dayBookings = calendarBookings
                  .filter((booking) => booking.date === key)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const dayClosures = closures.filter(
                  (closure) => closure.startDate <= key && closure.endDate >= key
                );
                const selected = key === selectedDate;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDate(key)}
                    className={`min-h-32 border-b border-r border-primary/10 p-2 text-left align-top transition-colors hover:bg-primary/[0.04] ${
                      selected ? "bg-primary/[0.07] ring-2 ring-inset ring-primary/30" : ""
                    } ${isSameMonth(day, month) ? "bg-white" : "bg-ink/[0.025]"}`}
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                        isSameDay(day, new Date())
                          ? "bg-primary text-white"
                          : isSameMonth(day, month)
                            ? "text-ink/70"
                            : "text-ink/25"
                      }`}
                    >
                      {format(day, "d")}
                    </span>
                    <div className="mt-1.5 grid gap-1">
                      {dayBookings.slice(0, 3).map((booking) => (
                        <span
                          key={booking._id}
                          className={`truncate rounded-md px-1.5 py-1 text-[10px] font-semibold ${
                            booking.status === "approved"
                              ? "bg-primary/10 text-primary-dark"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {booking.startTime} · {booking.venueName}
                        </span>
                      ))}
                      {dayClosures.length > 0 && (
                        <span className="truncate rounded-md bg-red-50 px-1.5 py-1 text-[10px] font-semibold text-red-600">
                          Tutup · {dayClosures[0].venueName || "Semua tempat"}
                        </span>
                      )}
                      {dayBookings.length > 3 && (
                        <span className="px-1 text-[10px] font-semibold text-ink/40">
                          +{dayBookings.length - 3} jadwal lagi
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-primary/10 p-5">
          <h3 className="font-heading text-lg font-semibold text-primary-dark">
            Jadwal {formatDate(selectedDate)}
          </h3>
          {selectedBookings.length === 0 && selectedClosures.length === 0 ? (
            <p className="mt-2 text-sm text-ink/50">Tidak ada jadwal pada tanggal ini.</p>
          ) : (
            <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {selectedBookings.map((booking) => (
                <article
                  key={booking._id}
                  className="rounded-xl border border-primary/10 bg-cream/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="truncate text-sm text-primary-dark">{booking.venueName}</strong>
                    <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${STATUS_STYLES[booking.status]}`}>
                      {STATUS_LABELS[booking.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-ink/75">
                    {formatHourRange(booking.startTime, booking.endTime)}
                  </p>
                  <p className="mt-1 text-xs text-ink/55">{booking.name}</p>
                </article>
              ))}
              {selectedClosures.map((closure) => (
                <article
                  key={closure._id}
                  className="rounded-xl border border-red-100 bg-red-50 p-4"
                >
                  <strong className="text-sm text-red-700">
                    Ditutup · {closure.venueName || "Semua tempat"}
                  </strong>
                  <p className="mt-2 text-xs text-red-600">
                    {formatHourRange(closure.startTime, closure.endTime)} · {closure.reason}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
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
  disabled,
  loading,
}: {
  label: string;
  icon: typeof CheckCircle2;
  tone: "primary" | "danger" | "muted";
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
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
      disabled={disabled || loading}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold disabled:opacity-50 ${cls}`}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Icon className="h-4 w-4" aria-hidden="true" />
      )}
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
