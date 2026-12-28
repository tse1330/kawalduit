import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { DEFAULT_CATEGORIES, TRANSACTION_TABS } from '../lib/constants';
import {
  formatCompactRupiah,
  formatThousandInput,
  parseRupiahInput,
  toDateTimeLocalValue,
} from '../lib/format';
import { unlockAudio } from '../lib/budgetAlertAudio';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

// Keyword rules for Smart Auto-Kategori when typing note/title
const CATEGORY_RULES = [
  {
    type: 'TRANSFER',
    keywords: ['tf', 'transfer', 'kirim'],
  },
  {
    category: 'Transport & Bensin',
    keywords: ['gojek', 'grab', 'bensin', 'ojol', 'parkir', 'tol', 'kereta', 'mrt', 'bus'],
  },
  {
    category: 'Makan & Kopi',
    keywords: [
      'kopi',
      'makan',
      'mie',
      'nasi',
      'bakso',
      'ayam',
      'sate',
      'minum',
      'jajan',
      'sarapan',
      'warung',
      'cafe',
      'kafe',
      'resto',
    ],
  },
  {
    category: 'Tagihan & Kuota',
    keywords: [
      'pulsa',
      'kuota',
      'listrik',
      'pln',
      'wifi',
      'internet',
      'pdam',
      'bpjs',
      'tagihan',
      'token',
      'sewa',
      'kos',
    ],
  },
  {
    category: 'Belanja',
    keywords: ['belanja', 'shopee', 'tokped', 'tokopedia', 'lazada', 'indomaret', 'alfamart'],
  },
];

function detectCategoryFromNote(text) {
  const normalized = String(text || '').toLowerCase().trim();
  if (!normalized) return null;
  const words = normalized.split(/\s+/);
  for (const rule of CATEGORY_RULES) {
    const matched = rule.keywords.some((kw) =>
      kw.length <= 2 ? words.includes(kw) : normalized.includes(kw)
    );
    if (matched) return rule;
  }
  return null;
}

function buildQuickPresets(transactions = [], wallets = []) {
  const validWalletIds = new Set(wallets.map((w) => Number(w.id)));
  const counts = new Map();

  for (const tx of transactions) {
    if (!tx || !tx.amount || tx.type === 'TRANSFER') continue;
    if (!validWalletIds.has(Number(tx.wallet_id))) continue;
    const title = String(tx.note || tx.category || '').trim();
    if (!title) continue;
    const key = `${tx.type}|${title.toLowerCase()}|${tx.category}|${Math.round(Number(tx.amount))}|${tx.wallet_id}`;
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, {
        key,
        count: 1,
        type: tx.type,
        note: title,
        amount: Math.round(Number(tx.amount)),
        category: tx.category || DEFAULT_CATEGORIES[0],
        wallet_id: Number(tx.wallet_id),
      });
    }
  }

  return Array.from(counts.values())
    .filter((preset) => preset.count > 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export default function TransactionModal({
  isOpen,
  wallets,
  transactions = [],
  onClose,
  onSubmit,
}) {
  const [type, setType] = useState('EXPENSE');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const manualCategoryRef = useRef(false);
  const autoCategoryTimerRef = useRef(null);
  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen);
  const activeTabIndex = Math.max(
    0,
    TRANSACTION_TABS.findIndex((tab) => tab.value === type)
  );

  const quickPresets = useMemo(
    () => buildQuickPresets(transactions, wallets),
    [transactions, wallets]
  );

  useEffect(() => () => {
    if (autoCategoryTimerRef.current) {
      window.clearTimeout(autoCategoryTimerRef.current);
      autoCategoryTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setType('EXPENSE');
    setAmountText('');
    setCategory(DEFAULT_CATEGORIES[0]);
    const firstId = wallets[0]?.id ? String(wallets[0].id) : '';
    const secondId = wallets[1]?.id ? String(wallets[1].id) : '';
    setWalletId(firstId);
    setToWalletId(secondId);
    setDate(toDateTimeLocalValue());
    setNote('');
    manualCategoryRef.current = false;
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

  function handleNoteChange(nextNote) {
    setNote(nextNote);
    if (autoCategoryTimerRef.current) {
      window.clearTimeout(autoCategoryTimerRef.current);
      autoCategoryTimerRef.current = null;
    }
    if (manualCategoryRef.current) return;

    autoCategoryTimerRef.current = window.setTimeout(() => {
      autoCategoryTimerRef.current = null;
      if (manualCategoryRef.current) return;
      const match = detectCategoryFromNote(nextNote);
      if (!match) return;

      if (match.type === 'TRANSFER') {
        if (wallets.length >= 2 && type !== 'TRANSFER') {
          handleTabChange('TRANSFER');
        }
        return;
      }

      if (match.category && type !== 'TRANSFER') {
        setCategory(match.category);
      }
    }, 140);
  }

  function handleSelectCategory(cat) {
    manualCategoryRef.current = true;
    setCategory(cat);
  }

  function handleApplyPreset(preset) {
    manualCategoryRef.current = true;
    setType(preset.type || 'EXPENSE');
    setNote(preset.note);
    setAmountText(formatThousandInput(String(preset.amount)));
    setCategory(preset.category);
    setWalletId(String(preset.wallet_id));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const amount = parseRupiahInput(amountText);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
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

    void unlockAudio();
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
      className="kd-modal-overlay-sheet kd-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Catat Transaksi"
        {...sheetProps}
        className="pixel-sheet kd-sheet-in max-h-[92vh] w-full max-w-lg overflow-y-auto p-5 sm:p-6"
      >
        <div
          className="kd-sheet-handle -mx-5 -mt-5 px-5 pb-3 pt-4 sm:hidden"
          {...handleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-20" />
        </div>

        <div className="kd-sheet-handle flex items-center justify-between gap-2" {...handleProps}>
          <h3 className="kd-heading-accent font-pixel text-xs font-bold uppercase sm:text-sm">
            Catat Transaksi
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

        {/* Quick-Log Preset Chips (Sering Dipakai) */}
        {quickPresets.length > 0 && (
          <div className="mt-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3 w-3 text-emerald-400" />
              <span>Sering Dipakai</span>
            </div>
            <div className="no-scrollbar kd-preset-scroll">
              {quickPresets.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="kd-preset-chip rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/50 hover:bg-emerald-500/15"
                >
                  <span>{preset.note}</span>
                  <span className="ml-1.5 text-emerald-400 tabular-nums">
                    {formatCompactRupiah(preset.amount)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          <div className="pixel-input kd-surface-alt kd-tx-segmented">
            <span
              aria-hidden="true"
              data-type={type}
              className="kd-tx-tab-indicator"
              style={{ transform: `translate3d(${activeTabIndex * 100}%, 0, 0)` }}
            />
            {TRANSACTION_TABS.map((tab) => {
              const active = type === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleTabChange(tab.value)}
                  className={`kd-tx-tab-btn rounded-lg py-2 font-pixel text-[10px] font-bold uppercase ${
                    active ? 'text-[#111827]' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            aria-label="Judul atau catatan transaksi"
            value={note}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder="Judul / catatan: Kopi pagi, Gojek, Pulsa..."
            maxLength={120}
            className="pixel-input kd-surface-alt w-full px-3.5 py-2.5 text-sm placeholder:opacity-50 focus:outline-none"
          />

          {/* Nominal */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase opacity-80">
              Nominal
            </label>
            <div className="pixel-input kd-surface-alt flex items-center px-3.5 py-2.5">
              <span className="mr-2 font-pixel text-xs opacity-60">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={amountText}
                onChange={(e) => setAmountText(formatThousandInput(e.target.value))}
                placeholder="0"
                className="w-full bg-transparent font-pixel text-lg font-bold tabular-nums placeholder:opacity-40 focus:outline-none"
              />
            </div>
          </div>

          <div key={type === 'TRANSFER' ? 'tx-transfer-fields' : 'tx-standard-fields'} className="kd-tx-tab-panel space-y-4">
            {type !== 'TRANSFER' ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase opacity-80">
                    Kategori
                  </label>
                  {!manualCategoryRef.current && note.trim() && (
                    <span className="text-[10px] font-medium text-emerald-400">Auto-kategori aktif</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DEFAULT_CATEGORIES.map((cat) => {
                    const selected = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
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
            ) : (
              <div className="kd-surface-alt rounded-xl border border-current/15 px-3.5 py-2.5 text-xs opacity-80">
                Pindahkan saldo antar dompet tanpa mempengaruhi total pemasukan atau pengeluaran.
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={type === 'TRANSFER' ? '' : 'sm:col-span-2'}>
                <label className="mb-1.5 block text-xs font-semibold uppercase opacity-80">
                  {type === 'TRANSFER' ? 'Dari Dompet' : 'Dompet'}
                </label>
                <select
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm font-semibold focus:outline-none"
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
                  <label className="mb-1.5 block text-xs font-semibold uppercase opacity-80">
                    Ke Dompet
                  </label>
                  <select
                    value={toWalletId}
                    onChange={(e) => setToWalletId(e.target.value)}
                    className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm font-semibold focus:outline-none"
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
          </div>

          {/* Date */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase opacity-80">
              Tanggal & Waktu
            </label>
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="pixel-input kd-surface-alt w-full px-3 py-2.5 text-sm font-semibold focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-600 px-3 py-2 text-xs font-bold text-white">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="pixel-btn kd-accent-btn w-full py-3 font-pixel text-xs font-bold uppercase disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : 'Catat Sekarang'}
          </button>
        </form>
      </div>
    </div>
  );
}
