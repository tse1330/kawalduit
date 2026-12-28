import { jsonResponse } from '../../shared/d1.js';

export async function onRequestGet({ env, data }) {
  if (!data?.user?.id) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }

  const row = await env.DB.prepare(
    'SELECT value, updated_at FROM app_settings WHERE key = ?'
  )
    .bind('global_announcement')
    .first();

  return jsonResponse({
    announcement: row?.value
      ? { message: row.value, updatedAt: row.updated_at }
      : null,
  });
}
