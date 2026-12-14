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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tambah Dompet Baru"
        className="w-full max-w-md rounded-t-3xl border border-zinc-800 bg-[#18181B] p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-100">Tambah Dompet Baru</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal dompet"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Nama Dompet</label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: BCA Tabungan / GoPay"
              className="w-full rounded-xl border border-zinc-800 bg-[#0F0F11] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Jenis Dompet</label>
            <div className="grid grid-cols-3 gap-2">
              {WALLET_TYPES.map((wt) => (
                <button
                  key={wt.value}
                  type="button"
                  onClick={() => setType(wt.value)}
                  className={`rounded-xl border px-2 py-2 text-xs font-medium transition ${
                    type === wt.value
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                      : 'border-zinc-800 bg-[#0F0F11] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {wt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Saldo Awal (opsional)</label>
            <div className="flex items-center rounded-xl border border-zinc-800 bg-[#0F0F11] px-3.5 py-2.5 focus-within:border-[#D4AF37]">
              <span className="mr-2 text-sm font-semibold text-zinc-500">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={balanceText}
                onChange={(e) => setBalanceText(formatThousandInput(e.target.value))}
                placeholder="0"
                className="w-full bg-transparent text-base font-bold tabular-nums text-zinc-100 placeholder:text-zinc-700 focus:outline-none"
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
            {submitting ? 'Menyimpan...' : 'Simpan Dompet'}
          </button>
        </form>
      </div>
    </div>
  );
}
