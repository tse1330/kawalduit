import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, ArrowUpDown, X } from 'lucide-react';
import { formatRupiah, formatThousandInput, parseRupiahInput, toDateTimeLocalValue } from '../lib/format';

export default function TransferModal({ isOpen, wallets, hideBalance, onClose, onSubmit }) {
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Transfer Antar Dompet"
        className="pixel-sheet animate-sheet-up max-h-[92vh] w-full max-w-lg overflow-y-auto bg-white p-5 text-[#111827] dark:bg-[#18181B] dark:text-zinc-100 sm:animate-none sm:p-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 bg-[#111827]/30 dark:bg-[#FACC15]/40 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="pixel-badge flex h-8 w-8 items-center justify-center bg-gradient-to-br from-cyan-300 to-sky-400 text-[#111827]">
              <ArrowLeftRight className="h-4 w-4 stroke-[2.5]" />
            </div>
            <h3 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
              Transfer Saldo
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal transfer"
            className="pixel-btn-sm bg-slate-100 p-1.5 text-[#111827] dark:bg-zinc-800 dark:text-zinc-100"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          {wallets.length < 2 ? (
            <div className="border-[3px] border-[#111827] bg-amber-100 p-3 text-xs font-bold text-[#111827] dark:border-[#FACC15] dark:bg-amber-950/40 dark:text-amber-200">
              Tambahkan minimal 2 dompet terlebih dahulu untuk melakukan transfer antar dompet.
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
                  Nominal Transfer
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

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
                    Dari Dompet
                  </label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    className="pixel-input w-full bg-slate-50 px-3 py-2.5 text-sm font-bold text-[#111827] focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={String(w.id)}>
                        {w.name} ({hideBalance ? 'Rp •••••••' : formatRupiah(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSwap}
                  title="Tukar dompet asal & tujuan"
                  aria-label="Tukar dompet asal dan tujuan"
                  className="pixel-btn-sm mx-auto flex h-10 w-10 items-center justify-center bg-amber-300 text-[#111827] dark:bg-[#FACC15]"
                >
                  <ArrowUpDown className="h-4 w-4 stroke-[2.5] sm:rotate-90" />
                </button>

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
                        {w.name} ({hideBalance ? 'Rp •••••••' : formatRupiah(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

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
                    placeholder="Misal: Top-up QRIS"
                    maxLength={120}
                    className="pixel-input w-full bg-slate-50 px-3 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100 dark:placeholder:text-zinc-600"
                  />
                </div>
              </div>

              <p className="border-2 border-[#111827]/25 bg-cyan-50 px-3 py-2 text-[11px] font-bold text-slate-700 dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200">
                Kategori otomatis: <span className="underline">Transfer</span> (tidak dihitung ke total Pemasukan, Pengeluaran, maupun grafik Kategori).
              </p>

              {error && (
                <div className="border-2 border-[#111827] bg-rose-300 px-3 py-2 text-xs font-bold text-[#111827]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="pixel-btn w-full bg-gradient-to-r from-cyan-300 to-sky-400 py-3 font-pixel text-xs uppercase text-[#111827] disabled:opacity-50"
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
