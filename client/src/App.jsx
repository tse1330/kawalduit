import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import WalletStrip from './components/WalletStrip';
import AnalyticsSection from './components/AnalyticsSection';
import FilterBar from './components/FilterBar';
import TransactionList from './components/TransactionList';
import TransactionModal from './components/TransactionModal';
import WalletModal from './components/WalletModal';
import BudgetSection from './components/BudgetSection';
import BudgetModal from './components/BudgetModal';
import PinLockScreen from './components/PinLockScreen';
import {
  clearStoredPin,
  createTransaction,
  createWallet,
  deleteBudget,
  deleteTransaction,
  fetchBudgets,
  fetchSummary,
  fetchTransactions,
  fetchWallets,
  saveBudget,
  setUnauthorizedHandler,
  updateTransaction,
} from './lib/api';
import { exportTransactionsCsv } from './lib/csv';
import { getCurrentMonth } from './lib/format';

const INITIAL_FILTERS = {
  type: '',
  category: '',
  wallet_id: '',
  search: '',
};

function Dashboard({ onLock }) {
  const [month, setMonth] = useState(getCurrentMonth);
  const [days, setDays] = useState(14);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [wallets, setWallets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 220);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadWalletsAndSummary = useCallback(async () => {
    setLoadingDashboard(true);
    try {
      const [walletsRes, summaryRes, budgetsRes] = await Promise.all([
        fetchWallets(),
        fetchSummary(month, days),
        fetchBudgets(),
      ]);
      setWallets(walletsRes.wallets);
      setSummary(summaryRes);
      setBudgets(budgetsRes.budgets || []);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat ringkasan keuangan.');
    } finally {
      setLoadingDashboard(false);
    }
  }, [month, days]);

  const loadTransactions = useCallback(async () => {
    setLoadingTransactions(true);
    try {
      const res = await fetchTransactions({
        month,
        type: filters.type,
        category: filters.category,
        wallet_id: filters.wallet_id,
        search: debouncedSearch,
      });
      setTransactions(res.transactions);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat riwayat transaksi.');
    } finally {
      setLoadingTransactions(false);
    }
  }, [month, filters.type, filters.category, filters.wallet_id, debouncedSearch]);

  useEffect(() => {
    loadWalletsAndSummary();
  }, [loadWalletsAndSummary]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  async function refreshAll() {
    await Promise.all([loadWalletsAndSummary(), loadTransactions()]);
  }

  async function handleSaveTransaction(payload) {
    if (editingTx) {
      await updateTransaction(editingTx.id, payload);
    } else {
      await createTransaction(payload);
    }
    await refreshAll();
  }

  async function handleDeleteTransaction(id) {
    await deleteTransaction(id);
    await refreshAll();
  }

  async function handleCreateWallet(payload) {
    await createWallet(payload);
    await refreshAll();
  }

  async function handleSaveBudget(payload) {
    await saveBudget(payload);
    const budgetsRes = await fetchBudgets();
    setBudgets(budgetsRes.budgets || []);
  }

  async function handleDeleteBudget(category) {
    await deleteBudget(category);
    const budgetsRes = await fetchBudgets();
    setBudgets(budgetsRes.budgets || []);
  }

  async function handleExportCsv() {
    setExporting(true);
    try {
      const res = await fetchTransactions({ month });
      exportTransactionsCsv(res.transactions, month);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengunduh CSV.');
    } finally {
      setExporting(false);
    }
  }

  function handleFilterChange(patch) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  return (
    <div className="min-h-screen bg-[#0F0F11] pb-24 text-zinc-100">
      <Header
        month={month}
        onMonthChange={setMonth}
        onExportCsv={handleExportCsv}
        exporting={exporting}
        onLock={onLock}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6 sm:py-6">
        {errorMsg && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <SummaryCards summary={summary} loading={loadingDashboard} />

        <WalletStrip
          wallets={wallets}
          selectedWalletId={filters.wallet_id}
          onSelectWallet={(walletId) => handleFilterChange({ wallet_id: walletId })}
          onAddWallet={() => setWalletModalOpen(true)}
        />

        <AnalyticsSection summary={summary} days={days} onDaysChange={setDays} />

        <BudgetSection
          budgets={budgets}
          expenseByCategory={summary?.expenseByCategory}
          loading={loadingDashboard}
          onAddBudget={() => {
            setEditingBudget(null);
            setBudgetModalOpen(true);
          }}
          onEditBudget={(budget) => {
            setEditingBudget(budget);
            setBudgetModalOpen(true);
          }}
          onDeleteBudget={handleDeleteBudget}
        />

        <section className="space-y-3">
          <FilterBar
            filters={filters}
            wallets={wallets}
            onChange={handleFilterChange}
            onReset={() => setFilters(INITIAL_FILTERS)}
          />
          <TransactionList
            transactions={transactions}
            loading={loadingTransactions}
            onEdit={(tx) => {
              setEditingTx(tx);
              setTxModalOpen(true);
            }}
            onDelete={handleDeleteTransaction}
          />
        </section>
      </main>

      {/* Floating Action Button (+) */}
      <button
        type="button"
        onClick={() => {
          setEditingTx(null);
          setTxModalOpen(true);
        }}
        aria-label="Tambah transaksi baru"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#D4AF37] text-zinc-950 shadow-lg shadow-[#D4AF37]/25 transition hover:scale-105 hover:bg-[#E5C65C] active:scale-95 sm:bottom-8 sm:right-8"
      >
        <Plus className="h-6 w-6 stroke-[2.5]" />
      </button>

      <TransactionModal
        isOpen={txModalOpen}
        wallets={wallets}
        editingTx={editingTx}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleSaveTransaction}
      />

      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        onSubmit={handleCreateWallet}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        editingBudget={editingBudget}
        existingCategories={budgets.map((b) => b.category)}
        onClose={() => {
          setBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        onSubmit={handleSaveBudget}
      />
    </div>
  );
}

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setIsUnlocked(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  function handleLock() {
    clearStoredPin();
    setIsUnlocked(false);
  }

  if (!isUnlocked) {
    return <PinLockScreen onUnlock={() => setIsUnlocked(true)} />;
  }

  return <Dashboard onLock={handleLock} />;
}
