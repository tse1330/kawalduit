import { jsonResponse } from '../../shared/d1.js';

function pad(n) {
  return String(n).padStart(2, '0');
}

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
}

function getDailyWindowEndDate(month) {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  if (month === currentMonth) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const [year, mon] = month.split('-').map(Number);
  return new Date(year, mon, 0);
}

function formatDateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export async function onRequestGet({ request, env, data }) {
  const userId = data.user.id;
  const url = new URL(request.url);
  const rawMonth = url.searchParams.get('month') || '';
  const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : getCurrentMonth();
  const daysParam = Number(url.searchParams.get('days'));
  const days = daysParam === 7 || daysParam === 14 ? daysParam : 14;

  const endDate = getDailyWindowEndDate(month);
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - (days - 1));

  const startKey = formatDateKey(startDate);
  const endKey = formatDateKey(endDate);

  const [balanceRes, totalsRes, categoriesRes, budgetCategoriesRes, dailyRes] = await env.DB.batch([
    env.DB.prepare('SELECT COALESCE(SUM(balance), 0) AS totalBalance FROM wallets WHERE user_id = ? AND COALESCE(is_archived, 0) = 0').bind(userId),
    env.DB.prepare(`
      SELECT type, COALESCE(SUM(amount), 0) AS total
      FROM transactions
      WHERE user_id = ?
        AND substr(date, 1, 7) = ?
        AND type IN ('INCOME', 'EXPENSE')
        AND LOWER(category) != 'transfer'
      GROUP BY type
    `).bind(userId, month),
    env.DB.prepare(`
      SELECT category, COALESCE(SUM(amount), 0) AS total
      FROM transactions
      WHERE user_id = ?
        AND substr(date, 1, 7) = ?
        AND type = 'EXPENSE'
        AND LOWER(category) != 'transfer'
      GROUP BY category
      ORDER BY total DESC
    `).bind(userId, month),
    env.DB.prepare(`
      SELECT b.category, COALESCE(SUM(t.amount), 0) AS total
      FROM budgets b
      LEFT JOIN transactions t
        ON t.user_id = b.user_id
        AND t.category = b.category
        AND t.type = 'EXPENSE'
        AND LOWER(t.category) != 'transfer'
        AND substr(t.date, 1, 7) = ?
        AND t.created_at >= b.updated_at
      WHERE b.user_id = ?
      GROUP BY b.category
    `).bind(month, userId),
    env.DB.prepare(`
      SELECT
        substr(date, 1, 10) AS day,
        type,
        COALESCE(SUM(amount), 0) AS total
      FROM transactions
      WHERE user_id = ?
        AND substr(date, 1, 10) BETWEEN ? AND ?
        AND type IN ('INCOME', 'EXPENSE')
        AND LOWER(category) != 'transfer'
      GROUP BY day, type
    `).bind(userId, startKey, endKey),
  ]);

  const totalBalance = balanceRes.results[0]?.totalBalance ?? 0;

  let income = 0;
  let expense = 0;
  for (const row of totalsRes.results) {
    if (row.type === 'INCOME') income = row.total;
    if (row.type === 'EXPENSE') expense = row.total;
  }

  const expenseByCategory = categoriesRes.results.map((row) => ({
    category: row.category,
    total: row.total,
    percentage: expense > 0 ? Math.round((row.total / expense) * 1000) / 10 : 0,
  }));
  const budgetExpenseByCategory = budgetCategoriesRes.results.map((row) => ({
    category: row.category,
    total: row.total,
  }));

  const dailyMap = new Map();
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    const key = formatDateKey(d);
    dailyMap.set(key, {
      date: key,
      label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
      income: 0,
      expense: 0,
    });
  }

  for (const row of dailyRes.results) {
    const entry = dailyMap.get(row.day);
    if (!entry) continue;
    if (row.type === 'INCOME') entry.income = row.total;
    if (row.type === 'EXPENSE') entry.expense = row.total;
  }

  return jsonResponse({
    user: data.user,
    month,
    totalBalance,
    income,
    expense,
    netCashflow: income - expense,
    expenseByCategory,
    budgetExpenseByCategory,
    dailyCashflow: Array.from(dailyMap.values()),
  });
}
