import React, { useMemo, useState } from 'react';
import { AlertTriangle, Flame, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { formatRupiah } from '../lib/format';

function getBudgetStatus(spent, limit) {
  const ratio = limit > 0 ? spent / limit : 0;
  const percent = Math.round(ratio * 100);
  const barWidth = Math.min(100, Math.max(0, ratio * 100));
  const excess = Math.max(0, spent - limit);

  if (ratio >= 1) {
    return {
      level: 'over',
      percent,
      barWidth,
      excess,
      barClass: 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.65)]',
      cardClass: 'border-rose-500/40 bg-rose-500/[0.04]',
      percentClass: 'text-rose-400',
    };
  }

  if (ratio >= 0.8) {
    return {
      level: 'warning',
      percent,
      barWidth,
      excess: 0,
      barClass: 'bg-amber-400',
      cardClass: 'border-amber-500/35 bg-amber-500/[0.03]',
      percentClass: 'text-amber-300',
    };
  }

  return {
    level: 'normal',
    percent,
    barWidth,
    excess: 0,
    barClass: 'bg-[#D4AF37]',
    cardClass: 'border-zinc-800/90 bg-[#0F0F11]/70',
    percentClass: 'text-[#D4AF37]',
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
      className="rounded-2xl border border-zinc-800 bg-[#18181B] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D4AF37]/25 bg-[#D4AF37]/10 text-[#D4AF37]">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">Budget Bulanan</h2>
            <p className="text-xs text-zinc-500">Pantau batas pengeluaran per kategori bulan terpilih</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddBudget}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-zinc-950"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Atur Budget</span>
        </button>
      </div>

      {loading && budgets.length === 0 ? (
        <div className="py-8 text-center text-xs text-zinc-500">Memuat budget bulanan...</div>
      ) : budgets.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-[#0F0F11]/60 px-4 py-6 text-center">
          <p className="text-xs text-zinc-400">
            Belum ada limit budget kategori yang diatur.
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Klik <span className="font-medium text-[#D4AF37]">+ Atur Budget</span> untuk menyalakan alarm boncos per kategori.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {budgets.map((budget) => {
            const spent = spentMap.get(budget.category) ?? 0;
            const status = getBudgetStatus(spent, budget.monthly_limit);
            const isConfirming = confirmCategory === budget.category;

            return (
              <div
                key={budget.category}
                className={`rounded-xl border p-3.5 transition ${status.cardClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-zinc-100">
                        {budget.category}
                      </h3>

                      {status.level === 'warning' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <AlertTriangle className="h-3 w-3" />
                          Hampir Boncos
                        </span>
                      )}

                      {status.level === 'over' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                          <Flame className="h-3 w-3" />
                          BONCOS!
                          {status.excess > 0 ? ` (+${formatRupiah(status.excess)})` : ''}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs tabular-nums text-zinc-400">
                      <span className="font-semibold text-zinc-200">{formatRupiah(spent)}</span>
                      <span className="text-zinc-500"> / {formatRupiah(budget.monthly_limit)}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <span className={`mr-1 text-xs font-bold tabular-nums ${status.percentClass}`}>
                      {status.percent}%
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingCategory === budget.category}
                          onClick={() => handleConfirmDelete(budget.category)}
                          className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                        >
                          {deletingCategory === budget.category ? '...' : 'Hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCategory(null)}
                          className="rounded-lg border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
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
                          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-[#D4AF37]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCategory(budget.category)}
                          aria-label={`Hapus budget ${budget.category}`}
                          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-zinc-800/90">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${status.barClass}`}
                    style={{ width: `${status.barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
