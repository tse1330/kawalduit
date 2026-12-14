const PIN_STORAGE_KEY = 'kawalduit_app_pin';
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredPin() {
  try {
    return localStorage.getItem(PIN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredPin(pin) {
  try {
    localStorage.setItem(PIN_STORAGE_KEY, pin);
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

export function clearStoredPin() {
  try {
    localStorage.removeItem(PIN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function request(url, options = {}) {
  const { headers: optionHeaders, ...restOptions } = options;
  const pin = getStoredPin();

  const res = await fetch(url, {
    ...restOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(pin ? { 'x-app-pin': pin } : {}),
      ...(optionHeaders || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      clearStoredPin();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }
    throw new Error(data.error || `Request gagal (${res.status})`);
  }
  return data;
}

export async function verifyPin(pin) {
  await request('/api/wallets', {
    headers: {
      'x-app-pin': pin,
    },
  });
  setStoredPin(pin);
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

export function updateTransaction(id, payload) {
  return request(`/api/transactions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteTransaction(id) {
  return request(`/api/transactions/${id}`, {
    method: 'DELETE',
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
