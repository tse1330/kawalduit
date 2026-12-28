import React, { memo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../lib/constants';
import { formatMonthLabel, shiftMonth } from '../lib/format';

function FilterBar({
  filters,
  wallets,
  month,
  onMonthChange,
  onChange,
  onReset,
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeDropdownCount = [filters.type, filters.category, filters.wallet_id].filter(Boolean).length;
  const hasActiveFilter = Boolean(activeDropdownCount > 0 || filters.search);

  return (
    <div className="pixel-card kd-surface space-y-2.5 p-3 font-mono sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="pixel-input kd-surface-alt flex w-full items-center justify-between px-1.5 py-1 sm:w-auto sm:min-w-[200px]">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            aria-label="Bulan sebelumnya"
            className="p-1 transition hover:opacity-75"
          >
            <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
          </button>
          <label className="relative flex cursor-pointer items-center justify-center px-2 text-xs font-bold">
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

      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[2.5] opacity-60" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Cari catatan transaksi..."
            className="pixel-input kd-surface-alt w-full py-2 pl-9 pr-8 text-xs font-bold placeholder:font-normal placeholder:opacity-55 focus:outline-none sm:text-sm"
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

        <button
          type="button"
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
          className={`pixel-btn-sm relative inline-flex shrink-0 items-center gap-1.5 px-3 py-2 text-xs font-bold ${
            filtersOpen || activeDropdownCount > 0 ? 'kd-accent-btn' : 'kd-surface-alt'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Filter</span>
          {activeDropdownCount > 0 && (
            <span
              className="pixel-badge ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center bg-rose-500 px-1 font-pixel text-[8px] text-white"
              aria-label={`${activeDropdownCount} filter aktif`}
            >
              {activeDropdownCount}
            </span>
          )}
        </button>
      </div>

      {filtersOpen && (
        <div className="grid grid-cols-1 gap-2 border-t border-[var(--kd-border)]/30 pt-2.5 sm:grid-cols-3">
          <select
            value={filters.type}
            onChange={(e) => onChange({ type: e.target.value })}
            aria-label="Filter tipe transaksi"
            className="pixel-input kd-surface-alt px-3 py-2 text-xs font-bold focus:outline-none sm:text-sm"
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
            className="pixel-input kd-surface-alt px-3 py-2 text-xs font-bold focus:outline-none sm:text-sm"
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
              className="pixel-input kd-surface-alt w-full px-3 py-2 text-xs font-bold focus:outline-none sm:text-sm"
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
        </div>
      )}
    </div>
  );
}

export default memo(FilterBar);
