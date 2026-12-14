import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WALLET_TYPES } from '../lib/constants';
import { formatThousandInput, parseRupiahInput } from '../lib/format';

export default function WalletModal({ isOpen, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('BANK');
  const [balanceText, setBalanceText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setType('BANK');
    setBalanceText('');
    setError('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Nama dompet wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        type,
        balance: parseRupiahInput(balanceText),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menambah dompet.');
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
        aria-label="Tambah Dompet Baru"
        className="pixel-sheet animate-sheet-up max-h-[92vh] w-full max-w-md overflow-y-auto bg-white p-5 text-[#111827] dark:bg-[#18181B] dark:text-zinc-100 sm:animate-none sm:p-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 bg-[#111827]/30 dark:bg-[#FACC15]/40 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <h3 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
            Tambah Dompet Baru
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal dompet"
            className="pixel-btn-sm bg-slate-100 p-1.5 text-[#111827] dark:bg-zinc-800 dark:text-zinc-100"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
              Nama Dompet
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: BCA Tabungan / GoPay"
              className="pixel-input w-full bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-[#111827] placeholder:text-slate-400 focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100 dark:placeholder:text-zinc-600"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
              Jenis Dompet
            </label>
            <div className="grid grid-cols-3 gap-2">
              {WALLET_TYPES.map((wt) => (
                <button
                  key={wt.value}
                  type="button"
                  onClick={() => setType(wt.value)}
                  className={`border-2 px-2 py-2 text-xs font-bold transition ${
                    type === wt.value
                      ? 'border-[#111827] bg-amber-300 text-[#111827] shadow-[2px_2px_0px_#111827] dark:border-[#FACC15] dark:bg-[#FACC15]'
                      : 'border-[#111827]/40 bg-slate-100 text-slate-700 dark:border-zinc-700 dark:bg-[#0F0F11] dark:text-zinc-300'
                  }`}
                >
                  {wt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300">
              Saldo Awal (opsional)
            </label>
            <div className="pixel-input flex items-center bg-slate-50 px-3.5 py-2.5 dark:bg-[#0F0F11]">
              <span className="mr-2 font-pixel text-xs text-slate-500 dark:text-zinc-400">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={balanceText}
                onChange={(e) => setBalanceText(formatThousandInput(e.target.value))}
                placeholder="0"
                className="w-full bg-transparent font-pixel text-base tabular-nums text-[#111827] placeholder:text-slate-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-700"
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
            {submitting ? 'Menyimpan...' : 'Simpan Dompet'}
          </button>
        </form>
      </div>
    </div>
  );
}
