import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_CATEGORIES, TRANSACTION_TABS } from '../lib/constants';
import { formatThousandInput, parseRupiahInput, toDateTimeLocalValue } from '../lib/format';

export default function TransactionModal({ isOpen, wallets, editingTx, onClose, onSubmit }) {
  const [type, setType] = useState('EXPENSE');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingTx) {
      setType(editingTx.type);
      setAmountText(formatThousandInput(editingTx.amount));
      setCategory(editingTx.category || DEFAULT_CATEGORIES[0]);
      setWalletId(String(editingTx.wallet_id));
      setToWalletId(editingTx.to_wallet_id ? String(editingTx.to_wallet_id) : '');
      setDate(toDateTimeLocalValue(editingTx.date));
      setNote(editingTx.note || '');
    } else {
      setType('EXPENSE');
      setAmountText('');
      setCategory(DEFAULT_CATEGORIES[0]);
      const firstId = wallets[0]?.id ? String(wallets[0].id) : '';
      const secondId = wallets[1]?.id ? String(wallets[1].id) : '';
      setWalletId(firstId);
      setToWalletId(secondId);
      setDate(toDateTimeLocalValue());
      setNote('');
    }
  }, [isOpen, editingTx, wallets]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleTabChange(nextType) {
    setType(nextType);
    setError('');
    if (nextType === 'INCOME' && category === DEFAULT_CATEGORIES[0]) {
      setCategory('Gaji / Project');
    } else if (nextType === 'EXPENSE' && category === 'Transfer') {
      setCategory(DEFAULT_CATEGORIES[0]);
    } else if (nextType === 'TRANSFER') {
      if (!toWalletId || toWalletId === walletId) {
        const alt = wallets.find((w) => String(w.id) !== String(walletId));
        setToWalletId(alt ? String(alt.id) : '');
      }
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const amount = parseRupiahInput(amountText);
    if (!amount || amount <= 0) {
      setError('Masukkan nominal lebih dari Rp 0.');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet terlebih dahulu.');
      return;
    }
    if (type === 'TRANSFER') {
      if (!toWalletId) {
        setError('Pilih dompet tujuan transfer.');
        return;
      }
      if (toWalletId === walletId) {
        setError('Dompet asal dan tujuan tidak boleh sama.');
        return;
      }
    }

    const isoDate = date.length === 16 ? `${date}:00` : date;

    setSubmitting(true);
    try {
      await onSubmit({
        type,
        amount,
        category: type === 'TRANSFER' ? 'Transfer' : category,
        wallet_id: Number(walletId),
        to_wallet_id: type === 'TRANSFER' ? Number(toWalletId) : null,
        date: isoDate,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingTx ? 'Edit Transaksi' : 'Catat Transaksi'}
        className="pixel-sheet animate-sheet-up max-h-[92vh] w-full max-w-lg overflow-y-auto bg-white p-5 text-[#111827] dark:bg-[#18181B] dark:text-zinc-100 sm:animate-none sm:p-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 bg-[#111827]/30 dark:bg-[#FACC15]/40 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <h3 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
            {editingTx ? 'Edit Transaksi' : 'Catat Transaksi'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="pixel-btn-sm bg-slate-100 p-1.5 text-[#111827] dark:bg-zinc-800 dark:text-zinc-100"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          {/* Type Switcher */}
          <div className="pixel-input grid grid-cols-3 gap-1.5 bg-slate-100 p-1 dark:bg-[#0F0F11]">
            {TRANSACTION_TABS.map((tab) => {
              const active = type === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleTabChange(tab.value)}
                  className={`border-2 py-2 font-pixel text-[9px] uppercase transition ${
                    active
                      ? `border-[#111827] shadow-[2px_2px_0px_#111827] ${tab.activeBg}`
                      : 'border-transparent text-slate-600 hover:text-[#111827] dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Nominal */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
              Nominal
            </label>
            <div className="pixel-input flex items-center bg-slate-50 px-3.5 py-2.5 dark:bg-[#0F0F11]">
              <span className="mr-2 font-pixel text-xs text-slate-500 dark:text-zinc-400">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={amountText}
                onChange={(e) => setAmountText(formatThousandInput(e.target.value))}
                placeholder="0"
                className="w-full bg-transparent font-pixel text-lg tabular-nums text-[#111827] placeholder:text-slate-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-700"
              />
            </div>
          </div>

          {/* Category (for INCOME / EXPENSE) */}
          {type !== 'TRANSFER' && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
                Kategori
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`border-2 px-3 py-1.5 text-xs font-bold transition ${
                        selected
                          ? 'border-[#111827] bg-amber-300 text-[#111827] shadow-[2px_2px_0px_#111827] dark:border-[#FACC15] dark:bg-[#FACC15]'
                          : 'border-[#111827]/40 bg-slate-100 text-slate-700 hover:border-[#111827] dark:border-zinc-700 dark:bg-[#0F0F11] dark:text-zinc-300 dark:hover:border-[#FACC15]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Wallets */}
          <div className={`grid gap-3 ${type === 'TRANSFER' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
                {type === 'TRANSFER' ? 'Dari Dompet' : 'Dompet'}
              </label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="pixel-input w-full bg-slate-50 px-3 py-2.5 text-sm font-bold text-[#111827] focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={String(w.id)}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            {type === 'TRANSFER' && (
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
                  Ke Dompet
                </label>
                <select
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="pixel-input w-full bg-slate-50 px-3 py-2.5 text-sm font-bold text-[#111827] focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={String(w.id)}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
                Tanggal & Waktu
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="pixel-input w-full bg-slate-50 px-3 py-2.5 text-sm font-bold text-[#111827] focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: Kopi pagi"
                maxLength={120}
                className="pixel-input w-full bg-slate-50 px-3 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100 dark:placeholder:text-zinc-600"
              />
            </div>
          </div>

          {error && (
            <div className="border-2 border-[#111827] bg-rose-300 px-3 py-2 text-xs font-bold text-[#111827]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="pixel-btn w-full bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 py-3 font-pixel text-xs uppercase text-[#111827] disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : editingTx ? 'Simpan Perubahan' : 'Catat Sekarang'}
          </button>
        </form>
      </div>
    </div>
  );
}
