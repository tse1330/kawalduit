import React from 'react';
import { ChevronLeft, ChevronRight, Download, Lock, Moon, Sun, Wallet } from 'lucide-react';
import { formatMonthLabel, shiftMonth } from '../lib/format';

export default function Header({
  month,
  onMonthChange,
  onExportCsv,
  exporting,
  onLock,
  theme,
  onToggleTheme,
  idleSecondsLeft,
}) {
  const isDark = theme === 'dark';
  const showAutoLockWarning = typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;

  return (
    <header className="sticky top-0 z-30 border-b-[3px] border-[#111827] bg-[#F3EFE6]/90 backdrop-blur-md dark:border-[#FACC15] dark:bg-[#0B0D14]/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="pixel-badge flex h-10 w-10 items-center justify-center bg-gradient-to-br from-amber-300 to-orange-400 text-[#111827]">
            <Wallet className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="font-pixel text-xs tracking-tight text-[#111827] dark:text-[#FACC15] sm:text-sm">
              KAWAL<span className="text-orange-600 dark:text-amber-200">DUIT</span>
            </h1>
            <p className="hidden font-mono text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 sm:block">
              8-Bit Cashflow RPG
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="pixel-card-sm flex items-center bg-white p-0.5 dark:bg-[#18181B]">
            <button
              type="button"
              onClick={() => onMonthChange(shiftMonth(month, -1))}
              aria-label="Bulan sebelumnya"
              className="p-1.5 text-[#111827] transition hover:bg-amber-200 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
            </button>
            <label className="relative flex cursor-pointer items-center px-2 font-mono text-xs font-bold text-[#111827] dark:text-zinc-100 sm:px-2.5 sm:text-sm">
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
              className="p-1.5 text-[#111827] transition hover:bg-amber-200 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ChevronRight className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Ganti ke Tema Putih (Light Mode)' : 'Ganti ke Tema Gelap (Dark Mode)'}
            aria-label={isDark ? 'Aktifkan Tema Putih' : 'Aktifkan Tema Gelap'}
            className="pixel-btn-sm inline-flex items-center gap-1.5 bg-white px-2.5 py-2 font-mono text-xs font-bold text-[#111827] dark:bg-[#18181B] dark:text-[#FACC15]"
          >
            {isDark ? <Sun className="h-4 w-4 stroke-[2.5]" /> : <Moon className="h-4 w-4 stroke-[2.5]" />}
            <span className="hidden md:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={exporting}
            className="pixel-btn-sm inline-flex items-center gap-1.5 bg-emerald-300 px-2.5 py-2 font-mono text-xs font-bold text-[#111827] disabled:opacity-50 dark:bg-emerald-400 sm:px-3"
          >
            <Download className="h-4 w-4 stroke-[2.5]" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={onLock}
            title={
              showAutoLockWarning
                ? `Layar terkunci otomatis dalam ${idleSecondsLeft} detik`
                : 'Kunci'
            }
            aria-label={showAutoLockWarning ? `Kunci (${idleSecondsLeft}s)` : 'Kunci'}
            className={`pixel-btn-sm inline-flex items-center gap-1.5 px-2.5 py-2 font-mono text-xs font-bold text-[#111827] sm:px-3 ${
              showAutoLockWarning
                ? 'animate-pulse bg-rose-400 dark:bg-rose-500'
                : 'bg-rose-300 dark:bg-rose-400'
            }`}
          >
            <Lock className="h-4 w-4 stroke-[2.5]" />
            <span className="hidden sm:inline">
              {showAutoLockWarning ? `Kunci (${idleSecondsLeft}s)` : 'Kunci'}
            </span>
            {showAutoLockWarning && (
              <span className="font-pixel text-[9px] sm:hidden">{idleSecondsLeft}s</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
