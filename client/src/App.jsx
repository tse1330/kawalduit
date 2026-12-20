import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import WalletStrip from './components/WalletStrip';
import AnalyticsSection from './components/AnalyticsSection';
import FilterBar from './components/FilterBar';
import TransactionList from './components/TransactionList';
import TransactionModal from './components/TransactionModal';
import TransferModal from './components/TransferModal';
import WalletModal from './components/WalletModal';
import BudgetSection from './components/BudgetSection';
import BudgetModal from './components/BudgetModal';
import BudgetAlertToast from './components/BudgetAlertToast';
import PinLockScreen from './components/PinLockScreen';
import AdminModal from './components/AdminModal';
import AvatarModal from './components/AvatarModal';
import UsernameModal from './components/UsernameModal';
import {
  clearAuthSession,
  createTransaction,
  createWallet,
  deleteWallet,
  deleteBudget,
  fetchBudgets,
  fetchSummary,
  fetchTransactions,
  fetchWallets,
  saveBudget,
  setUnauthorizedHandler,
} from './lib/api';
import { exportTransactionsCsv } from './lib/csv';
import {
  installAudioUnlockListeners,
  playBudgetAlertChime,
  unlockAudio,
} from './lib/budgetAlertAudio';
import { getNewlyExceededBudgets, resetBudgetAlertState } from './lib/budgetAlerts';
import { formatMonthLabel, getCurrentMonth, shiftMonth } from './lib/format';
import {
  applyThemeToDocument,
  getStoredTheme,
  getThemeMeta,
  saveTheme,
} from './lib/themes';

const INITIAL_FILTERS = {
  type: '',
  category: '',
  wallet_id: '',
  search: '',
};

const HIDE_BALANCE_STORAGE_KEY = 'kawalduit_hide_balance';
const AUTO_LOCK_MS = 43_200_000;
const AUTO_LOCK_SECONDS = AUTO_LOCK_MS / 1000;
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];

function getInitialHideBalance() {
  try {
    return localStorage.getItem(HIDE_BALANCE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function Dashboard({
  onLock,
  theme,
  onSelectTheme,
  idleSecondsLeft,
  username,
  onUsernameUpdated,
}) {
  const [month, setMonth] = useState(getCurrentMonth);
  const [days, setDays] = useState(14);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [hideBalance, setHideBalance] = useState(getInitialHideBalance);

  const [wallets, setWallets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgetAlerts, setBudgetAlerts] = useState([]);

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [usernameModalOpen, setUsernameModalOpen] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 220);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => installAudioUnlockListeners(), []);

  function handleToggleHideBalance() {
    setHideBalance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_BALANCE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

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
      setIsOwner(Boolean(summaryRes?.user?.isOwner));
      setAvatarUrl(summaryRes?.user?.avatarUrl || null);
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
    if (loadingDashboard || !summary) return;
    const newAlerts = getNewlyExceededBudgets(budgets, summary, username);
    if (newAlerts.length === 0) return;
    setBudgetAlerts((current) => [...current, ...newAlerts]);
    void playBudgetAlertChime();
  }, [budgets, loadingDashboard, summary, username]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  async function refreshAll() {
    await Promise.all([loadWalletsAndSummary(), loadTransactions()]);
  }

  async function handleCreateTransaction(payload) {
    await createTransaction(payload);
    await refreshAll();
  }

  async function handleCreateWallet(payload) {
    await createWallet(payload);
    await refreshAll();
  }

  async function handleDeleteWallet(walletId) {
    await deleteWallet(walletId);
    if (String(filters.wallet_id) === String(walletId)) {
      handleFilterChange({ wallet_id: '' });
    }
    await refreshAll();
  }

  async function handleSaveBudget(payload) {
    const result = await saveBudget(payload);
    if (result?.budget?.id) resetBudgetAlertState(username, result.budget.id);
    await loadWalletsAndSummary();
  }

  async function handleDeleteBudget(id) {
    await deleteBudget(id);
    resetBudgetAlertState(username, id);
    await loadWalletsAndSummary();
  }

  const dismissBudgetAlerts = useCallback(() => setBudgetAlerts([]), []);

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

  const activeTheme = getThemeMeta(theme);

  return (
    <div className="kd-app-shell relative">
      {/* Radikal Gore crimson vignette overlay */}
      <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

      <Header
        onLock={onLock}
        theme={theme}
        onSelectTheme={onSelectTheme}
        idleSecondsLeft={idleSecondsLeft}
        username={username}
        avatarUrl={avatarUrl}
        isOwner={isOwner}
        onOpenAdmin={() => setAdminModalOpen(true)}
        onOpenAvatarModal={() => setAvatarModalOpen(true)}
        onEditUsername={() => setUsernameModalOpen(true)}
      />

      <div className="relative z-10 mx-auto max-w-6xl lg:my-6 lg:px-4">
        <div className="rpg-window-frame">
          <main className="space-y-6 px-4 py-5 sm:px-6 sm:py-6">
            {errorMsg && (
              <div className="pixel-card-sm bg-rose-600 px-4 py-3 font-mono text-xs font-bold text-white">
                {errorMsg}
              </div>
            )}

            <SummaryCards
              summary={summary}
              loading={loadingDashboard}
              hideBalance={hideBalance}
              onToggleHideBalance={handleToggleHideBalance}
              walletsCount={wallets.length}
              budgets={budgets}
              theme={theme}
              onQuickAddTx={() => setTxModalOpen(true)}
              onQuickTransfer={() => setTransferModalOpen(true)}
              onOpenBudgetModal={() => {
                setEditingBudget(null);
                setBudgetModalOpen(true);
              }}
            />

            <WalletStrip
              wallets={wallets}
              selectedWalletId={filters.wallet_id}
              hideBalance={hideBalance}
              onSelectWallet={(walletId) => handleFilterChange({ wallet_id: walletId })}
              onAddWallet={() => setWalletModalOpen(true)}
              onOpenTransfer={() => setTransferModalOpen(true)}
              onDeleteWallet={handleDeleteWallet}
            />

            <AnalyticsSection summary={summary} days={days} onDaysChange={setDays} theme={theme} />

            <section className="space-y-3.5">
              <FilterBar
                filters={filters}
                wallets={wallets}
                month={month}
                onMonthChange={setMonth}
                onChange={handleFilterChange}
                onReset={() => setFilters(INITIAL_FILTERS)}
              />
              <TransactionList
                transactions={transactions}
                loading={loadingTransactions}
              />
            </section>
          </main>
        </div>
      </div>

      <BudgetAlertToast alerts={budgetAlerts} onDismiss={dismissBudgetAlerts} />

      <TransactionModal
        isOpen={txModalOpen}
        wallets={wallets}
        onClose={() => setTxModalOpen(false)}
        onSubmit={handleCreateTransaction}
      />

      <TransferModal
        isOpen={transferModalOpen}
        wallets={wallets}
        hideBalance={hideBalance}
        onClose={() => setTransferModalOpen(false)}
        onSubmit={handleCreateTransaction}
      />

      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        onSubmit={handleCreateWallet}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        editingBudget={editingBudget}
        budgets={budgets}
        existingCategories={budgets.map((b) => b.category)}
        onClose={() => {
          setBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        onSubmit={handleSaveBudget}
        onDelete={handleDeleteBudget}
      />

      <AdminModal isOpen={adminModalOpen} onClose={() => setAdminModalOpen(false)} />

      <AvatarModal
        isOpen={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        username={username}
        currentAvatarUrl={avatarUrl}
        onSaved={(nextUrl) => setAvatarUrl(nextUrl)}
      />

      <UsernameModal
        isOpen={usernameModalOpen}
        username={username}
        onClose={() => setUsernameModalOpen(false)}
        onSaved={onUsernameUpdated}
      />

    </div>
  );
}

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeUser, setActiveUser] = useState('');
  const [theme, setTheme] = useState(getStoredTheme);
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(AUTO_LOCK_SECONDS);
  const lockDeadlineRef = useRef(Date.now() + AUTO_LOCK_MS);

  useEffect(() => {
    const activeTheme = saveTheme(theme, activeUser);
    applyThemeToDocument(activeTheme);
    if (activeTheme !== theme) {
      setTheme(activeTheme);
    }
  }, [activeUser, theme]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setActiveUser('');
      setIsUnlocked(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const handleLock = useCallback(() => {
    clearAuthSession();
    setActiveUser('');
    setIsUnlocked(false);
  }, []);

  useEffect(() => {
    if (!isUnlocked) {
      setIdleSecondsLeft(AUTO_LOCK_SECONDS);
      return;
    }

    lockDeadlineRef.current = Date.now() + AUTO_LOCK_MS;
    setIdleSecondsLeft(AUTO_LOCK_SECONDS);

    function resetIdleTimer() {
      lockDeadlineRef.current = Date.now() + AUTO_LOCK_MS;
      setIdleSecondsLeft((prev) => (prev === AUTO_LOCK_SECONDS ? prev : AUTO_LOCK_SECONDS));
    }

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, resetIdleTimer, { passive: true, capture: true });
    }

    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((lockDeadlineRef.current - Date.now()) / 1000));
      if (remaining <= 0) {
        window.clearInterval(intervalId);
        handleLock();
        return;
      }
      setIdleSecondsLeft((prev) => (prev === remaining ? prev : remaining));
    }, 500);

    return () => {
      window.clearInterval(intervalId);
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, resetIdleTimer, { capture: true });
      }
    };
  }, [isUnlocked, handleLock]);

  function handleSelectTheme(nextTheme) {
    setTheme(saveTheme(nextTheme, activeUser));
  }

  if (!isUnlocked) {
    return (
      <PinLockScreen
        theme={theme}
        onUnlock={(unlockedUsername) => {
          const username = unlockedUsername || '';
          setActiveUser(username);
          setTheme(getStoredTheme(username));
          setIsUnlocked(true);
        }}
      />
    );
  }

  return (
    <Dashboard
      onLock={handleLock}
      theme={theme}
      onSelectTheme={handleSelectTheme}
      idleSecondsLeft={idleSecondsLeft}
      username={activeUser}
      onUsernameUpdated={setActiveUser}
    />
  );
}
