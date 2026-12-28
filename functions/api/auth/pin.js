import {
  checkRateLimit,
  clearAuthFailures,
  hashPin,
  jsonResponse,
  parseJsonBody,
  recordAuthFailure,
  verifyPinHash,
} from '../../../shared/d1.js';
import { PIN_REGEX, validatePinStrength } from '../../../shared/pinValidation.js';

function getCurrentSessionToken(request) {
  const headerToken = (request.headers.get('x-session-token') || '').trim();
  if (headerToken) return headerToken;
  const cookieToken = (request.headers.get('Cookie') || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('kawalduit_session='))
    ?.slice('kawalduit_session='.length);
  return cookieToken ? decodeURIComponent(cookieToken) : '';
}

export async function onRequestPost({ request, env, data }) {
  if (!data?.user?.id) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const accountRateKey = `pin:${data.user.id}`;
  const ipRateKey = `pin-ip:${ip}:${data.user.id}`;
  const [accountLimit, ipLimit] = await Promise.all([
    checkRateLimit(env.DB, accountRateKey),
    checkRateLimit(env.DB, ipRateKey),
  ]);
  if (accountLimit.limited || ipLimit.limited) {
    const minutes = Math.max(accountLimit.remainingMinutes, ipLimit.remainingMinutes);
    return jsonResponse(
      { error: `Terlalu banyak percobaan salah. Coba lagi dalam ${minutes} menit.` },
      429
    );
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const currentPin = typeof body.currentPin === 'string' ? body.currentPin.trim() : '';
  const newPin = typeof body.newPin === 'string' ? body.newPin.trim() : '';

  if (!PIN_REGEX.test(currentPin)) {
    return jsonResponse({ error: 'PIN saat ini harus berupa 4-6 digit angka.' }, 400);
  }

  const pinCheck = validatePinStrength(newPin);
  if (!pinCheck.valid) {
    return jsonResponse({ error: pinCheck.error }, 400);
  }

  const user = await env.DB.prepare('SELECT id, pin_hash FROM users WHERE id = ?')
    .bind(data.user.id)
    .first();

  if (!user) {
    return jsonResponse({ error: 'Akun tidak ditemukan.' }, 404);
  }

  const pinVerification = await verifyPinHash(currentPin, user.pin_hash);
  if (!pinVerification.valid) {
    const [accountFailure, ipFailure] = await Promise.all([
      recordAuthFailure(env.DB, accountRateKey),
      recordAuthFailure(env.DB, ipRateKey),
    ]);
    if (accountFailure.locked || ipFailure.locked) {
      const minutes = Math.max(accountFailure.remainingMinutes || 15, ipFailure.remainingMinutes || 15);
      return jsonResponse(
        { error: `Terlalu banyak percobaan salah. Akses ubah PIN dikunci ${minutes} menit.` },
        429
      );
    }
    return jsonResponse({ error: 'PIN saat ini salah.' }, 403);
  }

  const nextPinHash = await hashPin(newPin);
  const currentToken = getCurrentSessionToken(request);
  const statements = [
    env.DB.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').bind(nextPinHash, user.id),
    currentToken
      ? env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').bind(user.id, currentToken)
      : env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
  ];

  await env.DB.batch(statements);
  await Promise.all([
    clearAuthFailures(env.DB, accountRateKey),
    clearAuthFailures(env.DB, ipRateKey),
  ]);

  return jsonResponse({ ok: true });
}
