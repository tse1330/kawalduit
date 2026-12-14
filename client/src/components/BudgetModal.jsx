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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingBudget ? 'Edit Budget Kategori' : 'Atur Budget Kategori'}
        className="w-full max-w-md rounded-t-3xl border border-zinc-800 bg-[#18181B] p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-100">
            {editingBudget ? 'Edit Budget Kategori' : 'Atur Budget Kategori'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal budget"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="budget-category" className="mb-1.5 block text-xs font-medium text-zinc-400">
              Kategori Pengeluaran
            </label>
            <select
              id="budget-category"
              value={category}
              disabled={Boolean(editingBudget)}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-[#0F0F11] px-3.5 py-2.5 text-sm text-zinc-100 focus:border-[#D4AF37] focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="budget-limit" className="mb-1.5 block text-xs font-medium text-zinc-400">
              Batas Maksimal Bulanan
            </label>
            <div className="flex items-center rounded-xl border border-zinc-800 bg-[#0F0F11] px-3.5 py-2.5 focus-within:border-[#D4AF37]">
              <span className="mr-2 text-sm font-semibold text-zinc-500">Rp</span>
              <input
                id="budget-limit"
                type="text"
                inputMode="numeric"
                autoFocus
                value={limitText}
                onChange={(e) => setLimitText(formatThousandInput(e.target.value))}
                placeholder="1.500.000"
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
            {submitting ? 'Menyimpan...' : 'Simpan Budget'}
          </button>
        </form>
      </div>
    </div>
  );
}
