let activeUser = '';
let activeToken = '';
let unauthorizedHandler = null;

try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('kawalduit_app_pin');
  }
} catch {
  // Ignore storage errors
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
}

export function clearAuthSession() {
  const tokenToRevoke = activeToken;
  activeUser = '';
  activeToken = '';

  if (tokenToRevoke) {
    fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-token': tokenToRevoke,
      },
    }).catch(() => {});
  }
}

async function request(url, options = {}) {
  const { headers: optionHeaders, ...restOptions } = options;

  const res = await fetch(url, {
    ...restOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(activeToken ? { 'x-session-token': activeToken } : {}),
      ...(optionHeaders || {}),
    },
  });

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
  return loggedInUser;
}

export function fetchAuthConfig() {
  return request('/api/auth/config');
}

export async function registerAccount({ username, pin, inviteCode }) {
  const normalizedUser = (username || '').trim();
  const data = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username: normalizedUser,
      pin,
      inviteCode,
    }),
  });
  const createdUsername = data?.user?.username || normalizedUser;
  if (typeof data?.token !== 'string' || !data.token) {
    throw new Error('Token sesi tidak tersedia dari server.');
  }
  setAuthSession(createdUsername, data.token);
  return {
    username: createdUsername,
    recoveryCode: data?.recoveryCode || '',
  };
}

export async function resetUserPin({ username, recoveryCode, inviteCode, newPin }) {
  const normalizedUser = (username || '').trim();
  return request('/api/auth/reset-pin', {
    method: 'POST',
    body: JSON.stringify({
      username: normalizedUser,
      recoveryCode,
      inviteCode,
      newPin,
    }),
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

export function updateAvatar(avatarUrl) {
  return request('/api/user/avatar', {
    method: 'POST',
    body: JSON.stringify({ avatarUrl }),
  });
}

export async function updateUsername(newUsername, currentPin) {
  const data = await request('/api/auth/username', {
    method: 'POST',
    body: JSON.stringify({ newUsername, currentPin }),
  });
  if (data?.ok !== true || typeof data.username !== 'string') {
    throw new Error('Respons perubahan username tidak valid.');
  }
  activeUser = data.username;
  return data;
}

export function fetchWallets() {
  return request('/api/wallets');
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

export function fetchTransactions(filters = {}) {
  const params = new URLSearchParams();
  if (filters.month) params.set('month', filters.month);
  if (filters.type) params.set('type', filters.type);
  if (filters.category) params.set('category', filters.category);
  if (filters.wallet_id) params.set('wallet_id', String(filters.wallet_id));
  if (filters.search) params.set('search', filters.search);
  const qs = params.toString();
  return request(`/api/transactions${qs ? `?${qs}` : ''}`);
}

export function createTransaction(payload) {
  return request('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchSummary(month, days = 14) {
  const params = new URLSearchParams();
  if (month) params.set('month', month);
  if (days) params.set('days', String(days));
  return request(`/api/summary?${params.toString()}`);
}

export function fetchBudgets() {
  return request('/api/budgets');
}

export function saveBudget(payload) {
  return request('/api/budgets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteBudget(category) {
  const params = new URLSearchParams({ category });
  return request(`/api/budgets?${params.toString()}`, {
    method: 'DELETE',
  });
}