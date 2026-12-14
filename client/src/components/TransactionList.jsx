import React, { useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatRupiah } from '../lib/format';

const TYPE_STYLE = {
  INCOME: {
    icon: ArrowUpRight,
    badge: 'bg-emerald-400 text-[#111827]',
    amountClass: 'text-emerald-600 dark:text-emerald-400',
    prefix: '+',
  },
  EXPENSE: {
    icon: ArrowDownLeft,
    badge: 'bg-rose-400 text-[#111827]',
    amountClass: 'text-rose-600 dark:text-rose-400',
    prefix: '-',
  },
  TRANSFER: {
    icon: ArrowLeftRight,
    badge: 'bg-cyan-400 text-[#111827]',
    amountClass: 'text-sky-600 dark:text-cyan-400',
    prefix: '',
  },
};

export default function TransactionList({ transactions, loading, onEdit, onDelete }) {
  const [confirmId, setConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  async function handleConfirmDelete(id) {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="pixel-card kd-surface overflow-hidden">
      <div className="kd-surface-alt flex items-center justify-between border-b-[length:var(--kd-border-w)] border-[color:var(--kd-border)] px-4 py-3 sm:px-5">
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
        <ul className="divide-y divide-current/15 font-mono">
          {transactions.map((tx) => {
            const style = TYPE_STYLE[tx.type] || TYPE_STYLE.EXPENSE;
            const Icon = style.icon;
            const isConfirming = confirmId === tx.id;

            return (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-black/5 dark:hover:bg-white/5 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`pixel-badge flex h-9 w-9 shrink-0 items-center justify-center ${style.badge}`}
                  >
                    <Icon className="h-4 w-4 stroke-[2.5]" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{tx.note || tx.category}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs opacity-80">
                      <span className="kd-surface-alt border border-current/25 px-1.5 py-0.5 text-[11px] font-bold">
                        {tx.category}
                      </span>
                      <span className="font-bold">
                        {tx.type === 'TRANSFER'
                          ? `${tx.wallet_name} → ${tx.to_wallet_name}`
                          : tx.wallet_name}
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline">{formatDisplayDate(tx.date)}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] opacity-65 sm:hidden">
                      {formatDisplayDate(tx.date)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                  <span className={`text-sm font-bold tabular-nums sm:text-base ${style.amountClass}`}>
                    {style.prefix}
                    {formatRupiah(tx.amount)}
                  </span>

                  {isConfirming ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={deletingId === tx.id}
                        onClick={() => handleConfirmDelete(tx.id)}
                        className="border border-black/40 bg-rose-600 px-2 py-1 text-[11px] font-bold text-white disabled:opacity-50"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="kd-surface border border-current/30 px-2 py-1 text-[11px] font-bold"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        aria-label={`Edit transaksi ${tx.note || tx.category}`}
                        className="p-1.5 opacity-70 transition hover:opacity-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(tx.id)}
                        aria-label={`Hapus transaksi ${tx.note || tx.category}`}
                        className="p-1.5 opacity-70 transition hover:text-rose-500 hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
