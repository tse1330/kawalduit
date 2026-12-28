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
    if (!/^[1-9]\d*$/.test(walletId)) {
      return jsonResponse({ error: 'Parameter wallet_id tidak valid.' }, 400);
    }
    const parsedWalletId = Number(walletId);
    if (!Number.isSafeInteger(parsedWalletId)) {
      return jsonResponse({ error: 'Parameter wallet_id tidak valid.' }, 400);
    }
    conditions.push('(t.wallet_id = ? OR t.to_wallet_id = ?)');
    params.push(parsedWalletId, parsedWalletId);
  }
  if (typeof search === 'string' && search.trim()) {
    const cleanSearch = search.trim().slice(0, 120).replace(/[\\%_]/g, '\\$&');
    conditions.push("(LOWER(t.note) LIKE LOWER(?) ESCAPE '\\' OR LOWER(t.category) LIKE LOWER(?) ESCAPE '\\')");
    const pattern = `%${cleanSearch}%`;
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

  if (
    typeof body.client_tx_id !== 'string' ||
    !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(body.client_tx_id)
  ) {
    return jsonResponse({ error: 'ID transaksi klien tidak valid.' }, 400);
  }
  const clientTxId = body.client_tx_id.toLowerCase();
  const existing = await env.DB.prepare(
    getTransactionSelectSql('WHERE t.user_id = ? AND t.client_tx_id = ?')
  )
    .bind(userId, clientTxId)
    .first();
  if (existing) return jsonResponse({ transaction: existing }, 200);

  const validated = await validateAndNormalizeTxPayload(env.DB, body, userId);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const tx = validated.data;
  const insertStmt = env.DB.prepare(
    `INSERT INTO transactions
      (user_id, type, amount, category, wallet_id, to_wallet_id, note, date, client_tx_id, balance_applied)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
     ON CONFLICT(user_id, client_tx_id) DO NOTHING`
  ).bind(
    userId,
    tx.type,
    tx.amount,
    tx.category,
    tx.wallet_id,
    tx.to_wallet_id,
    tx.note,
    tx.date,
    clientTxId
  );

  const batchResults = await env.DB.batch([
    insertStmt,
    ...buildBalanceStatements(env.DB, tx, 1, userId, undefined, clientTxId),
    env.DB.prepare(
      'UPDATE transactions SET balance_applied = 1 WHERE user_id = ? AND client_tx_id = ? AND balance_applied = 0'
    ).bind(userId, clientTxId),
  ]);
  const created = await env.DB.prepare(
    getTransactionSelectSql('WHERE t.user_id = ? AND t.client_tx_id = ?')
  )
    .bind(userId, clientTxId)
    .first();

  return jsonResponse(
    { transaction: created },
    batchResults[0]?.meta?.changes === 1 ? 201 : 200
  );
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
