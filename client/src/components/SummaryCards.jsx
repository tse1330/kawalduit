import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, Eye, EyeOff, Scale } from 'lucide-react';
import { formatRupiah } from '../lib/format';

const MASKED_BALANCE = 'Rp •••••••';

export default function SummaryCards({ summary, loading, hideBalance, onToggleHideBalance }) {
  const totalBalance = summary?.totalBalance ?? 0;
  const income = summary?.income ?? 0;
  const expense = summary?.expense ?? 0;
  const netCashflow = summary?.netCashflow ?? 0;

  const metricCards = [
    {
      label: 'Pemasukan',
      badge: 'HP +',
      value: formatRupiah(income),
      icon: ArrowUpRight,
      cardClass:
        'bg-gradient-to-br from-emerald-300 via-emerald-400 to-lime-400 text-[#111827] dark:from-emerald-400 dark:via-emerald-500 dark:to-lime-500',
      subClass: 'text-[#111827]/80',
      sub: 'Bulan terpilih',
    },
    {
      label: 'Pengeluaran',
      badge: 'DMG -',
      value: formatRupiah(expense),
      icon: ArrowDownLeft,
      cardClass:
        'bg-gradient-to-br from-rose-300 via-rose-400 to-orange-400 text-[#111827] dark:from-rose-400 dark:via-red-400 dark:to-orange-400',
      subClass: 'text-[#111827]/80',
      sub: 'Bulan terpilih',
    },
    {
      label: 'Net Cashflow',
      badge: 'NET',
      value: `${netCashflow > 0 ? '+' : ''}${formatRupiah(netCashflow)}`,
      icon: Scale,
      cardClass:
        'bg-gradient-to-br from-violet-300 via-purple-400 to-indigo-400 text-[#111827] dark:from-violet-500 dark:via-purple-600 dark:to-indigo-600 dark:text-white',
      subClass: 'text-[#111827]/80 dark:text-white/80',
      sub: 'Masuk - keluar (non-transfer)',
    },
  ];

  return (
    <section aria-label="Ringkasan Keuangan" className="space-y-4">
      {/* Hero Card Total Saldo */}
      <div className="pixel-card relative overflow-hidden bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 p-5 text-[#111827] dark:from-amber-400 dark:via-orange-400 dark:to-amber-500 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 border-2 border-[#111827] bg-white/90 px-2.5 py-1 shadow-[2px_2px_0px_#111827]">
              <Coins className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="font-pixel text-[9px] uppercase tracking-wider sm:text-[10px]">
                Total Saldo
              </span>
            </div>

            <div className="pt-1">
              <p className="font-pixel text-lg leading-snug tabular-nums sm:text-2xl md:text-3xl">
                {loading && !summary ? '---' : hideBalance ? MASKED_BALANCE : formatRupiah(totalBalance)}
              </p>
              <p className="mt-2 font-mono text-xs font-bold text-[#111827]/80">
                Akumulasi seluruh dompet aktif • {hideBalance ? 'Mode Sensor Aktif' : 'Real-time D1'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleHideBalance}
            aria-label={hideBalance ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
            title={hideBalance ? 'Tampilkan Saldo' : 'Sembunyikan Saldo'}
            className="inline-flex items-center gap-2 border-[3px] border-[#111827] bg-white px-3 py-2 font-mono text-xs font-bold text-[#111827] shadow-[3px_3px_0px_#111827] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            {hideBalance ? <Eye className="h-4 w-4 stroke-[2.5]" /> : <EyeOff className="h-4 w-4 stroke-[2.5]" />}
            <span>{hideBalance ? 'Tampilkan' : 'Sensor'}</span>
          </button>
        </div>
      </div>

      {/* 3 Metric Gradient Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`pixel-card p-4 ${card.cardClass}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[10px] uppercase leading-tight">{card.label}</span>
                <div className="flex items-center gap-1.5">
                  <span className="border-2 border-[#111827] bg-white/90 px-1.5 py-0.5 font-pixel text-[8px] text-[#111827]">
                    {card.badge}
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center border-2 border-[#111827] bg-white text-[#111827]">
                    <Icon className="h-3.5 w-3.5 stroke-[2.5]" />
                  </div>
                </div>
              </div>

              <div className="mt-3 truncate font-pixel text-sm leading-relaxed tabular-nums sm:text-base">
                {loading && !summary ? '---' : card.value}
              </div>
              <p className={`mt-1.5 font-mono text-[11px] font-bold ${card.subClass}`}>{card.sub}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
