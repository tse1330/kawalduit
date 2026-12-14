import React, { useMemo } from 'react';
import { ArrowLeftRight, Coins, Eye, EyeOff, Plus, SlidersHorizontal } from 'lucide-react';
import { formatCompactRupiah, formatRupiah } from '../lib/format';
import {
  PixelCoinSvg,
  PixelCrystalSvg,
  PixelFlameSvg,
  PixelGemUpSvg,
  PixelHeartSvg,
} from './PixelArt';

const MASKED_BALANCE = 'Rp •••••••';
const MINI_HP_SEGMENTS = 10;

function getMiniBarColor(ratio) {
  if (ratio >= 1) return 'bg-rose-500';
  if (ratio >= 0.8) return 'bg-amber-400';
  return 'bg-emerald-400';
}

export default function SummaryCards({
  summary,
  loading,
  hideBalance,
  onToggleHideBalance,
  walletsCount = 0,
  budgets = [],
  onQuickAddTx,
  onQuickTransfer,
  onOpenBudgetModal,
}) {
  const totalBalance = summary?.totalBalance ?? 0;
  const income = summary?.income ?? 0;
  const expense = summary?.expense ?? 0;
  const netCashflow = summary?.netCashflow ?? 0;

  const budgetStats = useMemo(() => {
    const expenseMap = new Map();
    for (const item of summary?.expenseByCategory ?? []) {
      expenseMap.set(item.category, item.total ?? 0);
    }

    const enriched = budgets.map((b) => {
      const spent = expenseMap.get(b.category) ?? 0;
      const ratio = b.monthly_limit > 0 ? spent / b.monthly_limit : 0;
      const percent = Math.round(ratio * 100);
      return {
        ...b,
        spent,
        ratio,
        percent,
      };
    });

    enriched.sort((a, b) => b.ratio - a.ratio);

    const totalLimit = enriched.reduce((sum, b) => sum + b.monthly_limit, 0);
    const totalSpent = enriched.reduce((sum, b) => sum + b.spent, 0);
    const overallRatio = totalLimit > 0 ? totalSpent / totalLimit : 0;
    const overallPercent = Math.round(overallRatio * 100);

    return {
      topBudgets: enriched.slice(0, 2),
      totalLimit,
      totalSpent,
      overallRatio,
      overallPercent,
    };
  }, [budgets, summary]);

  const overallFilled =
    budgetStats.totalSpent <= 0
      ? 0
      : Math.min(
          MINI_HP_SEGMENTS,
          Math.max(1, Math.round(Math.min(1, budgetStats.overallRatio) * MINI_HP_SEGMENTS))
        );

  const metricCards = [
    {
      label: 'Pemasukan',
      badge: 'HP +',
      value: formatRupiah(income),
      Art: PixelGemUpSvg,
      cardClass:
        'bg-gradient-to-br from-emerald-300 via-emerald-400 to-lime-400 text-[#111827] dark:from-emerald-400 dark:via-emerald-500 dark:to-lime-500',
      subClass: 'text-[#111827]/85',
      sub: 'Bulan terpilih',
    },
    {
      label: 'Pengeluaran',
      badge: 'DMG -',
      value: formatRupiah(expense),
      Art: PixelFlameSvg,
      cardClass:
        'bg-gradient-to-br from-rose-300 via-rose-400 to-orange-400 text-[#111827] dark:from-rose-400 dark:via-red-400 dark:to-orange-400',
      subClass: 'text-[#111827]/85',
      sub: 'Bulan terpilih',
    },
    {
      label: 'Net Cashflow',
      badge: 'NET',
      value: `${netCashflow > 0 ? '+' : ''}${formatRupiah(netCashflow)}`,
      Art: PixelCrystalSvg,
      cardClass:
        'bg-gradient-to-br from-violet-300 via-purple-400 to-indigo-400 text-[#111827] dark:from-violet-500 dark:via-purple-600 dark:to-indigo-600 dark:text-white',
      subClass: 'text-[#111827]/85 dark:text-white/85',
      sub: 'Masuk - keluar (non-transfer)',
    },
  ];

  return (
    <section aria-label="Ringkasan Keuangan" className="space-y-4 sm:space-y-5">
      {/* Top Desktop Grid (12 cols): Left 7 Hero Balance + Right 5 Budget HP & Quick Actions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        {/* Hero Card Total Saldo */}
        <div className="pixel-card relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 p-5 text-[#111827] dark:from-amber-400 dark:via-orange-400 dark:to-amber-500 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 border-2 border-[#111827] bg-white px-2.5 py-1 shadow-[2px_2px_0px_#111827]">
              <Coins className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="font-pixel text-[9px] uppercase tracking-wider sm:text-[10px]">
                Total Saldo
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleHideBalance}
              aria-label={hideBalance ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
              title={hideBalance ? 'Tampilkan Saldo' : 'Sembunyikan Saldo'}
              className="inline-flex items-center gap-1.5 border-[3px] border-[#111827] bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#111827] shadow-[3px_3px_0px_#111827] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              {hideBalance ? <Eye className="h-4 w-4 stroke-[2.5]" /> : <EyeOff className="h-4 w-4 stroke-[2.5]" />}
              <span>{hideBalance ? 'Tampilkan' : 'Sensor'}</span>
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="break-words font-pixel text-xl leading-snug tabular-nums sm:text-3xl xl:text-[32px]">
                {loading && !summary ? '---' : hideBalance ? MASKED_BALANCE : formatRupiah(totalBalance)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-xs font-bold text-[#111827]/85">
                <span className="border-2 border-[#111827] bg-amber-100/90 px-2 py-0.5 text-[11px]">
                  {walletsCount} DOMPET AKTIF
                </span>
                <span>• {hideBalance ? 'Sensor Aktif' : 'Real-time D1'}</span>
              </div>
            </div>

            <div className="hidden shrink-0 items-center justify-center border-[3px] border-[#111827] bg-amber-100/80 p-2.5 shadow-[4px_4px_0px_#111827] sm:flex">
              <PixelCoinSvg className="h-20 w-20 lg:h-24 lg:w-24" />
            </div>
          </div>
        </div>

        {/* Right Panel: Budget Bulanan HP Status + Quick Action Buttons */}
        <div className="pixel-card flex flex-col justify-between gap-4 bg-[#FFFDF8] p-5 dark:bg-[#141824] lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PixelHeartSvg className="h-5 w-5 shrink-0" />
                <h2 className="font-pixel text-[10px] uppercase text-[#111827] dark:text-[#FACC15] sm:text-xs">
                  Status Budget HP
                </h2>
              </div>

              <button
                type="button"
                onClick={onOpenBudgetModal}
                className="inline-flex items-center gap-1 border-2 border-[#111827] bg-slate-100 px-2 py-1 font-mono text-[11px] font-bold text-[#111827] transition hover:bg-amber-200 dark:border-[#FACC15] dark:bg-[#1C2233] dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Atur</span>
              </button>
            </div>

            {budgets.length === 0 ? (
              <div className="border-2 border-dashed border-[#111827]/35 bg-[#F3EFE6]/70 p-3 font-mono text-xs dark:border-zinc-700 dark:bg-[#0B0D14]">
                <p className="font-bold text-[#111827] dark:text-zinc-200">
                  Belum ada HP Budget aktif.
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-zinc-400">
                  Klik <span className="font-bold">Atur</span> untuk pasang batas pengeluaran bulanan.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="border-2 border-[#111827] bg-[#F3EFE6]/80 p-2.5 dark:border-[#FACC15]/70 dark:bg-[#0B0D14]">
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                    <span className="text-[#111827] dark:text-zinc-200">
                      TOTAL HP ({budgets.length} KAT)
                    </span>
                    <span className="tabular-nums text-[#111827] dark:text-[#FACC15]">
                      {formatCompactRupiah(budgetStats.totalSpent)} / {formatCompactRupiah(budgetStats.totalLimit)} ({budgetStats.overallPercent}%)
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-10 gap-1 border-2 border-[#111827] bg-slate-200 p-0.5 dark:border-[#FACC15] dark:bg-[#141824]">
                    {Array.from({ length: MINI_HP_SEGMENTS }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-2.5 border border-[#111827]/30 ${
                          idx < overallFilled
                            ? getMiniBarColor(budgetStats.overallRatio)
                            : 'bg-white/70 dark:bg-zinc-900'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {budgetStats.topBudgets.map((b) => (
                    <div
                      key={b.category}
                      className="border-2 border-[#111827]/60 bg-white px-2.5 py-1.5 font-mono text-[11px] dark:border-zinc-700 dark:bg-[#0B0D14]"
                    >
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className="truncate text-[#111827] dark:text-zinc-200">{b.category}</span>
                        <span
                          className={`shrink-0 ${
                            b.ratio >= 1
                              ? 'text-rose-600 dark:text-rose-400'
                              : b.ratio >= 0.8
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {b.percent}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onQuickAddTx}
              className="pixel-btn inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 px-3 py-2.5 font-pixel text-[9px] uppercase text-[#111827] sm:text-[10px]"
            >
              <Plus className="h-4 w-4 shrink-0 stroke-[3]" />
              <span>Catat</span>
            </button>

            <button
              type="button"
              onClick={onQuickTransfer}
              className="pixel-btn inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-cyan-300 to-sky-400 px-3 py-2.5 font-pixel text-[9px] uppercase text-[#111827] sm:text-[10px]"
            >
              <ArrowLeftRight className="h-4 w-4 shrink-0 stroke-[2.5]" />
              <span>Transfer</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 Metric Gradient Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {metricCards.map((card) => {
          const Art = card.Art;
          return (
            <div key={card.label} className={`pixel-card flex items-center justify-between gap-3 p-5 ${card.cardClass}`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-pixel text-[10px] uppercase leading-tight">{card.label}</span>
                  <span className="border-2 border-[#111827] bg-white/95 px-1.5 py-0.5 font-pixel text-[8px] text-[#111827]">
                    {card.badge}
                  </span>
                </div>

                <div className="mt-3 truncate font-pixel text-base leading-relaxed tabular-nums sm:text-lg lg:text-xl">
                  {loading && !summary ? '---' : card.value}
                </div>
                <p className={`mt-1.5 font-mono text-xs font-bold ${card.subClass}`}>{card.sub}</p>
              </div>

              <div className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#111827] bg-white/85 p-1.5 shadow-[3px_3px_0px_#111827]">
                <Art className="h-10 w-10" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
