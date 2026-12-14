import {
  checkRateLimit,
  clearAuthFailures,
  ensureMultiUserSchema,
  generateRecoveryCode,
  hashPin,
  jsonResponse,
  parseJsonBody,
  recordAuthFailure,
} from '../../../shared/d1.js';
import { USERNAME_REGEX, validatePinStrength } from '../../../shared/pinValidation.js';

export async function onRequestPost({ request, env }) {
  await ensureMultiUserSchema(env.DB, env);

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const rawCode =
    typeof body.recoveryCode === 'string' && body.recoveryCode.trim()
      ? body.recoveryCode
      : typeof body.inviteCode === 'string'
        ? body.inviteCode
        : '';
  const code = rawCode.trim();
  const newPin =
    typeof body.newPin === 'string' ? body.newPin.trim() : String(body.newPin ?? '').trim();

  if (!USERNAME_REGEX.test(username)) {
    return jsonResponse(
      { error: 'Username harus 3-20 karakter (huruf, angka, atau underscore).' },
      400
    );
  }

  const pinCheck = validatePinStrength(newPin);
  if (!pinCheck.valid) {
    return jsonResponse({ error: pinCheck.error }, 400);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rateKey = `reset:${ip}:${username}`;
  const limitCheck = await checkRateLimit(env.DB, rateKey);
  if (limitCheck.limited) {
    return jsonResponse(
      {
        error: `Terlalu banyak percobaan salah (3x). Reset dikunci ${limitCheck.remainingMinutes} menit.`,
      },
      429
    );
  }

  const user = await env.DB.prepare(
    'SELECT id, username, recovery_hash FROM users WHERE username = ?'
  )
    .bind(username)
    .first();

  if (!user) {
    return jsonResponse({ error: 'Username tidak ditemukan.' }, 404);
  }

  const appPin = env?.APP_PIN ? String(env.APP_PIN) : '';
  let authorized = false;

  if (user.id === 'niko') {
    authorized = Boolean(appPin && code === appPin);
  } else {
    const codeHash = code ? await hashPin(code.toUpperCase()) : '';
    const matchesRecovery = Boolean(user.recovery_hash && codeHash === user.recovery_hash);
    const matchesMaster = Boolean(appPin && code === appPin);
    authorized = matchesRecovery || matchesMaster;
  }

  if (!authorized) {
    const failure = await recordAuthFailure(env.DB, rateKey);
    if (failure.locked) {
      return jsonResponse(
        { error: 'Terlalu banyak percobaan salah (3x). Reset dikunci 15 menit.' },
        429
      );
    }
    return jsonResponse(
      {
        error: `Kode otorisasi reset tidak valid. Sisa percobaan: ${failure.remaining}x.`,
      },
      403
    );
  }

  const nextPinHash = await hashPin(newPin);
  const newRecoveryCode = generateRecoveryCode();
  const nextRecoveryHash = await hashPin(newRecoveryCode);

  await env.DB.prepare('UPDATE users SET pin_hash = ?, recovery_hash = ? WHERE id = ?')
    .bind(nextPinHash, nextRecoveryHash, user.id)
    .run();

  await clearAuthFailures(env.DB, rateKey);

  return jsonResponse({ ok: true, newRecoveryCode });
}
