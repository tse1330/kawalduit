import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WALLET_TYPES } from '../lib/constants';
import { formatThousandInput, parseRupiahInput } from '../lib/format';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

export default function WalletModal({ isOpen, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('BANK');
  const [balanceText, setBalanceText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen);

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
      className="kd-modal-overlay-sheet kd-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Tambah Dompet Baru"
        {...sheetProps}
        className="pixel-sheet kd-sheet-in max-h-[92vh] w-full max-w-md overflow-y-auto p-5 sm:p-6"
      >
        <div
          className="kd-sheet-handle -mx-5 -mt-5 px-5 pb-3 pt-4 sm:hidden"
          {...handleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-25" />
        </div>

        <div className="flex items-center justify-between gap-2">
          <h3 className="kd-heading-accent font-pixel text-xs uppercase">Tambah Dompet Baru</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal dompet"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
              Nama Dompet
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: BCA Tabungan / GoPay"
              className="pixel-input kd-surface-alt w-full px-3.5 py-2.5 text-sm font-bold placeholder:opacity-50 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
              Jenis Dompet
            </label>
            <div className="grid grid-cols-3 gap-2">
              {WALLET_TYPES.map((wt) => (
                <button
                  key={wt.value}
                  type="button"
                  onClick={() => setType(wt.value)}
                  className={`border px-2 py-2 text-xs font-bold transition ${
                    type === wt.value
                      ? 'kd-accent-btn border-[color:var(--kd-border)]'
                      : 'kd-surface-alt border-current/25 opacity-80'
                  }`}
                >
                  {wt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase opacity-80">
              Saldo Awal (opsional)
            </label>
            <div className="pixel-input kd-surface-alt flex items-center px-3.5 py-2.5">
              <span className="mr-2 font-pixel text-xs opacity-60">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={balanceText}
                onChange={(e) => setBalanceText(formatThousandInput(e.target.value))}
                placeholder="0"
                className="w-full bg-transparent font-pixel text-base tabular-nums placeholder:opacity-40 focus:outline-none"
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
            {submitting ? 'Menyimpan...' : 'Simpan Dompet'}
          </button>
        </form>
      </div>
    </div>
  );
}
