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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingTx ? 'Edit Transaksi' : 'Catat Transaksi'}
        className="w-full max-w-lg rounded-t-3xl border border-zinc-800 bg-[#18181B] p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-100">
            {editingTx ? 'Edit Transaksi' : 'Catat Transaksi Cepat'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Type Switcher */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-zinc-800 bg-[#0F0F11] p-1">
            {TRANSACTION_TABS.map((tab) => {
              const active = type === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleTabChange(tab.value)}
                  className={`rounded-lg border py-2 text-xs font-semibold transition sm:text-sm ${
                    active ? tab.activeBg : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Nominal */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Nominal</label>
            <div className="flex items-center rounded-xl border border-zinc-800 bg-[#0F0F11] px-3.5 py-2.5 focus-within:border-[#D4AF37]">
              <span className="mr-2 text-base font-semibold text-zinc-500">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={amountText}
                onChange={(e) => setAmountText(formatThousandInput(e.target.value))}
                placeholder="0"
                className="w-full bg-transparent text-2xl font-bold tabular-nums text-zinc-100 placeholder:text-zinc-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Category (for INCOME / EXPENSE) */}
          {type !== 'TRANSFER' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Kategori</label>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        selected
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-zinc-800 bg-[#0F0F11] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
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
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                {type === 'TRANSFER' ? 'Dari Dompet' : 'Dompet'}
              </label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-[#0F0F11] px-3 py-2.5 text-sm text-zinc-100 focus:border-[#D4AF37] focus:outline-none"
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
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">Ke Dompet</label>
                <select
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-[#0F0F11] px-3 py-2.5 text-sm text-zinc-100 focus:border-[#D4AF37] focus:outline-none"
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
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Tanggal & Waktu</label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-zinc-800 bg-[#0F0F11] px-3 py-2.5 text-sm text-zinc-100 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Catatan (opsional)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: Kopi pagi"
                maxLength={120}
                className="w-full rounded-xl border border-zinc-800 bg-[#0F0F11] px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#D4AF37] py-3 text-sm font-bold text-zinc-950 transition hover:bg-[#E5C65C] disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : editingTx ? 'Simpan Perubahan' : 'Catat Sekarang'}
          </button>
        </form>
      </div>
    </div>
  );
}
