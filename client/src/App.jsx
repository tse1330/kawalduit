import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, BriefcaseBusiness, Coffee, Megaphone, Wallet, X } from 'lucide-react';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import WalletStrip from './components/WalletStrip';
import FilterBar from './components/FilterBar';
import TransactionList from './components/TransactionList';
import PinLockScreen from './components/PinLockScreen';
import LaunchSplash from './components/LaunchSplash';
import {
  clearAuthSession,
  createTransaction,
  createWallet,
  deleteWallet,
  deleteBudget,
  fetchAnnouncement,
  fetchAuthUser,
  fetchBudgets,
  fetchSummary,
  fetchTransactions,
  fetchWallets,
  hasOfflineSession,
  isApiOffline,
  isNetworkError,
  reconcileWallets,
  saveBudget,
  setAuthSession,
  setUnauthorizedHandler,
} from './lib/api';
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
  getStoredAuraMode,
  getStoredTheme,
  getThemeMeta,
  getToggledTheme,
  saveAuraMode,
  saveTheme,
} from './lib/themes';

const loadTransactionModal = () => import('./components/TransactionModal');
const loadTransferModal = () => import('./components/TransferModal');
const loadWalletModal = () => import('./components/WalletModal');
const loadBudgetModal = () => import('./components/BudgetModal');
const loadAvatarModal = () => import('./components/AvatarModal');
const loadSettingsModal = () => import('./components/SettingsModal');

const AnalyticsSection = lazy(() => import('./components/AnalyticsSection'));
const WorkTracker = lazy(() => import('./components/WorkTracker'));
const TransactionModal = lazy(loadTransactionModal);
const TransferModal = lazy(loadTransferModal);
const WalletModal = lazy(loadWalletModal);
const BudgetModal = lazy(loadBudgetModal);
const BudgetAlertToast = lazy(() => import('./components/BudgetAlertToast'));
const AdminModal = lazy(() => import('./components/AdminModal'));
const AvatarModal = lazy(loadAvatarModal);
const UsernameModal = lazy(() => import('./components/UsernameModal'));
const SettingsModal = lazy(loadSettingsModal);
const PinSecurityModal = lazy(() => import('./components/PinSecurityModal'));

const prefetchTxModal = () => void loadTransactionModal();
const prefetchTransferModal = () => void loadTransferModal();
const prefetchWalletModal = () => void loadWalletModal();
const prefetchBudgetModal = () => void loadBudgetModal();
const prefetchAvatarModal = () => void loadAvatarModal();
const prefetchSettingsModal = () => void loadSettingsModal();

const NAV_TABS = [
  { id: 'money', label: 'Duit', Icon: Wallet },
  { id: 'work', label: 'Kerja', Icon: BriefcaseBusiness },
];

const INITIAL_FILTERS = {
  type: '',
  category: '',
  wallet_id: '',
  search: '',
};

const HIDE_BALANCE_STORAGE_KEY = 'kawalduit_hide_balance';
const DISMISSED_ANNOUNCEMENT_KEY = 'kd_dismissed_announcement';
const AUTO_LOCK_MS = 60_000;
const AUTO_LOCK_SECONDS = AUTO_LOCK_MS / 1000;
const ACTIVITY_THROTTLE_MS = 1_000;
const ACTIVITY_EVENTS = ['pointerdown', 'touchstart', 'keydown', 'scroll', 'mousemove'];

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
  auraMode,
  onToggleAuraMode,
  idleSecondsLeft,
  username,
  displayName,
  recoveryCode,
  onRecoveryCodeLoaded,
  onAccountUpdated,
  onInitialReady,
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
  const [errorMsg, setErrorMsg] = useState('');
  const initialReadyNotifiedRef = useRef(false);

  const [activeSheet, setActiveSheet] = useState(null);
  const [editingBudget, setEditingBudget] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [announcement, setAnnouncement] = useState(null);
  const [dismissedAnnouncementAt, setDismissedAnnouncementAt] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED_ANNOUNCEMENT_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 220);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => installAudioUnlockListeners(), []);

  useEffect(() => {
    let active = true;
    fetchAnnouncement()
      .then((res) => {
        if (active) setAnnouncement(res?.announcement || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleDismissAnnouncement = useCallback(() => {
    const key = announcement?.updatedAt || announcement?.message || '';
    setDismissedAnnouncementAt(key);
    try {
      localStorage.setItem(DISMISSED_ANNOUNCEMENT_KEY, key);
    } catch {
      // Ignore storage errors
    }
  }, [announcement]);

  const handleAnnouncementChange = useCallback((nextAnnouncement) => {
    setAnnouncement(nextAnnouncement || null);
    if (nextAnnouncement) {
      setDismissedAnnouncementAt('');
      try {
        localStorage.removeItem(DISMISSED_ANNOUNCEMENT_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const handleToggleHideBalance = useCallback(() => {
    setHideBalance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_BALANCE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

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
      setWallets(walletsRes?.wallets || []);
      setSummary(summaryRes || null);
      setPrevSummary(prevSummaryRes || null);
      setIsOwner(Boolean(summaryRes?.user?.isOwner));
      setAvatarUrl(summaryRes?.user?.avatarUrl || null);
      if (summaryRes?.user?.displayName !== undefined) {
        onAccountUpdated(summaryRes?.user?.username || username, summaryRes?.user?.displayName || null);
      }
      setBudgets(budgetsRes?.budgets || []);
      setIsOffline(isApiOffline());
      setErrorMsg('');
    } catch (err) {
      if (isNetworkError(err)) setIsOffline(true);
      setErrorMsg(err.message || 'Gagal memuat ringkasan keuangan.');
    } finally {
      setLoadingDashboard(false);
      if (!initialReadyNotifiedRef.current) {
        initialReadyNotifiedRef.current = true;
        onInitialReady?.();
      }
    }
  }, [month, days, onAccountUpdated, onInitialReady, username]);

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

  const syncOfflineTransactions = useCallback(async ({ forcePull = false } = {}) => {
    if (syncingRef.current || !navigator.onLine) return;
    syncingRef.current = true;
    let startedSync = false;
    try {
      const queue = await listOfflineTransactions(username);
      if (queue.length === 0 && !forcePull) return;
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
      void syncOfflineTransactions({ forcePull: true });
    };
    const handleVisibilityResume = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void syncOfflineTransactions({ forcePull: true });
      }
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityResume);
    if (navigator.onLine) void syncOfflineTransactions();
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityResume);
    };
  }, [syncOfflineTransactions]);

  const handleFilterChange = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleDeleteWallet = useCallback(async (walletId) => {
    await deleteWallet(walletId);
    setFilters((prev) =>
      String(prev.wallet_id) === String(walletId) ? { ...prev, wallet_id: '' } : prev
    );
    await refreshAll();
  }, [refreshAll]);

  const handleSelectWallet = useCallback(
    (walletId) => handleFilterChange({ wallet_id: walletId }),
    [handleFilterChange]
  );

  useEffect(() => {
    const warmUp = () => {
      prefetchTxModal();
      prefetchTransferModal();
      prefetchBudgetModal();
      prefetchWalletModal();
      prefetchAvatarModal();
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warmUp, { timeout: 1500 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warmUp, 600);
    return () => window.clearTimeout(timer);
  }, []);

  const showToast = useCallback((message) => {
    setThemeToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setThemeToast(''), 2200);
  }, []);

  const closeSheet = useCallback((sheetId) => {
    setActiveSheet((prev) => (sheetId && prev !== sheetId ? prev : null));
    if (!sheetId || sheetId === 'budget') {
      setEditingBudget(null);
    }
  }, []);

  const handleQuickAddTx = useCallback(() => setActiveSheet('tx'), []);
  const handleQuickTransfer = useCallback(() => {
    if (wallets.length < 2) {
      showToast('Tambahkan minimal 2 dompet untuk transfer');
      return;
    }
    setActiveSheet('transfer');
  }, [wallets.length, showToast]);
  const handleOpenBudgetModal = useCallback(() => {
    setEditingBudget(null);
    setActiveSheet('budget');
  }, []);
  const handleAddWallet = useCallback(() => setActiveSheet('wallet'), []);
  const handleOpenSettings = useCallback(() => setActiveSheet('settings'), []);
  const handleOpenAvatarModal = useCallback(() => setActiveSheet('avatar'), []);
  const handleEditUsername = useCallback(() => setActiveSheet('username'), []);
  const handleOpenPinSecurity = useCallback(() => setActiveSheet('pin-security'), []);
  const handleClosePinSecurity = useCallback(() => closeSheet('pin-security'), [closeSheet]);
  const handleOpenAdmin = useCallback(() => {
    if (isOwner) setActiveSheet('admin');
  }, [isOwner]);

  const existingBudgetCategories = useMemo(
    () => budgets.map((b) => b.category),
    [budgets]
  );

  const txResetKey = useMemo(
    () => `${month}|${filters.search}|${filters.type}|${filters.category}|${filters.wallet_id}`,
    [month, filters.search, filters.type, filters.category, filters.wallet_id]
  );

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

  const showThemeToast = useCallback((nextTheme) => {
    const meta = getThemeMeta(nextTheme);
    setThemeToast(meta.toastLabel || meta.name);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setThemeToast(''), 2200);
  }, []);

  const handleSecretToggleTheme = useCallback(() => {
    const nextTheme = getToggledTheme(theme);
    onSelectTheme(nextTheme);
    showThemeToast(nextTheme);
  }, [theme, onSelectTheme, showThemeToast]);

  const handleSelectThemeWithToast = useCallback(
    (nextTheme) => {
      onSelectTheme(nextTheme);
      showThemeToast(nextTheme);
    },
    [onSelectTheme, showThemeToast]
  );

  const handleSyncClick = useCallback(async () => {
    await syncOfflineTransactions({ forcePull: true });
    if (!isApiOffline()) showToast('Data tersinkron dengan D1');
  }, [syncOfflineTransactions, showToast]);

  const handleReconcileWallets = useCallback(async () => {
    const result = await reconcileWallets();
    if (Array.isArray(result?.wallets)) {
      setWallets(result.wallets);
    }
    await refreshAll();
    const updatedCount = Number(result?.updatedCount || 0);
    showToast(
      updatedCount > 0
        ? `${updatedCount} saldo dompet diperbarui`
        : 'Semua saldo dompet sudah konsisten'
    );
  }, [refreshAll, showToast]);

  const isDeficit = Math.round(Number(summary?.netCashflow) || 0) < 0;

  return (
    <div className="kd-app-shell relative" data-deficit={isDeficit ? 'true' : 'false'}>
      <div className="aura-mesh-glow" aria-hidden="true" />

      <Header
        onLock={onLock}
        onToggleTheme={handleSecretToggleTheme}
        theme={theme}
        idleSecondsLeft={idleSecondsLeft}
        username={username}
        displayName={displayName}
        avatarUrl={avatarUrl}
        onOpenAvatarModal={handleOpenAvatarModal}
        onPrefetchAvatarModal={prefetchAvatarModal}
        pinEnabled
        onOpenPinSecurity={handleOpenPinSecurity}
        isOffline={isOffline}
        isSyncing={isSyncing}
        pendingCount={pendingTransactions.length}
        syncingCount={syncingCount}
        onSync={handleSyncClick}
      />

      <div className="relative z-10 mx-auto max-w-6xl lg:my-4 lg:px-4">
        <div className="rpg-window-frame">
          <main className="space-y-6 px-4 py-4 sm:px-6 sm:py-5">
            {errorMsg && (
              <div className="pixel-card-sm bg-rose-600 px-4 py-3 text-xs font-bold text-white">
                {errorMsg}
              </div>
            )}

            {announcement?.message &&
              dismissedAnnouncementAt !== (announcement.updatedAt || announcement.message) && (
                <div
                  role="status"
                  className="pixel-card-sm kd-surface-alt flex items-start justify-between gap-2.5 border-emerald-500/40 px-3.5 py-2.5 font-mono text-xs"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <p className="break-words font-bold">{announcement.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDismissAnnouncement}
                    aria-label="Tutup pengumuman"
                    className="shrink-0 rounded p-0.5 opacity-70 transition hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

            <div className="flex justify-center">
              <nav aria-label="Navigasi utama" className="aura-segmented">
                <span
                  aria-hidden="true"
                  className="aura-segmented-indicator"
                  style={{
                    transform:
                      activeView === 'work' ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
                  }}
                />
                {NAV_TABS.map(({ id, label, Icon }) => (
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

            <div key={activeView} className="kd-tab-panel space-y-6">
              {activeView === 'money' ? (
                <>
                  <SummaryCards
                    summary={summary}
                    prevSummary={prevSummary}
                    month={month}
                    loading={loadingDashboard}
                    hideBalance={hideBalance}
                    onToggleHideBalance={handleToggleHideBalance}
                    walletsCount={wallets.length}
                    budgets={budgets}
                    theme={theme}
                    onQuickAddTx={handleQuickAddTx}
                    onQuickTransfer={handleQuickTransfer}
                    onOpenBudgetModal={handleOpenBudgetModal}
                    onPrefetchTx={prefetchTxModal}
                    onPrefetchTransfer={prefetchTransferModal}
                    onPrefetchBudget={prefetchBudgetModal}
                  />

                  <WalletStrip
                    wallets={wallets}
                    selectedWalletId={filters.wallet_id}
                    hideBalance={hideBalance}
                    theme={theme}
                    onSelectWallet={handleSelectWallet}
                    onAddWallet={handleAddWallet}
                    onPrefetchAddWallet={prefetchWalletModal}
                    onDeleteWallet={handleDeleteWallet}
                  />

                  <Suspense
                    fallback={
                      <div className="pixel-card kd-surface h-56 animate-pulse motion-reduce:animate-none" aria-label="Memuat analitik" />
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
                      onReset={handleResetFilters}
                    />
                    <TransactionList
                      transactions={transactions}
                      loading={loadingTransactions}
                      hideBalance={hideBalance}
                      theme={theme}
                      resetKey={txResetKey}
                    />
                  </section>
                </>
              ) : (
                <Suspense
                  fallback={
                    <div className="pixel-card kd-surface h-56 animate-pulse motion-reduce:animate-none" aria-label="Memuat catatan kerja" />
                  }
                >
                  <WorkTracker />
                </Suspense>
              )}
            </div>
          </main>

          <footer className="flex items-center justify-center px-4 pb-5 pt-1 sm:px-6">
            <a
              href="https://saweria.co/kawalduit"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Support KawalDuit via Saweria"
              className="pixel-btn-sm kd-surface-alt inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-bold opacity-80 transition hover:opacity-100"
            >
              <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Support</span>
            </a>
          </footer>
        </div>
      </div>

      {themeToast && (
        <div
          role="status"
          aria-live="polite"
          className="kd-theme-toast kd-popover-in fixed left-1/2 top-20 z-[70] -translate-x-1/2 rounded-full px-4 py-2 text-xs font-bold"
        >
          {themeToast}
        </div>
      )}

      <Suspense fallback={null}>
        {budgetAlerts.length > 0 && (
          <BudgetAlertToast alerts={budgetAlerts} onDismiss={dismissBudgetAlerts} />
        )}

        {(() => {
          switch (activeSheet) {
            case 'tx':
              return (
                <TransactionModal
                  key="sheet-tx"
                  isOpen
                  wallets={wallets}
                  transactions={transactions}
                  onClose={() => closeSheet('tx')}
                  onSubmit={handleCreateTransaction}
                />
              );
            case 'transfer':
              return (
                <TransferModal
                  key="sheet-transfer"
                  isOpen
                  wallets={wallets}
                  hideBalance={hideBalance}
                  onClose={() => closeSheet('transfer')}
                  onSubmit={handleCreateTransaction}
                />
              );
            case 'wallet':
              return (
                <WalletModal
                  key="sheet-wallet"
                  isOpen
                  onClose={() => closeSheet('wallet')}
                  onSubmit={handleCreateWallet}
                />
              );
            case 'budget':
              return (
                <BudgetModal
                  key="sheet-budget"
                  isOpen
                  editingBudget={editingBudget}
                  budgets={budgets}
                  existingCategories={existingBudgetCategories}
                  onClose={() => closeSheet('budget')}
                  onSubmit={handleSaveBudget}
                  onDelete={handleDeleteBudget}
                />
              );
            case 'admin':
              return isOwner ? (
                <AdminModal
                  key="sheet-admin"
                  isOpen
                  onClose={() => closeSheet('admin')}
                  onAnnouncementChange={handleAnnouncementChange}
                />
              ) : null;
            case 'avatar':
              return (
                <AvatarModal
                  key="sheet-avatar"
                  isOpen
                  onClose={() => closeSheet('avatar')}
                  username={username}
                  displayName={displayName}
                  currentAvatarUrl={avatarUrl}
                  onSaved={(nextUrl) => setAvatarUrl(nextUrl)}
                  theme={theme}
                  auraMode={auraMode}
                  onToggleAuraMode={onToggleAuraMode}
                  onOpenSettings={handleOpenSettings}
                  onPrefetchSettings={prefetchSettingsModal}
                />
              );
            case 'username':
              return (
                <UsernameModal
                  key="sheet-username"
                  isOpen
                  username={username}
                  displayName={displayName}
                  onClose={() => closeSheet('username')}
                  onSaved={onAccountUpdated}
                />
              );
            case 'settings':
              return (
                <SettingsModal
                  key="sheet-settings"
                  isOpen
                  onClose={() => closeSheet('settings')}
                  username={username}
                  displayName={displayName}
                  isOwner={isOwner}
                  theme={theme}
                  onSelectTheme={handleSelectThemeWithToast}
                  onEditAccount={handleEditUsername}
                  onOpenPinSecurity={handleOpenPinSecurity}
                  onOpenAdmin={handleOpenAdmin}
                  onReconcileWallets={handleReconcileWallets}
                />
              );
            case 'pin-security':
              return (
                <PinSecurityModal
                  key="sheet-pin-security"
                  isOpen
                  recoveryCode={recoveryCode}
                  onRecoveryCodeLoaded={onRecoveryCodeLoaded}
                  onClose={handleClosePinSecurity}
                />
              );
            default:
              return null;
          }
        })()}
      </Suspense>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          className="pixel-btn-sm kd-accent-btn kd-safe-area-action fixed z-30 flex h-10 w-10 items-center justify-center font-mono text-base font-bold"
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
  const [displayName, setDisplayName] = useState(null);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [restoringSession, setRestoringSession] = useState(true);
  const [dashboardReady, setDashboardReady] = useState(false);
  const [splashMinDone, setSplashMinDone] = useState(false);
  const [splashForceDone, setSplashForceDone] = useState(false);
  const [splashMounted, setSplashMounted] = useState(true);
  const [theme, setTheme] = useState(getStoredTheme);
  const [auraMode, setAuraMode] = useState(getStoredAuraMode);
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(AUTO_LOCK_SECONDS);
  const lockDeadlineRef = useRef(Date.now() + AUTO_LOCK_MS);
  const lastActivityRef = useRef(0);
  const lastBackgroundAtRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || window.navigator?.standalone !== true) return;
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;padding-top:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
    const insetTop = parseFloat(window.getComputedStyle(probe).paddingTop) || 0;
    probe.remove();
    if (insetTop > 0) return;
    const minDim = Math.min(window.screen.width || 0, window.screen.height || 0);
    const maxDim = Math.max(window.screen.width || 0, window.screen.height || 0);
    const fallbackPx = maxDim >= 852 ? 59 : minDim >= 375 && maxDim >= 812 ? 47 : 20;
    document.documentElement.style.setProperty('--safe-top-fallback', `${fallbackPx}px`);
  }, []);

  useEffect(() => {
    const activeTheme = saveTheme(theme, activeUser);
    applyThemeToDocument(activeTheme, auraMode);
    if (activeTheme !== theme) {
      setTheme(activeTheme);
    }
  }, [activeUser, theme, auraMode]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setActiveUser('');
      setDisplayName(null);
      setRecoveryCode('');
      setIsUnlocked(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const user = await fetchAuthUser();
        if (!active || !user?.username) return;
        setAuthSession(user.username, '');
        setActiveUser(user.username);
        setDisplayName(user?.displayName || null);
        if (user?.recovery_code) {
          setRecoveryCode((prev) => (prev === user.recovery_code ? prev : user.recovery_code));
        }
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
              setDisplayName(cachedUser?.displayName || null);
              if (cachedUser?.recovery_code) {
                setRecoveryCode((prev) => (prev === cachedUser.recovery_code ? prev : cachedUser.recovery_code));
              }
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
    setDisplayName(null);
    setRecoveryCode('');
    setIsUnlocked(false);
  }, []);

  useEffect(() => {
    if (!isUnlocked) {
      lastBackgroundAtRef.current = null;
      setIdleSecondsLeft(AUTO_LOCK_SECONDS);
      return;
    }

    const now = Date.now();
    lockDeadlineRef.current = now + AUTO_LOCK_MS;
    lastActivityRef.current = now;
    lastBackgroundAtRef.current = null;
    setIdleSecondsLeft(AUTO_LOCK_SECONDS);

    let locked = false;
    function triggerLock() {
      if (locked) return;
      locked = true;
      lastBackgroundAtRef.current = null;
      handleLock();
    }

    function resetIdleTimer() {
      if (locked || document.visibilityState === 'hidden') return;
      const currentTime = Date.now();
      if (currentTime - lastActivityRef.current < ACTIVITY_THROTTLE_MS) return;
      lastActivityRef.current = currentTime;
      lockDeadlineRef.current = currentTime + AUTO_LOCK_MS;
      setIdleSecondsLeft((prev) => (prev === AUTO_LOCK_SECONDS ? prev : AUTO_LOCK_SECONDS));
    }

    function markBackground() {
      if (locked || lastBackgroundAtRef.current !== null) return;
      lastBackgroundAtRef.current = Date.now();
    }

    function checkResumeLock() {
      if (locked) return;
      const backgroundAt = lastBackgroundAtRef.current;
      if (backgroundAt !== null) {
        lastBackgroundAtRef.current = null;
        if (Date.now() - backgroundAt >= AUTO_LOCK_MS) {
          triggerLock();
          return;
        }
      }
      if (Date.now() >= lockDeadlineRef.current) {
        triggerLock();
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        markBackground();
      } else if (document.visibilityState === 'visible') {
        checkResumeLock();
      }
    }

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, resetIdleTimer, { passive: true, capture: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', markBackground);
    window.addEventListener('pageshow', checkResumeLock);

    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((lockDeadlineRef.current - Date.now()) / 1000));
      if (remaining <= 0) {
        window.clearInterval(intervalId);
        triggerLock();
        return;
      }
      setIdleSecondsLeft((prev) => (prev === remaining ? prev : remaining));
    }, 500);

    return () => {
      window.clearInterval(intervalId);
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, resetIdleTimer, { capture: true });
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', markBackground);
      window.removeEventListener('pageshow', checkResumeLock);
    };
  }, [isUnlocked, handleLock]);

  const handleSelectTheme = useCallback(
    (nextTheme) => {
      setTheme(saveTheme(nextTheme, activeUser));
    },
    [activeUser]
  );

  const handleToggleAuraMode = useCallback(() => {
    setAuraMode((prev) => saveAuraMode(prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleAccountUpdated = useCallback((nextUsername, nextDisplayName) => {
    if (typeof nextUsername === 'string' && nextUsername) {
      setActiveUser(nextUsername);
    }
    if (nextDisplayName !== undefined) {
      setDisplayName(nextDisplayName || null);
    }
  }, []);

  useEffect(() => {
    const minTimer = window.setTimeout(() => setSplashMinDone(true), 3800);
    const maxTimer = window.setTimeout(() => setSplashForceDone(true), 5500);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  const handleDashboardReady = useCallback(() => {
    setDashboardReady(true);
  }, []);

  const handleSplashExited = useCallback(() => {
    setSplashMounted(false);
  }, []);

  const appReady = !restoringSession && (!isUnlocked || dashboardReady);
  const splashExiting = (splashMinDone && appReady) || splashForceDone;
  const isLightMode = theme === 'aura' && auraMode === 'light';

  return (
    <>
      {!isUnlocked ? (
        restoringSession ? (
          <div
            className="min-h-dvh"
            style={{ backgroundColor: isLightMode ? '#F3F9F7' : '#0B111A' }}
            aria-hidden="true"
          />
        ) : (
          <PinLockScreen
            theme={theme}
            onUnlock={(unlockedUsername) => {
              const username = unlockedUsername || '';
              setActiveUser(username);
              setDisplayName(null);
              setTheme(getStoredTheme(username));
              setIsUnlocked(true);
            }}
          />
        )
      ) : (
        <Dashboard
          onLock={handleLock}
          theme={theme}
          onSelectTheme={handleSelectTheme}
          auraMode={auraMode}
          onToggleAuraMode={handleToggleAuraMode}
          idleSecondsLeft={idleSecondsLeft}
          username={activeUser}
          displayName={displayName}
          recoveryCode={recoveryCode}
          onRecoveryCodeLoaded={(code) => {
            if (code) setRecoveryCode((prev) => (prev === code ? prev : code));
          }}
          onAccountUpdated={handleAccountUpdated}
          onInitialReady={handleDashboardReady}
        />
      )}
      {splashMounted && (
        <LaunchSplash
          exiting={splashExiting}
          onExited={handleSplashExited}
          isLight={isLightMode}
        />
      )}
    </>
  );
}
