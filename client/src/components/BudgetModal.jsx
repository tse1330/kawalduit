import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../lib/constants';
import { formatThousandInput, parseRupiahInput } from '../lib/format';

export default function BudgetModal({
  isOpen,
  editingBudget,
  existingCategories = [],
  onClose,
  onSubmit,
}) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [limitText, setLimitText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const categoryOptions =
    editingBudget && !EXPENSE_CATEGORIES.includes(editingBudget.category)
      ? [editingBudget.category, ...EXPENSE_CATEGORIES]
      : EXPENSE_CATEGORIES;

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingBudget) {
      setCategory(editingBudget.category);
      setLimitText(formatThousandInput(editingBudget.monthly_limit));
    } else {
      const nextAvailable =
        EXPENSE_CATEGORIES.find((cat) => !existingCategories.includes(cat)) ||
        EXPENSE_CATEGORIES[0];
      setCategory(nextAvailable);
      setLimitText('');
    }
  }, [isOpen, editingBudget, existingCategories]);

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

    const monthlyLimit = parseRupiahInput(limitText);
    if (!category) {
      setError('Kategori pengeluaran wajib dipilih.');
      return;
    }
    if (!monthlyLimit || monthlyLimit <= 0) {
      setError('Masukkan nominal batas bulanan lebih dari Rp 0.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        category,
        monthly_limit: monthlyLimit,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan budget.');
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
        aria-label={editingBudget ? 'Edit Budget Kategori' : 'Atur Budget Kategori'}
        className="pixel-sheet animate-sheet-up max-h-[92vh] w-full max-w-md overflow-y-auto bg-white p-5 text-[#111827] dark:bg-[#18181B] dark:text-zinc-100 sm:animate-none sm:p-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 bg-[#111827]/30 dark:bg-[#FACC15]/40 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <h3 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
            {editingBudget ? 'Edit Budget' : 'Atur Budget'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal budget"
            className="pixel-btn-sm bg-slate-100 p-1.5 text-[#111827] dark:bg-zinc-800 dark:text-zinc-100"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          <div>
            <label
              htmlFor="budget-category"
              className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300"
            >
              Kategori Pengeluaran
            </label>
            <select
              id="budget-category"
              value={category}
              disabled={Boolean(editingBudget)}
              onChange={(e) => setCategory(e.target.value)}
              className="pixel-input w-full bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-[#111827] focus:outline-none disabled:cursor-not-allowed disabled:opacity-70 dark:bg-[#0F0F11] dark:text-zinc-100"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="budget-limit"
              className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300"
            >
              Batas Maksimal Bulanan
            </label>
            <div className="pixel-input flex items-center bg-slate-50 px-3.5 py-2.5 dark:bg-[#0F0F11]">
              <span className="mr-2 font-pixel text-xs text-slate-500 dark:text-zinc-400">Rp</span>
              <input
                id="budget-limit"
                type="text"
                inputMode="numeric"
                autoFocus
                value={limitText}
                onChange={(e) => setLimitText(formatThousandInput(e.target.value))}
                placeholder="1.500.000"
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
            {submitting ? 'Menyimpan...' : 'Simpan Budget'}
          </button>
        </form>
      </div>
    </div>
  );
}
