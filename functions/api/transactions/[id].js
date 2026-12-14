import {
  buildBalanceStatements,
  getTransactionSelectSql,
  jsonResponse,
  parseJsonBody,
  validateAndNormalizeTxPayload,
} from '../../../shared/d1.js';

export async function onRequestPut({ params, request, env, data }) {
  const userId = data.user.id;
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return jsonResponse({ error: 'ID transaksi tidak valid.' }, 400);
  }

  const existing = await env.DB.prepare(
    'SELECT * FROM transactions WHERE id = ? AND user_id = ?'
  )
    .bind(id, userId)
    .first();
  if (!existing) {
    return jsonResponse({ error: 'Transaksi tidak ditemukan.' }, 404);
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const validated = await validateAndNormalizeTxPayload(env.DB, body, userId);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const nextTx = validated.data;
  const updateStmt = env.DB.prepare(`
    UPDATE transactions
    SET type = ?, amount = ?, category = ?, wallet_id = ?, to_wallet_id = ?, note = ?, date = ?
    WHERE id = ? AND user_id = ?
  `).bind(
    nextTx.type,
    nextTx.amount,
    nextTx.category,
    nextTx.wallet_id,
    nextTx.to_wallet_id,
    nextTx.note,
    nextTx.date,
    id,
    userId
  );

  await env.DB.batch([
    ...buildBalanceStatements(env.DB, existing, -1, userId),
    updateStmt,
    ...buildBalanceStatements(env.DB, nextTx, 1, userId),
  ]);

  const updated = await env.DB.prepare(
    getTransactionSelectSql('WHERE t.id = ? AND t.user_id = ?')
  )
    .bind(id, userId)
    .first();
  return jsonResponse({ transaction: updated });
}

export async function onRequestDelete({ params, env, data }) {
  const userId = data.user.id;
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return jsonResponse({ error: 'ID transaksi tidak valid.' }, 400);
  }

  const existing = await env.DB.prepare(
    'SELECT * FROM transactions WHERE id = ? AND user_id = ?'
  )
    .bind(id, userId)
    .first();
  if (!existing) {
    return jsonResponse({ error: 'Transaksi tidak ditemukan.' }, 404);
  }

  await env.DB.batch([
    ...buildBalanceStatements(env.DB, existing, -1, userId),
    env.DB.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?').bind(id, userId),
  ]);

  return jsonResponse({ deletedId: id });
}
