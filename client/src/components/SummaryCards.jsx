import React, { memo, useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Plus,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  MASKED_BALANCE,
  formatCompactRupiah,
  formatRupiah,
  formatShortMonthLabel,
  getElapsedDaysInMonth,
  shiftMonth,
} from '../lib/format';
import { getThemeMeta, isRetroTheme } from '../lib/themes';
import {
  GothicPixelFlameSvg,
  GothicPixelSkullSvg,
  GothicTrendArrowSvg,
  PixelCoinSvg,
  PixelHeartSvg,
} from './PixelArt';

const MINI_HP_SEGMENTS = 10;

function getBudgetLevel(ratio) {
  if (ratio >= 1) return 'over';
  if (ratio >= 0.8) return 'warning';
  return 'normal';
}

function calcMonthDelta(current, previous) {
  const curr = Math.round(Number(current) || 0);
  const prev = Math.round(Number(previous) || 0);
  if (!Number.isSafeInteger(curr) || !Number.isSafeInteger(prev) || prev <= 0) {
    return null;
  }
  const diffPct = Math.round(((curr - prev) * 100) / prev);
  if (!Number.isSafeInteger(diffPct)) return null;
  return diffPct;
}

function SummaryCards({
  summary,
  prevSummary,
  month,
  loading,
  hideBalance,
  onToggleHideBalance,
  walletsCount = 0,
  budgets = [],
  theme = 'aura',
  onQuickAddTx,
  onQuickTransfer,
  onOpenBudgetModal,
  onPrefetchTx,
  onPrefetchTransfer,
  onPrefetchBudget,
}) {
  const totalBalance = Math.round(Number(summary?.totalBalance) || 0);
  const income = Math.round(Number(summary?.income) || 0);
  const expense = Math.round(Number(summary?.expense) || 0);
  const netCashflow = Math.round(Number(summary?.netCashflow) || 0);
  const isDeficit = netCashflow < 0;

  const prevMonthLabel = formatShortMonthLabel(shiftMonth(month, -1));
  const incomeDeltaPct = calcMonthDelta(income, prevSummary?.income);
  const expenseDeltaPct = calcMonthDelta(expense, prevSummary?.expense);
  const elapsedDays = getElapsedDaysInMonth(month);
  const avgDailyExpense = expense > 0 ? Math.round(expense / elapsedDays) : 0;

  const isRetro = isRetroTheme(theme);
  const progressPalette = getThemeMeta(theme).chartPalette.progress;

  const budgetStats = useMemo(() => {
    const expenseMap = new Map();
    for (const item of summary?.budgetExpenseByCategory ?? []) {
      expenseMap.set(item.category, Math.round(Number(item.total) || 0));
    }

    const enriched = budgets.map((b) => {
      const limit = Math.round(Number(b.monthly_limit) || 0);
      const spent = expenseMap.get(b.category) ?? 0;
      const ratio = limit > 0 ? spent / limit : 0;
      return { ...b, spent, ratio, percent: Math.round(ratio * 100) };
    });

    enriched.sort((a, b) => b.ratio - a.ratio);

    const totalLimit = enriched.reduce((sum, b) => sum + (Math.round(Number(b.monthly_limit) || 0)), 0);
    const totalSpent = enriched.reduce((sum, b) => sum + b.spent, 0);
    const overallRatio = totalLimit > 0 ? totalSpent / totalLimit : 0;

    return {
      topBudgets: enriched.slice(0, 2),
      totalLimit,
      totalSpent,
      overallRatio,
      overallPercent: Math.round(overallRatio * 100),
    };
  }, [budgets, summary]);

  const formatMoney = (val) => (loading && !summary ? '---' : hideBalance ? MASKED_BALANCE : formatRupiah(val));

  if (!isRetro) {
    const renderDeltaBadge = (deltaPct, invertSemantic = false) => {
      if (deltaPct === null || !prevMonthLabel) {
        return (
          <span className="inline-flex items-center rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-slate-400">
            vs {prevMonthLabel || 'bln lalu'}: —
          </span>
        );
      }
      const isUp = deltaPct >= 0;
      const isGood = invertSemantic ? !isUp : isUp;
      return (
        <span
          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
            isGood
              ? 'bg-emerald-500/15 text-emerald-300'
              : 'bg-rose-500/15 text-rose-300'
          }`}
        >
          {isUp ? '↑' : '↓'} {Math.abs(deltaPct)}% vs {prevMonthLabel}
        </span>
      );
    };

    return (
      <section aria-label="Ringkasan Keuangan" className="space-y-6">
        {/* Hero Balance floating directly over the Ambient Aura */}
        <div className="relative flex flex-col items-center px-2 pt-3 text-center sm:pt-5">
          <button
            type="button"
            onClick={onToggleHideBalance}
            aria-label={hideBalance ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
            title={hideBalance ? 'Tampilkan Saldo' : 'Sensor Saldo'}
            className="absolute right-0 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-slate-200 transition hover:bg-white/[0.12] sm:top-4"
          >
            {hideBalance ? (
              <EyeOff className="h-4 w-4 stroke-[2]" />
            ) : (
              <Eye className="h-4 w-4 stroke-[2]" />
            )}
          </button>

          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Total Saldo
          </span>
          <p className="mt-2 break-words text-[2.25rem] font-extrabold leading-tight tracking-tight text-slate-50 tabular-nums sm:text-[2.75rem]">
            {formatMoney(totalBalance)}
          </p>
          <p className="mt-1.5 text-xs font-medium text-slate-400">
            {walletsCount} dompet aktif
            {hideBalance ? ' • Sensor aktif' : ''}
          </p>

          <div className="mt-5 flex w-full max-w-xs items-center justify-center gap-3 sm:max-w-sm">
            <button
              type="button"
              onPointerDown={onPrefetchTx}
              onTouchStart={onPrefetchTx}
              onClick={onQuickAddTx}
              className="pixel-btn kd-accent-btn inline-flex flex-1 items-center justify-center gap-1.5 px-5 py-3 text-sm font-bold"
            >
              <Plus className="h-4 w-4 stroke-[2.8]" />
              <span>Catat</span>
            </button>

            <button
              type="button"
              onPointerDown={onPrefetchTransfer}
              onTouchStart={onPrefetchTransfer}
              onClick={onQuickTransfer}
              className="pixel-btn kd-transfer-btn inline-flex flex-1 items-center justify-center gap-1.5 px-5 py-3 text-sm font-semibold"
            >
              <ArrowLeftRight className="h-4 w-4 stroke-[2.2]" />
              <span>Transfer</span>
            </button>
          </div>

          <button
            type="button"
            onPointerDown={onPrefetchBudget}
            onTouchStart={onPrefetchBudget}
            onClick={onOpenBudgetModal}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.08]"
          >
            <SlidersHorizontal className="h-3 w-3 text-emerald-400" />
            {budgets.length === 0 ? (
              <span>Atur Budget Bulanan</span>
            ) : (
              <span className="tabular-nums">
                Budget {budgetStats.overallPercent}%{' '}
                {hideBalance
                  ? '•••'
                  : `(${formatCompactRupiah(budgetStats.totalSpent)} / ${formatCompactRupiah(budgetStats.totalLimit)})`}
              </span>
            )}
          </button>
        </div>

        {/* Compact 3-Card Grid: 2-col top + 1 banner bottom on mobile, 3-col on desktop */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {/* Pemasukan */}
          <div className="pixel-card flex flex-col justify-between gap-2.5 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-slate-400">Pemasukan</span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
            </div>
            <p className="truncate text-base font-bold text-emerald-400 tabular-nums sm:text-xl">
              {hideBalance || (loading && !summary)
                ? formatMoney(income)
                : `+${formatRupiah(income)}`}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {renderDeltaBadge(incomeDeltaPct, false)}
            </div>
          </div>

          {/* Pengeluaran */}
          <div className="pixel-card flex flex-col justify-between gap-2.5 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-slate-400">Pengeluaran</span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <ArrowDownRight className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
            </div>
            <p className="truncate text-base font-bold text-rose-400 tabular-nums sm:text-xl">
              {hideBalance || (loading && !summary)
                ? formatMoney(expense)
                : `-${formatRupiah(expense)}`}
            </p>
            <div className="flex flex-col items-start gap-1">
              {renderDeltaBadge(expenseDeltaPct, true)}
              <span className="text-[10px] text-slate-400 tabular-nums">
                Rata-rata{' '}
                {hideBalance ? 'Rp •••' : `${formatCompactRupiah(avgDailyExpense)}`} / hari
              </span>
            </div>
          </div>

          {/* Selisih Kas */}
          <div className="pixel-card col-span-2 flex items-center justify-between gap-3 p-4 sm:col-span-1 sm:flex-col sm:items-stretch sm:p-5">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">Selisih Kas</span>
                <span className="hidden h-6 w-6 items-center justify-center rounded-full bg-white/[0.06] text-slate-300 sm:inline-flex">
                  {isDeficit ? (
                    <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                </span>
              </div>
              <p
                className={`mt-1 truncate text-lg font-bold tabular-nums sm:mt-2.5 sm:text-xl ${
                  isDeficit ? 'text-rose-400' : 'text-slate-50'
                }`}
              >
                {hideBalance || (loading && !summary)
                  ? formatMoney(netCashflow)
                  : `${netCashflow > 0 ? '+' : ''}${formatRupiah(netCashflow)}`}
              </p>
            </div>

            <span
              className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider ${
                isDeficit
                  ? 'border border-rose-500/30 bg-rose-500/15 text-rose-300'
                  : 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {isDeficit ? 'DEFISIT -' : 'SURPLUS +'}
            </span>
          </div>
        </div>
      </section>
    );
  }

  /* Retro 8-Bit Mode Layout */
  const overallFilled =
    budgetStats.totalSpent <= 0
      ? 0
      : Math.min(
          MINI_HP_SEGMENTS,
          Math.max(1, Math.round(Math.min(1, budgetStats.overallRatio) * MINI_HP_SEGMENTS))
        );

  const retroCards = [
    {
      label: 'Pemasukan',
      badge: 'HP +',
      value: hideBalance || (loading && !summary) ? formatMoney(income) : `+${formatRupiah(income)}`,
      sub:
        incomeDeltaPct !== null && prevMonthLabel
          ? `${incomeDeltaPct >= 0 ? '↑' : '↓'} ${Math.abs(incomeDeltaPct)}% vs ${prevMonthLabel}`
          : 'Bulan terpilih',
      ornament: <GothicTrendArrowSvg className="h-10 w-10" />,
    },
    {
      label: 'Pengeluaran',
      badge: 'DMG -',
      value:
        hideBalance || (loading && !summary) ? formatMoney(expense) : `-${formatRupiah(expense)}`,
      sub: hideBalance
        ? 'Rata-rata Rp ••• / hari'
        : `Rata-rata ${formatCompactRupiah(avgDailyExpense)} / hari`,
      ornament: <GothicPixelFlameSvg className="h-10 w-10" />,
    },
    {
      label: 'Selisih Kas',
      badge: isDeficit ? 'DEFISIT -' : 'SURPLUS +',
      value:
        hideBalance || (loading && !summary)
          ? formatMoney(netCashflow)
          : `${netCashflow > 0 ? '+' : ''}${formatRupiah(netCashflow)}`,
      sub: 'Masuk - keluar (non-transfer)',
      ornament: <GothicPixelSkullSvg className="h-10 w-10" />,
    },
  ];

  return (
    <section aria-label="Ringkasan Keuangan" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="pixel-card kd-hero-card flex flex-col justify-between p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="pixel-badge inline-flex items-center gap-2 px-2.5 py-1">
              <GothicPixelSkullSvg className="h-3.5 w-3.5" />
              <span className="font-pixel text-[9px] uppercase tracking-wider">Total Saldo</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="pixel-badge px-2 py-0.5 font-mono text-[10px] font-bold">
                {walletsCount} DOMPET
              </span>
              <button
                type="button"
                onClick={onToggleHideBalance}
                aria-label={hideBalance ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
                title={hideBalance ? 'Tampilkan Saldo' : 'Sensor Saldo'}
                className="pixel-btn-sm kd-surface-alt inline-flex h-8 w-8 items-center justify-center"
              >
                {hideBalance ? (
                  <EyeOff className="h-3.5 w-3.5 stroke-[2]" />
                ) : (
                  <Eye className="h-3.5 w-3.5 stroke-[2]" />
                )}
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="break-words font-pixel text-xl leading-snug tabular-nums sm:text-3xl">
                {formatMoney(totalBalance)}
              </p>
              <p className="mt-2 font-mono text-xs opacity-75">
                {hideBalance ? 'Sensor Aktif' : 'Real-time D1'}
              </p>
            </div>
            <div className="pixel-card-sm kd-gothic-icon-frame hidden shrink-0 p-3 sm:flex">
              <PixelCoinSvg className="h-16 w-16" />
            </div>
          </div>
        </div>

        <div className="pixel-card kd-surface flex flex-col justify-between gap-4 p-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PixelHeartSvg className="h-5 w-5 shrink-0" />
                <h2 className="kd-heading-accent font-pixel text-[10px] uppercase">Status Budget HP</h2>
              </div>
              <button
                type="button"
                onPointerDown={onPrefetchBudget}
                onTouchStart={onPrefetchBudget}
                onClick={onOpenBudgetModal}
                className="pixel-btn-sm kd-surface-alt inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Atur</span>
              </button>
            </div>

            {budgets.length === 0 ? (
              <p className="kd-surface-alt border border-dashed border-[#4A3D44] p-3 font-mono text-xs opacity-80">
                Belum ada budget kategori aktif.
              </p>
            ) : (
              <div className="kd-surface-alt border border-[#4A3D44] p-2.5">
                <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                  <span>TOTAL ({budgets.length})</span>
                  <span className="tabular-nums">
                    {hideBalance
                      ? 'Rp •••'
                      : `${formatCompactRupiah(budgetStats.totalSpent)} / ${formatCompactRupiah(budgetStats.totalLimit)}`}{' '}
                    ({budgetStats.overallPercent}%)
                  </span>
                </div>
                <div
                  className="mt-2 grid grid-cols-10 gap-1 border border-[#4A3D44] p-0.5"
                  style={{ backgroundColor: progressPalette.track }}
                >
                  {Array.from({ length: MINI_HP_SEGMENTS }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-2.5"
                      style={{
                        backgroundColor:
                          idx < overallFilled
                            ? progressPalette[getBudgetLevel(budgetStats.overallRatio)].fill
                            : progressPalette.track,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onPointerDown={onPrefetchTx}
              onTouchStart={onPrefetchTx}
              onClick={onQuickAddTx}
              className="pixel-btn kd-accent-btn inline-flex items-center justify-center gap-1.5 px-3 py-2.5 font-pixel text-[9px] uppercase"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>Catat</span>
            </button>
            <button
              type="button"
              onPointerDown={onPrefetchTransfer}
              onTouchStart={onPrefetchTransfer}
              onClick={onQuickTransfer}
              className="pixel-btn kd-transfer-btn inline-flex items-center justify-center gap-1.5 px-3 py-2.5 font-pixel text-[9px] uppercase"
            >
              <ArrowLeftRight className="h-4 w-4 stroke-[2.5]" />
              <span>Transfer</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {retroCards.map((card) => (
          <div key={card.label} className="pixel-card flex items-center justify-between gap-3 p-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel text-[9px] uppercase">{card.label}</span>
                <span className="pixel-badge px-1.5 py-0.5 font-pixel text-[8px]">{card.badge}</span>
              </div>
              <div className="mt-3 truncate font-pixel text-base tabular-nums">{card.value}</div>
              <p className="mt-1.5 font-mono text-[11px] opacity-80">{card.sub}</p>
            </div>
            <div className="pixel-card-sm kd-gothic-icon-frame flex h-12 w-12 shrink-0 items-center justify-center p-1">
              {card.ornament}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default memo(SummaryCards);
