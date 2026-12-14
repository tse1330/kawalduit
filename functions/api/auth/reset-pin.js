import { ensureMultiUserSchema, hashPin, jsonResponse, parseJsonBody } from '../../../shared/d1.js';
import { USERNAME_REGEX, validatePinStrength } from '../../../shared/pinValidation.js';

export async function onRequestPost({ request, env }) {
  await ensureMultiUserSchema(env.DB, env);

  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const inviteCode = typeof body.inviteCode === 'string' ? body.inviteCode.trim() : '';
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

  const user = await env.DB.prepare('SELECT id, username FROM users WHERE username = ?')
    .bind(username)
    .first();

  if (!user) {
    return jsonResponse({ error: 'Username tidak ditemukan.' }, 404);
  }

  const expectedCode =
    user.id === 'niko'
      ? env?.APP_PIN
        ? String(env.APP_PIN)
        : ''
      : env?.INVITE_CODE
        ? String(env.INVITE_CODE)
        : '';

  if (!expectedCode || inviteCode !== expectedCode) {
    return jsonResponse({ error: 'Kode otorisasi reset tidak valid.' }, 403);
  }

  const nextPinHash = await hashPin(newPin);
  await env.DB.prepare('UPDATE users SET pin_hash = ? WHERE id = ?')
    .bind(nextPinHash, user.id)
    .run();

  return jsonResponse({ ok: true });
}
