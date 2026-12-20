import { buildBalanceStatements, jsonResponse } from '../../../shared/d1.js';

function readOnlyResponse() {
  return jsonResponse({ error: 'Riwayat transaksi bersifat read-only.' }, 403);
}

export function onRequestPut() {
  return readOnlyResponse();
}

export function onRequestPatch() {
  return readOnlyResponse();
}

export async function onRequestDelete({ params, env, data }) {
  const rawId = params?.id;
  if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId)) {
    return jsonResponse({ error: 'ID transaksi tidak valid.' }, 400);
  }

  const transactionId = Number(rawId);
  if (!Number.isSafeInteger(transactionId)) {
    return jsonResponse({ error: 'ID transaksi tidak valid.' }, 400);
  }

  const userId = data.user.id;
  const transaction = await env.DB.prepare(`
    SELECT t.id, t.type, t.amount, t.wallet_id, t.to_wallet_id
    FROM transactions t
    JOIN wallets source_wallet
      ON source_wallet.id = t.wallet_id AND source_wallet.user_id = t.user_id
    LEFT JOIN wallets destination_wallet
      ON destination_wallet.id = t.to_wallet_id AND destination_wallet.user_id = t.user_id
    WHERE t.id = ? AND t.user_id = ?
      AND (t.type != 'TRANSFER' OR destination_wallet.id IS NOT NULL)
  `)
    .bind(transactionId, userId)
    .first();

  if (!transaction) {
    return jsonResponse({ error: 'Transaksi tidak ditemukan.' }, 404);
  }

  if (
    !Number.isSafeInteger(transaction.amount) ||
    transaction.amount <= 0 ||
    !['INCOME', 'EXPENSE', 'TRANSFER'].includes(transaction.type) ||
    (transaction.type === 'TRANSFER' &&
      (!Number.isSafeInteger(transaction.to_wallet_id) || transaction.to_wallet_id <= 0))
  ) {
    return jsonResponse({ error: 'Data transaksi tidak valid.' }, 409);
  }
  const balanceStatements = buildBalanceStatements(env.DB, transaction, -1, userId, transaction.id);

  const results = await env.DB.batch([
    ...balanceStatements,
    env.DB.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')
      .bind(transactionId, userId),
  ]);
  if (results.at(-1)?.meta?.changes !== 1) {
    return jsonResponse({ error: 'Transaksi tidak ditemukan.' }, 404);
  }

  return jsonResponse({ deleted: true, id: transactionId });
}
