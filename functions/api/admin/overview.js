import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestGet({ env, data }) {
  if (!data?.user?.id) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }
  if (!data?.user?.isOwner) {
    return jsonResponse({ error: 'Akses ditolak. Khusus owner.' }, 403);
  }

  const [usersRes, txCountRes, announcementRow] = await Promise.all([
    env.DB.prepare(`
      SELECT
        u.id,
        u.username,
        u.display_name,
        u.created_at,
        COALESCE(tx.tx_count, 0) AS tx_count,
        tx.last_tx_at,
        sess.last_session_ms
      FROM users u
      LEFT JOIN (
        SELECT user_id, COUNT(*) AS tx_count, MAX(created_at) AS last_tx_at
        FROM transactions
        GROUP BY user_id
      ) tx ON tx.user_id = u.id
      LEFT JOIN (
        SELECT user_id, MAX(created_at) AS last_session_ms
        FROM sessions
        GROUP BY user_id
      ) sess ON sess.user_id = u.id
      ORDER BY u.created_at ASC
    `).all(),
    env.DB.prepare('SELECT COUNT(*) AS totalTransactions FROM transactions').first(),
    env.DB.prepare('SELECT value, updated_at FROM app_settings WHERE key = ?')
      .bind('global_announcement')
      .first(),
  ]);

  const users = (usersRes.results || []).map((u) => {
    const candidates = [];
    if (u.last_tx_at) {
      const txMs = Date.parse(u.last_tx_at);
      if (Number.isFinite(txMs)) candidates.push(txMs);
    }
    if (u.last_session_ms !== null && u.last_session_ms !== undefined) {
      const sessMs = Number(u.last_session_ms);
      if (Number.isFinite(sessMs)) candidates.push(sessMs);
    }
    if (u.created_at) {
      const createdMs = Date.parse(u.created_at);
      if (Number.isFinite(createdMs)) candidates.push(createdMs);
    }
    const lastActive = candidates.length > 0 ? new Date(Math.max(...candidates)).toISOString() : null;
    return {
      id: u.id,
      username: u.username,
      display_name: u.display_name || null,
      created_at: u.created_at,
      tx_count: Number(u.tx_count || 0),
      last_active: lastActive,
    };
  });

  const totalTransactions = Number(txCountRes?.totalTransactions ?? 0);
  const announcement = announcementRow?.value
    ? { message: announcementRow.value, updatedAt: announcementRow.updated_at }
    : null;

  return jsonResponse({
    totalUsers: users.length,
    totalTransactions,
    users,
    announcement,
  });
}

export function onRequest() {
  return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
}
