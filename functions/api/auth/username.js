import {
  checkRateLimit,
  clearAuthFailures,
  jsonResponse,
  parseJsonBody,
  recordAuthFailure,
  verifyPinHash,
} from '../../../shared/d1.js';
import { USERNAME_REGEX } from '../../../shared/pinValidation.js';

export async function onRequestPost({ request, env, data }) {
  const userId = data?.user?.id;
  if (!userId) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  const rateKey = `username:${userId}`;
  const limitCheck = await checkRateLimit(env.DB, rateKey);
  if (limitCheck.limited) {
    return jsonResponse(
      {
        error: `Terlalu banyak percobaan perubahan username. Coba lagi dalam ${limitCheck.remainingMinutes} menit.`,
      },
      429
    );
  }

  const body = await parseJsonBody(request);
  if (!body) {
    await recordAuthFailure(env.DB, rateKey);
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  if (
    (body.currentPin !== undefined && typeof body.currentPin !== 'string') ||
    typeof body.newUsername !== 'string' ||
    (body.displayName !== undefined && body.displayName !== null && typeof body.displayName !== 'string')
  ) {
    await recordAuthFailure(env.DB, rateKey);
    return jsonResponse({ error: 'PIN, nama, atau username tidak valid.' }, 400);
  }

  const currentPin = typeof body.currentPin === 'string' ? body.currentPin : '';
  const currentUser = await env.DB.prepare('SELECT username, display_name, pin_hash FROM users WHERE id = ?')
    .bind(userId)
    .first();
  const pinVerification = await verifyPinHash(currentPin, currentUser?.pin_hash);
  if (!currentPin || !pinVerification.valid) {
    await recordAuthFailure(env.DB, rateKey);
    return jsonResponse({ error: 'PIN saat ini tidak valid.' }, 403);
  }

  const username = body.newUsername.trim();
  if (!USERNAME_REGEX.test(username)) {
    await recordAuthFailure(env.DB, rateKey);
    return jsonResponse(
      { error: 'Username harus 3-24 karakter (huruf, angka, titik, atau underscore).' },
      400
    );
  }

  const hasDisplayNameField = body.displayName !== undefined;
  const displayName = hasDisplayNameField
    ? String(body.displayName || '').trim().slice(0, 40) || null
    : currentUser?.display_name || null;

  const existing = await env.DB.prepare(
    'SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id != ?'
  )
    .bind(username, userId)
    .first();

  if (existing) {
    await recordAuthFailure(env.DB, rateKey);
    return jsonResponse({ error: 'Username sudah digunakan.' }, 409);
  }

  const updateResult = await env.DB.prepare(
    'UPDATE users SET username = ?, display_name = ? WHERE id = ?'
  )
    .bind(username, displayName, userId)
    .run();
  if (!(updateResult?.meta?.changes > 0)) {
    return jsonResponse({ error: 'Pengguna tidak ditemukan.' }, 404);
  }

  await clearAuthFailures(env.DB, rateKey);

  return jsonResponse({ ok: true, username, displayName });
}
