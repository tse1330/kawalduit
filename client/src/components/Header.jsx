import React from 'react';
import { ChevronLeft, ChevronRight, Download, Lock, Wallet } from 'lucide-react';
import { formatMonthLabel, shiftMonth } from '../lib/format';

export default function Header({ month, onMonthChange, onExportCsv, exporting, onLock }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#0F0F11]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37]">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-zinc-100 sm:text-lg">
              Kawal<span className="text-[#D4AF37]">Duit</span>
            </h1>
            <p className="hidden text-xs text-zinc-400 sm:block">Personal Cashflow Tracker</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-zinc-800 bg-[#18181B] p-1">
            <button
              type="button"
              onClick={() => onMonthChange(shiftMonth(month, -1))}
              aria-label="Bulan sebelumnya"
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <label className="relative flex cursor-pointer items-center px-2.5 text-xs font-medium text-zinc-200 sm:text-sm">
              <span>{formatMonthLabel(month)}</span>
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
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#18181B] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#D4AF37]/50 hover:text-[#D4AF37] disabled:opacity-50 sm:text-sm"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">CSV</span>
          </button>

          <button
            type="button"
            onClick={onLock}
            title="Kunci"
            aria-label="Kunci"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#18181B] px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-[#D4AF37]/50 hover:text-[#D4AF37] sm:px-3 sm:text-sm"
          >
            <Lock className="h-4 w-4" />
            <span className="hidden sm:inline">Kunci</span>
          </button>
        </div>
      </div>
    </header>
  );
}
