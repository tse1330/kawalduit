import { jsonResponse, parseJsonBody } from '../../shared/d1.js';

const CREATE_BUDGETS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL UNIQUE,
    monthly_limit INTEGER NOT NULL CHECK(monthly_limit > 0),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`;

async function ensureBudgetsTable(db) {
  await db.prepare(CREATE_BUDGETS_TABLE_SQL).run();
}

export async function onRequestGet({ env }) {
  await ensureBudgetsTable(env.DB);

  const { results: budgets } = await env.DB.prepare(
    'SELECT id, category, monthly_limit, updated_at FROM budgets ORDER BY category ASC'
  ).all();

  return jsonResponse({ budgets });
}

export async function onRequestPost({ request, env }) {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const monthlyLimit = Number(body.monthly_limit);

  if (!category) {
    return jsonResponse({ error: 'Kategori wajib dipilih.' }, 400);
  }
  if (!Number.isInteger(monthlyLimit) || monthlyLimit <= 0) {
    return jsonResponse({ error: 'Batas budget bulanan harus lebih dari Rp 0.' }, 400);
  }

  await ensureBudgetsTable(env.DB);

  await env.DB.prepare(`
    INSERT INTO budgets (category, monthly_limit, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(category) DO UPDATE SET
      monthly_limit = excluded.monthly_limit,
      updated_at = CURRENT_TIMESTAMP
  `)
    .bind(category, monthlyLimit)
    .run();

  const budget = await env.DB.prepare(
    'SELECT id, category, monthly_limit, updated_at FROM budgets WHERE category = ?'
  )
    .bind(category)
    .first();

  return jsonResponse({ budget }, 200);
}

export async function onRequestDelete({ request, env }) {
  const url = new URL(request.url);
  const category = (url.searchParams.get('category') || '').trim();

  if (!category) {
    return jsonResponse({ error: 'Parameter category wajib diisi.' }, 400);
  }

  await ensureBudgetsTable(env.DB);

  const result = await env.DB.prepare('DELETE FROM budgets WHERE category = ?')
    .bind(category)
    .run();

  if (!result.meta?.changes) {
    return jsonResponse({ error: 'Budget kategori tidak ditemukan.' }, 404);
  }

  return jsonResponse({ deleted: true, category });
}
