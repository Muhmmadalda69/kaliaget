# Setup Backend Event

## 1. Environment

Salin variabel Event dari `.env.example` ke `.env`. Gunakan secret acak yang berbeda untuk `EVENT_ORDER_SECRET`, `EVENT_QR_SECRET`, dan `EVENT_MAINTENANCE_SECRET`.

## 2. Midtrans Sandbox

1. Ambil Server Key dan Client Key dari dashboard Midtrans Sandbox.
2. Isi `MIDTRANS_SERVER_KEY` dan `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`.
3. Biarkan `MIDTRANS_IS_PRODUCTION=false`.
4. Atur Payment Notification URL ke:

   `https://domain-anda/api/payments/midtrans/webhook`

5. Untuk pengujian localhost, gunakan tunnel HTTPS yang stabil dan masukkan URL tunnel tersebut ke dashboard Midtrans.
6. Sebelum production, ganti kedua key dengan key production, ubah flag menjadi `true`, dan ulangi seluruh uji pembayaran/webhook.

## 3. Gmail API OAuth

1. Buat atau pilih Google Cloud project.
2. Aktifkan Gmail API.
3. Konfigurasikan OAuth consent screen dan buat OAuth Client.
4. Otorisasikan akun `info.ruangcode@gmail.com` dengan scope pengiriman Gmail (`gmail.send`) dan hasilkan refresh token.
5. Isi `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, dan `GOOGLE_OAUTH_REFRESH_TOKEN`.
6. Pastikan `EVENT_EMAIL_FROM_ADDRESS` sama dengan akun OAuth atau alamat alias yang telah diverifikasi pada akun tersebut.
7. Uji event gratis, pembayaran, approval, penolakan, invoice, dan tiket. Periksa juga folder spam.

Sistem hanya mengirim email transaksional berdasarkan tindakan pengguna/status transaksi, menggunakan idempotency key, dan tidak menyediakan broadcast marketing. Kegagalan pengiriman dicatat pada `EventEmailJob` dan dapat dicoba ulang dari API admin.

## 4. Mengganti akun email

Tidak perlu mengubah kode:

1. Buat OAuth Client/refresh token untuk akun pengirim baru.
2. Ganti `EVENT_EMAIL_FROM_ADDRESS`, opsional `EVENT_EMAIL_FROM_NAME`/`EVENT_EMAIL_REPLY_TO`, serta tiga variabel OAuth.
3. Restart atau deploy ulang aplikasi.
4. Lakukan uji kirim end-to-end.
5. Setelah berhasil, cabut akses refresh token akun lama dari Google Account.

Untuk production, sebaiknya gunakan alamat pada domain resmi, autentikasi domain yang benar, dan pantau bounce/complaint. Akun `info.ruangcode@gmail.com` ditujukan untuk sandbox.

## 5. Cleanup reservasi

Jadwalkan request berkala ke endpoint maintenance dengan header berikut:

`Authorization: Bearer <EVENT_MAINTENANCE_SECRET>`

Endpoint:

`POST /api/internal/events/expire-orders`

Webhook Midtrans tetap menjadi sumber utama perubahan status. Cleanup hanya menangani order pending yang melewati expiry dan tidak pernah menerima notifikasi final.
