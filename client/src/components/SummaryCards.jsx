import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Scale, Wallet } from 'lucide-react';
import { formatRupiah } from '../lib/format';

export default function SummaryCards({ summary, loading }) {
  const totalBalance = summary?.totalBalance ?? 0;
  const income = summary?.income ?? 0;
  const expense = summary?.expense ?? 0;
  const netCashflow = summary?.netCashflow ?? 0;

  const cards = [
    {
      label: 'Total Saldo',
      value: formatRupiah(totalBalance),
      icon: Wallet,
      iconClass: 'text-[#D4AF37] bg-[#D4AF37]/10 border-[#D4AF37]/25',
      valueClass: totalBalance < 0 ? 'text-rose-400' : 'text-zinc-100',
      sub: 'Seluruh dompet',
    },
    {
      label: 'Pemasukan',
      value: formatRupiah(income),
      icon: ArrowUpRight,
      iconClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
      valueClass: 'text-emerald-400',
      sub: 'Bulan terpilih',
    },
    {
      label: 'Pengeluaran',
      value: formatRupiah(expense),
      icon: ArrowDownLeft,
      iconClass: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
      valueClass: 'text-rose-400',
      sub: 'Bulan terpilih',
    },
    {
      label: 'Net Cashflow',
      value: `${netCashflow > 0 ? '+' : ''}${formatRupiah(netCashflow)}`,
      icon: Scale,
      iconClass:
        netCashflow >= 0
          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
          : 'text-rose-400 bg-rose-500/10 border-rose-500/25',
      valueClass: netCashflow >= 0 ? 'text-emerald-400' : 'text-rose-400',
      sub: 'Selisih masuk - keluar',
    },
  ];

  return (
    <section aria-label="Ringkasan Keuangan" className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-zinc-800 bg-[#18181B] p-4 transition hover:border-zinc-700"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">{card.label}</span>
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.iconClass}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className={`mt-2.5 truncate text-base font-bold tabular-nums sm:text-xl ${card.valueClass}`}>
              {loading && !summary ? '—' : card.value}
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">{card.sub}</p>
          </div>
        );
      })}
    </section>
  );
}
