# KawalDuit

KawalDuit adalah aplikasi pencatat keuangan pribadi berbentuk PWA, dengan dukungan Android melalui Trusted Web Activity (TWA). Aplikasi membantu mengelola dompet, transaksi, anggaran, dan ringkasan keuangan.

## Teknologi

- React dan Vite untuk antarmuka
- Tailwind CSS untuk styling
- Cloudflare Pages Functions untuk API
- Cloudflare D1 untuk database

## Struktur folder

- `client/` — aplikasi React, aset PWA, dan konfigurasi Vite
- `functions/` — endpoint API Cloudflare Pages Functions
- `shared/` — utilitas bersama untuk database dan validasi
- `scripts/` — pemeriksaan keamanan dan verifikasi PWA

## Pengembangan lokal

Pasang dependensi, lalu jalankan antarmuka:

```sh
npm install
npm run dev
```

Server Vite hanya menjalankan antarmuka. Untuk mencoba API dan D1 lokal, terapkan skema, buat build, lalu jalankan Cloudflare Pages lokal:

```sh
npx wrangler d1 execute kawalduit-db --local --file=schema.sql
npm run build
npm run preview
```

Buat `.dev.vars` di root untuk konfigurasi lokal yang diperlukan, misalnya `REGISTRATION_MODE`, `INVITE_CODE`, atau `APP_PIN`. Jangan masukkan nilai rahasia ke Git. Konfigurasi D1 ada di `wrangler.toml`; sesuaikan `database_id` dengan database Cloudflare milik Anda untuk penggunaan remote. Perintah migrasi di atas hanya menyiapkan database lokal dan dapat dijalankan kembali karena skema memakai `IF NOT EXISTS`.

## Keamanan

- PIN disimpan sebagai hash PBKDF2-SHA-256 dengan salt acak, dan upaya autentikasi dibatasi.
- Sesi memiliki masa berlaku 12 jam dan cookie `HttpOnly`, `Secure`, serta `SameSite=Lax`.
- Data API dibatasi per pengguna; mutasi menggunakan parameter D1 dan validasi input.
- Passkey/WebAuthn tersedia sebagai metode autentikasi.
- Middleware membatasi asal CORS dan menerapkan header keamanan; aset web menetapkan CSP dan respons API tidak disimpan di cache.

Pemeriksaan keamanan yang tersedia dapat dijalankan dengan `node scripts/security-check.mjs`.
