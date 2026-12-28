import { ALLOWED_WALLET_TYPES, jsonResponse, parseJsonBody } from '../../shared/d1.js';

export async function onRequestGet({ env, data }) {
  const userId = data.user.id;
  const { results: wallets } = await env.DB.prepare(
    'SELECT id, name, type, balance FROM wallets WHERE user_id = ? AND COALESCE(is_archived, 0) = 0 ORDER BY id ASC'
  )
    .bind(userId)
    .all();

  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);
  return jsonResponse({ wallets, totalBalance });
}

export async function onRequestPost({ request, env, data }) {
  const userId = data.user.id;
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  if (typeof body.name !== 'string' || typeof body.type !== 'string') {
    return jsonResponse({ error: 'Nama dan tipe dompet tidak valid.' }, 400);
  }

  const name = body.name.trim();
  const type = body.type.toUpperCase().trim();
  const balance = Number(body.balance ?? 0);

  if (!name) {
    return jsonResponse({ error: 'Nama dompet wajib diisi.' }, 400);
  }
  if (name.length > 60) {
    return jsonResponse({ error: 'Nama dompet maksimal 60 karakter.' }, 400);
  }
  if (!ALLOWED_WALLET_TYPES.includes(type)) {
    return jsonResponse({ error: 'Tipe dompet harus BANK, EWALLET, atau CASH.' }, 400);
  }
  if (!Number.isSafeInteger(balance) || balance < 0) {
    return jsonResponse(
      { error: 'Saldo awal harus angka bulat antara 0 dan Number.MAX_SAFE_INTEGER.' },
      400
    );
  }

  const insertResult = await env.DB.prepare(
    'INSERT INTO wallets (user_id, name, type, balance) VALUES (?, ?, ?, ?)'
  )
    .bind(userId, name, type, balance)
    .run();

  const wallet = await env.DB.prepare(
    'SELECT id, name, type, balance FROM wallets WHERE id = ? AND user_id = ?'
  )
    .bind(insertResult.meta.last_row_id, userId)
    .first();

  return jsonResponse({ wallet }, 201);
}
