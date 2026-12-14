async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request gagal (${res.status})`);
  }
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
