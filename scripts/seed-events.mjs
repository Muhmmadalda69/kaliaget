// Seeds the initial Event catalog shown by the frontend prototype.
// Safe to rerun: events and ticket categories are upserted by slug/name.
import { join } from "node:path";
import mongoose from "mongoose";

try { process.loadEnvFile(join(process.cwd(), ".env")); } catch { console.warn("No .env file found - relying on environment vars."); }
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set.");

const Event = mongoose.models.Event || mongoose.model("Event", new mongoose.Schema({ title: String, slug: { type: String, unique: true }, summary: String, description: String, banner: String, bannerAlt: String, location: String, address: String, startAt: Date, endAt: Date, registrationStart: Date, registrationEnd: Date, pricingMode: String, lifecycle: String, featured: Boolean, popupEligible: Boolean, highlights: [String], contact: String, terms: String }, { timestamps: true }));
const Ticket = mongoose.models.EventTicketType || mongoose.model("EventTicketType", new mongoose.Schema({ event: mongoose.Schema.Types.ObjectId, name: String, price: Number, quota: Number, reserved: Number, active: Boolean, sortOrder: Number, salesStart: Date, salesEnd: Date }, { timestamps: true }));
const Setting = mongoose.models.EventSetting || mongoose.model("EventSetting", new mongoose.Schema({ key: { type: String, unique: true }, popupEnabled: Boolean, popupEventId: mongoose.Schema.Types.ObjectId, emailFromName: String, emailReplyTo: String }, { timestamps: true }));

const events = [
  {
    slug: "festival-panen-dan-harmoni-2026", title: "Festival Panen & Harmoni 2026",
    summary: "Sehari merayakan panen organik lewat musik, pangan lokal, lokakarya, dan perjumpaan komunitas.",
    description: "Festival Panen & Harmoni mempertemukan petani, musisi, perajin, dan keluarga dalam satu ruang hidup. Nikmati pertunjukan akustik, tur kebun, pasar pangan lokal, serta kelas singkat yang bisa diikuti semua usia.",
    banner: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1600&q=85", bannerAlt: "Festival musik terbuka di ruang hijau", location: "Kaliaget Organik Space", address: "Desa Kaliaget, Indonesia",
    startAt: "2026-08-23T09:00:00+07:00", endAt: "2026-08-23T21:00:00+07:00", registrationStart: "2026-07-01T00:00:00+07:00", registrationEnd: "2026-08-22T23:00:00+07:00",
    pricingMode: "paid", lifecycle: "published", featured: true, popupEligible: true,
    highlights: ["Panggung musik akustik dan kolaborasi komunitas", "Pasar tani, pangan lokal, dan produk kriya", "Tur kebun serta kelas organik untuk keluarga"],
    tickets: [{ name: "Presale", price: 75000, quota: 40 }, { name: "Regular", price: 100000, quota: 60 }, { name: "Supporter", price: 150000, quota: 20 }],
  },
  {
    slug: "kelas-kompos-rumahan", title: "Kelas Kompos Rumahan",
    summary: "Belajar mengubah sisa dapur menjadi kompos sehat dengan metode sederhana yang bisa langsung dipraktikkan.",
    description: "Kelas kecil dan praktis bersama tim kebun Kaliaget. Peserta akan memahami bahan hijau-cokelat, kelembapan, aerasi, dan cara menangani masalah kompos yang paling sering terjadi.",
    banner: "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1600&q=85", bannerAlt: "Tangan memegang tanah kompos yang subur", location: "Rumah Belajar Kaliaget", address: "Kebun Timur, Kaliaget",
    startAt: "2026-09-12T08:30:00+07:00", endAt: "2026-09-12T12:00:00+07:00", registrationStart: "2026-07-15T00:00:00+07:00", registrationEnd: "2026-09-10T23:00:00+07:00",
    pricingMode: "free", lifecycle: "published", featured: true, popupEligible: false,
    highlights: ["Praktik langsung membuat kompos", "Bahan belajar dan konsumsi tersedia", "Terbuka untuk pemula"],
    tickets: [{ name: "Peserta", price: 0, quota: 25 }],
  },
  {
    slug: "pasar-tani-senja", title: "Pasar Tani Senja",
    summary: "Temui petani lokal, nikmati pangan segar, dan dengarkan sesi musik kecil menjelang matahari terbenam.",
    description: "Pasar bulanan Kaliaget hadir dengan hasil panen organik, makanan rumahan, bibit, serta pertunjukan akustik. Registrasi membantu kami memperkirakan kebutuhan ruang dan konsumsi.",
    banner: "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1600&q=85", bannerAlt: "Pasar sayur dan buah segar", location: "Pelataran Kaliaget", address: "Desa Kaliaget, Indonesia",
    startAt: "2026-10-03T15:00:00+07:00", endAt: "2026-10-03T20:00:00+07:00", registrationStart: "2026-08-01T00:00:00+07:00", registrationEnd: "2026-10-02T20:00:00+07:00",
    pricingMode: "free", lifecycle: "published", featured: false, popupEligible: false,
    highlights: ["Pasar hasil kebun", "Kuliner lokal", "Musik akustik senja"], tickets: [{ name: "Registrasi Umum", price: 0, quota: 80 }],
  },
];

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
let popupEventId = null;
for (const source of events) {
  const { tickets, ...eventData } = source;
  const event = await Event.findOneAndUpdate({ slug: source.slug }, { $set: eventData }, { upsert: true, new: true });
  if (source.popupEligible) popupEventId = event._id;
  for (let index = 0; index < tickets.length; index++) {
    const ticket = tickets[index];
    await Ticket.findOneAndUpdate({ event: event._id, name: ticket.name }, { $set: { ...ticket, active: true, sortOrder: index }, $setOnInsert: { reserved: 0 } }, { upsert: true, new: true });
  }
  console.log(`Seeded: ${event.title}`);
}
await Setting.findOneAndUpdate({ key: "main" }, { $setOnInsert: { popupEnabled: true, popupEventId, emailFromName: "Kaliaget Event", emailReplyTo: "info.ruangcode@gmail.com" } }, { upsert: true });
await mongoose.disconnect();
console.log("Event seed complete.");
