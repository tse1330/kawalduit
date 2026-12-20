import React, { useEffect, useState } from 'react';
import { Trash2, Volume2, X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../lib/constants';
import { formatRupiah, formatThousandInput, parseRupiahInput } from '../lib/format';
import { playBudgetAlertChime, unlockAudio } from '../lib/budgetAlertAudio';

export default function BudgetModal({
  isOpen,
  editingBudget,
  budgets = [],
  existingCategories = [],
  onClose,
  onSubmit,
  onDelete,
}) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [limitText, setLimitText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [testingSound, setTestingSound] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
  const [deletingBudgetId, setDeletingBudgetId] = useState(null);

  const categoryOptions =
    editingBudget && !EXPENSE_CATEGORIES.includes(editingBudget.category)
      ? [editingBudget.category, ...EXPENSE_CATEGORIES]
      : EXPENSE_CATEGORIES;

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setConfirmingDeleteId(null);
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

  async function handleDelete(budget) {
    setError('');
    setDeletingBudgetId(budget.id);
    try {
      await onDelete(budget.id);
      setConfirmingDeleteId(null);
      if (editingBudget?.id === budget.id) onClose();
    } catch (err) {
      setError(err.message || 'Gagal menghapus target budget.');
    } finally {
      setDeletingBudgetId(null);
    }
  }

  async function handleTestSound() {
    void unlockAudio();
    setTestingSound(true);
    try {
      await playBudgetAlertChime();
    } finally {
      setTestingSound(false);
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
        className="pixel-sheet animate-sheet-up max-h-[92vh] w-full max-w-md overflow-y-auto p-5 sm:animate-none sm:p-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 bg-current opacity-25 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <h3 className="kd-heading-accent font-pixel text-xs uppercase">
            {editingBudget ? 'Edit Budget' : 'Atur Budget'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal budget"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 font-mono">
          <div>
            <label
              htmlFor="budget-category"
              className="mb-1.5 block text-xs font-bold uppercase opacity-80"
            >
              Kategori Pengeluaran
            </label>
            <select
              id="budget-category"
              value={category}
              disabled={Boolean(editingBudget)}
              onChange={(e) => setCategory(e.target.value)}
              className="pixel-input kd-surface-alt w-full px-3.5 py-2.5 text-sm font-bold focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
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
              className="mb-1.5 block text-xs font-bold uppercase opacity-80"
            >
              Batas Maksimal Bulanan
            </label>
            <div className="pixel-input kd-surface-alt flex items-center px-3.5 py-2.5">
              <span className="mr-2 font-pixel text-xs opacity-60">Rp</span>
              <input
                id="budget-limit"
                type="text"
                inputMode="numeric"
                autoFocus
                value={limitText}
                onChange={(e) => setLimitText(formatThousandInput(e.target.value))}
                placeholder="1.500.000"
                className="w-full bg-transparent font-pixel text-base tabular-nums placeholder:opacity-40 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="border-2 border-black/40 bg-rose-600 px-3 py-2 text-xs font-bold text-white">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting || deletingBudgetId !== null || testingSound}
              className="pixel-btn kd-accent-btn min-w-0 flex-1 py-3 font-pixel text-xs uppercase disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Budget'}
            </button>
            <button
              type="button"
              onClick={handleTestSound}
              disabled={testingSound || submitting || deletingBudgetId !== null}
              className="pixel-btn-sm kd-surface-alt inline-flex shrink-0 items-center gap-1.5 px-3 font-mono text-xs font-bold disabled:opacity-50"
            >
              <Volume2 className="h-4 w-4" />
              {testingSound ? 'Memutar...' : 'Tes Suara'}
            </button>
          </div>
        </form>

        <section aria-label="Target budget aktif" className="mt-5 space-y-2 font-mono">
          <h4 className="text-xs font-bold uppercase opacity-80">Target aktif</h4>
          {budgets.length === 0 ? (
            <p className="kd-surface-alt border border-current/20 px-3 py-2 text-xs opacity-75">
              Belum ada target budget.
            </p>
          ) : (
            <ul className="space-y-2">
              {budgets.map((budget) => (
                <li
                  key={budget.id}
                  className="kd-surface-alt flex items-center justify-between gap-2 border border-current/20 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold">{budget.category}</p>
                    <p className="mt-0.5 opacity-75">{formatRupiah(budget.monthly_limit)}</p>
                  </div>
                  {confirmingDeleteId === budget.id ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={deletingBudgetId !== null}
                        onClick={() => handleDelete(budget)}
                        className="pixel-btn-sm kd-surface-alt px-2 py-1 font-bold disabled:opacity-50"
                      >
                        {deletingBudgetId === budget.id ? 'Menghapus...' : 'Ya, hapus'}
                      </button>
                      <button
                        type="button"
                        disabled={deletingBudgetId !== null}
                        onClick={() => setConfirmingDeleteId(null)}
                        className="pixel-btn-sm kd-surface-alt px-2 py-1 font-bold disabled:opacity-50"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={deletingBudgetId !== null}
                      onClick={() => setConfirmingDeleteId(budget.id)}
                      aria-label={`Hapus target budget ${budget.category}`}
                      className="pixel-btn-sm kd-surface-alt inline-flex shrink-0 items-center gap-1 px-2 py-1 font-bold disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus target</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
