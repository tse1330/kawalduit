import { ALLOWED_WALLET_TYPES, jsonResponse, parseJsonBody } from '../../shared/d1.js';

export async function onRequestGet({ env }) {
  const { results: wallets } = await env.DB.prepare(
    'SELECT id, name, type, balance FROM wallets ORDER BY id ASC'
  ).all();

  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);
  return jsonResponse({ wallets, totalBalance });
}

export async function onRequestPost({ request, env }) {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const type = typeof body.type === 'string' ? body.type.toUpperCase().trim() : '';
  const balance = Number(body.balance ?? 0);

  if (!name) {
    return jsonResponse({ error: 'Nama dompet wajib diisi.' }, 400);
  }
  if (!ALLOWED_WALLET_TYPES.includes(type)) {
    return jsonResponse({ error: 'Tipe dompet harus BANK, EWALLET, atau CASH.' }, 400);
  }
  if (!Number.isInteger(balance)) {
    return jsonResponse({ error: 'Saldo awal harus berupa angka bulat.' }, 400);
  }

  const insertResult = await env.DB.prepare(
    'INSERT INTO wallets (name, type, balance) VALUES (?, ?, ?)'
  )
    .bind(name, type, balance)
    .run();

  const wallet = await env.DB.prepare('SELECT id, name, type, balance FROM wallets WHERE id = ?')
    .bind(insertResult.meta.last_row_id)
    .first();

  return jsonResponse({ wallet }, 201);
}
