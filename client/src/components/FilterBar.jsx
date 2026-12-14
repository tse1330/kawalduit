import React from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../lib/constants';
import { formatMonthLabel, shiftMonth } from '../lib/format';

export default function FilterBar({
  filters,
  wallets,
  month,
  onMonthChange,
  onChange,
  onReset,
}) {
  const hasActiveFilter = Boolean(filters.type || filters.category || filters.wallet_id || filters.search);

  return (
    <div className="pixel-card kd-surface p-3.5 font-mono sm:p-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[2.5] opacity-60" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Cari catatan transaksi..."
            className="pixel-input kd-surface-alt w-full py-2 pl-9 pr-8 text-sm font-bold placeholder:font-normal placeholder:opacity-55 focus:outline-none"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ search: '' })}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-65 hover:opacity-100"
            >
              <X className="h-4 w-4 stroke-[2.5]" />
            </button>
          )}
        </div>

        <select
          value={filters.type}
          onChange={(e) => onChange({ type: e.target.value })}
          aria-label="Filter tipe transaksi"
          className="pixel-input kd-surface-alt px-3 py-2 text-sm font-bold focus:outline-none"
        >
          <option value="">Semua Tipe</option>
          <option value="EXPENSE">Pengeluaran</option>
          <option value="INCOME">Pemasukan</option>
          <option value="TRANSFER">Transfer</option>
        </select>

        <select
          value={filters.category}
          onChange={(e) => onChange({ category: e.target.value })}
          aria-label="Filter kategori"
          className="pixel-input kd-surface-alt px-3 py-2 text-sm font-bold focus:outline-none"
        >
          <option value="">Semua Kategori</option>
          {DEFAULT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
          <option value="Transfer">Transfer</option>
        </select>

        <div className="flex gap-2">
          <select
            value={filters.wallet_id}
            onChange={(e) => onChange({ wallet_id: e.target.value })}
            aria-label="Filter dompet"
            className="pixel-input kd-surface-alt w-full px-3 py-2 text-sm font-bold focus:outline-none"
          >
            <option value="">Semua Dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={String(w.id)}>
                {w.name}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              title="Reset filter"
              aria-label="Reset filter"
              className="pixel-btn-sm kd-accent-btn shrink-0 px-2.5"
            >
              <RotateCcw className="h-4 w-4 stroke-[2.5]" />
            </button>
          )}
        </div>

        <div className="pixel-input kd-surface-alt flex items-center justify-between px-1.5 py-1">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            aria-label="Bulan sebelumnya"
            className="p-1 transition hover:opacity-75"
          >
            <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
          </button>
          <label className="relative flex cursor-pointer items-center justify-center px-1.5 text-xs font-bold sm:text-sm">
            <span className="truncate">{formatMonthLabel(month)}</span>
            <input
              type="month"
              value={month}
              onChange={(e) => e.target.value && onMonthChange(e.target.value)}
              aria-label="Pilih bulan dan tahun"
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            aria-label="Bulan berikutnya"
            className="p-1 transition hover:opacity-75"
          >
            <ChevronRight className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
}
