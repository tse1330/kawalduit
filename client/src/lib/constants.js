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
  {
    value: 'EXPENSE',
    label: 'Keluar',
    activeBg: 'bg-gradient-to-r from-rose-400 to-red-400 text-[#111827]',
  },
  {
    value: 'INCOME',
    label: 'Masuk',
    activeBg: 'bg-gradient-to-r from-emerald-300 to-lime-400 text-[#111827]',
  },
  {
    value: 'TRANSFER',
    label: 'Transfer',
    activeBg: 'bg-gradient-to-r from-cyan-300 to-sky-400 text-[#111827]',
  },
];

export const CATEGORY_COLORS = [
  '#FACC15',
  '#F43F5E',
  '#06B6D4',
  '#10B981',
  '#A855F7',
  '#FB923C',
  '#3B82F6',
];
