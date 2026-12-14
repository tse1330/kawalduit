import {
  buildBalanceStatements,
  getTransactionSelectSql,
  jsonResponse,
  parseJsonBody,
  validateAndNormalizeTxPayload,
} from '../../../shared/d1.js';

export async function onRequestPut({ params, request, env }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return jsonResponse({ error: 'ID transaksi tidak valid.' }, 400);
  }

  const existing = await env.DB.prepare('SELECT * FROM transactions WHERE id = ?').bind(id).first();
  if (!existing) {
    return jsonResponse({ error: 'Transaksi tidak ditemukan.' }, 404);
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const validated = await validateAndNormalizeTxPayload(env.DB, body);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const nextTx = validated.data;
  const updateStmt = env.DB.prepare(`
    UPDATE transactions
    SET type = ?, amount = ?, category = ?, wallet_id = ?, to_wallet_id = ?, note = ?, date = ?
    WHERE id = ?
  `).bind(
    nextTx.type,
    nextTx.amount,
    nextTx.category,
    nextTx.wallet_id,
    nextTx.to_wallet_id,
    nextTx.note,
    nextTx.date,
    id
  );

  await env.DB.batch([
    ...buildBalanceStatements(env.DB, existing, -1),
    updateStmt,
    ...buildBalanceStatements(env.DB, nextTx, 1),
  ]);

  const updated = await env.DB.prepare(getTransactionSelectSql('WHERE t.id = ?')).bind(id).first();
  return jsonResponse({ transaction: updated });
}

export async function onRequestDelete({ params, env }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return jsonResponse({ error: 'ID transaksi tidak valid.' }, 400);
  }

  const existing = await env.DB.prepare('SELECT * FROM transactions WHERE id = ?').bind(id).first();
  if (!existing) {
    return jsonResponse({ error: 'Transaksi tidak ditemukan.' }, 404);
  }

  await env.DB.batch([
    ...buildBalanceStatements(env.DB, existing, -1),
    env.DB.prepare('DELETE FROM transactions WHERE id = ?').bind(id),
  ]);

  return jsonResponse({ deletedId: id });
}
