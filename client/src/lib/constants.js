export const DEFAULT_CATEGORIES = [
  'Makan & Kopi',
  'Transport & Bensin',
  'Tagihan & Kuota',
  'Belanja',
  'Hiburan',
  'Gaji / Project',
  'Lainnya',
];

export const EXPENSE_CATEGORIES = DEFAULT_CATEGORIES.filter((cat) => cat !== 'Gaji / Project');

export const WALLET_TYPES = [
  { value: 'BANK', label: 'Rekening Bank' },
  { value: 'EWALLET', label: 'E-Wallet (QRIS)' },
  { value: 'CASH', label: 'Cash (Tunai)' },
];

export const TRANSACTION_TABS = [
  { value: 'EXPENSE', label: 'Keluar', colorClass: 'text-rose-400', activeBg: 'bg-rose-500/15 text-rose-400 border-rose-500/40' },
  { value: 'INCOME', label: 'Masuk', colorClass: 'text-emerald-400', activeBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40' },
  { value: 'TRANSFER', label: 'Transfer', colorClass: 'text-sky-400', activeBg: 'bg-sky-500/15 text-sky-400 border-sky-500/40' },
];

export const CATEGORY_COLORS = [
  '#D4AF37',
  '#F43F5E',
  '#38BDF8',
  '#10B981',
  '#A855F7',
  '#FB923C',
  '#94A3B8',
];
