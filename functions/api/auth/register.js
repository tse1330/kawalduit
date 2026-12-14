import { ensureMultiUserSchema, hashPin, jsonResponse, parseJsonBody } from '../../../shared/d1.js';

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;
const PIN_REGEX = /^\d{4,8}$/;

const DEFAULT_WALLETS = [
  { name: 'Bank Utama', type: 'BANK' },
  { name: 'E-Wallet / QRIS', type: 'EWALLET' },
  { name: 'Dompet Cash', type: 'CASH' },
];

export async function onRequestPost({ request, env }) {
  await ensureMultiUserSchema(env.DB, env);

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const pin = typeof body.pin === 'string' ? body.pin.trim() : String(body.pin ?? '').trim();
  const inviteCode = typeof body.inviteCode === 'string' ? body.inviteCode.trim() : '';

  if (!USERNAME_REGEX.test(username)) {
    return jsonResponse(
      { error: 'Username harus 3-20 karakter (huruf kecil, angka, atau underscore).' },
      400
    );
  }

  if (!PIN_REGEX.test(pin)) {
    return jsonResponse({ error: 'PIN harus berupa 4-8 digit angka.' }, 400);
  }

  const expectedInviteCode = env?.INVITE_CODE
    ? String(env.INVITE_CODE)
    : env?.APP_PIN
      ? String(env.APP_PIN)
      : '';

  if (!expectedInviteCode || inviteCode !== expectedInviteCode) {
    return jsonResponse({ error: 'Kode undangan tidak valid.' }, 403);
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ?')
    .bind(username)
    .first();

  if (existing) {
    return jsonResponse({ error: 'Username sudah terdaftar.' }, 409);
  }

  const userId = crypto.randomUUID();
  const pinHash = await hashPin(pin);
  const createdAt = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO users (id, username, pin_hash, created_at) VALUES (?, ?, ?, ?)'
    ).bind(userId, username, pinHash, createdAt),
    ...DEFAULT_WALLETS.map((w) =>
      env.DB.prepare(
        'INSERT INTO wallets (user_id, name, type, balance) VALUES (?, ?, ?, 0)'
      ).bind(userId, w.name, w.type)
    ),
  ]);

  return jsonResponse({ user: { id: userId, username } }, 201);
}
