import {
  checkRateLimit,
  clearAuthFailures,
  ensureUserRecoveryCode,
  generateSessionToken,
  hashPin,
  jsonResponse,
  parseJsonBody,
  recordAuthFailure,
  verifyPinHash,
} from '../../../shared/d1.js';
import { PIN_REGEX } from '../../../shared/pinValidation.js';

export async function onRequestPost(context) {
  const db = context.env.DB;
  const body = await parseJsonBody(context.request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }
  if (typeof body.username !== 'string' || typeof body.pin !== 'string') {
    return jsonResponse({ error: 'Username dan PIN wajib diisi.' }, 400);
  }
  const username = body.username.trim();
  const pin = body.pin.trim();

  if (!username || !pin) {
    return jsonResponse({ error: 'Username dan PIN wajib diisi.' }, 400);
  }
  if (!PIN_REGEX.test(pin)) {
    return jsonResponse({ error: 'PIN harus berupa 4-6 digit angka.' }, 400);
  }

  const cleanUser = username.toLowerCase();
  const ip = context.request.headers.get('CF-Connecting-IP') || 'unknown';
  const rateKey = `login:${ip}:${cleanUser}`;
  const accountRateKey = `login:${cleanUser}`;

  const [ipLimit, accountLimit] = await Promise.all([
    checkRateLimit(db, rateKey),
    checkRateLimit(db, accountRateKey),
  ]);
  if (ipLimit.limited || accountLimit.limited) {
    const remainingMinutes = Math.max(ipLimit.remainingMinutes, accountLimit.remainingMinutes);
    return jsonResponse(
      {
        error: `Terlalu banyak percobaan salah (3x). Coba lagi dalam ${remainingMinutes} menit.`,
      },
      429
    );
  }

  let user;
  try {
    user = await db
      .prepare(
        'SELECT id, username, display_name, pin_hash, avatar_url, recovery_code FROM users WHERE LOWER(username) = ?'
      )
      .bind(cleanUser)
      .first();
  } catch (err) {
    if (!String(err?.message || err).includes('no such column')) throw err;
    user = await db
      .prepare('SELECT id, username, pin_hash FROM users WHERE LOWER(username) = ?')
      .bind(cleanUser)
      .first();
  }

  const verification = await verifyPinHash(pin, user?.pin_hash);
  if (!user || !verification.valid) {
    const [ipFailure, accountFailure] = await Promise.all([
      recordAuthFailure(db, rateKey),
      recordAuthFailure(db, accountRateKey),
    ]);
    if (ipFailure.locked || accountFailure.locked) {
      const minutes = Math.max(ipFailure.remainingMinutes || 15, accountFailure.remainingMinutes || 15);
      return jsonResponse(
        { error: `Terlalu banyak percobaan salah. Akun dikunci ${minutes} menit.` },
        429
      );
    }
    return jsonResponse(
      {
        error: `Username atau PIN tidak valid. Sisa percobaan: ${Math.min(
          ipFailure.remaining,
          accountFailure.remaining,
        )}x.`,
      },
      401
    );
  }

  if (verification.needsRehash) {
    const upgradedHash = await hashPin(pin);
    await db
      .prepare('UPDATE users SET pin_hash = ? WHERE id = ? AND pin_hash = ?')
      .bind(upgradedHash, user.id, user.pin_hash)
      .run();
  }

  await Promise.all([clearAuthFailures(db, rateKey), clearAuthFailures(db, accountRateKey)]);

  const token = generateSessionToken();
  const now = Date.now();
  const expiresAt = now + 43_200_000;

  await db
    .prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(token, user.id, expiresAt, now)
    .run();

  const activeRecoveryCode = await ensureUserRecoveryCode(db, user.id, user.recovery_code);

  const response = jsonResponse({
    token,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.display_name || null,
      isOwner: user.id === 'niko',
      avatarUrl: user.avatar_url || null,
      recovery_code: activeRecoveryCode,
      sessionExpiresAt: expiresAt,
    },
  });
  response.headers.set(
    'Set-Cookie',
    `kawalduit_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`
  );
  return response;
}