import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, ArrowUpDown, X } from 'lucide-react';
import {
  MASKED_BALANCE,
  formatRupiah,
  formatThousandInput,
  parseRupiahInput,
  toDateTimeLocalValue,
} from '../lib/format';
import { unlockAudio } from '../lib/budgetAlertAudio';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

export default function TransferModal({ isOpen, wallets, hideBalance, onClose, onSubmit }) {
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setAmountText('');
    setDate(toDateTimeLocalValue());
    setNote('');
    const firstId = wallets[0]?.id ? String(wallets[0].id) : '';
    const secondId = wallets[1]?.id ? String(wallets[1].id) : '';
    setWalletId(firstId);
    setToWalletId(secondId);
  }, [isOpen, wallets]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const fromWallet = wallets.find((w) => String(w.id) === String(walletId));
  const toWallet = wallets.find((w) => String(w.id) === String(toWalletId));

  function handleSwap() {
    setWalletId(toWalletId);
    setToWalletId(walletId);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (wallets.length < 2) {
      setError('Minimal butuh 2 dompet untuk melakukan transfer antar dompet.');
      return;
    }

    const amount = parseRupiahInput(amountText);
    if (!amount || amount <= 0) {
      setError('Masukkan nominal transfer lebih dari Rp 0.');
      return;
    }
    if (!walletId || !toWalletId) {
      setError('Pilih dompet asal dan dompet tujuan.');
      return;
    }
    if (walletId === toWalletId) {
      setError('Dompet asal dan tujuan tidak boleh sama.');
      return;
    }

    const isoDate = date.length === 16 ? `${date}:00` : date;

    void unlockAudio();
    setSubmitting(true);
    try {
      await onSubmit({
        type: 'TRANSFER',
        amount,
        category: 'Transfer',
        wallet_id: Number(walletId),
        to_wallet_id: Number(toWalletId),
        date: isoDate,
        note: note.trim() || `Transfer ${fromWallet?.name || ''} ke ${toWallet?.name || ''}`.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal memproses transfer.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="kd-modal-overlay-sheet kd-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Transfer Antar Dompet"
        {...sheetProps}
        className="pixel-sheet kd-sheet-in max-h-[92vh] w-full max-w-lg overflow-y-auto p-5 sm:p-6"
      >
        <div
          className="kd-sheet-handle -mx-5 -mt-5 px-5 pb-3 pt-4 sm:hidden"
          {...handleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-25" />
        </div>

        <div className="kd-sheet-handle flex items-center justify-between gap-2" {...handleProps}>
          <div className="flex items-center gap-2.5">
            <div className="pixel-badge kd-transfer-btn flex h-8 w-8 items-center justify-center">
              <ArrowLeftRight className="h-4 w-4 stroke-[2.5]" />
            </div>
            <h3 className="kd-heading-accent font-pixel text-xs uppercase">Transfer Saldo</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal transfer"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          {wallets.length < 2 ? (
            <div className="kd-surface-alt border-2 border-current/30 p-3 text-xs font-bold">
              Tambahkan minimal 2 dompet terlebih dahulu untuk melakukan transfer antar dompet.
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
                  Nominal Transfer
                </label>
                <div className="pixel-input kd-surface-alt flex items-center px-3.5 py-2.5">
                  <span className="mr-2 font-pixel text-xs opacity-60">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={amountText}
                    onChange={(e) => setAmountText(formatThousandInput(e.target.value))}
                    placeholder="0"
                    className="w-full bg-transparent font-pixel text-lg tabular-nums placeholder:opacity-40 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
                    Dari Dompet
                  </label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm font-bold focus:outline-none"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={String(w.id)}>
                        {w.name} ({hideBalance ? MASKED_BALANCE : formatRupiah(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSwap}
                  title="Tukar dompet asal & tujuan"
                  aria-label="Tukar dompet asal dan tujuan"
                  className="pixel-btn-sm kd-accent-btn mx-auto flex h-10 w-10 items-center justify-center"
                >
                  <ArrowUpDown className="h-4 w-4 stroke-[2.5] sm:rotate-90" />
                </button>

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
                        {w.name} ({hideBalance ? MASKED_BALANCE : formatRupiah(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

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
                    placeholder="Misal: Top-up QRIS"
                    maxLength={120}
                    className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm placeholder:opacity-50 focus:outline-none"
                  />
                </div>
              </div>

              <p className="kd-surface-alt border border-current/25 px-3 py-2 text-[11px] font-bold opacity-85">
                Kategori otomatis: <span className="underline">Transfer</span> (tidak dihitung ke total Pemasukan, Pengeluaran, maupun grafik Kategori).
              </p>

              {error && (
                <div className="border-2 border-black/40 bg-rose-600 px-3 py-2 text-xs font-bold text-white">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="pixel-btn kd-transfer-btn w-full py-3 font-pixel text-xs uppercase disabled:opacity-50"
              >
                {submitting ? 'Memproses...' : 'Kirim Transfer'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
