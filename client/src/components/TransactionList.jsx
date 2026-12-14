import React, { useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatRupiah } from '../lib/format';

const TYPE_STYLE = {
  INCOME: {
    icon: ArrowUpRight,
    badge: 'bg-emerald-300 text-[#111827]',
    amountClass: 'text-emerald-700 dark:text-emerald-400',
    prefix: '+',
  },
  EXPENSE: {
    icon: ArrowDownLeft,
    badge: 'bg-rose-300 text-[#111827]',
    amountClass: 'text-rose-700 dark:text-rose-400',
    prefix: '-',
  },
  TRANSFER: {
    icon: ArrowLeftRight,
    badge: 'bg-cyan-300 text-[#111827]',
    amountClass: 'text-sky-700 dark:text-cyan-400',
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
    <div className="pixel-card overflow-hidden bg-[#FFFDF8] dark:bg-[#141824]">
      <div className="flex items-center justify-between border-b-[3px] border-[#111827] bg-[#EAE4D5] px-4 py-3 dark:border-[#FACC15] dark:bg-[#1C2233] sm:px-5">
        <h2 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
          Riwayat Transaksi
        </h2>
        <span className="border-2 border-[#111827] bg-amber-300 px-2 py-0.5 font-pixel text-[9px] text-[#111827] dark:border-[#FACC15]">
          {transactions.length} LOG
        </span>
      </div>

      {loading && transactions.length === 0 ? (
        <div className="p-8 text-center font-mono text-sm font-bold text-slate-500 dark:text-zinc-400">
          Memuat transaksi...
        </div>
      ) : transactions.length === 0 ? (
        <div className="p-8 text-center font-mono text-sm font-bold text-slate-500 dark:text-zinc-400">
          Tidak ada transaksi yang cocok dengan filter saat ini.
        </div>
      ) : (
        <ul className="divide-y-2 divide-[#111827]/15 font-mono dark:divide-zinc-800">
          {transactions.map((tx) => {
            const style = TYPE_STYLE[tx.type] || TYPE_STYLE.EXPENSE;
            const Icon = style.icon;
            const isConfirming = confirmId === tx.id;

            return (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-amber-50/70 dark:hover:bg-zinc-900/60 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#111827] shadow-[2px_2px_0px_#111827] ${style.badge}`}
                  >
                    <Icon className="h-4 w-4 stroke-[2.5]" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#111827] dark:text-zinc-100">
                      {tx.note || tx.category}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-zinc-400">
                      <span className="border border-[#111827]/30 bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-[#111827] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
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
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-500 sm:hidden">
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
                        className="border-2 border-[#111827] bg-rose-500 px-2 py-1 text-[11px] font-bold text-white disabled:opacity-50"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="border-2 border-[#111827] bg-white px-2 py-1 text-[11px] font-bold text-[#111827]"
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
                        className="border-2 border-transparent p-1.5 text-slate-600 transition hover:border-[#111827] hover:bg-amber-200 hover:text-[#111827] dark:text-zinc-400 dark:hover:border-[#FACC15] dark:hover:bg-zinc-800 dark:hover:text-[#FACC15]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(tx.id)}
                        aria-label={`Hapus transaksi ${tx.note || tx.category}`}
                        className="border-2 border-transparent p-1.5 text-slate-600 transition hover:border-[#111827] hover:bg-rose-200 hover:text-rose-700 dark:text-zinc-400 dark:hover:border-rose-400 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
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
