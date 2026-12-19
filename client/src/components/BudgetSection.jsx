import React, { useMemo, useState } from 'react';
import { AlertTriangle, Flame, HeartPulse, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatRupiah } from '../lib/format';
import { getThemeMeta } from '../lib/themes';
import { PixelHeartSvg } from './PixelArt';

const HP_SEGMENTS = 12;

function getBudgetStatus(spent, limit, progressPalette) {
  const ratio = limit > 0 ? spent / limit : 0;
  const percent = Math.round(ratio * 100);
  const filledSegments =
    spent <= 0 ? 0 : Math.min(HP_SEGMENTS, Math.max(1, Math.round(Math.min(1, ratio) * HP_SEGMENTS)));
  const excess = Math.max(0, spent - limit);
  const level = ratio >= 1 ? 'over' : ratio >= 0.8 ? 'warning' : 'normal';
  const levelPalette = progressPalette[level];

  return {
    level,
    percent,
    filledSegments,
    excess: level === 'over' ? excess : 0,
    color: levelPalette.fill,
    textColor: levelPalette.text,
  };
}

export default function BudgetSection({
  budgets,
  expenseByCategory = [],
  loading,
  theme = 'black-gothic',
  onAddBudget,
  onEditBudget,
  onDeleteBudget,
}) {
  const [confirmCategory, setConfirmCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);

  const isGore = theme === 'gore-brutal';
  const progressPalette = getThemeMeta(theme).chartPalette.progress;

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
    <section aria-label="Budget Bulanan" className="pixel-card kd-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="pixel-badge kd-gothic-icon-frame kd-surface-alt flex h-10 w-10 items-center justify-center">
            {isGore ? (
              <HeartPulse className="h-5 w-5 stroke-[2.5] text-red-500" />
            ) : (
              <PixelHeartSvg className="h-6 w-6" />
            )}
          </div>
          <div>
            <h2 className="kd-heading-accent font-pixel text-xs uppercase">
              Budget Bulanan (HP Bar)
            </h2>
            <p className="mt-1 font-mono text-xs opacity-70">
              Monitor batas pengeluaran per kategori
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddBudget}
          className="pixel-btn-sm kd-accent-btn inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Atur Budget</span>
        </button>
      </div>

      {loading && budgets.length === 0 ? (
        <div className="py-8 text-center font-mono text-xs opacity-70">
          Memuat budget bulanan...
        </div>
      ) : budgets.length === 0 ? (
        <div className="kd-surface-alt mt-4 border-2 border-dashed border-current/25 px-4 py-6 text-center font-mono">
          <p className="text-xs font-bold">Belum ada limit budget kategori yang diatur.</p>
          <p className="mt-1 text-[11px] opacity-75">
            Klik <span className="kd-heading-accent font-bold">+ Atur Budget</span> untuk menyalakan alarm boncos per kategori.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {budgets.map((budget) => {
            const spent = spentMap.get(budget.category) ?? 0;
            const status = getBudgetStatus(spent, budget.monthly_limit, progressPalette);
            const isConfirming = confirmCategory === budget.category;

            return (
              <div key={budget.category} className="pixel-card-sm kd-surface-alt p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-mono text-sm font-bold">{budget.category}</h3>

                      {status.level === 'warning' && (
                        <span
                          className="inline-flex items-center gap-1 border px-1.5 py-0.5 font-pixel text-[8px]"
                          style={{
                            backgroundColor: status.color,
                            borderColor: status.color,
                            color: status.textColor,
                          }}
                        >
                          <AlertTriangle className="h-3 w-3" />
                          WARN
                        </span>
                      )}

                      {status.level === 'over' && (
                        <span
                          className="inline-flex items-center gap-1 border px-1.5 py-0.5 font-pixel text-[8px]"
                          style={{
                            backgroundColor: status.color,
                            borderColor: status.color,
                            color: status.textColor,
                          }}
                        >
                          <Flame className="h-3 w-3" />
                          BONCOS!
                          {status.excess > 0 ? ` +${formatRupiah(status.excess)}` : ''}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 font-mono text-xs tabular-nums opacity-80">
                      <span className="font-bold opacity-100">{formatRupiah(spent)}</span> /{' '}
                      {formatRupiah(budget.monthly_limit)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className="border border-current/40 px-1.5 py-0.5 font-pixel text-[9px] tabular-nums"
                      style={{
                        backgroundColor: status.color,
                        color: status.textColor,
                      }}
                    >
                      {status.percent}%
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingCategory === budget.category}
                          onClick={() => handleConfirmDelete(budget.category)}
                          className="border border-black/40 bg-rose-600 px-2 py-1 font-mono text-[11px] font-bold text-white disabled:opacity-50"
                        >
                          {deletingCategory === budget.category ? '...' : 'Hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCategory(null)}
                          className="kd-surface border border-current/30 px-2 py-1 font-mono text-[11px] font-bold"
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
                          className="p-1 opacity-70 transition hover:opacity-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCategory(budget.category)}
                          aria-label={`Hapus budget ${budget.category}`}
                          className="p-1 opacity-70 transition hover:text-rose-500 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Segmented HP / Mana Bar */}
                <div
                  className="mt-3 grid grid-cols-12 gap-1 border-2 border-[color:var(--kd-border)] p-1"
                  aria-label={`Progress budget ${budget.category}: ${status.percent}%`}
                  style={{ backgroundColor: progressPalette.track }}
                >
                  {Array.from({ length: HP_SEGMENTS }).map((_, idx) => {
                    const isFilled = idx < status.filledSegments;
                    return (
                      <div
                        key={idx}
                        className="h-3 transition-colors"
                        style={{
                          backgroundColor: isFilled ? status.color : progressPalette.track,
                        }}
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
