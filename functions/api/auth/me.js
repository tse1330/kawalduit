import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestGet({ env, data }) {
  const userId = data?.user?.id;
  if (!userId) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  const user = await env.DB.prepare(
    'SELECT id, username, display_name, avatar_url FROM users WHERE id = ?'
  )
    .bind(userId)
    .first();

  if (!user) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  return jsonResponse({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.display_name || null,
      isOwner: user.id === 'niko',
      avatarUrl: user.avatar_url || null,
      sessionExpiresAt: data.user.sessionExpiresAt,
    },
  });
}
