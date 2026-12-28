import { jsonResponse, parseJsonBody } from '../../shared/d1.js';

export async function onRequestGet({ env, data }) {
  const userId = data.user.id;
  const { results: budgets } = await env.DB.prepare(
    'SELECT id, category, monthly_limit, updated_at FROM budgets WHERE user_id = ? ORDER BY category ASC'
  )
    .bind(userId)
    .all();

  return jsonResponse({ budgets });
}

export async function onRequestPost({ request, env, data }) {
  const userId = data.user.id;
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  if (typeof body.category !== 'string') {
    return jsonResponse({ error: 'Kategori wajib berupa teks.' }, 400);
  }

  const category = body.category.trim();
  const monthlyLimit = Number(body.monthly_limit);

  if (!category) {
    return jsonResponse({ error: 'Kategori wajib dipilih.' }, 400);
  }
  if (category.length > 100) {
    return jsonResponse({ error: 'Kategori maksimal 100 karakter.' }, 400);
  }
  if (!Number.isSafeInteger(monthlyLimit) || monthlyLimit <= 0) {
    return jsonResponse({ error: 'Batas budget bulanan harus lebih dari Rp 0.' }, 400);
  }

  const existing = await env.DB.prepare(
    'SELECT id FROM budgets WHERE user_id = ? AND category = ?'
  )
    .bind(userId, category)
    .first();

  if (existing) {
    await env.DB.prepare(
      'UPDATE budgets SET monthly_limit = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?'
    )
      .bind(monthlyLimit, existing.id, userId)
      .run();
  } else {
    await env.DB.prepare(
      'INSERT INTO budgets (user_id, category, monthly_limit, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)'
    )
      .bind(userId, category, monthlyLimit)
      .run();
  }

  const budget = await env.DB.prepare(
    'SELECT id, category, monthly_limit, updated_at FROM budgets WHERE user_id = ? AND category = ?'
  )
    .bind(userId, category)
    .first();

  return jsonResponse({ budget }, 200);
}

export async function onRequestDelete({ request, env, data }) {
  const userId = data.user.id;
  const url = new URL(request.url);
  const rawId = url.searchParams.get('id');

  if (!rawId || !/^[1-9]\d*$/.test(rawId)) {
    return jsonResponse({ error: 'Parameter id budget tidak valid.' }, 400);
  }

  const budgetId = Number(rawId);
  if (!Number.isSafeInteger(budgetId)) {
    return jsonResponse({ error: 'Parameter id budget tidak valid.' }, 400);
  }

  const result = await env.DB.prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?')
    .bind(budgetId, userId)
    .run();

  if (result.meta?.changes !== 1) {
    return jsonResponse({ error: 'Budget kategori tidak ditemukan.' }, 404);
  }

  return jsonResponse({ deleted: true, id: budgetId });
}
