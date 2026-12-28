import { jsonResponse, parseJsonBody } from '../../../shared/d1.js';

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
  if (userId === 'niko' || userId === data.user.id) {
    return jsonResponse({ error: 'Tidak dapat menghapus akun owner.' }, 403);
  }

  const user = await env.DB.prepare('SELECT id, username FROM users WHERE id = ?')
    .bind(userId)
    .first();

  if (!user) {
    return jsonResponse({ error: 'User tidak ditemukan.' }, 404);
  }

  try {
    await env.DB.prepare('DELETE FROM passkey_credentials WHERE user_id = ?')
      .bind(user.id)
      .run();
  } catch {
    // Table may not exist in older deployments
  }

  try {
    await env.DB.prepare('DELETE FROM webauthn_challenges WHERE user_id = ?')
      .bind(user.id)
      .run();
  } catch {
    // Table may not exist in older deployments
  }

  await env.DB.batch([
    env.DB.prepare('DELETE FROM transactions WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM budgets WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM wallets WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ]);

  return jsonResponse({
    ok: true,
    deletedUserId: user.id,
    deletedUsername: user.username,
  });
}

export function onRequest() {
  return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
}
