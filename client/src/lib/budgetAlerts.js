const ALERT_STORAGE_PREFIX = 'kawalduit_budget_alert:v1:';
const alertedInSession = new Set();
let storageWarningShown = false;

function getLocalStorage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch (error) {
    if (!storageWarningShown) {
      console.warn('Budget alert state could not access localStorage.', error);
      storageWarningShown = true;
    }
    return null;
  }
}

function getBudgetStatePrefix(username, budgetId) {
  const owner = encodeURIComponent(String(username || '').trim().toLowerCase());
  return `${ALERT_STORAGE_PREFIX}${owner}:${budgetId}:`;
}

export function getNewlyExceededBudgets(budgets, summary, username) {
  const spentByCategory = new Map(
    (summary?.budgetExpenseByCategory || []).map((item) => {
      const total = Number(item.total);
      return [item.category, Number.isFinite(total) ? total : 0];
    })
  );
  const storage = getLocalStorage();
  const alerts = [];

  for (const budget of budgets) {
    const budgetId = Number(budget.id);
    const limit = Number(budget.monthly_limit);
    const spent = spentByCategory.get(budget.category) ?? 0;
    if (
      !Number.isSafeInteger(budgetId) ||
      budgetId <= 0 ||
      !budget.updated_at ||
      !Number.isFinite(limit) ||
      limit <= 0 ||
      spent < limit
    ) {
      continue;
    }

    const statePrefix = getBudgetStatePrefix(username, budgetId);
    const stateKey = `${statePrefix}${encodeURIComponent(String(budget.updated_at))}`;
    if (alertedInSession.has(stateKey)) continue;

    let alreadyAlerted = false;
    if (storage) {
      try {
        alreadyAlerted = storage.getItem(stateKey) === 'true';
      } catch (error) {
        if (!storageWarningShown) {
          console.warn('Budget alert state could not be read from localStorage.', error);
          storageWarningShown = true;
        }
      }
    }
    if (alreadyAlerted) {
      alertedInSession.add(stateKey);
      continue;
    }

    alertedInSession.add(stateKey);
    if (storage) {
      try {
        for (let i = storage.length - 1; i >= 0; i--) {
          const previousKey = storage.key(i);
          if (previousKey?.startsWith(statePrefix) && previousKey !== stateKey) {
            storage.removeItem(previousKey);
          }
        }
        storage.setItem(stateKey, 'true');
      } catch (error) {
        if (!storageWarningShown) {
          console.warn('Budget alert state could not be saved to localStorage.', error);
          storageWarningShown = true;
        }
      }
    }

    alerts.push({
      id: budgetId,
      stateKey,
      category: budget.category,
      percent: Math.round((spent / limit) * 100),
    });
  }

  return alerts;
}

export function resetBudgetAlertState(username, budgetId) {
  const statePrefix = getBudgetStatePrefix(username, budgetId);
  for (const key of alertedInSession) {
    if (key.startsWith(statePrefix)) alertedInSession.delete(key);
  }

  const storage = getLocalStorage();
  if (!storage) return;
  try {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i);
      if (key?.startsWith(statePrefix)) storage.removeItem(key);
    }
  } catch (error) {
    if (!storageWarningShown) {
      console.warn('Budget alert state could not be reset in localStorage.', error);
      storageWarningShown = true;
    }
  }
}
