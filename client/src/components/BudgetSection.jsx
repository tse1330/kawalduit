import React, { useMemo, useState } from 'react';
import { AlertTriangle, Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatRupiah } from '../lib/format';
import { PixelHeartSvg } from './PixelArt';

const HP_SEGMENTS = 12;

function getBudgetStatus(spent, limit) {
  const ratio = limit > 0 ? spent / limit : 0;
  const percent = Math.round(ratio * 100);
  const filledSegments =
    spent <= 0 ? 0 : Math.min(HP_SEGMENTS, Math.max(1, Math.round(Math.min(1, ratio) * HP_SEGMENTS)));
  const excess = Math.max(0, spent - limit);

  if (ratio >= 1) {
    return {
      level: 'over',
      percent,
      filledSegments,
      excess,
      segClass: 'bg-rose-500',
      cardClass: 'bg-rose-100/80 dark:bg-rose-950/35',
      percentBadge: 'bg-rose-400 text-[#111827]',
    };
  }

  if (ratio >= 0.8) {
    return {
      level: 'warning',
      percent,
      filledSegments,
      excess: 0,
      segClass: 'bg-amber-400',
      cardClass: 'bg-amber-100/80 dark:bg-amber-950/30',
      percentBadge: 'bg-amber-300 text-[#111827]',
    };
  }

  return {
    level: 'normal',
    percent,
    filledSegments,
    excess: 0,
    segClass: 'bg-emerald-400',
    cardClass: 'bg-slate-50 dark:bg-[#0F0F11]',
    percentBadge: 'bg-emerald-300 text-[#111827]',
  };
}

export default function BudgetSection({
  budgets,
  expenseByCategory = [],
  loading,
  onAddBudget,
  onEditBudget,
  onDeleteBudget,
}) {
  const [confirmCategory, setConfirmCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);

  const spentMap = useMemo(() => {
    const map = new Map();
    for (const item of expenseByCategory) {
      map.set(item.category, item.total ?? 0);
    }
    return map;
  }, [expenseByCategory]);

  async function handleConfirmDelete(category) {
    setDeletingCategory(category);
    try {
      await onDeleteBudget(category);
      setConfirmCategory(null);
    } finally {
      setDeletingCategory(null);
    }
  }

  return (
    <section
      aria-label="Budget Bulanan"
      className="pixel-card bg-[#FFFDF8] p-4 dark:bg-[#141824] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="pixel-badge flex h-10 w-10 items-center justify-center bg-gradient-to-br from-rose-200 to-amber-200 text-[#111827]">
            <PixelHeartSvg className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
              Budget Bulanan (HP Bar)
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-600 dark:text-zinc-400">
              Monitor batas pengeluaran per kategori
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddBudget}
          className="pixel-btn-sm inline-flex items-center gap-1.5 bg-amber-300 px-3 py-1.5 font-mono text-xs font-bold text-[#111827] dark:bg-[#FACC15]"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Atur Budget</span>
        </button>
      </div>

      {loading && budgets.length === 0 ? (
        <div className="py-8 text-center font-mono text-xs text-slate-500 dark:text-zinc-400">
          Memuat budget bulanan...
        </div>
      ) : budgets.length === 0 ? (
        <div className="mt-4 border-2 border-dashed border-[#111827]/40 bg-slate-50 px-4 py-6 text-center font-mono dark:border-zinc-700 dark:bg-[#0F0F11]">
          <p className="text-xs font-bold text-slate-700 dark:text-zinc-300">
            Belum ada limit budget kategori yang diatur.
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            Klik <span className="font-bold text-amber-600 dark:text-[#FACC15]">+ Atur Budget</span> untuk menyalakan bar HP budget per kategori.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {budgets.map((budget) => {
            const spent = spentMap.get(budget.category) ?? 0;
            const status = getBudgetStatus(spent, budget.monthly_limit);
            const isConfirming = confirmCategory === budget.category;

            return (
              <div
                key={budget.category}
                className={`pixel-card-sm p-3.5 ${status.cardClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-mono text-sm font-bold text-[#111827] dark:text-zinc-100">
                        {budget.category}
                      </h3>

                      {status.level === 'warning' && (
                        <span className="inline-flex items-center gap-1 border-2 border-[#111827] bg-amber-300 px-1.5 py-0.5 font-pixel text-[8px] text-[#111827]">
                          <AlertTriangle className="h-3 w-3" />
                          WARN
                        </span>
                      )}

                      {status.level === 'over' && (
                        <span className="inline-flex items-center gap-1 border-2 border-[#111827] bg-rose-400 px-1.5 py-0.5 font-pixel text-[8px] text-[#111827]">
                          <Flame className="h-3 w-3" />
                          BONCOS!
                          {status.excess > 0 ? ` +${formatRupiah(status.excess)}` : ''}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 font-mono text-xs tabular-nums text-slate-600 dark:text-zinc-400">
                      <span className="font-bold text-[#111827] dark:text-zinc-100">
                        {formatRupiah(spent)}
                      </span>{' '}
                      / {formatRupiah(budget.monthly_limit)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`border-2 border-[#111827] px-1.5 py-0.5 font-pixel text-[9px] tabular-nums ${status.percentBadge}`}
                    >
                      {status.percent}%
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingCategory === budget.category}
                          onClick={() => handleConfirmDelete(budget.category)}
                          className="border-2 border-[#111827] bg-rose-500 px-2 py-1 font-mono text-[11px] font-bold text-white disabled:opacity-50"
                        >
                          {deletingCategory === budget.category ? '...' : 'Hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCategory(null)}
                          className="border-2 border-[#111827] bg-white px-2 py-1 font-mono text-[11px] font-bold text-[#111827]"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditBudget(budget)}
                          aria-label={`Edit budget ${budget.category}`}
                          className="border-2 border-transparent p-1 text-slate-600 transition hover:border-[#111827] hover:bg-amber-200 hover:text-[#111827] dark:text-zinc-400 dark:hover:border-[#FACC15] dark:hover:bg-zinc-800 dark:hover:text-[#FACC15]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCategory(budget.category)}
                          aria-label={`Hapus budget ${budget.category}`}
                          className="border-2 border-transparent p-1 text-slate-600 transition hover:border-[#111827] hover:bg-rose-200 hover:text-rose-700 dark:text-zinc-400 dark:hover:border-rose-400 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* 8-Bit Segmented HP / Mana Bar */}
                <div
                  className="mt-3 grid grid-cols-12 gap-1 border-[3px] border-[#111827] bg-slate-200 p-1 dark:border-[#FACC15] dark:bg-[#18181B]"
                  aria-label={`Progress budget ${budget.category}: ${status.percent}%`}
                >
                  {Array.from({ length: HP_SEGMENTS }).map((_, idx) => {
                    const isFilled = idx < status.filledSegments;
                    return (
                      <div
                        key={idx}
                        className={`h-3 border border-[#111827]/40 transition-colors dark:border-zinc-700 ${
                          isFilled ? status.segClass : 'bg-white/70 dark:bg-zinc-900'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
