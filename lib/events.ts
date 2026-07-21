export type EventLifecycle = "draft" | "published" | "closed" | "archived";
export type EventPricingMode = "free" | "paid";
export type EventOrderStatus =
  | "payment_pending"
  | "payment_expired"
  | "payment_failed"
  | "pending_approval"
  | "paid_pending_approval"
  | "approved"
  | "rejected"
  | "rejected_refund_required"
  | "refunded_manual";

export type EventTicketType = {
  id: string;
  name: string;
  price: number;
  quota: number;
  reserved: number;
  active: boolean;
};

export type KaliagetEvent = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  banner: string;
  bannerAlt: string;
  location: string;
  address: string;
  startAt: string;
  endAt: string;
  registrationStart: string;
  registrationEnd: string;
  pricingMode: EventPricingMode;
  lifecycle: EventLifecycle;
  featured: boolean;
  popupEligible: boolean;
  ticketTypes: EventTicketType[];
  highlights: string[];
};

export type EventParticipant = {
  id: string;
  name: string;
  ticketTypeId: string;
  ticketTypeName: string;
  ticketCode?: string;
  qrPayload?: string;
  checkedInAt?: string;
};

export type EventOrder = {
  id: string;
  orderNumber: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  buyerName: string;
  email: string;
  whatsapp: string;
  community?: string;
  status: EventOrderStatus;
  paymentStatus: "not_required" | "pending" | "paid" | "expired" | "failed";
  pricingMode?: "free" | "paid";
  total: number;
  createdAt: string;
  paidAt?: string;
  approvedAt?: string;
  invoiceNumber?: string;
  participants: EventParticipant[];
};

export const EVENT_STATUS_LABELS: Record<EventOrderStatus, string> = {
  payment_pending: "Menunggu pembayaran",
  payment_expired: "Pembayaran kedaluwarsa",
  payment_failed: "Pembayaran gagal",
  pending_approval: "Menunggu persetujuan",
  paid_pending_approval: "Sudah bayar · Menunggu persetujuan",
  approved: "Disetujui · Tiket terbit",
  rejected: "Ditolak",
  rejected_refund_required: "Ditolak · Refund manual",
  refunded_manual: "Refund manual selesai",
};

export const EVENT_STATUS_STYLES: Record<EventOrderStatus, string> = {
  payment_pending: "bg-amber-50 text-amber-700 ring-amber-200",
  payment_expired: "bg-slate-100 text-slate-600 ring-slate-200",
  payment_failed: "bg-red-50 text-red-600 ring-red-200",
  pending_approval: "bg-sky-50 text-sky-700 ring-sky-200",
  paid_pending_approval: "bg-violet-50 text-violet-700 ring-violet-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-red-50 text-red-600 ring-red-200",
  rejected_refund_required: "bg-orange-50 text-orange-700 ring-orange-200",
  refunded_manual: "bg-teal-50 text-teal-700 ring-teal-200",
};

export const MOCK_EVENTS: KaliagetEvent[] = [
  {
    id: "evt-harmoni-2026",
    slug: "festival-panen-dan-harmoni-2026",
    title: "Festival Panen & Harmoni 2026",
    summary:
      "Sehari merayakan panen organik lewat musik, pangan lokal, lokakarya, dan perjumpaan komunitas.",
    description:
      "Festival Panen & Harmoni mempertemukan petani, musisi, perajin, dan keluarga dalam satu ruang hidup. Nikmati pertunjukan akustik, tur kebun, pasar pangan lokal, serta kelas singkat yang bisa diikuti semua usia.",
    banner:
      "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1600&q=85",
    bannerAlt: "Festival musik terbuka di ruang hijau",
    location: "Kaliaget Organik Space",
    address: "Desa Kaliaget, Indonesia",
    startAt: "2026-08-23T09:00:00+07:00",
    endAt: "2026-08-23T21:00:00+07:00",
    registrationStart: "2026-07-01T00:00:00+07:00",
    registrationEnd: "2026-08-22T23:00:00+07:00",
    pricingMode: "paid",
    lifecycle: "published",
    featured: true,
    popupEligible: true,
    highlights: [
      "Panggung musik akustik dan kolaborasi komunitas",
      "Pasar tani, pangan lokal, dan produk kriya",
      "Tur kebun serta kelas organik untuk keluarga",
    ],
    ticketTypes: [
      { id: "harmoni-presale", name: "Presale", price: 75000, quota: 40, reserved: 31, active: true },
      { id: "harmoni-regular", name: "Regular", price: 100000, quota: 60, reserved: 18, active: true },
      { id: "harmoni-supporter", name: "Supporter", price: 150000, quota: 20, reserved: 7, active: true },
    ],
  },
  {
    id: "evt-kompos-2026",
    slug: "kelas-kompos-rumahan",
    title: "Kelas Kompos Rumahan",
    summary:
      "Belajar mengubah sisa dapur menjadi kompos sehat dengan metode sederhana yang bisa langsung dipraktikkan.",
    description:
      "Kelas kecil dan praktis bersama tim kebun Kaliaget. Peserta akan memahami bahan hijau-cokelat, kelembapan, aerasi, dan cara menangani masalah kompos yang paling sering terjadi.",
    banner:
      "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1600&q=85",
    bannerAlt: "Tangan memegang tanah kompos yang subur",
    location: "Rumah Belajar Kaliaget",
    address: "Kebun Timur, Kaliaget",
    startAt: "2026-09-12T08:30:00+07:00",
    endAt: "2026-09-12T12:00:00+07:00",
    registrationStart: "2026-07-15T00:00:00+07:00",
    registrationEnd: "2026-09-10T23:00:00+07:00",
    pricingMode: "free",
    lifecycle: "published",
    featured: true,
    popupEligible: false,
    highlights: [
      "Praktik langsung membuat kompos",
      "Bahan belajar dan konsumsi tersedia",
      "Terbuka untuk pemula",
    ],
    ticketTypes: [
      { id: "kompos-umum", name: "Peserta", price: 0, quota: 25, reserved: 19, active: true },
    ],
  },
  {
    id: "evt-pasar-2026",
    slug: "pasar-tani-senja",
    title: "Pasar Tani Senja",
    summary:
      "Temui petani lokal, nikmati pangan segar, dan dengarkan sesi musik kecil menjelang matahari terbenam.",
    description:
      "Pasar bulanan Kaliaget hadir dengan hasil panen organik, makanan rumahan, bibit, serta pertunjukan akustik. Registrasi membantu kami memperkirakan kebutuhan ruang dan konsumsi.",
    banner:
      "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1600&q=85",
    bannerAlt: "Pasar sayur dan buah segar",
    location: "Pelataran Kaliaget",
    address: "Desa Kaliaget, Indonesia",
    startAt: "2026-10-03T15:00:00+07:00",
    endAt: "2026-10-03T20:00:00+07:00",
    registrationStart: "2026-08-01T00:00:00+07:00",
    registrationEnd: "2026-10-02T20:00:00+07:00",
    pricingMode: "free",
    lifecycle: "published",
    featured: false,
    popupEligible: false,
    highlights: ["Pasar hasil kebun", "Kuliner lokal", "Musik akustik senja"],
    ticketTypes: [
      { id: "pasar-umum", name: "Registrasi Umum", price: 0, quota: 80, reserved: 46, active: true },
    ],
  },
];

export const MOCK_EVENT_ORDERS: EventOrder[] = [
  {
    id: "ord-001",
    orderNumber: "EVT-2607-0001",
    eventId: "evt-harmoni-2026",
    eventTitle: "Festival Panen & Harmoni 2026",
    eventSlug: "festival-panen-dan-harmoni-2026",
    buyerName: "Alya Pramesti",
    email: "alya@example.com",
    whatsapp: "081234567801",
    community: "Kolektif Tumbuh",
    status: "paid_pending_approval",
    paymentStatus: "paid",
    total: 150000,
    createdAt: "2026-07-18T10:15:00+07:00",
    paidAt: "2026-07-18T10:21:00+07:00",
    invoiceNumber: "INV-EVT-2607-0001",
    participants: [
      { id: "part-001", name: "Alya Pramesti", ticketTypeId: "harmoni-presale", ticketTypeName: "Presale" },
      { id: "part-002", name: "Nadira Ayu", ticketTypeId: "harmoni-presale", ticketTypeName: "Presale" },
    ],
  },
  {
    id: "ord-002",
    orderNumber: "EVT-2607-0002",
    eventId: "evt-kompos-2026",
    eventTitle: "Kelas Kompos Rumahan",
    eventSlug: "kelas-kompos-rumahan",
    buyerName: "Bagus Wiratama",
    email: "bagus@example.com",
    whatsapp: "081234567802",
    status: "pending_approval",
    paymentStatus: "not_required",
    total: 0,
    createdAt: "2026-07-19T08:30:00+07:00",
    participants: [
      { id: "part-003", name: "Bagus Wiratama", ticketTypeId: "kompos-umum", ticketTypeName: "Peserta" },
    ],
  },
  {
    id: "ord-003",
    orderNumber: "EVT-2607-0003",
    eventId: "evt-harmoni-2026",
    eventTitle: "Festival Panen & Harmoni 2026",
    eventSlug: "festival-panen-dan-harmoni-2026",
    buyerName: "Citra Maheswari",
    email: "citra@example.com",
    whatsapp: "081234567803",
    community: "Ruang Sore",
    status: "approved",
    paymentStatus: "paid",
    total: 100000,
    createdAt: "2026-07-16T14:00:00+07:00",
    paidAt: "2026-07-16T14:08:00+07:00",
    approvedAt: "2026-07-17T09:15:00+07:00",
    invoiceNumber: "INV-EVT-2607-0003",
    participants: [
      {
        id: "part-004",
        name: "Citra Maheswari",
        ticketTypeId: "harmoni-regular",
        ticketTypeName: "Regular",
        ticketCode: "KAG-HAR-7X29Q",
      },
    ],
  },
  {
    id: "ord-004",
    orderNumber: "EVT-2607-0004",
    eventId: "evt-harmoni-2026",
    eventTitle: "Festival Panen & Harmoni 2026",
    eventSlug: "festival-panen-dan-harmoni-2026",
    buyerName: "Dimas Putra",
    email: "dimas@example.com",
    whatsapp: "081234567804",
    status: "payment_pending",
    paymentStatus: "pending",
    total: 150000,
    createdAt: "2026-07-20T11:20:00+07:00",
    participants: [
      { id: "part-005", name: "Dimas Putra", ticketTypeId: "harmoni-supporter", ticketTypeName: "Supporter" },
    ],
  },
];

export const DEFAULT_EVENT_SETTINGS = {
  popupEnabled: true,
  popupEventId: "evt-harmoni-2026",
  emailFromName: "Kaliaget Event",
  emailFromAddress: "info.ruangcode@gmail.com",
  emailEnvironment: "Sandbox",
};

export function formatEventDate(startAt: string, endAt?: string) {
  const start = new Date(startAt);
  const end = endAt ? new Date(endAt) : null;
  const date = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(start);
  const startTime = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(start);
  const endTime = end
    ? new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(end)
    : "";
  return `${date} · ${startTime}${endTime ? `–${endTime}` : ""} WIB`;
}

export function formatRupiah(value: number) {
  if (value === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function eventStartingPrice(event: KaliagetEvent) {
  const activePrices = event.ticketTypes
    .filter((ticket) => ticket.active)
    .map((ticket) => ticket.price);
  return activePrices.length ? Math.min(...activePrices) : 0;
}

export function remainingTicket(ticket: EventTicketType) {
  return Math.max(ticket.quota - ticket.reserved, 0);
}

export function findEvent(slug: string) {
  return MOCK_EVENTS.find((event) => event.slug === slug);
}
