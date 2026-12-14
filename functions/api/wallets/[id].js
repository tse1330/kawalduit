import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestDelete({ params, env, data }) {
  const userId = data.user.id;
  const walletId = Number(params.id);
  if (!Number.isInteger(walletId) || walletId <= 0) {
    return jsonResponse({ error: 'ID dompet tidak valid.' }, 400);
  }

  const wallet = await env.DB.prepare(
    'SELECT id, name FROM wallets WHERE id = ? AND user_id = ? AND COALESCE(is_archived, 0) = 0'
  )
    .bind(walletId, userId)
    .first();

  if (!wallet) {
    return jsonResponse({ error: 'Dompet tidak ditemukan.' }, 404);
  }

  const activeCountRow = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM wallets WHERE user_id = ? AND COALESCE(is_archived, 0) = 0'
  )
    .bind(userId)
    .first();

  if ((activeCountRow?.cnt ?? 0) <= 1) {
    return jsonResponse({ error: 'Minimal harus ada 1 dompet aktif!' }, 400);
  }

  const txCountRow = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM transactions WHERE user_id = ? AND (wallet_id = ? OR to_wallet_id = ?)'
  )
    .bind(userId, walletId, walletId)
    .first();

  if ((txCountRow?.cnt ?? 0) === 0) {
    await env.DB.prepare('DELETE FROM wallets WHERE id = ? AND user_id = ?')
      .bind(walletId, userId)
      .run();
    return jsonResponse({ ok: true, mode: 'deleted' });
  }

  await env.DB.prepare('UPDATE wallets SET is_archived = 1 WHERE id = ? AND user_id = ?')
    .bind(walletId, userId)
    .run();

  return jsonResponse({ ok: true, mode: 'archived' });
}
