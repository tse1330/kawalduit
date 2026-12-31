import {
  readOfflineCache,
  saveOfflineSessionProfile,
  userCacheKey,
  writeOfflineCache,
  writeOfflineAvatarCache,
  clearOfflineSessionProfile,
} from './offlineDb.ts';

let activeUser = '';
let activeToken = '';
let unauthorizedHandler = null;
let apiOffline = false;
const OFFLINE_SESSION_KEY = 'kawalduit_offline_session';

try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('kawalduit_app_pin');
  }
} catch (error) {
  console.warn('Gagal menghapus PIN lokal.', error);
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getActiveUser() {
  return activeUser;
}

export function setAuthSession(username, token) {
  activeUser = (username || '').trim();
  activeToken = token || '';
  if (activeUser) {
    try {
      localStorage.setItem(OFFLINE_SESSION_KEY, activeUser.toLowerCase());
    } catch (error) {
      console.warn('Gagal menyimpan penanda sesi offline.', error);
    }
  }
}

export function hasOfflineSession(username) {
  try {
    return (
      Boolean(username) &&
      localStorage.getItem(OFFLINE_SESSION_KEY) === String(username).trim().toLowerCase()
    );
  } catch (error) {
    console.warn('Gagal membaca penanda sesi offline.', error);
    return false;
  }
}

export function clearAuthSession() {
  const tokenToRevoke = activeToken;
  activeUser = '';
  activeToken = '';
  try {
    localStorage.removeItem(OFFLINE_SESSION_KEY);
  } catch (error) {
    console.warn('Gagal menghapus penanda sesi offline.', error);
  }

  void clearOfflineSessionProfile().catch((error) =>
    console.warn('Gagal menghapus sesi offline lokal.', error)
  );
  fetch('/api/auth/logout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(tokenToRevoke ? { 'x-session-token': tokenToRevoke } : {}),
    },
  }).catch(() => {});
}

export function isNetworkError(error) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return (
    error instanceof TypeError &&
    /failed to fetch|network request failed|load failed/i.test(error.message)
  );
}

export function isApiOffline() {
  return apiOffline || (typeof navigator !== 'undefined' && !navigator.onLine);
}

function cacheKey(name, detail = '') {
  return userCacheKey(name, activeUser, detail);
}

async function writeCache(key, value) {
  try {
    await writeOfflineCache(key, value);
  } catch (error) {
    console.warn('Gagal memperbarui cache offline.', error);
  }
}

async function requestWithOfflineCache(url, key) {
  try {
    const data = await request(url);
    await writeCache(key, data);
    return data;
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    try {
      const cached = await readOfflineCache(key);
      if (cached !== undefined) return cached;
    } catch (cacheError) {
      console.warn('Gagal membaca cache offline.', cacheError);
    }
    throw error;
  }
}

async function request(url, options = {}) {
  const { headers: optionHeaders, ...restOptions } = options;

  let res;
  try {
    res = await fetch(url, {
      cache: 'no-store',
      ...restOptions,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(activeToken ? { 'x-session-token': activeToken } : {}),
        ...(optionHeaders || {}),
      },
    });
  } catch (error) {
    if (isNetworkError(error)) apiOffline = true;
    throw error;
  }
  apiOffline = false;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      clearAuthSession();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }
    throw new Error(data.error || `Request gagal (${res.status})`);
  }
  return data;
}

export async function verifyCredentials(username, pin) {
  const normalizedUser = (username || '').trim();
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      username: normalizedUser,
      pin,
    }),
  });
  const loggedInUser = data?.user?.username || normalizedUser;
  setAuthSession(loggedInUser, data?.token || '');
  if (data?.user) {
    await saveOfflineSessionProfile(data.user).catch((error) =>
      console.warn('Gagal menyimpan profil sesi offline.', error)
    );
  }
  return loggedInUser;
}

export async function fetchAuthUser() {
  const data = await request('/api/auth/me');
  if (!data?.user?.username) throw new Error('Profil sesi tidak valid.');
  activeUser = data.user.username;
  await saveOfflineSessionProfile(data.user).catch((error) =>
    console.warn('Gagal menyimpan profil sesi offline.', error)
  );
  return data.user;
}

export async function registerAccount({ username, pin }) {
  const normalizedUser = (username || '').trim();
  const data = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username: normalizedUser,
      pin,
    }),
  });
  const createdUsername = data?.user?.username || normalizedUser;
  if (typeof data?.token !== 'string' || !data.token) {
    throw new Error('Token sesi tidak tersedia dari server.');
  }
  setAuthSession(createdUsername, data.token);
  if (data?.user) {
    await saveOfflineSessionProfile(data.user).catch((error) =>
      console.warn('Gagal menyimpan profil sesi offline.', error)
    );
  }
  return {
    username: createdUsername,
    recoveryCode: data?.recoveryCode || '',
  };
}

export async function resetUserPin({ username, recoveryCode, newPin }) {
  const normalizedUser = (username || '').trim();
  return request('/api/auth/recover', {
    method: 'POST',
    body: JSON.stringify({
      username: normalizedUser,
      recoveryCode,
      newPin,
    }),
  });
}

export function changeUserPin({ currentPin, newPin }) {
  return request('/api/auth/pin', {
    method: 'POST',
    body: JSON.stringify({ action: 'change', currentPin, newPin }),
  });
}

export function regenerateRecoveryCode(currentPin) {
  return request('/api/auth/pin', {
    method: 'POST',
    body: JSON.stringify({ action: 'rotate_recovery', currentPin }),
  });
}

export function fetchAdminOverview() {
  return request('/api/admin/overview');
}

export function adminResetUserPin(userId) {
  return request('/api/admin/reset-user-pin', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export function adminDeleteUser(userId) {
  return request('/api/admin/delete-user', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export function adminSaveAnnouncement(message) {
  return request('/api/admin/announcement', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export function adminDeleteAnnouncement() {
  return request('/api/admin/announcement', {
    method: 'DELETE',
  });
}

export function fetchAnnouncement() {
  return request('/api/announcement');
}

export function updateAvatar(avatarUrl) {
  const safeAvatar = typeof avatarUrl === 'string' ? avatarUrl : null;
  return request('/api/user/avatar', {
    method: 'POST',
    body: JSON.stringify({ avatarUrl: safeAvatar }),
  }).then(async (data) => {
    await writeOfflineAvatarCache(activeUser, safeAvatar).catch((error) =>
      console.warn('Gagal memperbarui cache avatar offline.', error)
    );
    return {
      ...data,
      avatarUrl: typeof data?.avatarUrl === 'string' ? data.avatarUrl : null,
    };
  });
}

export async function updateUsername(newUsername, currentPin, displayName) {
  const payload = { newUsername, currentPin };
  if (displayName !== undefined) {
    payload.displayName = displayName;
  }
  const data = await request('/api/auth/username', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data?.ok !== true || typeof data.username !== 'string') {
    throw new Error('Respons perubahan akun tidak valid.');
  }
  activeUser = data.username;
  return {
    ok: true,
    username: data.username,
    displayName: typeof data.displayName === 'string' && data.displayName.trim()
      ? data.displayName.trim()
      : null,
  };
}

export function fetchWallets() {
  return requestWithOfflineCache('/api/wallets', cacheKey('wallets'));
}

export function createWallet(payload) {
  return request('/api/wallets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteWallet(walletId) {
  return request(`/api/wallets/${walletId}`, {
    method: 'DELETE',
  });
}

export async function reconcileWallets() {
  const data = await request('/api/wallets/reconcile', {
    method: 'POST',
  });
  await writeCache(cacheKey('wallets'), {
    wallets: data?.wallets || [],
    totalBalance: data?.totalBalance ?? 0,
  });
  return data;
}

export function fetchTransactions(filters = {}) {
  const params = new URLSearchParams();
  if (filters.month) params.set('month', filters.month);
  if (filters.type) params.set('type', filters.type);
  if (filters.category) params.set('category', filters.category);
  if (filters.wallet_id) params.set('wallet_id', String(filters.wallet_id));
  if (filters.search) params.set('search', filters.search);
  const qs = params.toString();
  const detail = JSON.stringify(filters);
  return requestWithOfflineCache(
    `/api/transactions${qs ? `?${qs}` : ''}`,
    cacheKey('transactions', detail)
  );
}

export function createTransaction(payload) {
  const body = {
    ...payload,
    client_tx_id: payload.client_tx_id || crypto.randomUUID(),
  };
  return request('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function fetchSummary(month, days = 14) {
  const params = new URLSearchParams();
  if (month) params.set('month', month);
  if (days) params.set('days', String(days));
  return requestWithOfflineCache(
    `/api/summary?${params.toString()}`,
    cacheKey('summary', `${month || ''}:${days}`)
  ).then(async (data) => {
    const categories = [
      ...new Set([
        ...(data.expenseByCategory || []).map((item) => item.category),
        ...(data.budgetExpenseByCategory || []).map((item) => item.category),
      ]),
    ];
    await writeCache(cacheKey('categories'), categories);
    return data;
  });
}

export function fetchBudgets() {
  return requestWithOfflineCache('/api/budgets', cacheKey('budgets'));
}

export function saveBudget(payload) {
  return request('/api/budgets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteBudget(id) {
  const params = new URLSearchParams({ id: String(id) });
  return request(`/api/budgets?${params.toString()}`, {
    method: 'DELETE',
  });
}