import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestGet({ env, data }) {
  if (!data?.user?.isOwner) {
    return jsonResponse({ error: 'Akses ditolak. Khusus owner.' }, 403);
  }

  const [usersRes, txCountRes] = await env.DB.batch([
    env.DB.prepare(
      'SELECT id, username, created_at FROM users ORDER BY created_at ASC'
    ),
    env.DB.prepare('SELECT COUNT(*) AS totalTransactions FROM transactions'),
  ]);

  const users = usersRes.results || [];
  const totalTransactions = txCountRes.results?.[0]?.totalTransactions ?? 0;

  return jsonResponse({
    totalUsers: users.length,
    totalTransactions,
    users,
  });
}
