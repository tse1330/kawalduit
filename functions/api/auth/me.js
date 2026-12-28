import { ensureUserRecoveryCode, jsonResponse } from '../../../shared/d1.js';

export async function onRequestGet({ env, data }) {
  const userId = data?.user?.id;
  if (!userId) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  let user;
  try {
    user = await env.DB.prepare(
      'SELECT id, username, display_name, avatar_url, recovery_code FROM users WHERE id = ?'
    )
      .bind(userId)
      .first();
  } catch (err) {
    if (!String(err?.message || err).includes('no such column')) throw err;
    user = await env.DB.prepare('SELECT id, username FROM users WHERE id = ?')
      .bind(userId)
      .first();
  }

  if (!user) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  const activeRecoveryCode = await ensureUserRecoveryCode(env.DB, user.id, user.recovery_code);

  return jsonResponse({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.display_name || null,
      isOwner: user.id === 'niko',
      avatarUrl: user.avatar_url || null,
      recovery_code: activeRecoveryCode,
      sessionExpiresAt: data.user.sessionExpiresAt,
    },
  });
}
