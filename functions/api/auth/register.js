import {
  checkRateLimit,
  clearAuthFailures,
  ensureMultiUserSchema,
  generateRecoveryCode,
  generateSessionToken,
  hashPin,
  jsonResponse,
  parseJsonBody,
  recordAuthFailure,
} from '../../../shared/d1.js';
import { USERNAME_REGEX, validatePinStrength } from '../../../shared/pinValidation.js';

const DEFAULT_WALLETS = [
  { name: 'Bank Utama', type: 'BANK' },
  { name: 'E-Wallet / QRIS', type: 'EWALLET' },
  { name: 'Dompet Cash', type: 'CASH' },
];

async function registrationFailure(env, rateKey, message, status = 400) {
  const failure = await recordAuthFailure(env.DB, rateKey);
  if (failure.locked) {
    return jsonResponse(
      { error: 'Terlalu banyak percobaan salah (3x). Registrasi dikunci 15 menit.' },
      429
    );
  }
  return jsonResponse({ error: message }, status);
}

export async function onRequestPost({ request, env }) {
  await ensureMultiUserSchema(env.DB, env);

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rateKey = `reg:${ip}`;
  const limitCheck = await checkRateLimit(env.DB, rateKey);
  if (limitCheck.limited) {
    return jsonResponse(
      {
        error: `Terlalu banyak percobaan registrasi gagal (3x). Coba lagi dalam ${limitCheck.remainingMinutes} menit.`,
      },
      429
    );
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return registrationFailure(env, rateKey, 'Body JSON tidak valid.');
  }

  if (typeof body.username !== 'string' || typeof body.pin !== 'string') {
    return registrationFailure(env, rateKey, 'Username atau PIN tidak valid.');
  }
  const username = body.username.trim();
  const pin = body.pin.trim();

  if (!USERNAME_REGEX.test(username)) {
    return registrationFailure(
      env,
      rateKey,
      'Username harus 3-24 karakter (huruf, angka, titik, atau underscore).'
    );
  }

  const pinCheck = validatePinStrength(pin);
  if (!pinCheck.valid) {
    return registrationFailure(env, rateKey, pinCheck.error);
  }

  const reservedOwner =
    typeof env?.OWNER_USERNAME === 'string' && env.OWNER_USERNAME.trim()
      ? env.OWNER_USERNAME.trim().toLowerCase()
      : '';
  const lowerUsername = username.toLowerCase();
  if (lowerUsername === 'niko' || (reservedOwner && lowerUsername === reservedOwner)) {
    return registrationFailure(env, rateKey, 'Username tidak tersedia.', 409);
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?)')
    .bind(username)
    .first();

  if (existing) {
    return registrationFailure(env, rateKey, 'Username sudah terdaftar.', 409);
  }

  const userId = crypto.randomUUID();
  const pinHash = await hashPin(pin);
  const recoveryCode = generateRecoveryCode();
  const recoveryHash = await hashPin(recoveryCode);
  const createdAt = new Date().toISOString();
  const token = generateSessionToken();
  const now = Date.now();
  const expiresAt = now + 43_200_000;

  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO users (id, username, pin_hash, recovery_hash, recovery_code_hash, recovery_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(userId, username, pinHash, recoveryHash, recoveryHash, recoveryCode, createdAt),
    ...DEFAULT_WALLETS.map((w) =>
      env.DB.prepare(
        'INSERT INTO wallets (user_id, name, type, balance) VALUES (?, ?, ?, 0)'
      ).bind(userId, w.name, w.type)
    ),
    env.DB.prepare(
      'INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).bind(token, userId, expiresAt, now),
  ]);

  await clearAuthFailures(env.DB, rateKey);

  const response = jsonResponse(
    {
      token,
      user: {
        id: userId,
        username,
        recovery_code: recoveryCode,
        sessionExpiresAt: expiresAt,
      },
      recoveryCode,
    },
    201
  );
  response.headers.set(
    'Set-Cookie',
    `kawalduit_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`
  );
  return response;
}
