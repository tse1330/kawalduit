import {
  checkRateLimit,
  clearAuthFailures,
  hashPin,
  jsonResponse,
  recordAuthFailure,
} from '../../../shared/d1.js';

export async function onRequestPost(context) {
  const db = context.env.DB;
  const body = await context.request.json().catch(() => ({}));
  const username = (body.username || '').trim();
  const pin = String(body.pin || '');

  if (!username || !pin) {
    return jsonResponse({ error: 'Username dan PIN wajib diisi.' }, 400);
  }

  const cleanUser = username.toLowerCase();
  const ip = context.request.headers.get('CF-Connecting-IP') || 'unknown';
  const rateKey = `login:${ip}:${cleanUser}`;

  const limitCheck = await checkRateLimit(db, rateKey);
  if (limitCheck.limited) {
    return jsonResponse(
      {
        error: `Terlalu banyak percobaan salah (3x). Coba lagi dalam ${limitCheck.remainingMinutes} menit.`,
      },
      429
    );
  }

  const pinHash = await hashPin(pin);
  const user = await db
    .prepare('SELECT id, username, pin_hash, avatar_url FROM users WHERE LOWER(username) = ?')
    .bind(cleanUser)
    .first();

  if (!user || user.pin_hash !== pinHash) {
    const failure = await recordAuthFailure(db, rateKey);
    if (failure.locked) {
      return jsonResponse(
        { error: 'Terlalu banyak percobaan salah (3x). Akun dikunci 15 menit.' },
        429
      );
    }
    return jsonResponse(
      {
        error: `Username atau PIN tidak valid. Sisa percobaan: ${failure.remaining}x.`,
      },
      401
    );
  }

  await clearAuthFailures(db, rateKey);

  /* Bikin session token berlaku 12 jam (tabel sessions udah lu bikin di D1 tadi) */
  const token = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = now + 12 * 60 * 60 * 1000;

  await db
    .prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(token, user.id, expiresAt, now)
    .run();

  return jsonResponse({
    token,
    user: {
      id: user.id,
      username: user.username,
      isOwner: user.id === 'niko',
      avatarUrl: user.avatar_url || null,
    },
  });
}