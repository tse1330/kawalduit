import React, { useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatRupiah } from '../lib/format';

const TYPE_STYLE = {
  INCOME: {
    icon: ArrowUpRight,
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    amountClass: 'text-emerald-400',
    prefix: '+',
  },
  EXPENSE: {
    icon: ArrowDownLeft,
    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
    amountClass: 'text-rose-400',
    prefix: '-',
  },
  TRANSFER: {
    icon: ArrowLeftRight,
    badge: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
    amountClass: 'text-sky-400',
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
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#18181B]">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 sm:px-5">
        <h2 className="text-sm font-semibold text-zinc-100">Riwayat Transaksi</h2>
        <span className="text-xs text-zinc-500">{transactions.length} transaksi</span>
      </div>

      {loading && transactions.length === 0 ? (
        <div className="p-8 text-center text-sm text-zinc-500">Memuat transaksi...</div>
      ) : transactions.length === 0 ? (
        <div className="p-8 text-center text-sm text-zinc-500">
          Tidak ada transaksi yang cocok dengan filter saat ini.
        </div>
      ) : (
        <ul className="divide-y divide-zinc-800/70">
          {transactions.map((tx) => {
            const style = TYPE_STYLE[tx.type] || TYPE_STYLE.EXPENSE;
            const Icon = style.icon;
            const isConfirming = confirmId === tx.id;

            return (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-zinc-900/50 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${style.badge}`}>
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {tx.note || tx.category}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
                      <span className="text-zinc-400">{tx.category}</span>
                      <span>•</span>
                      <span>
                        {tx.type === 'TRANSFER'
                          ? `${tx.wallet_name} → ${tx.to_wallet_name}`
                          : tx.wallet_name}
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline">{formatDisplayDate(tx.date)}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-500 sm:hidden">
                      {formatDisplayDate(tx.date)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                  <span className={`text-sm font-semibold tabular-nums sm:text-base ${style.amountClass}`}>
                    {style.prefix}
                    {formatRupiah(tx.amount)}
                  </span>

                  {isConfirming ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={deletingId === tx.id}
                        onClick={() => handleConfirmDelete(tx.id)}
                        className="rounded-lg bg-rose-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="rounded-lg border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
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
                        className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-[#D4AF37]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(tx.id)}
                        aria-label={`Hapus transaksi ${tx.note || tx.category}`}
                        className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-rose-400"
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
