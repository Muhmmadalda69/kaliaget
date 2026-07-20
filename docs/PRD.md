# Product Requirements Document — Kaliaget Organik Farm

| Atribut | Nilai |
|---|---|
| Produk | Website dan sistem administrasi Kaliaget Organik Farm |
| Versi dokumen | 1.2 |
| Status | Baseline sistem + modul Event frontend dan backend terimplementasi; konfigurasi provider sandbox diperlukan |
| Terakhir diperbarui | 20 Juli 2026 |
| Bahasa produk | Bahasa Indonesia |
| Pemilik produk | Kaliaget Organik Farm |

## 1. Tujuan dokumen

Dokumen ini menjadi acuan utama untuk pengembangan, pengujian, dan perubahan sistem Kaliaget Organik Farm. Setiap perubahan fitur, desain, model data, atau API harus dibandingkan dengan dokumen ini agar perilaku produk tetap konsisten.

Kebutuhan pada section **6.9 Event** berstatus **implemented baseline**. Frontend publik/admin, persistence MongoDB, Midtrans Snap dan webhook, Gmail API OAuth, invoice/tiket PDF, antrean email terpersistensi, approval, kuota, serta validasi/check-in QR telah tersedia. Aktivasi transaksi nyata tetap memerlukan key Midtrans dan OAuth Gmail pada environment.

Jika implementasi dan PRD berbeda, tim harus:

1. menentukan apakah implementasi merupakan bug atau kebutuhan baru;
2. menyetujui perilaku yang diinginkan;
3. memperbarui PRD dan acceptance criteria;
4. baru mengubah implementasi dan pengujian.

## 2. Ringkasan produk

Kaliaget Organik Farm adalah website publik dan panel administrasi untuk:

- memperkenalkan kebun organik, komunitas, serta Kaliaget Organik Space;
- mengelola seluruh konten utama website tanpa mengubah kode;
- menerima dan mengelola pesan dari pengunjung;
- menampilkan ketersediaan tempat dan menerima permintaan booking;
- membantu admin mengelola tempat, status booking, jadwal tutup, dan konfirmasi WhatsApp;
- mempublikasikan event, menerima registrasi gratis atau pembelian tiket berbayar, mengirim invoice dan tiket, serta mencatat kehadiran melalui QR.

Sistem terdiri dari dua area utama:

- **Area publik:** landing page, halaman pinjam tempat, daftar event, detail event, dan registrasi/checkout event.
- **Area admin:** CMS Content, Pesan, Pinjam Tempat, dan Event.

## 3. Sasaran produk

### 3.1 Sasaran utama

- Pengunjung dapat memahami identitas dan kegiatan Kaliaget dengan cepat.
- Pengunjung dapat menghubungi pengelola tanpa akun.
- Pengunjung dapat mengecek ketersediaan dan mengajukan booking dengan data minimum.
- Admin dapat memperbarui konten publik tanpa bantuan developer.
- Admin dapat melihat pesan dan permintaan booking dalam satu panel responsif.
- Sistem mencegah dua booking berstatus approved memakai tempat dan waktu yang tumpang tindih.
- Pengunjung dapat mendaftar event tanpa akun, membayar melalui Midtrans untuk event berbayar, dan menerima dokumen transaksional melalui email.
- Admin dapat mengelola event dari publikasi sampai check-in peserta tanpa melebihi kuota.

### 3.2 Indikator keberhasilan

Target numerik perlu ditetapkan pemilik produk setelah tersedia data operasional. Indikator yang harus dapat diamati:

- tingkat keberhasilan pengiriman formulir kontak;
- tingkat keberhasilan pengajuan booking;
- jumlah booking pending yang ditindaklanjuti;
- waktu admin dari menerima booking hingga menentukan status;
- keberhasilan penyimpanan perubahan CMS;
- tingkat penyelesaian pembayaran event;
- tingkat pengiriman invoice dan tiket;
- jumlah registrasi pending yang ditindaklanjuti;
- keberhasilan pemindaian QR saat check-in;
- jumlah error API dan kegagalan pemuatan halaman.

### 3.3 Di luar cakupan saat ini

- akun atau login pengunjung;
- sinkronisasi otomatis dengan Google Calendar;
- pengiriman WhatsApp otomatis melalui API;
- manajemen banyak role atau hak akses admin;
- reschedule booking oleh pengunjung;
- refund otomatis melalui Midtrans;
- pembatalan atau refund mandiri oleh pembeli event;
- email marketing/broadcast; email otomatis hanya untuk transaksi event;
- pengelolaan stok, hasil panen, atau toko online.

## 4. Pengguna dan hak akses

### 4.1 Pengunjung

Tidak memerlukan autentikasi. Pengunjung dapat:

- membaca seluruh konten publik;
- membuka halaman pinjam tempat;
- mengecek ketersediaan tempat;
- mengirim permintaan booking;
- mengirim pesan kontak;
- melanjutkan konfirmasi booking melalui tautan WhatsApp;
- melihat daftar dan detail event;
- mendaftarkan lebih dari satu peserta tanpa membuat akun;
- membayar tiket event melalui Midtrans;
- menerima invoice dan tiket melalui email.

### 4.2 Admin

Memerlukan sesi login yang valid. Admin dapat:

- mengubah konten website;
- mengunggah dan memilih gambar;
- membaca, menandai, membalas, dan menghapus pesan;
- mengelola tempat;
- melihat dashboard dan kalender booking;
- mengubah status serta menghapus booking;
- mengelola rentang jadwal tutup;
- mengatur nomor dan template konfirmasi WhatsApp;
- membuat, mengubah, mempublikasikan, menutup, dan menghapus event;
- mengatur banner, popup, jadwal, harga/kategori tiket, dan kuota event;
- memfilter serta menyetujui/menolak registrasi secara individual atau massal;
- mengirim ulang invoice/tiket dan melakukan check-in QR atau manual.

## 5. Arsitektur informasi dan rute

| Rute | Pengguna | Fungsi |
|---|---|---|
| `/` | Publik | Landing page utama berbasis CMS |
| `/booking` | Publik | Cek ketersediaan dan ajukan booking |
| `/events` | Publik | Daftar event yang dipublikasikan |
| `/events/{slug}` | Publik | Detail event dan registrasi/checkout |
| `/events/order/{orderNumber}` | Publik terbatas | Melihat status transaksi dengan token akses aman |
| `/admin/login` | Publik | Login admin |
| `/admin` | Admin | CMS seluruh konten website |
| `/admin/messages` | Admin | Inbox pesan kontak |
| `/admin/booking` | Admin | Dashboard dan pengelolaan booking |
| `/admin/events` | Admin | Dashboard dan pengelolaan event, order, peserta, dan check-in |
| `/admin/events/check-in` | Admin | Pemindai QR serta input kode tiket manual |

Semua rute `/admin/*`, kecuali `/admin/login`, harus mengarahkan pengguna tanpa sesi ke halaman login. Semua API `/api/admin/*`, penulisan konten, dan upload media harus menolak permintaan tanpa sesi dengan HTTP 401.

## 6. Kebutuhan fungsional

### 6.1 Website publik

#### PUB-001 — Landing page berbasis CMS

Landing page harus menampilkan bagian berikut sesuai urutan produk:

1. Navbar
2. Hero
3. Tentang
4. Pertanian/Fitur
5. Komunitas
6. Organik Space
7. Galeri
8. Testimoni
9. CTA
10. Kontak
11. Footer

Konten harus selalu mengambil versi terbaru dari database. Jika database kosong atau tidak dapat diakses, sistem harus memakai `lib/default-content.json` agar halaman publik tetap dapat dirender.

#### PUB-002 — Navigasi publik

- Navbar harus responsif pada desktop dan mobile.
- Tautan anchor harus menuju section yang benar.
- Tautan Pinjam Tempat harus menuju `/booking`.
- Label, href, dan CTA navbar dapat dikelola dari CMS.

#### PUB-003 — Metadata

- Nama situs, tagline, dan deskripsi metadata mengikuti konten CMS.
- Bahasa dokumen adalah `id`.
- Theme color utama adalah hijau Kaliaget.

### 6.2 Formulir kontak

#### CON-001 — Pengiriman pesan

Form harus menerima:

| Field | Aturan |
|---|---|
| Nama | wajib, 1–120 karakter |
| Email | wajib, format email valid, maksimal 200 karakter |
| Pesan | wajib, 1–2.000 karakter |

- Pesan valid disimpan ke database dengan status awal belum dibaca.
- Form mendukung pengiriman JavaScript/JSON dan fallback native form.
- Pengguna harus menerima status sukses atau gagal yang jelas.
- Pesan tidak dikirim otomatis ke email; pesan masuk ke menu admin **Pesan**.

### 6.3 Booking publik

#### BKG-001 — Pemilihan waktu

- Tanggal tidak boleh sebelum tanggal hari ini pada UI.
- Jam hanya memakai interval satu jam penuh.
- Jam mulai tersedia dari `00:00` sampai `23:00`.
- Jam selesai tersedia dari `01:00` sampai `24:00`.
- Jam selesai harus lebih besar dari jam mulai.

#### BKG-002 — Pemeriksaan ketersediaan

Setelah tanggal, jam mulai, dan jam selesai valid dipilih, sistem harus memeriksa seluruh tempat aktif.

Tempat dinyatakan tidak tersedia jika:

- terdapat jadwal tutup yang mencakup tanggal tersebut, berlaku untuk tempat terkait atau semua tempat, dan waktunya tumpang tindih; atau
- terdapat booking **approved** pada tempat, tanggal, dan rentang waktu yang tumpang tindih.

Aturan overlap menggunakan rentang setengah terbuka: slot `10:00–11:00` tidak bentrok dengan `11:00–12:00`.

Booking **pending**, **rejected**, dan **cancelled** tidak memblokir ketersediaan. Beberapa request pending boleh masuk untuk slot yang sama, tetapi hanya satu yang dapat di-approved.

#### BKG-003 — Pemilihan tempat

- Hanya tempat aktif yang tampil kepada pengunjung.
- Sebelum waktu lengkap dipilih, kartu tempat menampilkan status bahwa waktu perlu dipilih.
- Tempat yang tersedia dapat dipilih.
- Tempat yang ditutup atau sudah dibooking tidak dapat dipilih dan harus menampilkan alasannya.
- Informasi tempat mencakup nama serta data opsional berupa deskripsi, lokasi, dan kapasitas.

#### BKG-004 — Pengajuan booking

Form booking harus menerima:

| Field | Aturan |
|---|---|
| Tempat | wajib dan harus tersedia |
| Tanggal | wajib, format `YYYY-MM-DD` |
| Jam mulai/selesai | wajib dan rentangnya valid |
| Nama | wajib, maksimal 120 karakter |
| Komunitas | opsional, maksimal 120 karakter |
| WhatsApp | wajib, 8–40 karakter |

- Server wajib memeriksa ulang ketersediaan saat submit; hasil UI tidak boleh dianggap final.
- Booking baru selalu dibuat dengan status `pending`.
- Setelah berhasil, pengguna menerima tautan WhatsApp apabila nomor pengelola telah diatur.
- Tautan WhatsApp berisi template konfirmasi, nama tempat, tanggal, jam, nama, komunitas bila ada, dan nomor pemohon.

### 6.4 Autentikasi admin

#### ADM-001 — Login dan sesi

- Login menggunakan email dan kata sandi.
- Pesan gagal login tidak boleh membocorkan apakah email terdaftar.
- Kata sandi disimpan dalam bentuk bcrypt hash.
- Sesi menggunakan JWT dalam cookie `httpOnly`, `sameSite=lax`, berlaku 8 jam, dan `secure` pada production.
- Logout menghapus cookie sesi dan mengarahkan kembali ke login.

### 6.5 Navigasi admin

#### ADM-002 — Struktur menu

Menu utama admin harus terdiri dari:

- **Content**, dengan submenu seluruh section CMS;
- **Pesan**;
- **Pinjam Tempat**;
- **Event**;
- **Lihat Situs**;
- **Logout**.

Aturan tampilan:

- Tidak ada header horizontal terpisah di halaman admin.
- Desktop memakai sidebar penuh di kiri dan selalu setinggi layar.
- Sidebar desktop dapat diperkecil menjadi ikon; area konten harus melebar mengikuti kondisi tersebut.
- Submenu Content default tertutup dan baru terbuka ketika Content diklik.
- Lihat Situs dan Logout berada di area bawah sidebar desktop.
- Mobile tetap memakai bottom card. Setelah Event ditambahkan, lima slot utamanya adalah Content, Pesan, Pinjam, Event, dan Lainnya.
- Menu Lainnya mobile membuka akses ke Lihat Situs dan Logout agar ukuran touch target tidak diperkecil atau membuat navbar overflow.
- Submenu Content mobile terbuka ke atas, dapat di-scroll, dan default tertutup.
- Konten halaman harus memiliki ruang bawah agar tidak tertutup bottom card.

### 6.6 CMS Content

#### CMS-001 — Pengelolaan konten

Admin harus dapat mengelola section:

- site;
- nav;
- hero;
- about;
- features;
- community;
- space;
- gallery;
- testimonials;
- cta;
- contact;
- footer.

Editor harus mendukung nilai string, angka, boolean, object, dan array. Admin dapat menambah atau menghapus item array yang didukung editor.

#### CMS-002 — Media

- Gambar dapat menggunakan URL atau upload file.
- Format upload: JPEG, PNG, WebP, GIF, SVG, dan AVIF.
- Ukuran maksimum adalah 5 MB.
- File upload disimpan di MongoDB dan dilayani melalui `/api/media/{id}`.
- Media bersifat publik dan immutable per ID.
- Field gambar harus dapat dikosongkan.

#### CMS-003 — Ikon

- Field ikon pada item CMS menggunakan nama ikon yang dipetakan oleh `components/Icon.tsx`.
- Referensi teknis ikon berasal dari Lucide React.
- Penambahan nama ikon baru harus disertai pembaruan mapping agar tidak menghasilkan ikon kosong atau fallback yang tidak disengaja.

#### CMS-004 — Penyimpanan

- Struktur konten harus lolos validasi sebelum disimpan.
- Field tambahan boleh dipertahankan agar CMS dapat berkembang.
- Data tersimpan harus di-deep-merge dengan konten default saat dibaca; field default baru tetap muncul pada dokumen lama.
- Perubahan yang berhasil harus langsung tersedia di website publik.

### 6.7 Inbox pesan admin

#### MSG-001 — Daftar pesan

- Pesan diurutkan dari yang terbaru.
- Admin dapat melihat nama, email, waktu, isi pesan, dan status dibaca.
- Jumlah pesan belum dibaca dan total pesan harus terlihat.
- Admin dapat refresh daftar pesan.

#### MSG-002 — Tindakan pesan

- Admin dapat mengubah status menjadi sudah dibaca atau belum dibaca.
- Tombol **Balas via Gmail** membuka Gmail Compose pada tab baru dengan alamat penerima dan subjek yang telah terisi.
- Membuka Balas via Gmail menandai pesan sebagai sudah dibaca.
- Sistem tidak mengirim email secara langsung dan tidak menyimpan isi balasan Gmail.
- Penghapusan pesan bersifat permanen dan wajib memakai konfirmasi SweetAlert2.

### 6.8 Pengelolaan booking admin

Menu Pinjam Tempat memiliki tab berikut:

1. Dashboard
2. Booking
3. Tempat
4. Jadwal Tutup
5. WhatsApp

#### ABK-001 — Dashboard

Dashboard adalah tab default dan harus menampilkan:

- jumlah booking pending;
- jumlah booking approved yang akan datang;
- jumlah tempat aktif;
- jumlah pemohon unik berdasarkan nomor WhatsApp;
- kalender bulanan;
- legenda approved, pending, dan jadwal tutup;
- rincian booking/jadwal tutup pada tanggal yang dipilih;
- navigasi bulan sebelumnya, hari ini, dan bulan berikutnya.

Kalender hanya menampilkan booking `pending` dan `approved`. Booking `rejected` dan `cancelled` tidak ditampilkan sebagai jadwal aktif.

#### ABK-002 — Daftar dan pencarian booking

- Booking diurutkan dari data terbaru.
- Pencarian mencakup nama tempat, nama pemohon, komunitas, WhatsApp, tanggal, dan label status.
- Jumlah hasil pencarian harus ditampilkan.
- Kartu booking menampilkan tempat, status, tanggal, jam, nama, WhatsApp, dan komunitas bila tersedia.

#### ABK-003 — Status booking

Status yang valid:

| Status | Label UI | Memblokir slot |
|---|---|---|
| `pending` | Menunggu approval | Tidak |
| `approved` | Sudah dibooking | Ya |
| `rejected` | Ditolak | Tidak |
| `cancelled` | Dibatalkan | Tidak |

Aturan tombol status saat ini:

| Status sekarang | Aksi status yang tampil |
|---|---|
| `pending` | Approve, Tolak |
| `approved` | Tolak, Pending |
| `rejected` | Approve, Pending |
| `cancelled` | Approve, Tolak, Pending |

Tombol menuju status yang sedang aktif tidak boleh ditampilkan. Tombol Hapus tetap tersedia untuk semua status.

Saat status diubah menjadi `approved`:

- server wajib mengecek konflik lagi;
- booking tidak boleh di-approved jika slot telah ditutup atau ditempati booking approved lain;
- `approvedAt` diisi dengan waktu saat ini;
- `rejectedAt` dikosongkan.

Saat status menjadi `rejected`, `rejectedAt` diisi dan `approvedAt` dikosongkan. Saat kembali ke `pending` atau menjadi `cancelled`, kedua timestamp status dikosongkan.

Status `cancelled` tersedia pada model dan API untuk kompatibilitas/pengembangan berikutnya, tetapi belum memiliki aksi khusus **Batalkan** pada UI admin saat ini.

#### ABK-004 — Penghapusan booking

- Penghapusan bersifat permanen.
- Admin wajib mendapat konfirmasi SweetAlert2 sebelum penghapusan.
- Daftar, statistik, dan kalender harus diperbarui setelah berhasil.

#### ABK-005 — Pengelolaan tempat

Admin dapat membuat, mengubah, mencari, mengaktifkan/nonaktifkan, mengurutkan, dan menghapus tempat.

| Field | Aturan |
|---|---|
| Nama | wajib, maksimal 120 karakter |
| Deskripsi | opsional, maksimal 1.200 karakter |
| Lokasi | opsional, maksimal 200 karakter |
| Kapasitas | opsional, bilangan bulat nonnegatif |
| Aktif | boolean |
| Urutan | bilangan bulat |

- Pencarian mencakup nama, deskripsi, lokasi, dan kapasitas.
- Hanya tempat aktif muncul di halaman booking publik.
- Menghapus tempat tidak menghapus booking lama; snapshot `venueName` pada booking tetap menjadi arsip.
- Penghapusan wajib memakai konfirmasi SweetAlert2.

#### ABK-006 — Jadwal tutup

Admin dapat membuat, mengubah, dan menghapus jadwal tutup dengan:

- tempat tertentu atau semua tempat;
- rentang tanggal mulai dan selesai;
- jam mulai dan selesai;
- alasan.

Aturan:

- tanggal selesai tidak boleh sebelum tanggal mulai;
- jam selesai harus lebih besar dari jam mulai;
- jadwal berlaku inklusif dari tanggal mulai sampai tanggal selesai;
- jadwal memblokir hanya waktu yang overlap;
- data lama dengan field tanggal tunggal tetap dibaca untuk kompatibilitas;
- penghapusan wajib memakai konfirmasi SweetAlert2.

#### ABK-007 — Pengaturan WhatsApp

Admin dapat mengatur:

- nomor WhatsApp pengelola, maksimal 40 karakter;
- template pesan konfirmasi, wajib 1–500 karakter.

Pengaturan dipakai untuk tombol Hubungi Pengelola dan tautan konfirmasi setelah booking berhasil.

### 6.9 Event, registrasi, pembayaran, tiket, dan kehadiran

Modul Event adalah fitur terpisah dari Pinjam Tempat. Sebuah event dapat memakai lokasi bebas atau merujuk tempat yang dikelola sistem, tetapi pembuatan event tidak otomatis membuat booking tempat kecuali kebutuhan tersebut disetujui sebagai perubahan produk berikutnya.

#### EVT-001 — Section dan halaman Event publik

- Homepage memiliki section Event yang menampilkan event published yang relevan.
- Minimal satu kartu event menampilkan banner, judul, tanggal, lokasi, status gratis/berbayar, harga mulai, dan CTA.
- Pengunjung dapat membuka `/events` untuk melihat daftar event serta `/events/{slug}` untuk detail.
- Event yang belum published, sudah dihapus, atau tidak dapat diregistrasi tidak boleh ditampilkan sebagai event yang dapat dibeli.
- Event yang registrasinya ditutup tetap boleh tampil sebagai arsip bila admin mengaktifkan visibilitasnya, tetapi CTA harus berubah menjadi status ditutup/selesai.
- Section dan halaman harus responsif serta mengikuti identitas visual Kaliaget.

#### EVT-002 — Data dan lifecycle event

Admin dapat membuat, menyimpan draft, mengubah, mempublikasikan, menutup registrasi, mengarsipkan, dan menghapus event.

Field minimum event:

| Field | Aturan |
|---|---|
| Judul | wajib, maksimal 160 karakter |
| Slug | unik, URL-safe, dapat dibuat otomatis dan diedit sebelum published |
| Ringkasan | wajib, maksimal 300 karakter |
| Deskripsi | wajib, mendukung konten panjang yang aman |
| Banner | wajib sebelum published; URL atau upload media |
| Alt text banner | wajib sebelum published |
| Lokasi | wajib; teks bebas dan detail opsional |
| Tanggal/jam mulai | wajib |
| Tanggal/jam selesai | wajib dan setelah waktu mulai |
| Registrasi dibuka | wajib |
| Registrasi ditutup | wajib, tidak melewati waktu mulai event |
| Mode harga | `free` atau `paid` |
| Visibilitas | draft, published, closed, archived |
| Kontak event | opsional |
| Ketentuan peserta | opsional |

- Event tidak boleh published sebelum field wajib dan konfigurasi kuota valid.
- Event dengan order/registrasi tidak boleh dihapus tanpa konfirmasi kuat. Pilihan aman adalah archive; hard delete hanya boleh jika tidak ada transaksi atau setelah admin mengonfirmasi konsekuensinya.
- Perubahan harga atau kategori tidak boleh mengubah snapshot harga pada order yang sudah dibuat.
- Perubahan jadwal/lokasi setelah terdapat peserta harus dicatat dan disiapkan untuk notifikasi peserta pada pengembangan terpisah; pengiriman notifikasi perubahan massal belum termasuk versi pertama.

#### EVT-003 — Banner dan popup event

- Banner event dapat diunggah memakai fasilitas media yang sama dengan CMS.
- Admin dapat memilih tepat satu event published sebagai popup homepage ketika terdapat lebih dari satu kandidat.
- Admin dapat mengaktifkan atau mematikan popup secara global.
- Popup hanya tampil sekali dalam satu sesi browser menggunakan penyimpanan sesi.
- Popup menampilkan banner, judul, tanggal, CTA detail/registrasi, dan tombol tutup yang jelas.
- Menutup popup tidak boleh mengganggu section Event di homepage.
- Popup tidak boleh tampil bila event tidak lagi published, registrasi telah ditutup, atau event telah selesai.
- Popup harus dapat ditutup dengan keyboard, menjaga focus trap, dan tidak tampil kembali pada sesi yang sama.

#### EVT-004 — Harga, kategori, dan kuota

Event mendukung dua konfigurasi:

1. **Satu jenis tiket:** event memakai satu harga dan satu kuota event.
2. **Lebih dari satu kategori:** setiap kategori memiliki nama, harga, kuota, periode penjualan opsional, urutan, dan status aktif sendiri.

Aturan:

- Event `free` memiliki harga nol.
- Event `paid` memiliki harga dalam Rupiah dan tidak boleh negatif.
- Pada event satu jenis tiket, ketersediaan dihitung dari kuota event.
- Pada event multi-kategori, ketersediaan dihitung terpisah untuk setiap kategori per event; tidak ada kuota total tambahan.
- Jumlah tiket yang dipilih dalam satu order tidak boleh melebihi sisa kuota kategori.
- Setiap peserta dalam order mengonsumsi satu unit kuota dan menghasilkan satu tiket unik setelah approval.
- Kuota yang digunakan adalah jumlah registrasi `pending_approval`, reservasi pembayaran aktif, transaksi `paid_pending_approval`, dan tiket `approved` yang belum dibatalkan secara administratif.
- Registrasi yang ditolak, pembayaran expired/denied/cancelled, atau reservasi yang dilepas tidak menghitung kuota.
- Perhitungan serta perubahan kuota wajib dilakukan secara atomik di server; nilai dari browser tidak boleh dipercaya.

#### EVT-005 — Checkout tanpa akun

Satu order boleh berisi lebih dari satu tiket. Pembeli mengisi:

| Field pembeli | Aturan |
|---|---|
| Nama | wajib, maksimal 120 karakter |
| Email | wajib dan valid, maksimal 200 karakter |
| WhatsApp | wajib, 8–40 karakter |
| Komunitas | opsional, maksimal 120 karakter |

Untuk setiap tiket, pembeli wajib mengisi nama peserta yang berbeda atau secara eksplisit mengonfirmasi bila nama sama. Setiap participant record minimal menyimpan nama peserta dan kategori tiket. Email/WhatsApp peserta tambahan belum wajib; komunikasi order dikirim ke email pembeli.

- Pengunjung tidak perlu membuat akun.
- Server harus memeriksa event published, periode registrasi, kategori aktif, harga snapshot, dan kuota sebelum order dibuat.
- Order mendapatkan nomor unik yang mudah dibaca dan token akses acak untuk halaman status publik.
- Nomor order tidak boleh dipakai sebagai satu-satunya otorisasi untuk melihat data pribadi.
- Checkbox persetujuan ketentuan dan kebijakan privasi wajib sebelum submit.

#### EVT-006 — Alur event gratis

1. Server memvalidasi data dan menahan kuota secara atomik.
2. Order gratis dibuat dengan status `pending_approval`.
3. Kuota langsung terpakai selama status pending atau approved.
4. Admin menyetujui atau menolak registrasi.
5. Jika disetujui, satu tiket dan QR unik diterbitkan untuk setiap peserta lalu dikirim melalui email.
6. Jika ditolak, kuota dilepas dan email penolakan dikirim tanpa invoice.

Kuota 10 hanya menerima maksimal 10 peserta gabungan berstatus pending/approved. Registrasi ke-11 harus ditolak sebagai penuh sampai ada registrasi yang ditolak dan kuota kembali tersedia.

#### EVT-007 — Alur event berbayar dengan Midtrans

1. Server memvalidasi order, harga, dan kuota.
2. Server membuat reservasi kuota atomik sebelum meminta Snap token.
3. Server membuat `order_id` Midtrans unik dan meminta Snap transaction token dari backend menggunakan Server Key.
4. Pengunjung menyelesaikan pembayaran melalui Midtrans Snap.
5. Status pembayaran hanya diperbarui berdasarkan webhook terverifikasi dan/atau Get Status API, bukan callback browser.
6. Status berhasil/settlement mengubah order menjadi `paid_pending_approval`, mempertahankan kuota, mencatat waktu pembayaran, dan memicu pembuatan serta pengiriman invoice PDF.
7. Admin menyetujui atau menolak transaksi yang sudah dibayar.
8. Approval menerbitkan tiket/QR per peserta dan mengirimkannya melalui email.
9. Penolakan mengubah status menjadi `rejected_refund_required`, melepas kuota, dan menandai bahwa refund manual wajib dilakukan di luar sistem.

Tidak ada refund otomatis pada versi pertama. Admin wajib melihat peringatan yang jelas sebelum menolak order berbayar dan wajib mengisi alasan penolakan serta catatan/status refund manual.

#### EVT-008 — Reservasi kuota dan pencegahan overselling

Reservasi harus menyelesaikan kondisi ketika kuota hampir penuh dan beberapa pembeli membayar bersamaan:

- Kuota dikunci/ditambah menggunakan operasi database atomik dengan syarat sisa kuota masih cukup.
- Snap token hanya dibuat setelah reservasi berhasil.
- Jika pembuatan transaksi Midtrans gagal, reservasi harus dilepas secara idempotent.
- Reservasi `payment_pending` ikut dihitung sebagai kuota terpakai sampai transaksi Midtrans selesai atau kedaluwarsa.
- Masa reservasi mengikuti expiry transaksi Midtrans.
- Sistem tidak boleh melepaskan kursi hanya berdasarkan timer lokal. Saat expiry tercapai, sistem harus memverifikasi status Midtrans atau menerima webhook `expire`, `cancel`, atau `deny` sebelum melepas kuota.
- Cleanup terjadwal memakai grace period untuk mengantisipasi keterlambatan webhook dan wajib melakukan Get Status sebelum release.
- Webhook pembayaran berhasil mengonversi reservasi yang sama menjadi paid; tidak mengambil kuota baru sehingga tidak dapat kalah balapan dengan pembeli lain.
- Semua pemrosesan webhook, release, dan konversi reservasi harus idempotent dan aman terhadap webhook ganda atau urutan webhook yang terlambat.
- Jika tidak ada sisa kuota saat checkout, sistem tidak boleh membuat transaksi Midtrans sehingga tidak ada pembayaran tanpa kursi.

Contoh wajib: kuota 10 dengan 9 tiket sudah terpakai hanya mengizinkan satu reservasi pembayaran tambahan. Checkout berikutnya ditolak sebelum pembayaran sampai reservasi terakhir expired/ditolak atau kuota dibuka kembali.

#### EVT-009 — Status order dan pembayaran

Status produk minimum:

| Status | Arti | Menggunakan kuota | Aksi admin utama |
|---|---|---:|---|
| `payment_pending` | Menunggu pembayaran Midtrans | Ya | Lihat status |
| `payment_expired` | Pembayaran kedaluwarsa | Tidak | Lihat/arsip |
| `payment_failed` | Denied/cancelled/error | Tidak | Lihat/arsip |
| `pending_approval` | Registrasi gratis menunggu admin | Ya | Setujui/Tolak |
| `paid_pending_approval` | Sudah bayar, menunggu admin | Ya | Setujui/Tolak |
| `approved` | Tiket telah diterbitkan | Ya | Kirim ulang/Lihat tiket |
| `rejected` | Registrasi gratis ditolak | Tidak | Lihat alasan |
| `rejected_refund_required` | Order berbayar ditolak dan perlu refund manual | Tidak | Tandai refund manual |
| `refunded_manual` | Refund telah diselesaikan di luar sistem | Tidak | Lihat catatan |

- Status pembayaran Midtrans dan status approval produk harus disimpan terpisah agar audit jelas.
- Transisi status harus divalidasi server-side; status tidak boleh dilompati melalui payload client.
- `approved` hanya valid untuk order gratis pending atau order berbayar yang sudah terverifikasi paid.
- Order berbayar yang belum paid tidak boleh di-approved.
- Setiap perubahan status menyimpan timestamp dan identitas admin bila dipicu admin.

#### EVT-010 — Invoice PDF

- Invoice hanya dibuat setelah pembayaran Midtrans terverifikasi berhasil.
- Nomor invoice unik dan tidak berubah.
- Invoice minimal memuat nomor invoice/order, tanggal pembayaran, data pembeli, event, kategori dan peserta/kuantitas, harga satuan, total, status lunas, serta identitas penerbit.
- Invoice dikirim otomatis sebagai PDF ke email pembeli.
- Invoice dapat diunduh dan dikirim ulang oleh admin.
- Pembuatan/pengiriman ulang tidak boleh membuat nomor invoice baru.
- Invoice adalah bukti transaksi sederhana dan bukan faktur pajak.

#### EVT-011 — Tiket dan QR

- Tiket hanya diterbitkan setelah approval admin.
- Satu peserta mendapatkan satu ticket code dan satu QR unik.
- QR berisi token acak/bertanda tangan yang tidak mengekspos email, WhatsApp, ObjectId, atau data pribadi.
- Tiket memuat nama event, nama peserta, kategori, jadwal, lokasi, ticket code, QR, dan ketentuan masuk.
- Semua tiket dalam satu order dapat dikirim dalam satu email, dengan PDF terpisah atau dokumen multi-halaman yang tetap menghasilkan QR per peserta.
- Pengiriman ulang tiket tidak boleh mengganti QR kecuali admin melakukan revoke/regenerate dengan audit log.
- QR tidak boleh dapat digunakan untuk event lain.

#### EVT-012 — Approval individual dan massal

- Admin dapat memfilter order berdasarkan event, status produk, status pembayaran, kategori, tanggal, nama, email, WhatsApp, nomor order, dan ticket code.
- Aksi **Setujui Semua** wajib meminta admin memilih satu event dan satu status sumber terlebih dahulu.
- Untuk event gratis, sumber massal yang valid adalah `pending_approval`.
- Untuk event berbayar, sumber massal yang valid adalah `paid_pending_approval`; order belum paid tidak boleh ikut.
- Sistem menampilkan jumlah order dan peserta yang akan terdampak sebelum konfirmasi SweetAlert2.
- Eksekusi massal harus memproses hanya record yang masih memenuhi filter saat server menerima permintaan.
- Operasi menghasilkan ringkasan berhasil/gagal dan tidak boleh menerbitkan tiket dua kali.
- Pengiriman tiket dilakukan melalui antrean agar request admin tidak timeout dan tidak mengirim email secara burst.
- Penolakan massal order berbayar tidak disediakan pada versi pertama untuk mengurangi risiko refund manual massal; penolakan berbayar dilakukan individual dengan peringatan.

#### EVT-013 — Email transaksional otomatis

Email otomatis Event terdiri dari:

| Pemicu | Lampiran/isi |
|---|---|
| Pembayaran berbayar terverifikasi | Invoice PDF dan ringkasan status menunggu approval |
| Registrasi gratis dibuat | Konfirmasi registrasi menunggu approval |
| Approval admin | Tiket/QR seluruh peserta dalam order |
| Penolakan gratis | Alasan penolakan |
| Penolakan berbayar | Alasan dan informasi bahwa refund diproses manual |
| Kirim ulang admin | Invoice atau tiket yang sama, tanpa duplikasi nomor/token |

Aturan deliverability:

- Pengiriman versi sandbox menggunakan Gmail API dengan OAuth 2.0 dan akun `info.ruangcode@gmail.com`.
- Display name default adalah **Kaliaget Event** dan Reply-To dapat diatur melalui environment/configuration.
- Password Gmail tidak boleh disimpan di source code atau database.
- Scope OAuth dibatasi untuk pengiriman email bila memungkinkan.
- Email dikirim melalui job queue dengan retry exponential backoff, batas percobaan, deduplication/idempotency key, dan rate control.
- Sistem menyimpan status queued, sent, failed, attempt count, provider message ID, waktu kirim, serta error aman.
- Pengiriman massal approval tidak boleh dikirim sebagai satu email multi-recipient; satu order menerima satu email sendiri.
- Email hanya bersifat transaksional akibat aksi pengguna/admin; akun ini tidak digunakan untuk promosi atau broadcast.
- Template harus konsisten, mencantumkan identitas Kaliaget, alasan penerimaan email, kontak bantuan, dan tidak memakai subjek/isi yang menyerupai spam.
- Sistem menyediakan tombol kirim ulang manual untuk email gagal dan tidak menerbitkan dokumen baru saat retry.
- Untuk production, pengirim harus dapat diganti ke akun/domain resmi dan konfigurasi SPF, DKIM, DMARC, TLS, serta monitoring bounce/spam harus disiapkan.

#### EVT-014 — Konfigurasi dan penggantian email pengirim

Identitas serta kredensial pengirim tidak boleh di-hardcode. Konfigurasi minimum menggunakan environment variable:

```env
EVENT_EMAIL_PROVIDER=gmail
EVENT_EMAIL_FROM_NAME=Kaliaget Event
EVENT_EMAIL_FROM_ADDRESS=info.ruangcode@gmail.com
EVENT_EMAIL_REPLY_TO=info.ruangcode@gmail.com
GOOGLE_OAUTH_CLIENT_ID=...
GOOGLE_OAUTH_CLIENT_SECRET=...
GOOGLE_OAUTH_REFRESH_TOKEN=...
```

Cara mengganti akun Gmail sandbox:

1. Aktifkan Gmail API pada Google Cloud project yang dipakai aplikasi.
2. Buat atau gunakan OAuth Client yang sesuai dengan environment.
3. Otorisasi akun pengirim baru dengan scope send-only yang diperlukan.
4. Dapatkan refresh token baru melalui alur OAuth yang aman.
5. Ganti `EVENT_EMAIL_FROM_ADDRESS`, `EVENT_EMAIL_REPLY_TO`, dan `GOOGLE_OAUTH_REFRESH_TOKEN` pada environment target.
6. Perbarui OAuth consent/test user bila aplikasi masih berada dalam mode testing.
7. Restart/redeploy aplikasi tanpa mengubah kode.
8. Kirim email uji, periksa From, Reply-To, lampiran PDF, delivery, dan log provider.
9. Cabut akses OAuth akun lama setelah akun baru berhasil diverifikasi.

Pergantian ke provider email transaksional lain harus dilakukan melalui adapter/provider interface, bukan mengubah logika invoice/tiket. Secret tidak boleh dicatat di PRD, repository, log, atau UI admin.

#### EVT-015 — Inbox pekerjaan email admin

- Admin dapat melihat email queued, sent, failed, dan retrying.
- Admin dapat memfilter berdasarkan event, order, tipe email, penerima, dan status.
- Admin dapat retry email gagal setelah penyebab diperbaiki.
- Admin tidak dapat mengubah alamat tujuan saat retry tanpa proses koreksi data pembeli yang tercatat dalam audit.

#### EVT-016 — QR check-in kehadiran

- Halaman check-in hanya dapat diakses admin dengan sesi valid.
- Scanner menggunakan kamera perangkat melalui browser setelah izin pengguna.
- Admin dapat memilih event aktif sebelum scan untuk mengurangi salah event.
- Alternatif input manual ticket code wajib tersedia jika kamera gagal.
- Hasil valid menampilkan nama peserta, kategori, event, dan status lalu mencatat `checked_in` beserta waktu dan admin.
- QR yang sudah dipakai menampilkan peringatan **sudah check-in**, waktu check-in pertama, dan tidak membuat kehadiran kedua.
- QR invalid, revoked, event berbeda, rejected, unpaid, atau belum approved harus ditolak dengan alasan yang aman.
- Check-in manual dan QR memakai endpoint/aturan validasi yang sama.
- Admin yang berwenang dapat membatalkan check-in yang salah dengan alasan dan audit log; tiket tetap sama.
- Dashboard event menampilkan total approved, sudah hadir, dan belum hadir secara realtime atau melalui refresh yang jelas.

#### EVT-017 — Admin Event

Menu Event menjadi menu utama admin yang sejajar dengan Content, Pesan, dan Pinjam Tempat. Area Event minimum memiliki tab:

1. Dashboard
2. Event
3. Registrasi/Order
4. Kehadiran
5. Pengaturan

Dashboard menampilkan jumlah event aktif, registrasi pending, pembayaran pending, paid pending approval, tiket terbit, refund manual yang belum selesai, email gagal, serta statistik kehadiran.

Admin dapat mencari dan memfilter seluruh daftar besar. Tabel/kartu harus responsif, memiliki pagination atau lazy loading, serta tidak memuat seluruh peserta tanpa batas.

#### EVT-018 — Penghapusan dan audit

- Penghapusan event/order/tiket adalah tindakan sensitif dan wajib menggunakan SweetAlert2.
- Event dengan histori pembayaran atau tiket sebaiknya di-archive, bukan hard delete.
- Payment record, invoice, ticket lifecycle, approval, rejection, refund manual, email, dan check-in harus memiliki audit trail.
- Audit minimum menyimpan aksi, entity, nilai status sebelum/sesudah, waktu, dan admin actor.
- Data finansial/invoice tidak boleh berubah diam-diam setelah dikirim.

### 6.10 Notifikasi dan dialog

- Semua dialog modal konfirmasi browser harus memakai SweetAlert2.
- `window.alert`, `window.confirm`, dan `window.prompt` tidak boleh digunakan.
- Konfirmasi tindakan destruktif harus memiliki tombol Batal dan menjadikan Batal sebagai fokus aman.
- Pesan validasi field yang membantu koreksi langsung boleh tampil inline.
- Status proses non-destruktif boleh memakai toast atau status inline yang konsisten.
- Bahasa notifikasi harus singkat, jelas, dan menggunakan Bahasa Indonesia.

## 7. Aturan bisnis booking

### 7.1 Sumber kebenaran ketersediaan

Server adalah sumber kebenaran. Pemeriksaan dilakukan saat:

1. pengunjung memilih tanggal dan jam;
2. pengunjung mengirim request booking;
3. admin mengubah status booking menjadi approved.

### 7.2 Prioritas pemblokiran

1. Tempat harus ada dan berstatus aktif.
2. Jadwal tutup yang overlap memblokir slot.
3. Booking approved yang overlap memblokir slot.
4. Request pending tidak menjamin slot sampai admin melakukan approval.

### 7.3 Konsistensi nama tempat

Booking menyimpan referensi ID tempat dan snapshot `venueName`. Snapshot digunakan agar histori booking tetap dapat dibaca setelah tempat diubah atau dihapus.

## 8. Model data utama

| Entitas | Data penting |
|---|---|
| `SiteContent` | key tunggal `main`, tree data CMS |
| `User` | email unik, password hash, timestamps |
| `ContactMessage` | name, email, message, read, readAt, timestamps |
| `Media` | contentType, size, binary data, timestamps |
| `Venue` | name, description, location, capacity, active, sortOrder |
| `Booking` | venue, venueName, date, startTime, endTime, name, community, whatsapp, status, adminNote, approvedAt, rejectedAt |
| `VenueClosure` | venue/null, startDate, endDate, startTime, endTime, reason; field `date` lama dipertahankan |
| `BookingSetting` | key `main`, whatsapp, confirmationMessage |
| `Event` | title, slug, summary, description, banner, location, schedule, registration window, pricingMode, lifecycle status, popup eligibility |
| `EventTicketType` | event, name, price snapshot source, quota, sales window, active, sortOrder |
| `EventOrder` | orderNumber, accessTokenHash, event snapshot, buyer, community, totals, product/payment status, embedded participants/payment, inventory flags, expiry, approval/refund timestamps |
| `EventParticipant` (embedded) | attendeeName, ticketType snapshot, price snapshot, ticket code, issued/revoked/check-in timestamps dan actor |
| Reservasi inventory (counter + order) | counter `reserved` pada `EventTicketType`; status pelepasan dan expiry disimpan pada `EventOrder` agar release idempoten |
| `EventPayment` (embedded) | Midtrans identifiers/status, Snap token/redirect, grossAmount, paidAt, dan waktu notifikasi terakhir |
| `EventInvoice` | order, invoiceNumber, PDF/media reference, issuedAt, sentAt |
| `EventTicket` (embedded participant) | ticketCode unik, signature QR dihitung server, status issued/revoked, issuedAt, checkedInAt |
| `EventEmailJob` | order/event, templateType, recipient, idempotencyKey, status, attempts, providerMessageId, error summary |
| `EventCheckInLog` | ticket, event, action check-in/undo, admin actor, timestamp, reason |
| `AuditLog` | actor, action, entityType/entityId, before/after status, metadata aman, timestamp |

Semua ID menggunakan MongoDB ObjectId. Entitas operasional memakai timestamps Mongoose.

## 9. Kontrak API ringkas

| Method dan endpoint | Akses | Fungsi |
|---|---|---|
| `GET /api/venues` | Publik | Tempat aktif dan pengaturan booking |
| `GET /api/availability` | Publik | Ketersediaan berdasarkan tanggal dan jam |
| `POST /api/bookings` | Publik | Membuat booking pending |
| `POST /api/contact` | Publik | Menyimpan pesan kontak |
| `GET /api/media/{id}` | Publik | Menyajikan media upload |
| `POST /api/auth/login` | Publik | Membuat sesi admin |
| `POST /api/auth/logout` | Publik | Menghapus sesi admin |
| `GET/PUT /api/content` | Admin | Membaca/menyimpan konten CMS |
| `POST /api/upload` | Admin | Upload media |
| `GET/POST /api/admin/venues` | Admin | Daftar/membuat tempat |
| `PUT/DELETE /api/admin/venues/{id}` | Admin | Mengubah/menghapus tempat |
| `GET /api/admin/bookings` | Admin | Daftar booking, opsional filter status |
| `PATCH/DELETE /api/admin/bookings/{id}` | Admin | Mengubah status/menghapus booking |
| `GET/POST /api/admin/closures` | Admin | Daftar/membuat jadwal tutup |
| `PUT/DELETE /api/admin/closures/{id}` | Admin | Mengubah/menghapus jadwal tutup |
| `GET/PUT /api/admin/booking-settings` | Admin | Pengaturan WhatsApp |
| `GET /api/admin/messages` | Admin | Daftar pesan |
| `PATCH/DELETE /api/admin/messages/{id}` | Admin | Status baca/menghapus pesan |
| `GET /api/events` | Publik | Daftar event published |
| `GET /api/events/{slug}` | Publik | Detail event dan ketersediaan kategori |
| `POST /api/events/{slug}/orders` | Publik | Membuat registrasi gratis atau reservasi order berbayar |
| `POST /api/events/orders/{orderNumber}/payment` | Publik bertoken | Membuat/mengambil Snap token untuk reservasi valid |
| `GET /api/events/orders/{orderNumber}` | Publik bertoken | Status order tanpa mengekspos data pengguna lain |
| `POST /api/payments/midtrans/webhook` | Midtrans | Webhook status pembayaran terverifikasi |
| `GET/POST /api/admin/events` | Admin | Daftar/membuat event |
| `GET/PUT/DELETE /api/admin/events/{id}` | Admin | Detail/mengubah/archive atau menghapus event |
| Ticket types pada payload `POST/PUT /api/admin/events` | Admin | Pengelolaan kategori, harga, status aktif, dan kuota tiket bersama event |
| `GET /api/admin/event-orders` | Admin | Daftar/filter order dan registrasi |
| `PATCH /api/admin/event-orders/{id}/approval` | Admin | Approve/reject individual |
| `POST /api/admin/event-orders/bulk-approve` | Admin | Approval massal berdasarkan event dan status |
| `PATCH /api/admin/event-orders/{id}/manual-refund` | Admin | Mencatat penyelesaian refund manual |
| `POST /api/admin/event-orders/{id}/resend` | Admin | Kirim ulang invoice atau tiket |
| `POST /api/admin/event-check-in` | Admin | Validasi QR/kode dan catat kehadiran |
| `POST /api/admin/event-check-in/undo` | Admin | Membatalkan check-in dengan event, kode tiket, dan alasan |
| `GET/PUT /api/admin/event-settings` | Admin | Popup event dan konfigurasi non-secret pengirim |

Standar respons:

- sukses menggunakan JSON dengan `ok: true` untuk mutasi;
- validasi gagal menggunakan HTTP 400;
- tidak terautentikasi menggunakan HTTP 401;
- tidak ditemukan menggunakan HTTP 404;
- konflik jadwal menggunakan HTTP 409;
- konflik/kehabisan kuota menggunakan HTTP 409;
- error server menggunakan HTTP 500;
- pesan error yang aman untuk pengguna dikirim pada field `error`.

## 10. Standar UX dan visual

### 10.1 Identitas visual publik

| Elemen | Standar |
|---|---|
| Gaya | Organic Biophilic |
| Primary | `#15803D` |
| Primary dark | `#14532D` |
| Accent | `#CA8A04` |
| Background | `#F0FDF4` |
| Font heading | Lora/serif |
| Font body | Raleway/sans-serif |
| Radius utama | 24 px / bentuk organik |

### 10.2 Konsistensi interaksi

- Semua tombol interaktif harus memiliki state hover, focus, loading, dan disabled yang relevan.
- Tindakan async tidak boleh dapat dikirim berulang saat sedang diproses.
- Empty state harus menjelaskan apakah data kosong atau hasil pencarian tidak ditemukan.
- Label status harus memakai warna dan teks yang konsisten di daftar dan kalender.
- Layout harus tetap dapat digunakan pada mobile, tablet, dan desktop.
- Navigasi mobile admin tidak boleh menutupi tindakan penting di konten.
- Ikon antarmuka menggunakan Lucide React kecuali aset merek.

### 10.3 Aksesibilitas minimum

- Elemen interaktif harus dapat digunakan dengan keyboard.
- Tombol yang hanya memiliki ikon wajib mempunyai `aria-label` atau title yang jelas.
- Kontras teks dan background harus terbaca.
- Status penting tidak boleh dibedakan hanya dengan warna; sertakan label atau ikon.
- Animasi harus menghormati `prefers-reduced-motion` bila relevan.
- Form memakai label yang terasosiasi dengan input.

## 11. Keamanan dan privasi

- Seluruh input dari pengguna harus divalidasi di server dengan Zod atau validasi ekuivalen.
- Jangan mempercayai status ketersediaan dari client.
- Cookie autentikasi tidak boleh dapat dibaca JavaScript.
- Pesan error login harus generik.
- Upload dibatasi tipe MIME dan ukuran.
- Header keamanan minimum: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, dan `Permissions-Policy`.
- Data kontak dan nomor WhatsApp hanya boleh ditampilkan di area admin yang terproteksi.
- Kredensial dan `AUTH_SECRET` hanya disimpan pada environment variable.
- Midtrans Server Key hanya boleh digunakan di server. Client hanya menerima Client Key dan Snap token yang diperlukan.
- Webhook Midtrans wajib memverifikasi signature, mencocokkan order ID dan nominal yang diharapkan, serta bila perlu mengonfirmasi status melalui Get Status API sebelum mengubah pembayaran.
- Endpoint webhook harus idempotent, memakai HTTPS, dan tidak dilindungi sesi admin tetapi dilindungi verifikasi provider.
- OAuth Client Secret dan Refresh Token Gmail hanya disimpan sebagai secret environment; nilainya tidak boleh muncul di log, response API, database umum, atau UI admin.
- QR harus menggunakan token berentropi tinggi atau signature yang tervalidasi server dan tidak memuat PII dalam payload.
- Halaman status order publik menggunakan token akses terpisah yang disimpan dalam bentuk hash; nomor order saja tidak cukup.
- Data finansial, peserta, email, dan audit Event hanya dapat diakses admin terautentikasi.
- Form registrasi Event wajib memiliki persetujuan kebijakan privasi dan ketentuan penggunaan data.
- Endpoint kontak, booking, registrasi Event, status order, dan check-in harus memiliki rate limit yang sesuai sebelum production.
- Produksi wajib memakai HTTPS dan password admin yang kuat.
- Rate limiting login, kontak, dan booking direkomendasikan sebelum trafik publik berskala besar.

## 12. Kebutuhan nonfungsional

### 12.1 Keandalan

- Landing page harus tetap dapat dirender dengan konten default saat database konten gagal.
- API mutasi harus mengembalikan error terstruktur dan tidak gagal diam-diam.
- Data admin harus dimuat ulang atau diperbarui setelah mutasi berhasil.
- Webhook pembayaran, penerbitan invoice/tiket, email, dan approval massal harus dapat dilanjutkan/retry tanpa menghasilkan duplikasi.
- Job email/PDF yang gagal harus tercatat dan dapat diproses ulang.
- Cleanup reservasi wajib memeriksa status Midtrans sebelum melepas kuota.

### 12.2 Performa

- Media berdasarkan ID memakai cache publik immutable.
- Query operasional penting harus memiliki index untuk status/tanggal/tempat.
- Daftar dan kalender tidak boleh melakukan fetch terpisah per item.
- Daftar Event, order, peserta, email job, dan audit memakai pagination/filter server-side.
- Pembuatan PDF dan pengiriman email massal berjalan di background job, bukan menahan request UI admin.
- Counter kuota dan statistik dashboard harus dapat dihitung tanpa scan seluruh koleksi pada setiap request.
- Perubahan tidak boleh menambahkan library client besar tanpa alasan produk yang jelas.

### 12.3 Kompatibilitas

- Target browser adalah versi modern Chrome, Edge, Firefox, dan Safari.
- UI harus responsif mulai dari mobile hingga desktop lebar.
- Record jadwal tutup lama dengan `date` tunggal harus tetap dapat dibaca selama migrasi belum ditutup.
- Checkout Midtrans, popup Event, PDF invoice/tiket, dan scanner QR harus tetap dapat digunakan pada browser mobile modern.
- Scanner menyediakan fallback input manual jika kamera/perizinan browser tidak tersedia.

### 12.4 Teknologi baseline

- Next.js App Router
- React dan TypeScript
- MongoDB dengan Mongoose
- Tailwind CSS
- Zod
- Lucide React
- SweetAlert2
- JWT dengan `jose`
- bcrypt untuk password
- Midtrans Snap untuk pembayaran Event
- Gmail API dengan OAuth 2.0 untuk email sandbox Event
- Job queue terpersistensi untuk email, PDF, dan pekerjaan massal
- Generator PDF server-side untuk invoice/tiket
- QR generator dan browser camera scanner dengan validasi server

## 13. Acceptance criteria lintas fitur

Perubahan dianggap selesai jika:

1. kebutuhan dan status yang terdampak telah dicatat dalam PRD;
2. TypeScript berhasil tanpa error;
3. build produksi berhasil atau kegagalan yang tidak terkait terdokumentasi;
4. alur desktop dan mobile telah diperiksa;
5. autentikasi dan proteksi API tidak melemah;
6. validasi client tidak menggantikan validasi server;
7. loading, error, empty, success, dan disabled state telah diperiksa;
8. perubahan booking diuji terhadap overlap, jadwal tutup, dan seluruh status;
9. tindakan destruktif memakai SweetAlert2;
10. perubahan Event diuji terhadap race condition kuota, webhook ganda/terlambat, expiry, status pembayaran/approval, email retry, dan QR ganda;
11. secret Midtrans/Gmail tidak pernah masuk bundle client atau log;
12. tidak ada regresi pada landing page, CMS, Pesan, Pinjam Tempat, atau Event.

## 14. Skenario regresi wajib

### 14.1 Publik dan CMS

- Landing page menampilkan seluruh section.
- Navigasi desktop dan mobile menuju section/rute yang benar.
- Admin dapat login dan logout.
- Pengguna tanpa sesi tidak dapat membuka halaman/API admin.
- Admin dapat mengubah teks dan perubahan tampil di situs publik.
- Admin dapat menambah/menghapus item array CMS.
- Admin dapat memilih gambar via URL, upload gambar valid, dan mengosongkan gambar.
- File tidak valid atau lebih dari 5 MB ditolak.

### 14.2 Pesan

- Form kontak valid menghasilkan pesan baru.
- Form tidak valid ditolak.
- Pesan baru tampil sebagai belum dibaca.
- Status baca dapat diubah dua arah.
- Balas via Gmail membuka alamat yang benar dan menandai pesan dibaca.
- Hapus pesan meminta konfirmasi dan menghapus data setelah disetujui.

### 14.3 Booking

- Tempat nonaktif tidak tampil kepada publik.
- Rentang waktu tidak valid ditolak.
- Tempat yang ditutup ditampilkan sebagai tidak tersedia.
- Booking approved yang overlap memblokir slot.
- Slot bersebelahan tanpa overlap tetap tersedia.
- Booking baru berstatus pending.
- Approval kedua pada slot konflik ditolak dengan HTTP 409.
- Tombol Approve tidak tampil pada booking approved.
- Tombol Tolak tidak tampil pada booking rejected.
- Tombol Pending tidak tampil pada booking pending.
- Pencarian booking dan tempat mengembalikan hasil yang relevan.
- Rentang jadwal tutup berlaku pada setiap tanggal di dalam rentang.
- Kalender menampilkan pending, approved, dan jadwal tutup dengan legenda yang benar.

### 14.4 Event publik dan admin

- Section Event homepage menampilkan event published dan CTA menuju detail.
- Daftar/detail tidak mengekspos draft atau event yang tidak dapat diakses.
- Popup hanya menampilkan event yang dipilih admin, dapat dimatikan, dapat ditutup, dan muncul sekali per sesi browser.
- Admin dapat membuat event gratis/berbayar dengan satu tiket atau beberapa kategori.
- Event single-ticket memakai kuota event; event multi-kategori memakai kuota per kategori.
- Upload banner valid berhasil dan banner wajib memiliki alt text sebelum published.
- Checkout mendukung beberapa tiket dan mewajibkan nama setiap peserta.
- Nama komunitas pembeli bersifat opsional.
- Event gratis berkuota 10 menolak peserta ke-11 ketika 10 peserta pending/approved telah menahan kuota.
- Menolak registrasi gratis langsung melepaskan kuota.
- Dua checkout bersamaan untuk satu sisa kursi hanya menghasilkan satu reservasi berhasil.
- Transaksi Midtrans tidak dibuat bila reservasi kuota gagal.
- Reservasi pending ikut mengurangi ketersediaan dan baru dilepas setelah status Midtrans expired/cancelled/denied terverifikasi.
- Webhook palsu, signature salah, nominal tidak cocok, atau order tidak cocok tidak mengubah status.
- Webhook yang sama dikirim berulang tidak menggandakan pembayaran, invoice, kuota, atau email.
- Pembayaran berhasil menghasilkan satu invoice PDF dan status `paid_pending_approval`.
- Order berbayar belum lunas tidak dapat di-approved.
- Approval menghasilkan satu tiket dan QR unik per peserta.
- Setujui Semua hanya memproses event dan status sumber yang dipilih serta tidak menerbitkan tiket dua kali.
- Menolak order berbayar memerlukan alasan/peringatan dan menghasilkan status `rejected_refund_required`.
- Menandai refund manual menyimpan admin, waktu, dan catatan audit.
- Email gagal masuk antrean retry tanpa membuat invoice/tiket baru.
- QR valid melakukan check-in sekali; scan kedua menampilkan status sudah hadir.
- QR invalid, revoked, event berbeda, unpaid, atau unapproved ditolak.
- Input ticket code manual menghasilkan validasi yang sama dengan scan kamera.
- Undo check-in membutuhkan alasan dan tercatat di audit log.
- Mengganti environment email dan OAuth token mengubah sender tanpa perubahan kode.

## 15. Prosedur perubahan agar konsisten

Setiap permintaan perubahan harus melalui checklist berikut:

1. **Identifikasi ruang lingkup:** publik, CMS, pesan, booking, Event, pembayaran, email, autentikasi, atau shared UI.
2. **Periksa dampak data:** field baru, migrasi, kompatibilitas data lama, dan index.
3. **Periksa dampak API:** payload, validasi, status HTTP, autentikasi, dan error.
4. **Periksa state UI:** loading, empty, error, success, disabled, serta mobile/desktop.
5. **Periksa aturan bisnis:** terutama availability booking, kuota Event, reservasi pembayaran, dan transisi status.
6. **Perbarui PRD:** requirement, tabel status, API, dan acceptance criteria yang berubah.
7. **Implementasikan dengan komponen bersama:** hindari duplikasi navigasi, dialog, formatter, dan aturan booking.
8. **Tambahkan atau perbarui pengujian regresi.**
9. **Validasi TypeScript dan build.**
10. **Catat keputusan:** jelaskan alasan bila perilaku lama sengaja diubah.

## 16. Keputusan produk yang memerlukan persetujuan sebelum diubah

Perubahan berikut tidak boleh diasumsikan sebagai perbaikan kecil karena berdampak pada alur inti:

- menjadikan booking pending sebagai pemblokir slot;
- mengubah definisi overlap waktu;
- menambahkan aksi Cancelled atau mengubah matriks transisi status;
- menghapus booking lama saat tempat dihapus;
- mengirim email atau WhatsApp otomatis;
- membuka API admin tanpa sesi;
- mengubah batas upload atau tipe file;
- menghapus fallback konten default;
- mengganti struktur navigasi admin desktop/mobile;
- mengubah bentuk tree konten CMS secara tidak kompatibel;
- mengubah aturan bahwa registrasi gratis pending menahan kuota;
- mengubah reservasi kuota berbayar agar tidak lagi dilakukan sebelum Snap token;
- mengubah masa reservasi dari expiry Midtrans atau melepas reservasi tanpa verifikasi status;
- mengubah perbedaan status pembayaran dan status approval Event;
- menerbitkan tiket Event sebelum approval admin;
- menerbitkan invoice sebelum pembayaran terverifikasi;
- mengaktifkan approval order berbayar yang belum lunas;
- mengotomatisasi refund atau menghapus requirement refund manual untuk penolakan order paid;
- mengubah satu QR per peserta menjadi satu QR per order;
- memakai nomor order sebagai satu-satunya akses halaman status;
- mengganti akun/provider email tanpa rotasi secret, uji kirim, dan pencabutan akses lama;
- mengirim email marketing menggunakan jalur email transaksional Event.

## 17. Catatan implementasi saat baseline dibuat

- Balasan pesan menggunakan Gmail Compose eksternal, bukan integrasi Gmail API.
- Status `cancelled` sudah tersedia pada model/API, tetapi belum mempunyai tombol Batalkan khusus.
- Nilai `adminNote` didukung API/model booking, tetapi belum menjadi alur utama di UI.
- Notifikasi status proses masih dapat berupa toast/status inline; dialog konfirmasi destruktif menggunakan SweetAlert2.
- Dokumentasi README lama belum sepenuhnya mencakup modul booking dan inbox; PRD ini menjadi referensi produk yang lebih mutakhir.
- Frontend Event pada homepage, `/events`, `/events/{slug}`, `/events/order/{orderNumber}`, dan `/admin/events` menggunakan MongoDB/API sebagai sumber kebenaran.
- Token akses order disimpan di browser setelah checkout dan tautan email memakai token bertanda tangan; nomor order saja tidak membuka data transaksi.
- Checkout, Midtrans Snap/webhook, invoice PDF, email Gmail, approval, tiket QR, dan check-in telah terhubung ke backend. Production tetap memerlukan rotasi key, webhook HTTPS, OAuth sender resmi, rate limit, serta acceptance test provider.
- Payment provider Event ditetapkan Midtrans Snap; environment awal harus Sandbox sampai acceptance test pembayaran selesai.
- Email sandbox Event ditetapkan menggunakan Gmail API OAuth 2.0 dengan sender `info.ruangcode@gmail.com` dan harus dapat diganti melalui environment tanpa perubahan kode.
- Akun Gmail tersebut hanya untuk sandbox. Sebelum production, pemilik produk harus menentukan pengirim resmi, menyelesaikan autentikasi domain/provider, dan menjalankan uji deliverability.
- Penolakan order berbayar tidak memicu refund otomatis; sistem hanya mencatat kewajiban dan penyelesaian refund manual di luar aplikasi.
- Popup homepage hanya dapat menunjuk satu event dan tampil sekali per sesi browser.

## 18. Referensi integrasi resmi untuk implementasi Event

- [Midtrans Snap overview](https://docs.midtrans.com/docs/snap)
- [Midtrans Snap integration guide](https://docs.midtrans.com/docs/snap-snap-integration-guide)
- [Midtrans HTTP(S) notification/webhook](https://docs.midtrans.com/docs/https-notification-webhooks)
- [Midtrans notification signature verification](https://docs.midtrans.com/reference/receiving-notifications)
- [Gmail API — Create and send email messages](https://developers.google.com/workspace/gmail/api/guides/sending)
- [Google email sender guidelines](https://support.google.com/mail/answer/81126)

Referensi teknis harus diperiksa kembali pada saat implementasi karena API provider, status, limit, dan persyaratan keamanan dapat berubah.
