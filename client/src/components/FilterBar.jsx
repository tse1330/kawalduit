import React from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../lib/constants';

export default function FilterBar({ filters, wallets, onChange, onReset }) {
  const hasActiveFilter = Boolean(filters.type || filters.category || filters.wallet_id || filters.search);

  return (
    <div className="pixel-card bg-[#FFFDF8] p-3.5 font-mono dark:bg-[#141824] sm:p-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[2.5] text-slate-500 dark:text-zinc-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Cari catatan transaksi..."
            className="pixel-input w-full bg-slate-50 py-2 pl-9 pr-8 text-sm font-bold text-[#111827] placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ search: '' })}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#111827] dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4 stroke-[2.5]" />
            </button>
          )}
        </div>

        <select
          value={filters.type}
          onChange={(e) => onChange({ type: e.target.value })}
          aria-label="Filter tipe transaksi"
          className="pixel-input bg-slate-50 px-3 py-2 text-sm font-bold text-[#111827] focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100"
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
          className="pixel-input bg-slate-50 px-3 py-2 text-sm font-bold text-[#111827] focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100"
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
            className="pixel-input w-full bg-slate-50 px-3 py-2 text-sm font-bold text-[#111827] focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100"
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
              className="pixel-btn-sm shrink-0 bg-amber-300 px-2.5 text-[#111827] dark:bg-[#FACC15]"
            >
              <RotateCcw className="h-4 w-4 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
