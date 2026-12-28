const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID');

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  if (num < 0) {
    return `-${idrFormatter.format(Math.abs(num))}`;
  }
  return idrFormatter.format(num);
}

export const MASKED_BALANCE = 'Rp ••••••••';

export function formatCompactRupiah(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1).replace('.', ',');
    return `${sign}${val}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}rb`;
  }
  return `${sign}${Math.round(abs)}`;
}

// Formats Y-axis ticks cleanly so sub-million values never collapse into "0rb"
export function formatAxisRupiah(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  if (abs === 0) return '0';
  const sign = num < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    const formatted = Number.isInteger(millions) ? String(millions) : millions.toFixed(1);
    return `${sign}${formatted}jt`;
  }
  if (abs >= 1_000) {
    const thousands = abs / 1_000;
    return `${sign}${Math.round(thousands)}rb`;
  }
  return `${sign}${Math.round(abs)}`;
}

export function formatShortMonthLabel(yyyyMm) {
  if (!yyyyMm || !/^\d{4}-\d{2}$/.test(yyyyMm)) return '';
  const [year, month] = yyyyMm.split('-').map(Number);
  const d = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(d);
}

export function getElapsedDaysInMonth(yyyyMm) {
  if (!yyyyMm || !/^\d{4}-\d{2}$/.test(yyyyMm)) return 1;
  const [year, month] = yyyyMm.split('-').map(Number);
  const now = new Date();
  if (now.getFullYear() === year && now.getMonth() + 1 === month) {
    return Math.max(1, now.getDate());
  }
  return Math.max(1, new Date(year, month, 0).getDate());
}

export function formatThousandInput(rawValue) {
  const digits = String(rawValue ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return numberFormatter.format(Number(digits));
}

export function parseRupiahInput(formattedValue) {
  const digits = String(formattedValue ?? '').replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(yyyyMm, delta) {
  const [year, month] = yyyyMm.split('-').map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(yyyyMm) {
  if (!yyyyMm || !/^\d{4}-\d{2}$/.test(yyyyMm)) return yyyyMm;
  const [year, month] = yyyyMm.split('-').map(Number);
  const d = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(d);
}

export function toDateTimeLocalValue(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) {
    return toDateTimeLocalValue(new Date());
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDisplayDate(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
