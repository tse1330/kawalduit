# PRD: Personal Cashflow Tracker (KawalDuit)

## 1. Overview
Aplikasi web *personal finance tracker* yang cepat, ringan, dan *mobile-first* untuk mencatat pemasukan, pengeluaran, serta perpindahan saldo antar dompet secara *real-time*. Dibangun dengan fokus pada kecepatan input transaksi (sekali klik langsung catat) dan visualisasi arus kas yang bersih tanpa fitur bloatware yang nggak perlu.

## 2. Tech Stack (Lightweight & Self-Contained)
- **Frontend:** React (Vite) + Tailwind CSS + Lucide React (Icons) + Recharts (Charts)
- **Backend:** Node.js + Express (REST API)
- **Database:** SQLite (`better-sqlite3`) — Zero external DB setup, data tersimpan lokal di file `database.sqlite`, mudah di-backup dan di-deploy ke VPS.
- **Formatting:** Native `Intl.NumberFormat('id-ID')` untuk format mata uang Rupiah (Rp).

## 3. Design & UI/UX Direction
- **Theme:** Dark Minimalist & Sleek.
  - Background utama: Deep Charcoal (`#0F0F11`)
  - Card / Surface: Zinc Dark (`#18181B`) dengan border tipis (`#27272A`)
  - Primary Accent: Champagne Gold (`#D4AF37`) untuk tombol utama & highlight penting
  - Semantic Colors: Emerald (`#10B981`) untuk Pemasukan, Rose (`#F43F5E`) untuk Pengeluaran, Sky (`#38BDF8`) untuk Transfer antar dompet.
- **Layout:** Responsive (Mobile-first design agar nyaman dibuka dari browser HP maupun Desktop). Memiliki Floating Action Button (FAB) `+` yang selalu mudah diakses untuk input transaksi cepat.

## 4. Core Features (MVP)

### A. Multi-Wallet / Manajemen Dompet
- User bisa memisahkan saldo berdasarkan sumber dana: **Rekening Bank**, **E-Wallet (QRIS)**, dan **Cash (Tunai)**.
- Menampilkan total kekayaan bersih (*Total Net Balance*) dan breakdown saldo per dompet.

### B. Pencatatan Transaksi (CRUD)
- **Tipe Transaksi:**
  1. `EXPENSE` (Pengeluaran) — mengurangi saldo dompet terkait.
  2. `INCOME` (Pemasukan) — menambah saldo dompet terkait.
  3. `TRANSFER` (Pindah Saldo) — memindahkan dana dari Dompet A ke Dompet B tanpa dihitung sebagai pemasukan/pengeluaran bulanan (misal: top-up e-wallet dari bank).
- **Field Input:**
  - Nominal (auto-format pemisah ribuan saat diketik).
  - Tipe Transaksi (Tab switch: Keluar / Masuk / Transfer).
  - Kategori (Default: *Makan & Kopi, Transport & Bensin, Tagihan & Kuota, Belanja, Hiburan, Gaji / Project, Lainnya*).
  - Dompet asal (dan dompet tujuan jika tipe `TRANSFER`).
  - Tanggal & Waktu (default: waktu saat ini).
  - Catatan singkat (opsional).
- Bisa **Edit** dan **Delete** transaksi (saldo dompet otomatis terkalkulasi ulang saat transaksi diubah/dihapus).

### C. Dashboard & Analitik Ringkas
- **Summary Cards:** Total Saldo, Total Pemasukan Bulan Ini, Total Pengeluaran Bulan Ini, dan Net Cashflow (Selisih).
- **Visual Charts:**
  - Donut Chart: Persentase pengeluaran berdasarkan kategori di bulan terpilih.
  - Bar Chart: Perbandingan pemasukan vs pengeluaran harian dalam 7–14 hari terakhir.

### D. Filter, Search & Backup
- Filter riwayat transaksi berdasarkan: Bulan/Tahun, Tipe Transaksi, Kategori, atau Dompet.
- Search bar berdasarkan catatan transaksi.
- Tombol **Export CSV** untuk mengunduh laporan transaksi bulanan.

## 5. Database Schema (SQLite)

### Table: `wallets`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `name` (TEXT NOT NULL) — e.g., "Bank Utama", "E-Wallet / QRIS", "Dompet Cash"
- `type` (TEXT NOT NULL) — `'BANK' | 'EWALLET' | 'CASH'`
- `balance` (INTEGER DEFAULT 0)

### Table: `transactions`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `type` (TEXT NOT NULL) — `'INCOME' | 'EXPENSE' | 'TRANSFER'`
- `amount` (INTEGER NOT NULL)
- `category` (TEXT NOT NULL)
- `wallet_id` (INTEGER NOT NULL, FOREIGN KEY -> `wallets.id`)
- `to_wallet_id` (INTEGER NULL, FOREIGN KEY -> `wallets.id`) — khusus untuk `TRANSFER`
- `note` (TEXT)
- `date` (TEXT NOT NULL) — ISO 8601 format
- `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP)

## 6. API Endpoints
- `GET /api/wallets` — Ambil semua dompet & total saldo
- `POST /api/wallets` — Tambah dompet baru
- `GET /api/transactions` — Ambil list transaksi (support query params: `?month=YYYY-MM&type=&wallet_id=&search=`)
- `POST /api/transactions` — Buat transaksi baru + update saldo `wallets` dalam satu SQLite transaction (atomic)
- `PUT /api/transactions/:id` — Update transaksi + rekalkulasi saldo `wallets`
- `DELETE /api/transactions/:id` — Hapus transaksi + kembalikan saldo `wallets`
- `GET /api/summary?month=YYYY-MM` — Data agregasi untuk chart kategori & arus kas harian

## 7. Instructions for AI Agent (Antigravity)
1. **Plan First:** Baca seluruh PRD ini dan buat `implementation_plan.md` sebelum menulis kode. Tunggu approval user.
2. **Project Structure:** Pisahkan folder `/client` (React + Vite) dan `/server` (Express + SQLite), serta siapkan script `npm run dev` di root menggunakan `concurrently` agar frontend dan backend jalan bersamaan dengan satu perintah.
3. **Seed Data:** Buat script seed otomatis saat database pertama kali dibuat: isi 3 dompet default (*Bank*, *E-Wallet*, *Cash*) dan ~10 transaksi dummy berbahasa Indonesia dengan nominal Rupiah yang realistis agar dashboard langsung terlihat hidup saat di-test.
4. **Verification:** Setelah build selesai, jalankan server dan verifikasi UI menggunakan built-in browser pada resolusi desktop maupun mobile (390x844), serta pastikan proses tambah/hapus transaksi langsung memperbarui saldo dengan akurat tanpa error di console.
