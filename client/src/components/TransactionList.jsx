import React, { memo, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Briefcase,
  Car,
  Coffee,
  Gamepad2,
  Receipt,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { MASKED_BALANCE, formatDisplayDate, formatRupiah } from '../lib/format';
import { isRetroTheme } from '../lib/themes';

const ITEMS_PER_PAGE = 5;

const TYPE_STYLE = {
  INCOME: {
    icon: ArrowUpRight,
    retroBadge: 'bg-emerald-400 text-[#111827]',
    amountClass: 'text-emerald-400',
    prefix: '+',
  },
  EXPENSE: {
    icon: ArrowDownLeft,
    retroBadge: 'bg-rose-400 text-[#111827]',
    amountClass: 'text-rose-400',
    prefix: '-',
  },
  TRANSFER: {
    icon: ArrowLeftRight,
    retroBadge: 'bg-cyan-400 text-[#111827]',
    amountClass: 'text-sky-400',
    prefix: '',
  },
};

function getCategoryVisual(category, type) {
  if (type === 'TRANSFER') {
    return { Icon: ArrowLeftRight, bg: 'bg-sky-500/15', color: 'text-sky-400' };
  }
  const cat = String(category || '').toLowerCase();
  if (cat.includes('makan') || cat.includes('kopi')) {
    return { Icon: Coffee, bg: 'bg-amber-500/15', color: 'text-amber-400' };
  }
  if (cat.includes('transport') || cat.includes('bensin')) {
    return { Icon: Car, bg: 'bg-cyan-500/15', color: 'text-cyan-400' };
  }
  if (cat.includes('tagihan') || cat.includes('kuota')) {
    return { Icon: Receipt, bg: 'bg-violet-500/15', color: 'text-violet-400' };
  }
  if (cat.includes('belanja')) {
    return { Icon: ShoppingBag, bg: 'bg-rose-500/15', color: 'text-rose-400' };
  }
  if (cat.includes('hiburan')) {
    return { Icon: Gamepad2, bg: 'bg-sky-500/15', color: 'text-sky-300' };
  }
  if (cat.includes('gaji') || cat.includes('project') || type === 'INCOME') {
    return { Icon: Briefcase, bg: 'bg-emerald-500/15', color: 'text-emerald-400' };
  }
  return { Icon: Tag, bg: 'bg-slate-500/20', color: 'text-slate-300' };
}

function TransactionList({
  transactions,
  loading,
  hideBalance = false,
  theme = 'aura',
  resetKey = '',
}) {
  const [page, setPage] = useState(1);
  const isRetro = isRetroTheme(theme);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const totalPages = Math.max(1, Math.ceil(transactions.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const visibleTransactions = transactions.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  if (!isRetro) {
    return (
      <div className="pt-1">
        <div className="flex items-center justify-between px-1 pb-2.5">
          <h2 className="text-sm font-bold tracking-tight text-slate-100">Riwayat Transaksi</h2>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-slate-400 tabular-nums">
            {transactions.length} transaksi
          </span>
        </div>

        {loading && transactions.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">Memuat transaksi...</div>
        ) : transactions.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            Tidak ada transaksi yang cocok dengan filter saat ini.
          </div>
        ) : (
          <>
            <ul className="tabular-nums">
              {visibleTransactions.map((tx) => {
                const style = TYPE_STYLE[tx.type] || TYPE_STYLE.EXPENSE;
                const { Icon, bg, color } = getCategoryVisual(tx.category, tx.type);

                return (
                  <li
                    key={tx.id}
                    className="aura-tx-row flex items-center justify-between gap-3 px-1 py-3.5 transition hover:bg-white/[0.02]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${bg} ${color}`}
                      >
                        <Icon className="h-4 w-4 stroke-[2.2]" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-slate-100">
                            {tx.note || tx.category}
                          </p>
                          {tx.sync_status && (
                            <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                              Pending
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          {tx.category} •{' '}
                          {tx.type === 'TRANSFER'
                            ? `${tx.wallet_name} → ${tx.to_wallet_name}`
                            : tx.wallet_name}{' '}
                          • {formatDisplayDate(tx.date)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 text-sm font-bold tabular-nums sm:text-[15px] ${style.amountClass}`}
                    >
                      {hideBalance ? MASKED_BALANCE : `${style.prefix}${formatRupiah(tx.amount)}`}
                    </span>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-35"
                >
                  Sebelumnya
                </button>
                <span className="text-xs font-medium text-slate-400 tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-35"
                >
                  Berikutnya
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  /* Retro 8-Bit Transaction List */
  return (
    <div className="pixel-card kd-surface overflow-hidden">
      <div className="kd-surface-alt flex items-center justify-between border-b border-[#4A3D44] px-4 py-3 sm:px-5">
        <h2 className="kd-heading-accent font-pixel text-xs uppercase">Riwayat Transaksi</h2>
        <span className="pixel-badge kd-accent-btn px-2 py-0.5 font-pixel text-[9px]">
          {transactions.length} LOG
        </span>
      </div>

      {loading && transactions.length === 0 ? (
        <div className="p-8 text-center font-mono text-sm font-bold opacity-70">
          Memuat transaksi...
        </div>
      ) : transactions.length === 0 ? (
        <div className="p-8 text-center font-mono text-sm font-bold opacity-70">
          Tidak ada transaksi yang cocok dengan filter saat ini.
        </div>
      ) : (
        <>
          <ul className="divide-y divide-current/15 font-mono tabular-nums">
            {visibleTransactions.map((tx) => {
              const style = TYPE_STYLE[tx.type] || TYPE_STYLE.EXPENSE;
              const Icon = style.icon;

              return (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`pixel-badge flex h-9 w-9 shrink-0 items-center justify-center ${style.retroBadge}`}
                    >
                      <Icon className="h-4 w-4 stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{tx.note || tx.category}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs opacity-80">
                        <span className="kd-surface-alt border border-current/25 px-1.5 py-0.5 text-[11px] font-bold">
                          {tx.category}
                        </span>
                        <span>
                          {tx.type === 'TRANSFER'
                            ? `${tx.wallet_name} → ${tx.to_wallet_name}`
                            : tx.wallet_name}
                        </span>
                        <span className="hidden sm:inline">• {formatDisplayDate(tx.date)}</span>
                      </div>
                    </div>
                  </div>
                  <span className={`shrink-0 text-sm font-bold tabular-nums ${style.amountClass}`}>
                    {hideBalance ? MASKED_BALANCE : `${style.prefix}${formatRupiah(tx.amount)}`}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="kd-surface-alt flex items-center justify-between gap-2 border-t border-[#4A3D44] px-3 py-2.5 font-mono sm:px-5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="pixel-btn-sm kd-surface px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-40"
            >
              &lt; Sebelumnya
            </button>
            <span className="text-[11px] font-bold tabular-nums">
              Hal {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="pixel-btn-sm kd-surface px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-40"
            >
              Berikutnya &gt;
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default memo(TransactionList);
