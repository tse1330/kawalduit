DELETE FROM transactions;
DELETE FROM wallets;

INSERT INTO wallets (id, name, type, balance) VALUES
  (1, 'Bank Utama', 'BANK', 8100000),
  (2, 'E-Wallet / QRIS', 'EWALLET', 704000),
  (3, 'Dompet Cash', 'CASH', 397000);

INSERT INTO transactions (type, amount, category, wallet_id, to_wallet_id, note, date) VALUES
  ('INCOME', 8500000, 'Gaji / Project', 1, NULL, 'Gaji bulanan utama', strftime('%Y-%m-01T09:00:00', 'now')),
  ('INCOME', 1750000, 'Gaji / Project', 1, NULL, 'Fee project freelance landing page', max(date('now', 'start of month'), date('now', '-8 days')) || 'T14:20:00'),
  ('TRANSFER', 1200000, 'Transfer', 1, 2, 'Top-up saldo QRIS mingguan', max(date('now', 'start of month'), date('now', '-7 days')) || 'T10:15:00'),
  ('TRANSFER', 500000, 'Transfer', 1, 3, 'Tarik tunai ATM untuk pegangan', max(date('now', 'start of month'), date('now', '-6 days')) || 'T17:45:00'),
  ('EXPENSE', 450000, 'Tagihan & Kuota', 1, NULL, 'Bayar WiFi rumah & paket kuota', max(date('now', 'start of month'), date('now', '-5 days')) || 'T11:00:00'),
  ('EXPENSE', 325000, 'Belanja', 2, NULL, 'Belanja kebutuhan bulanan minimarket', max(date('now', 'start of month'), date('now', '-4 days')) || 'T19:10:00'),
  ('EXPENSE', 42000, 'Makan & Kopi', 2, NULL, 'Kopi susu gula aren & roti pagi', max(date('now', 'start of month'), date('now', '-3 days')) || 'T08:35:00'),
  ('EXPENSE', 65000, 'Transport & Bensin', 3, NULL, 'Isi bensin Pertamax & parkir', max(date('now', 'start of month'), date('now', '-2 days')) || 'T16:20:00'),
  ('EXPENSE', 38000, 'Makan & Kopi', 3, NULL, 'Makan siang nasi padang', max(date('now', 'start of month'), date('now', '-1 days')) || 'T12:40:00'),
  ('EXPENSE', 129000, 'Hiburan', 2, NULL, 'Langganan streaming musik & film', date('now') || 'T09:15:00');
