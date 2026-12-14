import {
  ALLOWED_TX_TYPES,
  buildBalanceStatements,
  getTransactionSelectSql,
  jsonResponse,
  parseJsonBody,
  validateAndNormalizeTxPayload,
} from '../../../shared/d1.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const month = url.searchParams.get('month');
  const type = url.searchParams.get('type');
  const category = url.searchParams.get('category');
  const walletId = url.searchParams.get('wallet_id');
  const search = url.searchParams.get('search');

  const conditions = [];
  const params = [];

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

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { results: transactions } = await env.DB.prepare(getTransactionSelectSql(whereClause))
    .bind(...params)
    .all();

  return jsonResponse({ transactions });
}

export async function onRequestPost({ request, env }) {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const validated = await validateAndNormalizeTxPayload(env.DB, body);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const tx = validated.data;
  const insertStmt = env.DB.prepare(
    'INSERT INTO transactions (type, amount, category, wallet_id, to_wallet_id, note, date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(tx.type, tx.amount, tx.category, tx.wallet_id, tx.to_wallet_id, tx.note, tx.date);

  const batchResults = await env.DB.batch([
    insertStmt,
    ...buildBalanceStatements(env.DB, tx, 1),
  ]);

  const insertedId = batchResults[0].meta.last_row_id;
  const created = await env.DB.prepare(getTransactionSelectSql('WHERE t.id = ?'))
    .bind(insertedId)
    .first();

  return jsonResponse({ transaction: created }, 201);
}
