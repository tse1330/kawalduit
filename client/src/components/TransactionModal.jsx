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
        className="pixel-sheet animate-sheet-up max-h-[92vh] w-full max-w-lg overflow-y-auto p-5 sm:animate-none sm:p-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 bg-current opacity-25 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <h3 className="kd-heading-accent font-pixel text-xs uppercase">
            {editingTx ? 'Edit Transaksi' : 'Catat Transaksi'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          {/* Type Switcher */}
          <div className="pixel-input kd-surface-alt grid grid-cols-3 gap-1.5 p-1">
            {TRANSACTION_TABS.map((tab) => {
              const active = type === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleTabChange(tab.value)}
                  className={`border py-2 font-pixel text-[9px] uppercase transition ${
                    active
                      ? `border-black/40 ${tab.activeBg}`
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Nominal */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">Nominal</label>
            <div className="pixel-input kd-surface-alt flex items-center px-3.5 py-2.5">
              <span className="mr-2 font-pixel text-xs opacity-60">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={amountText}
                onChange={(e) => setAmountText(formatThousandInput(e.target.value))}
                placeholder="0"
                className="w-full bg-transparent font-pixel text-lg tabular-nums placeholder:opacity-40 focus:outline-none"
              />
            </div>
          </div>

          {/* Category (for INCOME / EXPENSE) */}
          {type !== 'TRANSFER' && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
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
                      className={`border px-3 py-1.5 text-xs font-bold transition ${
                        selected
                          ? 'kd-accent-btn border-[color:var(--kd-border)]'
                          : 'kd-surface-alt border-current/20 opacity-80 hover:opacity-100'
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
              <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
                {type === 'TRANSFER' ? 'Dari Dompet' : 'Dompet'}
              </label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm font-bold focus:outline-none"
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
                <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
                  Ke Dompet
                </label>
                <select
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm font-bold focus:outline-none"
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
              <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
                Tanggal & Waktu
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm font-bold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: Kopi pagi"
                maxLength={120}
                className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm placeholder:opacity-50 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="border-2 border-black/40 bg-rose-600 px-3 py-2 text-xs font-bold text-white">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="pixel-btn kd-accent-btn w-full py-3 font-pixel text-xs uppercase disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : editingTx ? 'Simpan Perubahan' : 'Catat Sekarang'}
          </button>
        </form>
      </div>
    </div>
  );
}
