import {
  ALLOWED_TX_TYPES,
  buildBalanceStatements,
  getTransactionSelectSql,
  jsonResponse,
  parseJsonBody,
  validateAndNormalizeTxPayload,
} from '../../../shared/d1.js';

export async function onRequestGet({ request, env, data }) {
  const userId = data.user.id;
  const url = new URL(request.url);
  const month = url.searchParams.get('month');
  const type = url.searchParams.get('type');
  const category = url.searchParams.get('category');
  const walletId = url.searchParams.get('wallet_id');
  const search = url.searchParams.get('search');

  const conditions = ['t.user_id = ?'];
  const params = [userId];

  if (typeof month === 'string' && /^\d{4}-\d{2}$/.test(month)) {
    conditions.push('substr(t.date, 1, 7) = ?');
    params.push(month);
  }
  if (typeof type === 'string' && ALLOWED_TX_TYPES.includes(type.toUpperCase())) {
    conditions.push('t.type = ?');
    params.push(type.toUpperCase());
  }
  if (typeof category === 'string' && category.trim()) {
    conditions.push('t.category = ?');
    params.push(category.trim());
  }
  if (walletId !== null && walletId !== '') {
    const parsedWalletId = Number(walletId);
    if (Number.isInteger(parsedWalletId)) {
      conditions.push('(t.wallet_id = ? OR t.to_wallet_id = ?)');
      params.push(parsedWalletId, parsedWalletId);
    }
  }
  if (typeof search === 'string' && search.trim()) {
    conditions.push('(LOWER(t.note) LIKE LOWER(?) OR LOWER(t.category) LIKE LOWER(?))');
    const pattern = `%${search.trim()}%`;
    params.push(pattern, pattern);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const { results: transactions } = await env.DB.prepare(getTransactionSelectSql(whereClause))
    .bind(...params)
    .all();

  return jsonResponse({ transactions });
}

export async function onRequestPost({ request, env, data }) {
  const userId = data.user.id;
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const validated = await validateAndNormalizeTxPayload(env.DB, body, userId);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const tx = validated.data;
  const insertStmt = env.DB.prepare(
    'INSERT INTO transactions (user_id, type, amount, category, wallet_id, to_wallet_id, note, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(userId, tx.type, tx.amount, tx.category, tx.wallet_id, tx.to_wallet_id, tx.note, tx.date);

  const batchResults = await env.DB.batch([
    insertStmt,
    ...buildBalanceStatements(env.DB, tx, 1, userId),
  ]);

  const insertedId = batchResults[0].meta.last_row_id;
  const created = await env.DB.prepare(
    getTransactionSelectSql('WHERE t.id = ? AND t.user_id = ?')
  )
    .bind(insertedId, userId)
    .first();

  return jsonResponse({ transaction: created }, 201);
}

function readOnlyResponse() {
  return jsonResponse({ error: 'Riwayat transaksi bersifat read-only.' }, 403);
}

export function onRequestPut() {
  return readOnlyResponse();
}

export function onRequestPatch() {
  return readOnlyResponse();
}

export function onRequestDelete() {
  return readOnlyResponse();
}
