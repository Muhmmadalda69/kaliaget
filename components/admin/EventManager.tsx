"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Edit3,
  Eye,
  FileText,
  ImageIcon,
  Loader2,
  Mail,
  MapPin,
  Plus,
  QrCode,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  Settings,
  Ticket,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { AdminMobileNavigation, AdminSidebar } from "@/components/admin/AdminNavigation";
import { ImageField } from "@/components/admin/ImageField";
import { EventCameraScanner } from "@/components/admin/EventCameraScanner";
import { confirmDanger } from "@/lib/sweet-alert";
import {
  DEFAULT_EVENT_SETTINGS,
  EVENT_STATUS_LABELS,
  EVENT_STATUS_STYLES,
  formatEventDate,
  formatRupiah,
  remainingTicket,
  type EventOrder,
  type EventOrderStatus,
  type EventTicketType,
  type KaliagetEvent,
} from "@/lib/events";

type Tab = "dashboard" | "events" | "orders" | "attendance" | "settings";

const EMPTY_EVENT = {
  title: "",
  slug: "",
  summary: "",
  description: "",
  banner: "",
  bannerAlt: "",
  location: "",
  address: "",
  startAt: "",
  endAt: "",
  registrationStart: "",
  registrationEnd: "",
  pricingMode: "paid" as "paid" | "free",
  ticketTypes: [{ id: "new-ticket-1", name: "Regular", price: 0, quota: 30, reserved: 0, active: true }] as EventTicketType[],
};

export function EventManager() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [events, setEvents] = useState<KaliagetEvent[]>([]);
  const [orders, setOrders] = useState<EventOrder[]>([]);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [editingId, setEditingId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventOrderStatus | "all">("all");
  const [scanEventId, setScanEventId] = useState("");
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_EVENT_SETTINGS);
  const [actionLoading, setActionLoading] = useState("");
  const formRef = useRef<HTMLDivElement>(null);

  async function loadData() {
    try {
      const [eventsResponse, ordersResponse, settingsResponse] = await Promise.all([
        fetch("/api/admin/events", { cache: "no-store" }),
        fetch("/api/admin/event-orders", { cache: "no-store" }),
        fetch("/api/admin/event-settings", { cache: "no-store" }),
      ]);
      const [eventsPayload, ordersPayload, settingsPayload] = await Promise.all([eventsResponse.json(), ordersResponse.json(), settingsResponse.json()]);
      if (!eventsResponse.ok) throw new Error(eventsPayload.error || "Gagal memuat event.");
      if (!ordersResponse.ok) throw new Error(ordersPayload.error || "Gagal memuat registrasi.");
      setEvents(eventsPayload.events || []);
      setOrders(ordersPayload.orders || []);
      if (settingsResponse.ok) setSettings((current) => ({ ...current, ...settingsPayload.settings }));
      const firstEvent = eventsPayload.events?.[0]?.id || "";
      setScanEventId((current) => current || firstEvent);
    } catch (error) {
      await Swal.fire({ icon: "error", title: "Data event gagal dimuat", text: error instanceof Error ? error.message : "Silakan muat ulang halaman.", confirmButtonColor: "#15803D" });
    }
  }

  useEffect(() => { void loadData(); }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesEvent = !eventFilter || order.eventId === eventFilter;
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const matchesSearch = !query || [order.orderNumber, order.buyerName, order.email, order.whatsapp, order.community, ...order.participants.map((item) => item.name)].filter(Boolean).some((value) => String(value).toLowerCase().includes(query));
      return matchesEvent && matchesStatus && matchesSearch;
    });
  }, [eventFilter, orders, search, statusFilter]);

  const pendingOrders = orders.filter((order) => order.status === "pending_approval" || order.status === "paid_pending_approval");
  const checkedIn = orders.flatMap((order) => order.participants).filter((participant) => participant.checkedInAt).length;

  function openCreate() {
    setEditingId("");
    setEventForm(EMPTY_EVENT);
    setShowForm(true);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function openEdit(event: KaliagetEvent) {
    setEditingId(event.id);
    setEventForm({
      title: event.title, slug: event.slug, summary: event.summary, description: event.description,
      banner: event.banner, bannerAlt: event.bannerAlt, location: event.location, address: event.address,
      startAt: event.startAt.slice(0, 16), endAt: event.endAt.slice(0, 16),
      registrationStart: event.registrationStart.slice(0, 16), registrationEnd: event.registrationEnd.slice(0, 16),
      pricingMode: event.pricingMode, ticketTypes: event.ticketTypes.map((ticket) => ({ ...ticket })),
    });
    setShowForm(true);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  async function saveEvent(eventFormSubmit: React.FormEvent) {
    eventFormSubmit.preventDefault();
    const current = events.find((item) => item.id === editingId);
    const payload = {
      ...eventForm,
      slug: eventForm.slug || eventForm.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      startAt: new Date(eventForm.startAt).toISOString(), endAt: new Date(eventForm.endAt).toISOString(),
      registrationStart: new Date(eventForm.registrationStart).toISOString(), registrationEnd: new Date(eventForm.registrationEnd).toISOString(),
      lifecycle: current?.lifecycle ?? "draft", featured: current?.featured ?? true, popupEligible: current?.popupEligible ?? false,
      highlights: current?.highlights ?? [], contact: "", terms: "",
    };
    setActionLoading("Menyimpan event...");
    try {
      const response = await fetch(editingId ? `/api/admin/events/${editingId}` : "/api/admin/events", { method: editingId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gagal menyimpan event.");
      setShowForm(false); setEditingId(""); await loadData();
      await Swal.fire({ icon: "success", title: "Event tersimpan", text: "Perubahan sudah disimpan ke database.", confirmButtonColor: "#15803D" });
    } catch (error) {
      await Swal.fire({ icon: "error", title: "Event gagal disimpan", text: error instanceof Error ? error.message : "Periksa kembali data event.", confirmButtonColor: "#15803D" });
    } finally {
      setActionLoading("");
    }
  }

  async function deleteEvent(event: KaliagetEvent) {
    const confirmed = await confirmDanger({ title: "Hapus event?", text: `${event.title} akan dihapus. Jika sudah memiliki transaksi, event akan diarsipkan.` });
    if (!confirmed) return;
    setActionLoading("Menghapus event...");
    try {
      const response = await fetch(`/api/admin/events/${event.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) return void Swal.fire({ icon: "error", title: "Gagal menghapus event", text: result.error, confirmButtonColor: "#15803D" });
      await loadData();
    } finally {
      setActionLoading("");
    }
  }

  async function approveOrder(orderId: string) {
    setActionLoading("Menyetujui registrasi...");
    try {
      const response = await fetch(`/api/admin/event-orders/${orderId}/approval`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "approve" }) });
      const result = await response.json();
      if (!response.ok) return void Swal.fire({ icon: "error", title: "Registrasi gagal disetujui", text: result.error, confirmButtonColor: "#15803D" });
      await loadData();
    } finally {
      setActionLoading("");
    }
  }

  async function rejectOrder(order: EventOrder) {
    const result = await Swal.fire({ title: order.paymentStatus === "paid" ? "Tolak order berbayar?" : "Tolak registrasi?", text: order.paymentStatus === "paid" ? "Refund harus diproses manual di luar sistem." : "Kuota peserta akan dibuka kembali.", input: "textarea", inputLabel: "Alasan penolakan", inputPlaceholder: "Tuliskan alasan...", showCancelButton: true, confirmButtonText: "Tolak", cancelButtonText: "Batal", confirmButtonColor: "#dc2626", inputValidator: (value) => value.trim() ? undefined : "Alasan wajib diisi." });
    if (!result.isConfirmed) return;
    setActionLoading("Menolak registrasi...");
    try {
      const response = await fetch(`/api/admin/event-orders/${order.id}/approval`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reject", reason: result.value }) });
      const payload = await response.json();
      if (!response.ok) return void Swal.fire({ icon: "error", title: "Registrasi gagal ditolak", text: payload.error, confirmButtonColor: "#15803D" });
      await loadData();
    } finally {
      setActionLoading("");
    }
  }

  async function bulkApprove() {
    if (!eventFilter || statusFilter === "all") {
      await Swal.fire({ icon: "info", title: "Pilih event dan status", text: "Setujui Semua hanya berjalan setelah satu event dan satu status dipilih.", confirmButtonColor: "#15803D" });
      return;
    }
    const eligible = filteredOrders.filter((order) => order.status === "pending_approval" || order.status === "paid_pending_approval");
    if (!eligible.length) return;
    const result = await Swal.fire({ icon: "question", title: `Setujui ${eligible.length} order?`, text: `${eligible.reduce((sum, order) => sum + order.participants.length, 0)} tiket akan diterbitkan dan dikirim melalui email.`, showCancelButton: true, confirmButtonText: "Ya, setujui semua", cancelButtonText: "Batal", confirmButtonColor: "#15803D" });
    if (!result.isConfirmed) return;
    setActionLoading(`Menyetujui ${eligible.length} registrasi...`);
    try {
      const response = await fetch("/api/admin/event-orders/bulk-approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId: eventFilter, status: statusFilter }) });
      const payload = await response.json();
      if (!response.ok) return void Swal.fire({ icon: "error", title: "Persetujuan massal gagal", text: payload.error, confirmButtonColor: "#15803D" });
      await loadData();
      await Swal.fire({ icon: "success", title: `${payload.approved} registrasi disetujui`, text: payload.failed ? `${payload.failed} registrasi gagal diproses.` : "Tiket masuk antrean pengiriman email.", confirmButtonColor: "#15803D" });
    } finally {
      setActionLoading("");
    }
  }

  async function resendOrder(orderId: string) {
    setActionLoading("Mengirim ulang tiket...");
    try {
      const response = await fetch(`/api/admin/event-orders/${orderId}/resend`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "tickets_approved" }) });
      const payload = await response.json();
      await Swal.fire(response.ok ? { icon: "success", title: "Tiket masuk antrean kirim", text: `Status email: ${payload.jobStatus || "queued"}`, confirmButtonColor: "#15803D" } : { icon: "error", title: "Gagal mengirim ulang tiket", text: payload.error, confirmButtonColor: "#15803D" });
    } finally {
      setActionLoading("");
    }
  }

  async function completeRefund(orderId: string) {
    const result = await Swal.fire({ title: "Tandai refund selesai?", input: "textarea", inputLabel: "Catatan/ref transaksi manual", inputPlaceholder: "Contoh: transfer bank tanggal ...", showCancelButton: true, confirmButtonText: "Simpan", cancelButtonText: "Batal", confirmButtonColor: "#15803D", inputValidator: (value) => value.trim().length >= 3 ? undefined : "Catatan minimal 3 karakter." });
    if (!result.isConfirmed) return;
    setActionLoading("Mencatat refund...");
    try {
      const response = await fetch(`/api/admin/event-orders/${orderId}/manual-refund`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note: result.value }) });
      const payload = await response.json();
      if (!response.ok) return void Swal.fire({ icon: "error", title: "Status refund gagal disimpan", text: payload.error, confirmButtonColor: "#15803D" });
      await loadData();
      await Swal.fire({ icon: "success", title: "Refund manual dicatat selesai", confirmButtonColor: "#15803D" });
    } finally {
      setActionLoading("");
    }
  }

  async function checkIn() {
    const normalized = scanCode.trim().toUpperCase();
    if (!normalized) return;
    setActionLoading("Memproses check-in...");
    try {
      const response = await fetch("/api/admin/event-check-in", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId: scanEventId, code: scanCode.trim() }) });
      const payload = await response.json();
      if (!response.ok) { setScanResult(response.status === 409 ? `duplicate:${payload.participant?.name || ""}:${payload.participant?.checkedInAt || ""}` : "invalid"); return; }
      setScanResult(`success:${payload.participant.name}:${payload.participant.ticketTypeName}`);
      setScanCode(""); await loadData();
    } finally {
      setActionLoading("");
    }
  }

  async function togglePublish(id: string) {
    const event = events.find((item) => item.id === id);
    if (!event) return;
    const payload = { ...event, lifecycle: event.lifecycle === "published" ? "draft" : "published", ticketTypes: event.ticketTypes, contact: "", terms: "" };
    setActionLoading(event.lifecycle === "published" ? "Unpublish event..." : "Publish event...");
    try {
      const response = await fetch(`/api/admin/events/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) return void Swal.fire({ icon: "error", title: "Status publikasi gagal diubah", text: result.error, confirmButtonColor: "#15803D" });
      await loadData();
    } finally {
      setActionLoading("");
    }
  }

  async function saveSettings() {
    setActionLoading("Menyimpan pengaturan...");
    try {
      const response = await fetch("/api/admin/event-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ popupEnabled: settings.popupEnabled, popupEventId: settings.popupEventId || null, emailFromName: settings.emailFromName, emailReplyTo: "" }) });
      const payload = await response.json();
      if (!response.ok) return void Swal.fire({ icon: "error", title: "Pengaturan gagal disimpan", text: payload.error, confirmButtonColor: "#15803D" });
      setSettings((current) => ({ ...current, ...payload.settings }));
      await Swal.fire({ icon: "success", title: "Pengaturan tersimpan", confirmButtonColor: "#15803D" });
    } finally {
      setActionLoading("");
    }
  }

  const tabs = [
    { id: "dashboard" as Tab, label: "Dashboard", icon: BarChart3 },
    { id: "events" as Tab, label: "Event", icon: CalendarDays },
    { id: "orders" as Tab, label: "Registrasi", icon: Ticket, count: pendingOrders.length },
    { id: "attendance" as Tab, label: "Kehadiran", icon: QrCode },
    { id: "settings" as Tab, label: "Pengaturan", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-cream">
      <AdminSidebar current="events" />
      <div className="min-h-screen transition-[margin] duration-300 lg:ml-[280px] peer-data-[collapsed=true]/sidebar:lg:ml-[88px]">
        <AdminMobileNavigation current="events" />
        <main className="mx-auto max-w-[1500px] px-4 py-6 pb-32 lg:pb-8">
          <div className="mb-6 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Event management</p><h1 className="mt-2 font-heading text-3xl font-semibold text-primary-dark">Kelola event & peserta</h1><p className="mt-1 text-sm text-ink/50">Kelola publikasi, pembayaran, persetujuan, tiket, email, dan kehadiran.</p></div>
            <div className="flex flex-wrap gap-2">{tabs.map((item) => { const Icon = item.icon; return <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold ${tab === item.id ? "bg-primary text-white" : "bg-white text-ink/60 hover:bg-primary/10"}`}><Icon className="h-4 w-4" /> {item.label}{item.count ? <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] text-white">{item.count}</span> : null}</button>; })}</div>
          </div>

          {tab === "dashboard" && <Dashboard events={events} orders={orders} checkedIn={checkedIn} onOpenOrders={() => setTab("orders")} />}
          {tab === "events" && <EventsTab events={events} onCreate={openCreate} onEdit={openEdit} onDelete={deleteEvent} onTogglePublish={togglePublish} actionLoading={actionLoading} />}
          {tab === "events" && showForm && <EventForm ref={formRef} form={eventForm} setForm={setEventForm} editing={Boolean(editingId)} onSubmit={saveEvent} onClose={() => setShowForm(false)} actionLoading={actionLoading} />}
          {tab === "orders" && <OrdersTab events={events} orders={filteredOrders} search={search} setSearch={setSearch} eventFilter={eventFilter} setEventFilter={setEventFilter} statusFilter={statusFilter} setStatusFilter={setStatusFilter} onApprove={approveOrder} onReject={rejectOrder} onBulkApprove={bulkApprove} onResend={resendOrder} onRefund={completeRefund} actionLoading={actionLoading} />}
          {tab === "attendance" && <AttendanceTab events={events} orders={orders} selectedEventId={scanEventId} setSelectedEventId={setScanEventId} code={scanCode} setCode={setScanCode} cameraOpen={cameraOpen} setCameraOpen={setCameraOpen} result={scanResult} onCheckIn={checkIn} actionLoading={actionLoading} />}
          {tab === "settings" && <SettingsTab events={events} settings={settings} setSettings={setSettings} onSave={saveSettings} actionLoading={actionLoading} />}
        </main>
      </div>
    </div>
  );
}

function Dashboard({ events, orders, checkedIn, onOpenOrders }: { events: KaliagetEvent[]; orders: EventOrder[]; checkedIn: number; onOpenOrders: () => void }) {
  const cards = [
    { label: "Event published", value: events.filter((event) => event.lifecycle === "published").length, icon: CalendarDays, tone: "bg-primary/10 text-primary" },
    { label: "Perlu persetujuan", value: orders.filter((order) => order.status === "pending_approval" || order.status === "paid_pending_approval").length, icon: Clock3, tone: "bg-amber-50 text-amber-700" },
    { label: "Pembayaran diterima", value: orders.filter((order) => order.paymentStatus === "paid").length, icon: CircleDollarSign, tone: "bg-violet-50 text-violet-700" },
    { label: "Sudah hadir", value: checkedIn, icon: UserCheck, tone: "bg-sky-50 text-sky-700" },
  ];
  return <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((card) => { const Icon = card.icon; return <article key={card.label} className="rounded-[24px] border border-primary/10 bg-white p-5 shadow-glass"><span className={`flex h-11 w-11 items-center justify-center rounded-full ${card.tone}`}><Icon className="h-5 w-5" /></span><p className="mt-4 text-3xl font-bold text-primary-dark">{card.value}</p><p className="mt-1 text-sm font-semibold text-ink/55">{card.label}</p></article>; })}</div><div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]"><article className="rounded-[28px] border border-primary/10 bg-white p-6 shadow-glass"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-accent">Antrean admin</p><h2 className="mt-1 text-xl font-semibold text-primary-dark">Registrasi terbaru</h2></div><button onClick={onOpenOrders} className="rounded-full border border-primary/15 px-4 py-2 text-xs font-bold text-primary">Kelola semua</button></div><div className="mt-5 divide-y divide-primary/10">{orders.slice(0, 4).map((order) => <div key={order.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div><strong className="text-sm text-primary-dark">{order.buyerName}</strong><p className="mt-1 text-xs text-ink/45">{order.eventTitle} · {order.participants.length} peserta</p></div><StatusBadge status={order.status} /></div>)}</div></article><article className="rounded-[28px] bg-primary-dark p-6 text-white shadow-natural"><Mail className="h-7 w-7 text-accent-light" /><p className="mt-6 text-xs font-bold uppercase tracking-wide text-white/45">Email sandbox</p><h2 className="mt-2 text-xl font-semibold">Gmail API siap disambungkan</h2><p className="mt-3 text-sm leading-relaxed text-white/65">Invoice saat pembayaran diterima, tiket setelah approval, dan antrean retry sudah divisualkan.</p><span className="mt-6 inline-flex rounded-full bg-white/10 px-4 py-2 text-xs font-semibold">info.ruangcode@gmail.com</span></article></div></div>;
}

function EventsTab({ events, onCreate, onEdit, onDelete, onTogglePublish, actionLoading }: { events: KaliagetEvent[]; onCreate: () => void; onEdit: (event: KaliagetEvent) => void; onDelete: (event: KaliagetEvent) => void; onTogglePublish: (id: string) => void; actionLoading: string }) {
  return (
    <section className="relative">
      {actionLoading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-[26px] bg-white/80 backdrop-blur-sm">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-semibold text-primary-dark">{actionLoading}</p>
        </div>
      )}
      <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="text-2xl font-semibold text-primary-dark">Daftar event</h2><p className="mt-1 text-sm text-ink/45">Kelola banner, tiket, jadwal, kuota, dan publikasi.</p></div><button onClick={onCreate} disabled={!!actionLoading} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4" /> Buat event</button></div><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{events.map((event) => <article key={event.id} className="overflow-hidden rounded-[26px] border border-primary/10 bg-white shadow-glass"><div className="relative aspect-[16/9] overflow-hidden"><img src={event.banner} alt={event.bannerAlt} className="h-full w-full object-cover" /><span className={`absolute left-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-bold ${event.lifecycle === "published" ? "bg-primary text-white" : "bg-white text-ink/60"}`}>{event.lifecycle}</span></div><div className="p-5"><h3 className="text-xl font-semibold text-primary-dark">{event.title}</h3><p className="mt-2 flex items-center gap-2 text-xs text-ink/50"><CalendarDays className="h-4 w-4 text-primary" /> {formatEventDate(event.startAt)}</p><p className="mt-2 flex items-center gap-2 text-xs text-ink/50"><MapPin className="h-4 w-4 text-primary" /> {event.location}</p><div className="mt-4 flex flex-wrap gap-2">{event.ticketTypes.map((ticket) => <span key={ticket.id} className="rounded-full bg-cream px-3 py-1.5 text-[10px] font-bold text-ink/55">{ticket.name} · {remainingTicket(ticket)} sisa</span>)}</div><div className="mt-5 flex gap-2 border-t border-primary/10 pt-4"><button onClick={() => onEdit(event)} disabled={!!actionLoading} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-primary/15 px-3 py-2 text-xs font-bold text-primary disabled:opacity-50"><Edit3 className="h-3.5 w-3.5" /> Edit</button><button onClick={() => onTogglePublish(event.id)} disabled={!!actionLoading} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary/10 px-3 py-2 text-xs font-bold text-primary-dark disabled:opacity-50"><Eye className="h-3.5 w-3.5" /> {event.lifecycle === "published" ? "Unpublish" : "Publish"}</button><button onClick={() => onDelete(event)} disabled={!!actionLoading} aria-label={`Hapus ${event.title}`} className="rounded-full border border-red-100 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div></div></article>)}</div>
    </section>
  );
}

const EventForm = ({ form, setForm, editing, onSubmit, onClose, ref, actionLoading }: { form: typeof EMPTY_EVENT; setForm: React.Dispatch<React.SetStateAction<typeof EMPTY_EVENT>>; editing: boolean; onSubmit: (event: React.FormEvent) => void; onClose: () => void; ref: React.RefObject<HTMLDivElement | null>; actionLoading: string }) => (
  <div ref={ref} className="relative mt-6 rounded-[28px] border border-primary/10 bg-white p-5 shadow-glass sm:p-7">
    {actionLoading && (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-[28px] bg-white/80 backdrop-blur-sm">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-semibold text-primary-dark">{actionLoading}</p>
      </div>
    )}
    <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-accent">Editor event</p><h2 className="mt-1 text-2xl font-semibold text-primary-dark">{editing ? "Edit event" : "Event baru"}</h2></div><button onClick={onClose} disabled={!!actionLoading} className="rounded-full p-2 text-ink/40 hover:bg-ink/5 disabled:opacity-50"><X className="h-5 w-5" /></button></div><form onSubmit={onSubmit} className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]"><div className="grid gap-4 sm:grid-cols-2"><AdminField label="Judul"><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Slug"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input-admin" placeholder="otomatis-dari-judul" disabled={!!actionLoading} /></AdminField><div className="sm:col-span-2"><AdminField label="Ringkasan"><textarea required value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="input-admin min-h-24" disabled={!!actionLoading} /></AdminField></div><div className="sm:col-span-2"><AdminField label="Deskripsi"><textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-admin min-h-32" disabled={!!actionLoading} /></AdminField></div><AdminField label="Lokasi"><input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Alamat"><input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Mulai event"><input type="datetime-local" required value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Selesai event"><input type="datetime-local" required value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Registrasi dibuka"><input type="datetime-local" required value={form.registrationStart} onChange={(e) => setForm({ ...form, registrationStart: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Registrasi ditutup"><input type="datetime-local" required value={form.registrationEnd} onChange={(e) => setForm({ ...form, registrationEnd: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField></div><aside className="space-y-5"><ImageField label="Banner event" value={form.banner} onChange={(banner) => setForm({ ...form, banner })} /><AdminField label="Alt text banner"><input required value={form.bannerAlt} onChange={(e) => setForm({ ...form, bannerAlt: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Mode harga"><select value={form.pricingMode} onChange={(e) => setForm({ ...form, pricingMode: e.target.value as "free" | "paid", ticketTypes: form.ticketTypes.map((ticket) => ({ ...ticket, price: e.target.value === "free" ? 0 : ticket.price })) })} className="input-admin" disabled={!!actionLoading}><option value="paid">Berbayar</option><option value="free">Gratis</option></select></AdminField><div><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wide text-ink/45">Kategori tiket</span><button type="button" onClick={() => setForm({ ...form, ticketTypes: [...form.ticketTypes, { id: `new-${Date.now()}`, name: `Kategori ${form.ticketTypes.length + 1}`, price: 0, quota: 20, reserved: 0, active: true }] })} disabled={!!actionLoading} className="text-xs font-bold text-primary disabled:opacity-50">+ Tambah</button></div><div className="mt-2 grid gap-2">{form.ticketTypes.map((ticket, index) => <div key={ticket.id} className="rounded-xl border border-primary/10 bg-cream/50 p-3"><input value={ticket.name} onChange={(e) => setForm({ ...form, ticketTypes: form.ticketTypes.map((item, itemIndex) => itemIndex === index ? { ...item, name: e.target.value } : item) })} className="input-admin" placeholder="Nama kategori" disabled={!!actionLoading} /><div className="mt-2 grid grid-cols-2 gap-2"><input type="number" min="0" disabled={form.pricingMode === "free" || !!actionLoading} value={ticket.price} onChange={(e) => setForm({ ...form, ticketTypes: form.ticketTypes.map((item, itemIndex) => itemIndex === index ? { ...item, price: Number(e.target.value) } : item) })} className="input-admin" placeholder="Harga" /><input type="number" min="1" value={ticket.quota} onChange={(e) => setForm({ ...form, ticketTypes: form.ticketTypes.map((item, itemIndex) => itemIndex === index ? { ...item, quota: Number(e.target.value) } : item) })} className="input-admin" placeholder="Kuota" disabled={!!actionLoading} /></div>{form.ticketTypes.length > 1 && <button type="button" onClick={() => setForm({ ...form, ticketTypes: form.ticketTypes.filter((_, itemIndex) => itemIndex !== index) })} disabled={!!actionLoading} className="mt-2 text-[10px] font-bold text-red-500 disabled:opacity-50">Hapus kategori</button>}</div>)}</div></div><button type="submit" disabled={!!actionLoading} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><Check className="h-4 w-4" /> Simpan event</button></aside></form></div>
);

function OrdersTab({ events, orders, search, setSearch, eventFilter, setEventFilter, statusFilter, setStatusFilter, onApprove, onReject, onBulkApprove, onResend, onRefund, actionLoading }: { events: KaliagetEvent[]; orders: EventOrder[]; search: string; setSearch: (value: string) => void; eventFilter: string; setEventFilter: (value: string) => void; statusFilter: EventOrderStatus | "all"; setStatusFilter: (value: EventOrderStatus | "all") => void; onApprove: (id: string) => void; onReject: (order: EventOrder) => void; onBulkApprove: () => void; onResend: (id: string) => void; onRefund: (id: string) => void; actionLoading: string }) {
  return (
    <section className="relative">
      {/* Full-tab loading overlay */}
      {actionLoading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-[24px] bg-white/80 backdrop-blur-sm">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-semibold text-primary-dark">{actionLoading}</p>
        </div>
      )}

      <div className="rounded-[24px] border border-primary/10 bg-white p-4 shadow-glass"><div className="grid gap-3 lg:grid-cols-[1fr_260px_260px_auto]"><div className="relative"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari order, pembeli, email, peserta..." className="input-admin pl-11" /></div><select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className="input-admin"><option value="">Semua event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as EventOrderStatus | "all")} className="input-admin"><option value="all">Semua status</option>{Object.entries(EVENT_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button onClick={onBulkApprove} disabled={!!actionLoading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-white disabled:opacity-50"><CheckCircle2 className="h-4 w-4" /> Setujui Semua</button></div><p className="mt-3 text-xs text-ink/40">{orders.length} hasil · Setujui Semua memerlukan satu event dan satu status sumber.</p></div>
      <div className="mt-5 grid gap-4">{orders.length ? orders.map((order) => <article key={order.id} className="rounded-[24px] border border-primary/10 bg-white p-5 shadow-glass"><div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between"><div><div className="flex flex-wrap items-center gap-2"><strong className="text-lg text-primary-dark">{order.buyerName}</strong><StatusBadge status={order.status} /></div><p className="mt-1 text-xs font-semibold text-accent">{order.orderNumber}</p><p className="mt-3 text-sm text-ink/60">{order.eventTitle} · {order.participants.length} peserta · {formatRupiah(order.total)}</p><p className="mt-1 text-xs text-ink/40">{order.email} · {order.whatsapp}{order.community ? ` · ${order.community}` : ""}</p><div className="mt-3 flex flex-wrap gap-2">{order.participants.map((participant) => <span key={participant.id} className="rounded-full bg-cream px-3 py-1.5 text-[10px] font-bold text-ink/55">{participant.name} · {participant.ticketTypeName}</span>)}</div></div><div className="flex flex-wrap gap-2">{(order.status === "pending_approval" || order.status === "paid_pending_approval") && <><button onClick={() => onApprove(order.id)} disabled={!!actionLoading} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><CheckCircle2 className="h-4 w-4" /> Setujui</button><button onClick={() => onReject(order)} disabled={!!actionLoading} className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2.5 text-xs font-bold text-red-600 disabled:opacity-50"><XCircle className="h-4 w-4" /> Tolak</button></>}{order.invoiceNumber && <a href={`/api/admin/event-orders/${order.id}/invoice`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 px-4 py-2.5 text-xs font-bold text-primary-dark"><ReceiptText className="h-4 w-4" /> Invoice</a>}{order.status === "approved" && <button onClick={() => onResend(order.id)} disabled={!!actionLoading} className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 px-4 py-2.5 text-xs font-bold text-primary-dark disabled:opacity-50"><Send className="h-4 w-4" /> Kirim ulang</button>}{order.status === "rejected_refund_required" && <button onClick={() => onRefund(order.id)} disabled={!!actionLoading} className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-4 py-2.5 text-xs font-bold text-orange-800 disabled:opacity-50"><CircleDollarSign className="h-4 w-4" /> Refund selesai</button>}</div></div></article>) : <Empty text="Tidak ada registrasi sesuai filter." />}</div>
    </section>
  );
}

function AttendanceTab({ events, orders, selectedEventId, setSelectedEventId, code, setCode, cameraOpen, setCameraOpen, result, onCheckIn, actionLoading }: { events: KaliagetEvent[]; orders: EventOrder[]; selectedEventId: string; setSelectedEventId: (value: string) => void; code: string; setCode: (value: string) => void; cameraOpen: boolean; setCameraOpen: (value: boolean) => void; result: string | null; onCheckIn: () => void; actionLoading: string }) {
  const attendees = orders.filter((order) => order.eventId === selectedEventId && order.status === "approved").flatMap((order) => order.participants);
  const sample = attendees.find((item) => item.ticketCode)?.ticketCode ?? "KAG-HAR-7X29Q";
  return <section className="relative grid gap-6 xl:grid-cols-[440px_1fr]">
    {actionLoading && (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-[28px] bg-white/80 backdrop-blur-sm">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-semibold text-primary-dark">{actionLoading}</p>
      </div>
    )}
    <div className="rounded-[28px] border border-primary/10 bg-white p-5 shadow-glass"><p className="text-xs font-bold uppercase tracking-wide text-accent">QR check-in</p><h2 className="mt-1 text-2xl font-semibold text-primary-dark">Pindai tiket peserta</h2><select value={selectedEventId} onChange={(e) => { setSelectedEventId(e.target.value); setCode(""); }} className="input-admin mt-5" disabled={!!actionLoading}>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select><div className="mt-4 overflow-hidden rounded-2xl bg-primary-dark"><EventCameraScanner active={cameraOpen} onOpen={() => setCameraOpen(true)} onCode={setCode} /></div><div className="mt-4 flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onCheckIn()} placeholder="Kode tiket" className="input-admin font-mono uppercase" disabled={!!actionLoading} /><button onClick={onCheckIn} disabled={!!actionLoading} className="rounded-xl bg-primary px-4 text-white disabled:opacity-50"><ChevronRight className="h-5 w-5" /></button></div><button onClick={() => setCode(sample)} disabled={!!actionLoading} className="mt-2 text-xs font-bold text-primary disabled:opacity-50">Isi kode dari daftar: {sample}</button>{result && <ScanResult result={result} />}</div><div className="rounded-[28px] border border-primary/10 bg-white p-5 shadow-glass"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-accent">Daftar kehadiran</p><h2 className="mt-1 text-2xl font-semibold text-primary-dark">{attendees.filter((item) => item.checkedInAt).length}/{attendees.length} hadir</h2></div><RefreshCw className={`h-5 w-5 text-primary ${actionLoading ? "animate-spin" : ""}`} /></div><div className="mt-5 grid gap-3">{attendees.length ? attendees.map((participant) => <div key={participant.id} className="flex items-center justify-between gap-3 rounded-2xl bg-cream/60 p-4"><div className="flex items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-full ${participant.checkedInAt ? "bg-primary text-white" : "bg-white text-ink/35"}`}>{participant.checkedInAt ? <Check className="h-5 w-5" /> : <Users className="h-5 w-5" />}</span><div><strong className="text-sm text-primary-dark">{participant.name}</strong><p className="mt-1 text-xs text-ink/40">{participant.ticketTypeName} · {participant.ticketCode}</p></div></div><span className={`rounded-full px-3 py-1 text-[10px] font-bold ${participant.checkedInAt ? "bg-primary/10 text-primary" : "bg-white text-ink/40"}`}>{participant.checkedInAt ? "Hadir" : "Belum hadir"}</span></div>) : <Empty text="Belum ada tiket approved pada event ini." />}</div></div></section>;
}

function SettingsTab({ events, settings, setSettings, onSave, actionLoading }: { events: KaliagetEvent[]; settings: typeof DEFAULT_EVENT_SETTINGS; setSettings: React.Dispatch<React.SetStateAction<typeof DEFAULT_EVENT_SETTINGS>>; onSave: () => void; actionLoading: string }) {

  return <section className="relative grid gap-6 xl:grid-cols-2">
    {actionLoading && (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-[28px] bg-white/80 backdrop-blur-sm">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-semibold text-primary-dark">{actionLoading}</p>
      </div>
    )}
    <article className="rounded-[28px] border border-primary/10 bg-white p-6 shadow-glass">
      <ImageIcon className="h-6 w-6 text-primary" /><h2 className="mt-4 text-xl font-semibold text-primary-dark">Popup homepage</h2><p className="mt-2 text-sm text-ink/50">Pilih satu event dan tampilkan sekali per sesi browser.</p>
      <label className="mt-5 flex items-center justify-between rounded-2xl bg-cream/60 p-4"><span className="text-sm font-semibold text-primary-dark">Aktifkan popup</span><input type="checkbox" checked={settings.popupEnabled} onChange={(e) => setSettings({ ...settings, popupEnabled: e.target.checked })} disabled={!!actionLoading} className="h-5 w-5 accent-primary disabled:opacity-50" /></label>
      <select value={settings.popupEventId} onChange={(e) => setSettings({ ...settings, popupEventId: e.target.value })} disabled={!settings.popupEnabled || !!actionLoading} className="input-admin mt-4 disabled:opacity-50"><option value="">Pilih event</option>{events.filter((event) => event.lifecycle === "published").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select>
    </article>
    <article className="rounded-[28px] border border-primary/10 bg-white p-6 shadow-glass">
      <Mail className="h-6 w-6 text-primary" /><div className="mt-4 flex items-center gap-2"><h2 className="text-xl font-semibold text-primary-dark">Email transaksional</h2><span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold text-amber-700">{settings.emailEnvironment}</span></div>
      <p className="mt-2 text-sm text-ink/50">Secret OAuth disimpan di environment server dan tidak ditampilkan di admin.</p>
      <div className="mt-5 grid gap-4"><AdminField label="Nama pengirim"><input value={settings.emailFromName} onChange={(e) => setSettings({ ...settings, emailFromName: e.target.value })} className="input-admin" disabled={!!actionLoading} /></AdminField><AdminField label="Email pengirim"><input value={settings.emailFromAddress} readOnly className="input-admin bg-cream/60" disabled={!!actionLoading} /></AdminField><div className="rounded-2xl border border-sky-100 bg-sky-50 p-4 text-xs leading-relaxed text-sky-800"><strong>Ganti email tanpa ubah kode</strong><br />Ubah environment sender dan refresh token OAuth, deploy ulang, uji kirim, lalu cabut akses akun lama.</div><button onClick={onSave} disabled={!!actionLoading} className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Simpan pengaturan</button></div>
    </article>
  </section>;
}

function StatusBadge({ status }: { status: EventOrderStatus }) { return <span className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-bold ring-1 ${EVENT_STATUS_STYLES[status]}`}>{EVENT_STATUS_LABELS[status]}</span>; }
function AdminField({ label, children }: { label: string; children: React.ReactNode }) { return <label><span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink/45">{label}</span>{children}</label>; }
function Empty({ text }: { text: string }) { return <div className="rounded-2xl border border-dashed border-primary/15 bg-white p-8 text-center text-sm text-ink/45">{text}</div>; }
function ScanResult({ result }: { result: string }) { const [kind, name, detail] = result.split(":"); const success = kind === "success"; return <div className={`mt-4 rounded-2xl p-4 ${success ? "bg-primary/10 text-primary-dark" : kind === "duplicate" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`}><div className="flex items-start gap-3">{success ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertCircle className="h-5 w-5 shrink-0" />}<div><strong className="text-sm">{success ? "Check-in berhasil" : kind === "duplicate" ? "Tiket sudah digunakan" : "Tiket tidak valid"}</strong>{name && <p className="mt-1 text-xs opacity-75">{name}{detail ? ` · ${detail}` : ""}</p>}</div></div></div>; }
