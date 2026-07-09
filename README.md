# Kaliaget Organik Farm 🌱

Website landing page **3D** untuk komunitas pertanian organik **Kaliaget Organik Farm**
beserta ruang seni & musik **Kaliaget Organik Space** — lengkap dengan **CMS**
untuk mengubah seluruh konten halaman depan tanpa menyentuh kode.

Dibangun dengan **Next.js 15 (App Router)**, **MongoDB**, **React Three Fiber**
dan **Tailwind CSS**.

---

## ✨ Fitur

- **Hero modern** — komposisi collage foto pertanian organik dengan bingkai
  organik, kartu kaca melayang, dan elemen dekoratif (semua gambar dapat diganti
  lewat CMS).
- **CMS fleksibel** — setiap bagian (hero, tentang, pertanian, komunitas,
  Organik Space, galeri, testimoni, kontak, footer) dapat diedit lewat panel
  admin. Termasuk menambah / menghapus item array (fitur, foto galeri, dsb).
- **Gambar: tautan _atau_ unggah** — setiap field gambar di CMS bisa diisi
  dengan menempel URL **atau** mengunggah berkas dari komputer (JPG/PNG/WebP/
  GIF/SVG/AVIF, maks 5 MB). Berkas disimpan di MongoDB dan dilayani lewat
  `/api/media/<id>`, sehingga upload tetap berfungsi di hosting serverless
  seperti Vercel.
- **Modern & responsif** — desain "Organic Biophilic", mobile friendly, mengikuti
  kaidah aksesibilitas (kontras, focus ring, `prefers-reduced-motion`).
- **Aman** — autentikasi admin JWT (cookie `httpOnly`), kata sandi di-hash dengan
  bcrypt, validasi input dengan Zod, header keamanan, dan proteksi rute via
  middleware.
- **Tahan gagal** — bila database kosong / tidak tersedia, situs otomatis memakai
  konten bawaan (`lib/default-content.json`).

---

## 🚀 Menjalankan Secara Lokal

### 1. Prasyarat
- Node.js 18.18+ (diuji pada Node 24)
- MongoDB — salah satu dari:
  - **Lokal**: jalankan `mongod` (default `mongodb://127.0.0.1:27017`), atau
  - **MongoDB Atlas**: buat cluster gratis dan salin connection string-nya.

### 2. Konfigurasi environment
Salin `.env.example` menjadi `.env` lalu sesuaikan:

```bash
cp .env.example .env
```

```env
MONGODB_URI=mongodb://127.0.0.1:27017/kaliaget
AUTH_SECRET=<string acak panjang>
SEED_ADMIN_EMAIL=admin@kaliaget.org
SEED_ADMIN_PASSWORD=ChangeMe123!
```

Buat `AUTH_SECRET` acak:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Install dependency

```bash
npm install
```

### 4. Isi database (konten default + akun admin)

```bash
npm run seed
```

Perintah ini menanam konten bawaan dan membuat satu akun admin sesuai
`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

### 5. Jalankan

```bash
npm run dev
```

- Situs publik → http://localhost:3000
- Panel CMS  → http://localhost:3000/admin  (login dengan kredensial admin)

---

## 🗂️ Struktur Proyek

```
app/
  layout.tsx            # root layout + metadata dinamis dari CMS
  page.tsx              # halaman publik (server component, ambil konten dari DB)
  globals.css           # Tailwind + tema Organic Biophilic
  admin/
    login/page.tsx      # halaman login CMS
    page.tsx            # dashboard editor CMS
  api/
    auth/login          # POST — login admin (set cookie sesi)
    auth/logout         # POST — logout
    content             # GET/PUT — baca & simpan konten (PUT dilindungi)
    contact             # POST — simpan pesan dari form kontak
    upload              # POST — unggah gambar ke MongoDB (dilindungi)
    media/[id]          # GET  — layani gambar dari MongoDB (publik)
components/
  Icon.tsx              # pemetaan nama ikon -> Lucide SVG
  sections/*            # komponen tiap bagian landing page
  admin/JsonEditor.tsx  # editor rekursif fleksibel untuk CMS
  admin/ImageField.tsx  # field gambar: tautan atau unggah
lib/
  mongodb.ts            # koneksi MongoDB (cached)
  models/               # skema Mongoose (SiteContent, User, ContactMessage, Media)
  session.ts            # JWT (edge-safe, dipakai middleware)
  auth.ts               # hashing bcrypt (Node-only)
  content.ts            # baca/tulis konten + fallback default
  validation.ts         # skema Zod
  default-content.json  # konten bawaan situs
  types.ts              # tipe TypeScript konten
middleware.ts           # proteksi /admin, /api/content, /api/upload
scripts/seed.mjs        # skrip seeding
```

---

## 🎨 Sistem Desain

| Elemen        | Nilai |
|---------------|-------|
| Gaya          | Organic Biophilic |
| Warna utama   | `#15803D` (hijau bumi) / `#22C55E` |
| Warna aksen   | `#CA8A04` (emas panen) |
| Latar         | `#F0FDF4` |
| Font judul    | Lora |
| Font teks     | Raleway |

---

## 🛠️ Cara Mengubah Konten (CMS)

1. Buka `/admin` dan login.
2. Pilih bagian di sidebar (mis. **Hero (3D)**, **Organik Space**).
3. Ubah teks, tautan, warna 3D, atau tambah/hapus item (fitur, foto, testimoni).
4. Klik **Simpan**. Perubahan langsung tampil di situs publik.

> Semua field bersifat fleksibel — editor menyesuaikan tipe data secara otomatis
> (teks, angka, sakelar, daftar).

---

## 🔒 Catatan Keamanan Produksi

- Ganti `SEED_ADMIN_PASSWORD` dan `AUTH_SECRET` dengan nilai kuat sebelum deploy.
- Batasi `images.remotePatterns` di `next.config.mjs` ke host tepercaya saja.
- Jalankan di HTTPS (cookie sesi otomatis `secure` saat `NODE_ENV=production`).
- Pertimbangkan rate-limiting pada `/api/auth/login` dan `/api/contact`.
- **Upload gambar** disimpan sebagai biner di MongoDB (collection `media`) dan
  dilayani lewat `/api/media/<id>`. Aman di Vercel. Perlu diingat: storage Atlas
  gratis (M0) hanya 512 MB — untuk volume besar, pindah ke Cloudinary/Vercel Blob.

---

## ▲ Deploy ke Vercel

1. **Siapkan MongoDB Atlas** — buat cluster gratis di
   [mongodb.com/atlas](https://www.mongodb.com/atlas), buat database user, dan
   di **Network Access** izinkan `0.0.0.0/0` (agar Vercel bisa konek). Salin
   connection string-nya (bentuk `mongodb+srv://...`).
2. **Seed database Atlas** (sekali saja) — dari lokal, arahkan `.env` ke Atlas
   lalu jalankan `npm run seed`. Ini mengisi konten default + akun admin.
3. **Import repo ke Vercel** — di [vercel.com/new](https://vercel.com/new),
   pilih repo GitHub ini. Framework otomatis terdeteksi sebagai Next.js.
4. **Set Environment Variables** di Vercel (Project → Settings →
   Environment Variables), untuk environment Production:

   | Variable | Nilai |
   |----------|-------|
   | `MONGODB_URI` | connection string Atlas (`mongodb+srv://...`) |
   | `AUTH_SECRET` | string acak panjang (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
   | `SEED_ADMIN_EMAIL` | *(opsional, hanya untuk seed)* |
   | `SEED_ADMIN_PASSWORD` | *(opsional, hanya untuk seed)* |

5. **Deploy.** Setelah selesai, login CMS di `https://<domain>.vercel.app/admin`.

> Catatan: `npm run seed` tidak dijalankan oleh Vercel — jalankan sekali dari
> lokal terhadap Atlas (langkah 2). Ganti kata sandi admin setelah login pertama.

---

## 📦 Skrip

| Perintah        | Fungsi |
|-----------------|--------|
| `npm run dev`   | Mode pengembangan |
| `npm run build` | Build produksi |
| `npm run start` | Menjalankan hasil build |
| `npm run seed`  | Isi DB dengan konten & admin default |
