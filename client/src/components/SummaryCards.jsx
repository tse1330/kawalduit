import React, { useMemo } from 'react';
import {
  ArrowLeftRight,
  Coins,
  Eye,
  EyeOff,
  Flame,
  HeartPulse,
  Plus,
  Skull,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { formatCompactRupiah, formatRupiah } from '../lib/format';
import { getThemeMeta } from '../lib/themes';
import {
  GothicPixelFlameSvg,
  GothicPixelSkullSvg,
  GothicTrendArrowSvg,
  PixelCoinSvg,
  PixelCrystalSvg,
  PixelFlameSvg,
  PixelGemUpSvg,
  PixelHeartSvg,
} from './PixelArt';

const MASKED_BALANCE = 'Rp •••••••';
const MINI_HP_SEGMENTS = 10;

function getBudgetLevel(ratio) {
  if (ratio >= 1) return 'over';
  if (ratio >= 0.8) return 'warning';
  return 'normal';
}

export default function SummaryCards({
  summary,
  loading,
  hideBalance,
  onToggleHideBalance,
  walletsCount = 0,
  budgets = [],
  theme = 'black-gothic',
  onQuickAddTx,
  onQuickTransfer,
  onOpenBudgetModal,
}) {
  const totalBalance = summary?.totalBalance ?? 0;
  const income = summary?.income ?? 0;
  const expense = summary?.expense ?? 0;
  const netCashflow = summary?.netCashflow ?? 0;
  const progressPalette = getThemeMeta(theme).chartPalette.progress;

  const isGore = theme === 'gore-brutal';
  const isBlackGothic = theme === 'black-gothic';

  const budgetStats = useMemo(() => {
    const expenseMap = new Map();
    for (const item of summary?.budgetExpenseByCategory ?? []) {
      expenseMap.set(item.category, item.total ?? 0);
    }

    const enriched = budgets.map((b) => {
      const spent = expenseMap.get(b.category) ?? 0;
      const ratio = b.monthly_limit > 0 ? spent / b.monthly_limit : 0;
      const percent = Math.round(ratio * 100);
      return { ...b, spent, ratio, percent };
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
      badge: isGore ? 'GAIN' : 'HP +',
      value: formatRupiah(income),
      cardClass: 'kd-income-card',
      valueClass: isGore ? 'text-emerald-300' : '',
      sub: 'Bulan terpilih',
      ornament: isBlackGothic ? (
        <GothicTrendArrowSvg className="h-10 w-10" />
      ) : isGore ? (
        <TrendingUp className="h-7 w-7 stroke-[2.5] text-emerald-400" />
      ) : (
        <PixelGemUpSvg className="h-10 w-10" />
      ),
    },
    {
      label: 'Pengeluaran',
      badge: isGore ? 'BLEED' : 'DMG -',
      value: formatRupiah(expense),
      cardClass: 'kd-expense-card',
      valueClass: isGore ? 'text-red-300' : '',
      sub: 'Bulan terpilih',
      ornament: isBlackGothic ? (
        <GothicPixelFlameSvg className="h-10 w-10" />
      ) : isGore ? (
        <Flame className="h-7 w-7 stroke-[2.5] text-red-400" />
      ) : (
        <PixelFlameSvg className="h-10 w-10" />
      ),
    },
    {
      label: 'Net Cashflow',
      badge: isGore ? 'SURV' : 'NET',
      value: `${netCashflow > 0 ? '+' : ''}${formatRupiah(netCashflow)}`,
      cardClass: 'kd-net-card',
      valueClass: '',
      sub: 'Masuk - keluar (non-transfer)',
      ornament: isBlackGothic ? (
        <GothicPixelSkullSvg className="h-10 w-10" />
      ) : isGore ? (
        <Skull className="h-7 w-7 stroke-[2.5] text-red-400" />
      ) : (
        <PixelCrystalSvg className="h-10 w-10" />
      ),
    },
  ];

  return (
    <section aria-label="Ringkasan Keuangan" className="space-y-4 sm:space-y-5">
      {/* Top Desktop Grid (12 cols): Left 7 Hero Balance + Right 5 Budget HP & Quick Actions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        {/* Hero Card Total Saldo */}
        <div className="pixel-card kd-hero-card relative flex flex-col justify-between overflow-hidden p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="pixel-badge kd-surface inline-flex items-center gap-2 px-2.5 py-1">
              {isBlackGothic ? (
                <GothicPixelSkullSvg className="h-3.5 w-3.5" />
              ) : isGore ? (
                <Skull className="h-3.5 w-3.5 stroke-[2.5] text-red-500" />
              ) : (
                <Coins className="kd-heading-accent h-3.5 w-3.5 stroke-[2.5]" />
              )}
              <span className="font-pixel text-[9px] uppercase tracking-wider sm:text-[10px]">
                Total Saldo
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleHideBalance}
              aria-label={hideBalance ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
              title={hideBalance ? 'Tampilkan Saldo' : 'Sembunyikan Saldo'}
              className="pixel-btn-sm kd-surface inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold"
            >
              {hideBalance ? (
                <Eye className="h-4 w-4 stroke-[2.5]" />
              ) : (
                <EyeOff className="h-4 w-4 stroke-[2.5]" />
              )}
              <span>{hideBalance ? 'Tampilkan' : 'Sensor'}</span>
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="break-words font-pixel text-xl leading-snug tabular-nums sm:text-3xl xl:text-[32px]">
                {loading && !summary ? '---' : hideBalance ? MASKED_BALANCE : formatRupiah(totalBalance)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-xs font-bold opacity-90">
                <span className="pixel-badge kd-surface px-2 py-0.5 text-[11px]">
                  {walletsCount} DOMPET AKTIF
                </span>
                <span>• {hideBalance ? 'Sensor Aktif' : 'Real-time D1'}</span>
              </div>
            </div>

            <div
              className={`pixel-card-sm kd-surface hidden shrink-0 items-center justify-center p-3 sm:flex ${
                isBlackGothic ? 'kd-gothic-icon-frame' : ''
              }`}
            >
              {isBlackGothic ? (
                <GothicPixelSkullSvg className="h-16 w-16" />
              ) : isGore ? (
                <Skull className="h-16 w-16 stroke-[2] text-red-500" />
              ) : (
                <PixelCoinSvg className="h-20 w-20 lg:h-24 lg:w-24" />
              )}
            </div>
          </div>
        </div>

        {/* Right Panel: Budget Bulanan Status + Quick Action Buttons */}
        <div className="pixel-card kd-surface flex flex-col justify-between gap-4 p-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isGore ? (
                  <HeartPulse className="h-5 w-5 stroke-[2.5] text-red-500" />
                ) : (
                  <PixelHeartSvg className="h-5 w-5 shrink-0" />
                )}
                <h2 className="kd-heading-accent font-pixel text-[10px] uppercase sm:text-xs">
                  {isGore ? 'BLOOD BUDGET HP' : 'Status Budget HP'}
                </h2>
              </div>

              <button
                type="button"
                onClick={onOpenBudgetModal}
                className="pixel-btn-sm kd-surface-alt inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Atur</span>
              </button>
            </div>

            {budgets.length === 0 ? (
              <div className="kd-surface-alt border-2 border-dashed border-[color:var(--kd-border)]/50 p-3 font-mono text-xs">
                <p className="font-bold">Belum ada budget kategori aktif.</p>
                <p className="mt-1 text-[11px] opacity-75">
                  Klik <span className="font-bold">Atur</span> untuk pasang batas pengeluaran bulanan.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="kd-surface-alt border border-[color:var(--kd-border)]/60 p-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                    <span>TOTAL ({budgets.length} KAT)</span>
                    <span className="kd-heading-accent tabular-nums">
                      {formatCompactRupiah(budgetStats.totalSpent)} /{' '}
                      {formatCompactRupiah(budgetStats.totalLimit)} ({budgetStats.overallPercent}%)
                    </span>
                  </div>
                  <div
                    className="mt-2 grid grid-cols-10 gap-1 border-2 border-[color:var(--kd-border)] p-0.5"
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

                <div className="grid grid-cols-2 gap-2">
                  {budgetStats.topBudgets.map((b) => (
                    <div
                      key={b.category}
                      className="kd-surface-alt border border-[color:var(--kd-border)]/50 px-2.5 py-1.5 font-mono text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className="truncate">{b.category}</span>
                        <span
                          className="shrink-0"
                          style={{
                            color: progressPalette[getBudgetLevel(b.ratio)].text,
                          }}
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
              className="pixel-btn kd-accent-btn inline-flex items-center justify-center gap-1.5 px-3 py-2.5 font-pixel text-[9px] uppercase sm:text-[10px]"
            >
              <Plus className="h-4 w-4 shrink-0 stroke-[3]" />
              <span>Catat</span>
            </button>

            <button
              type="button"
              onClick={onQuickTransfer}
              className="pixel-btn kd-transfer-btn inline-flex items-center justify-center gap-1.5 px-3 py-2.5 font-pixel text-[9px] uppercase sm:text-[10px]"
            >
              <ArrowLeftRight className="h-4 w-4 shrink-0 stroke-[2.5]" />
              <span>Transfer</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 Metric Gradient Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className={`pixel-card flex items-center justify-between gap-3 p-5 ${card.cardClass}`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel text-[10px] uppercase leading-tight opacity-90">
                  {card.label}
                </span>
                <span className="pixel-badge kd-surface px-1.5 py-0.5 font-pixel text-[8px]">
                  {card.badge}
                </span>
              </div>

              <div
                className={`mt-3 truncate font-pixel text-base leading-relaxed tabular-nums sm:text-lg lg:text-xl ${card.valueClass}`}
              >
                {loading && !summary ? '---' : card.value}
              </div>
              <p className="mt-1.5 font-mono text-xs font-bold opacity-80">{card.sub}</p>
            </div>

            <div
              className={`pixel-card-sm kd-surface flex h-14 w-14 shrink-0 items-center justify-center p-1.5 ${
                isBlackGothic ? 'kd-gothic-icon-frame' : ''
              }`}
            >
              {card.ornament}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
