import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, BriefcaseBusiness, Wallet } from 'lucide-react';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import WalletStrip from './components/WalletStrip';
import WorkTracker from './components/WorkTracker';
import FilterBar from './components/FilterBar';
import TransactionList from './components/TransactionList';
import PinLockScreen from './components/PinLockScreen';
import {
  clearAuthSession,
  createTransaction,
  createWallet,
  deleteWallet,
  deleteBudget,
  fetchAuthUser,
  fetchBudgets,
  fetchSummary,
  fetchTransactions,
  fetchWallets,
  hasOfflineSession,
  isApiOffline,
  isNetworkError,
  saveBudget,
  setAuthSession,
  setUnauthorizedHandler,
} from './lib/api';
import { exportTransactionsCsv } from './lib/csv';
import {
  enqueueOfflineTransaction,
  listOfflineTransactions,
  readOfflineSessionProfile,
  removeOfflineTransaction,
  updateOfflineTransaction,
  userCacheKey,
  writeOfflineCache,
} from './lib/offlineDb.ts';
import { installAudioUnlockListeners, playBudgetAlertChime } from './lib/budgetAlertAudio';
import { getNewlyExceededBudgets, resetBudgetAlertState } from './lib/budgetAlerts';
import { getCurrentMonth, shiftMonth } from './lib/format';
import {
  applyThemeToDocument,
  getStoredTheme,
  getThemeMeta,
  getToggledTheme,
  saveTheme,
} from './lib/themes';

const AnalyticsSection = lazy(() => import('./components/AnalyticsSection'));
const TransactionModal = lazy(() => import('./components/TransactionModal'));
const TransferModal = lazy(() => import('./components/TransferModal'));
const WalletModal = lazy(() => import('./components/WalletModal'));
const BudgetModal = lazy(() => import('./components/BudgetModal'));
const BudgetAlertToast = lazy(() => import('./components/BudgetAlertToast'));
const AdminModal = lazy(() => import('./components/AdminModal'));
const AvatarModal = lazy(() => import('./components/AvatarModal'));
const UsernameModal = lazy(() => import('./components/UsernameModal'));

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

function persistOfflineCache(key, value) {
  void writeOfflineCache(key, value).catch((error) =>
    console.warn('Gagal menyimpan perubahan lokal ke cache offline.', error)
  );
}

function matchesTransactionFilters(transaction, filters, search) {
  if (filters.month && String(transaction.date).slice(0, 7) !== filters.month) return false;
  if (filters.type && transaction.type !== filters.type) return false;
  if (filters.category && transaction.category !== filters.category) return false;
  if (
    filters.wallet_id &&
    String(transaction.wallet_id) !== String(filters.wallet_id) &&
    String(transaction.to_wallet_id || '') !== String(filters.wallet_id)
  ) {
    return false;
  }
  const searchText = `${transaction.note || ''} ${transaction.category || ''}`.toLowerCase();
  return !search || searchText.includes(search.toLowerCase());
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
  const [activeView, setActiveView] = useState('money');

  const [wallets, setWallets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [prevSummary, setPrevSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgetAlerts, setBudgetAlerts] = useState([]);
  const [pendingTransactions, setPendingTransactions] = useState([]);
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [syncingCount, setSyncingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncingRef = useRef(false);
  const [themeToast, setThemeToast] = useState('');
  const toastTimerRef = useRef(null);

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
      const prevMonth = shiftMonth(month, -1);
      const [walletsRes, summaryRes, prevSummaryRes, budgetsRes] = await Promise.all([
        fetchWallets(),
        fetchSummary(month, days),
        fetchSummary(prevMonth, days).catch(() => null),
        fetchBudgets(),
      ]);
      setWallets(walletsRes.wallets);
      setSummary(summaryRes);
      setPrevSummary(prevSummaryRes);
      setIsOwner(Boolean(summaryRes?.user?.isOwner));
      setAvatarUrl(summaryRes?.user?.avatarUrl || null);
      setBudgets(budgetsRes.budgets || []);
      setIsOffline(isApiOffline());
      setErrorMsg('');
    } catch (err) {
      if (isNetworkError(err)) setIsOffline(true);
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
      const queued = await listOfflineTransactions(username);
      setPendingTransactions(queued);
      const pendingRows = queued
        .map((item) => {
          const wallet = wallets.find((entry) => entry.id === item.payload.wallet_id);
          const destinationWallet = wallets.find(
            (entry) => entry.id === item.payload.to_wallet_id
          );
          return {
            ...item.payload,
            id: `pending:${item.client_tx_id}`,
            client_tx_id: item.client_tx_id,
            sync_status: item.retryStatus,
            wallet_name: wallet?.name || 'Dompet',
            to_wallet_name: destinationWallet?.name || '',
          };
        })
        .filter((item) =>
          matchesTransactionFilters(item, filters, debouncedSearch)
        );
      setTransactions([
        ...pendingRows,
        ...res.transactions.filter(
          (transaction) =>
            !pendingRows.some((pending) => pending.client_tx_id === transaction.client_tx_id)
        ),
      ]);
      setIsOffline(isApiOffline());
      setErrorMsg('');
    } catch (err) {
      if (isNetworkError(err)) setIsOffline(true);
      setErrorMsg(err.message || 'Gagal memuat riwayat transaksi.');
    } finally {
      setLoadingTransactions(false);
    }
  }, [month, filters.type, filters.category, filters.wallet_id, debouncedSearch, username, wallets]);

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

  const refreshAll = useCallback(async () => {
    await Promise.all([loadWalletsAndSummary(), loadTransactions()]);
  }, [loadWalletsAndSummary, loadTransactions]);

  async function handleCreateTransaction(payload) {
    const clientTxId = crypto.randomUUID();
    const transaction = { ...payload, client_tx_id: clientTxId };
    try {
      await createTransaction(transaction);
      await refreshAll();
    } catch (error) {
      if (!isNetworkError(error)) throw error;

      const queuedItem = {
        client_tx_id: clientTxId,
        username,
        payload: transaction,
        queuedAt: Date.now(),
        retryStatus: 'queued',
        attempts: 0,
      };
      await enqueueOfflineTransaction(queuedItem);

      const sourceWallet = wallets.find((wallet) => wallet.id === payload.wallet_id);
      const destinationWallet = wallets.find((wallet) => wallet.id === payload.to_wallet_id);
      const pendingRow = {
        ...transaction,
        id: `pending:${clientTxId}`,
        sync_status: 'queued',
        wallet_name: sourceWallet?.name || 'Dompet',
        to_wallet_name: destinationWallet?.name || '',
      };
      const updatedWallets = wallets.map((wallet) => {
        if (wallet.id === payload.wallet_id) {
          const delta =
            payload.type === 'INCOME'
              ? payload.amount
              : payload.type === 'EXPENSE' || payload.type === 'TRANSFER'
                ? -payload.amount
                : 0;
          return { ...wallet, balance: wallet.balance + delta };
        }
        if (payload.type === 'TRANSFER' && wallet.id === payload.to_wallet_id) {
          return { ...wallet, balance: wallet.balance + payload.amount };
        }
        return wallet;
      });
      setWallets(updatedWallets);
      persistOfflineCache(userCacheKey('wallets', username), { wallets: updatedWallets });
      const showsPendingTransaction = matchesTransactionFilters(
        pendingRow,
        { ...filters, month },
        debouncedSearch
      );
      const updatedTransactions = showsPendingTransaction
        ? [pendingRow, ...transactions]
        : transactions;
      setTransactions(updatedTransactions);
      const filterKey = JSON.stringify({
        month,
        type: filters.type,
        category: filters.category,
        wallet_id: filters.wallet_id,
        search: debouncedSearch,
      });
      if (showsPendingTransaction) {
        persistOfflineCache(
          userCacheKey('transactions', username, filterKey),
          { transactions: updatedTransactions }
        );
      }
      setPendingTransactions((current) => [...current, queuedItem]);
      setIsOffline(true);
    }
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

  const syncOfflineTransactions = useCallback(async () => {
    if (syncingRef.current || !navigator.onLine) return;
    syncingRef.current = true;
    let startedSync = false;
    try {
      const queue = await listOfflineTransactions(username);
      if (queue.length === 0) return;
      startedSync = true;
      setSyncingCount(queue.length);
      setIsSyncing(true);
      for (const item of queue) {
        await updateOfflineTransaction(item.client_tx_id, {
          retryStatus: 'syncing',
          attempts: item.attempts + 1,
        });
        try {
          await createTransaction({
            ...item.payload,
            client_tx_id: item.client_tx_id,
          });
          await removeOfflineTransaction(item.client_tx_id);
        } catch (error) {
          const remaining = await listOfflineTransactions(username);
          setPendingTransactions(remaining);
          setSyncingCount(remaining.length);
          if (isNetworkError(error)) {
            await updateOfflineTransaction(item.client_tx_id, {
              retryStatus: 'queued',
              lastError: error.message,
            });
            setIsOffline(true);
            break;
          }
          await updateOfflineTransaction(item.client_tx_id, {
            retryStatus: 'failed',
            lastError: error.message || 'Gagal menyinkronkan transaksi.',
          });
          break;
        }
        const remaining = await listOfflineTransactions(username);
        setPendingTransactions(remaining);
        setSyncingCount(remaining.length);
      }
      const remaining = await listOfflineTransactions(username);
      setPendingTransactions(remaining);
      setIsOffline(isApiOffline());
      await refreshAll();
    } catch (error) {
      console.error('Gagal menyinkronkan transaksi offline.', error);
    } finally {
      if (startedSync) {
        setSyncingCount(0);
        setIsSyncing(false);
      }
      syncingRef.current = false;
    }
  }, [username, refreshAll]);

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      void syncOfflineTransactions();
      void refreshAll();
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    if (navigator.onLine) void syncOfflineTransactions();
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [syncOfflineTransactions, refreshAll]);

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

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 200);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    []
  );

  function showThemeToast(nextTheme) {
    const meta = getThemeMeta(nextTheme);
    setThemeToast(meta.toastLabel || meta.name);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setThemeToast(''), 2200);
  }

  function handleSecretToggleTheme() {
    const nextTheme = getToggledTheme(theme);
    onSelectTheme(nextTheme);
    showThemeToast(nextTheme);
  }

  function handleSelectThemeWithToast(nextTheme) {
    onSelectTheme(nextTheme);
    showThemeToast(nextTheme);
  }

  const isDeficit = Math.round(Number(summary?.netCashflow) || 0) < 0;

  return (
    <div className="kd-app-shell relative" data-deficit={isDeficit ? 'true' : 'false'}>
      {/* Ambient top mesh glow (Aura theme only; hidden in 8-bit mode via CSS) */}
      <div className="aura-mesh-glow" aria-hidden="true" />

      <Header
        onLock={onLock}
        onToggleTheme={handleSecretToggleTheme}
        theme={theme}
        hideBalance={hideBalance}
        onToggleHideBalance={handleToggleHideBalance}
        idleSecondsLeft={idleSecondsLeft}
        username={username}
        avatarUrl={avatarUrl}
        isOwner={isOwner}
        onOpenAdmin={() => setAdminModalOpen(true)}
        onOpenAvatarModal={() => setAvatarModalOpen(true)}
        onEditUsername={() => setUsernameModalOpen(true)}
        isOffline={isOffline}
        isSyncing={isSyncing}
        pendingCount={pendingTransactions.length}
        syncingCount={syncingCount}
        onSync={() => void syncOfflineTransactions()}
      />

      <div className="relative z-10 mx-auto max-w-6xl lg:my-4 lg:px-4">
        <div className="rpg-window-frame">
          <main className="space-y-6 px-4 py-4 sm:px-6 sm:py-5">
            {errorMsg && (
              <div className="pixel-card-sm bg-rose-600 px-4 py-3 text-xs font-bold text-white">
                {errorMsg}
              </div>
            )}

            <div className="flex justify-center">
              <nav aria-label="Navigasi utama" className="aura-segmented">
                {[
                  { id: 'money', label: 'Duit', Icon: Wallet },
                  { id: 'work', label: 'Kerja', Icon: BriefcaseBusiness },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={activeView === id}
                    onClick={() => setActiveView(id)}
                    className="aura-segmented-btn"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>
            </div>

            {activeView === 'money' ? (
              <>
                <SummaryCards
                  summary={summary}
                  prevSummary={prevSummary}
                  month={month}
                  loading={loadingDashboard}
                  hideBalance={hideBalance}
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
                  theme={theme}
                  onSelectWallet={(walletId) => handleFilterChange({ wallet_id: walletId })}
                  onAddWallet={() => setWalletModalOpen(true)}
                  onDeleteWallet={handleDeleteWallet}
                />

                <Suspense
                  fallback={
                    <div className="pixel-card kd-surface h-56 animate-pulse" aria-label="Memuat analitik" />
                  }
                >
                  <AnalyticsSection
                    summary={summary}
                    days={days}
                    onDaysChange={setDays}
                    hideBalance={hideBalance}
                    theme={theme}
                  />
                </Suspense>

                <section className="space-y-4">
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
                    hideBalance={hideBalance}
                    theme={theme}
                    resetKey={`${month}|${filters.search}|${filters.type}|${filters.category}|${filters.wallet_id}`}
                  />
                </section>
              </>
            ) : (
              <WorkTracker />
            )}
          </main>
        </div>
      </div>

      {themeToast && (
        <div
          role="status"
          aria-live="polite"
          className="kd-theme-toast fixed left-1/2 top-20 z-[70] -translate-x-1/2 rounded-full px-4 py-2 text-xs font-bold"
        >
          {themeToast}
        </div>
      )}

      <Suspense fallback={null}>
        {budgetAlerts.length > 0 && (
          <BudgetAlertToast alerts={budgetAlerts} onDismiss={dismissBudgetAlerts} />
        )}

        {txModalOpen && (
          <TransactionModal
            isOpen={txModalOpen}
            wallets={wallets}
            transactions={transactions}
            onClose={() => setTxModalOpen(false)}
            onSubmit={handleCreateTransaction}
          />
        )}

        {transferModalOpen && (
          <TransferModal
            isOpen={transferModalOpen}
            wallets={wallets}
            hideBalance={hideBalance}
            onClose={() => setTransferModalOpen(false)}
            onSubmit={handleCreateTransaction}
          />
        )}

        {walletModalOpen && (
          <WalletModal
            isOpen={walletModalOpen}
            onClose={() => setWalletModalOpen(false)}
            onSubmit={handleCreateWallet}
          />
        )}

        {budgetModalOpen && (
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
        )}

        {adminModalOpen && (
          <AdminModal isOpen={adminModalOpen} onClose={() => setAdminModalOpen(false)} />
        )}

        {avatarModalOpen && (
          <AvatarModal
            isOpen={avatarModalOpen}
            onClose={() => setAvatarModalOpen(false)}
            username={username}
            currentAvatarUrl={avatarUrl}
            onSaved={(nextUrl) => setAvatarUrl(nextUrl)}
            theme={theme}
            onSelectTheme={handleSelectThemeWithToast}
          />
        )}

        {usernameModalOpen && (
          <UsernameModal
            isOpen={usernameModalOpen}
            username={username}
            onClose={() => setUsernameModalOpen(false)}
            onSaved={onUsernameUpdated}
          />
        )}
      </Suspense>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          className="pixel-btn-sm kd-accent-btn fixed bottom-4 right-4 z-30 flex h-10 w-10 items-center justify-center font-mono text-base font-bold"
        >
          <ArrowUp className="h-4 w-4 stroke-[3]" />
        </button>
      )}
    </div>
  );
}

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeUser, setActiveUser] = useState('');
  const [restoringSession, setRestoringSession] = useState(true);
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

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const user = await fetchAuthUser();
        if (!active) return;
        setAuthSession(user.username, '');
        setActiveUser(user.username);
        setTheme(getStoredTheme(user.username));
        setIsUnlocked(true);
      } catch (error) {
        if (isNetworkError(error)) {
          try {
            const cachedUser = await readOfflineSessionProfile();
            if (
              active &&
              cachedUser?.username &&
              hasOfflineSession(cachedUser.username)
            ) {
              setAuthSession(cachedUser.username, '');
              setActiveUser(cachedUser.username);
              setTheme(getStoredTheme(cachedUser.username));
              setIsUnlocked(true);
            }
          } catch (cacheError) {
            console.warn('Gagal memulihkan sesi offline.', cacheError);
          }
        }
      } finally {
        if (active) setRestoringSession(false);
      }
    }
    void restoreSession();
    return () => {
      active = false;
    };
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
    if (restoringSession) {
      return (
        <div className="kd-lock-screen flex min-h-dvh items-center justify-center font-mono text-sm">
          Memeriksa sesi...
        </div>
      );
    }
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
