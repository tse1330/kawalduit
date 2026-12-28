import {
  generateRecoveryCode,
  generateStrongTempPin,
  hashPin,
  jsonResponse,
  parseJsonBody,
} from '../../../shared/d1.js';

export async function onRequestPost({ request, env, data }) {
  if (!data?.user?.id) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }
  if (!data?.user?.isOwner) {
    return jsonResponse({ error: 'Akses ditolak. Khusus owner.' }, 403);
  }

  const body = await parseJsonBody(request);
  const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';

  if (!userId) {
    return jsonResponse({ error: 'userId wajib diisi.' }, 400);
  }
  if (userId === 'niko') {
    return jsonResponse({ error: 'Tidak dapat mereset PIN owner melalui endpoint ini.' }, 403);
  }

  const user = await env.DB.prepare('SELECT id, username FROM users WHERE id = ?')
    .bind(userId)
    .first();

  if (!user) {
    return jsonResponse({ error: 'User tidak ditemukan.' }, 404);
  }

  const tempPin = generateStrongTempPin();
  const newRecoveryCode = generateRecoveryCode();
  const [pinHash, recoveryHash] = await Promise.all([
    hashPin(tempPin),
    hashPin(newRecoveryCode),
  ]);

  await env.DB.batch([
    env.DB.prepare(
      'UPDATE users SET pin_hash = ?, recovery_hash = ?, recovery_code_hash = ?, recovery_code = ? WHERE id = ?'
    ).bind(pinHash, recoveryHash, recoveryHash, newRecoveryCode, user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
  ]);

  return jsonResponse({
    ok: true,
    username: user.username,
    tempPin,
    newRecoveryCode,
  });
}

export function onRequest() {
  return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
}
