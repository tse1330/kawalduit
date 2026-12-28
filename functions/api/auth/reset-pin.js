import {
  checkRateLimit,
  clearAuthFailures,
  ensureMultiUserSchema,
  generateRecoveryCode,
  hashPin,
  jsonResponse,
  parseJsonBody,
  recordAuthFailure,
  verifyPinHash,
} from '../../../shared/d1.js';
import { USERNAME_REGEX, validatePinStrength } from '../../../shared/pinValidation.js';

export async function onRequestPost({ request, env }) {
  await ensureMultiUserSchema(env.DB, env);

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  if (
    typeof body.username !== 'string' ||
    typeof body.newPin !== 'string' ||
    (body.recoveryCode !== undefined && typeof body.recoveryCode !== 'string') ||
    (body.inviteCode !== undefined && typeof body.inviteCode !== 'string')
  ) {
    return jsonResponse({ error: 'Username, kode otorisasi, atau PIN baru tidak valid.' }, 400);
  }

  const username = body.username.trim();
  const rawCode =
    body.recoveryCode?.trim()
      ? body.recoveryCode
      : body.inviteCode || '';
  const code = rawCode.trim();
  const newPin = body.newPin.trim();

  if (!USERNAME_REGEX.test(username)) {
    return jsonResponse(
      { error: 'Username harus 3-24 karakter (huruf, angka, titik, atau underscore).' },
      400
    );
  }

  const pinCheck = validatePinStrength(newPin);
  if (!pinCheck.valid) {
    return jsonResponse({ error: pinCheck.error }, 400);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipRateKey = `reset-ip:${ip}:${username}`;
  const accountRateKey = `reset-account:${username}`;
  const [ipLimit, accountLimit] = await Promise.all([
    checkRateLimit(env.DB, ipRateKey),
    checkRateLimit(env.DB, accountRateKey),
  ]);
  if (ipLimit.limited || accountLimit.limited) {
    const remainingMinutes = Math.max(
      ipLimit.remainingMinutes,
      accountLimit.remainingMinutes,
    );
    return jsonResponse(
      {
        error: `Terlalu banyak percobaan salah (3x). Reset dikunci ${remainingMinutes} menit.`,
      },
      429
    );
  }

  const user = await env.DB.prepare(
    'SELECT id, username, recovery_hash, recovery_code_hash FROM users WHERE username = ?'
  )
    .bind(username)
    .first();

  if (!user) {
    const [accountFailure, ipFailure] = await Promise.all([
      recordAuthFailure(env.DB, accountRateKey),
      recordAuthFailure(env.DB, ipRateKey),
    ]);
    if (accountFailure.locked || ipFailure.locked) {
      return jsonResponse(
        { error: 'Terlalu banyak percobaan salah (3x). Reset dikunci 15 menit.' },
        429
      );
    }
    return jsonResponse({ error: 'Kode otorisasi reset tidak valid.' }, 403);
  }

  const appPin = env?.APP_PIN ? String(env.APP_PIN) : '';
  let authorized = false;

  if (user.id === 'niko') {
    authorized = Boolean(appPin && code === appPin);
  } else {
    const storedRecoveryHash = user.recovery_code_hash || user.recovery_hash;
    const recoveryCheck = storedRecoveryHash
      ? await verifyPinHash(code.toUpperCase(), storedRecoveryHash)
      : { valid: false, needsRehash: false };
    authorized = Boolean(code && recoveryCheck.valid);
  }

  if (!authorized) {
    const [accountFailure, ipFailure] = await Promise.all([
      recordAuthFailure(env.DB, accountRateKey),
      recordAuthFailure(env.DB, ipRateKey),
    ]);
    if (accountFailure.locked || ipFailure.locked) {
      return jsonResponse(
        { error: 'Terlalu banyak percobaan salah (3x). Reset dikunci 15 menit.' },
        429
      );
    }
    return jsonResponse({ error: 'Kode otorisasi reset tidak valid.' }, 403);
  }

  const nextPinHash = await hashPin(newPin);
  const newRecoveryCode = generateRecoveryCode();
  const nextRecoveryHash = await hashPin(newRecoveryCode);

  await env.DB.batch([
    env.DB.prepare(
      'UPDATE users SET pin_hash = ?, recovery_hash = ?, recovery_code_hash = ?, recovery_code = ? WHERE id = ?'
    ).bind(nextPinHash, nextRecoveryHash, nextRecoveryHash, newRecoveryCode, user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
  ]);

  await Promise.all([
    clearAuthFailures(env.DB, accountRateKey),
    clearAuthFailures(env.DB, ipRateKey),
  ]);

  return jsonResponse({ ok: true, newRecoveryCode });
}
