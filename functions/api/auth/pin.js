import {
  generateRecoveryCode,
  hashPin,
  jsonResponse,
  parseJsonBody,
  verifyPinHash,
} from '../../../shared/d1.js';
import { PIN_REGEX, validatePinStrength } from '../../../shared/pinValidation.js';

export async function onRequestPost({ request, env, data }) {
  if (!data?.user?.id) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const action = body.action === 'rotate_recovery' ? 'rotate_recovery' : 'change';
  const currentPin = typeof body.currentPin === 'string' ? body.currentPin.trim() : '';

  if (!PIN_REGEX.test(currentPin)) {
    return jsonResponse({ error: 'PIN saat ini harus berupa 4-6 digit angka.' }, 400);
  }

  const user = await env.DB.prepare('SELECT id, pin_hash FROM users WHERE id = ?')
    .bind(data.user.id)
    .first();

  if (!user) {
    return jsonResponse({ error: 'Akun tidak ditemukan.' }, 404);
  }

  const pinVerification = await verifyPinHash(currentPin, user.pin_hash);
  if (!pinVerification.valid) {
    return jsonResponse({ error: 'PIN saat ini salah.' }, 403);
  }

  if (action === 'rotate_recovery') {
    const recoveryCode = generateRecoveryCode();
    const recoveryHash = await hashPin(recoveryCode);
    await env.DB.prepare(
      'UPDATE users SET recovery_hash = ?, recovery_code_hash = ? WHERE id = ?'
    )
      .bind(recoveryHash, recoveryHash, user.id)
      .run();

    return jsonResponse({ ok: true, recoveryCode });
  }

  const newPin = typeof body.newPin === 'string' ? body.newPin.trim() : '';
  const pinCheck = validatePinStrength(newPin);
  if (!pinCheck.valid) {
    return jsonResponse({ error: pinCheck.error }, 400);
  }

  const nextPinHash = await hashPin(newPin);
  await env.DB.prepare('UPDATE users SET pin_hash = ? WHERE id = ?')
    .bind(nextPinHash, user.id)
    .run();

  return jsonResponse({ ok: true });
}
