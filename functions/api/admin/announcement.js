import { jsonResponse, parseJsonBody } from '../../../shared/d1.js';

const ANNOUNCEMENT_KEY = 'global_announcement';
const MAX_ANNOUNCEMENT_LENGTH = 240;

function ensureOwner(data) {
  if (!data?.user?.id) {
    return jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401);
  }
  if (!data?.user?.isOwner) {
    return jsonResponse({ error: 'Akses ditolak. Khusus owner.' }, 403);
  }
  return null;
}

export async function onRequestPost({ request, env, data }) {
  const denied = ensureOwner(data);
  if (denied) return denied;

  const body = await parseJsonBody(request);
  if (typeof body?.message !== 'string') {
    return jsonResponse({ error: 'Pesan pengumuman harus berupa teks.' }, 400);
  }

  const message = body.message.trim();
  if (!message) {
    await env.DB.prepare('DELETE FROM app_settings WHERE key = ?')
      .bind(ANNOUNCEMENT_KEY)
      .run();
    return jsonResponse({ ok: true, announcement: null });
  }

  if (message.length > MAX_ANNOUNCEMENT_LENGTH) {
    return jsonResponse(
      { error: `Pesan pengumuman maksimal ${MAX_ANNOUNCEMENT_LENGTH} karakter.` },
      400
    );
  }

  const updatedAt = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`
  )
    .bind(ANNOUNCEMENT_KEY, message, updatedAt)
    .run();

  return jsonResponse({
    ok: true,
    announcement: { message, updatedAt },
  });
}

export async function onRequestDelete({ env, data }) {
  const denied = ensureOwner(data);
  if (denied) return denied;

  await env.DB.prepare('DELETE FROM app_settings WHERE key = ?')
    .bind(ANNOUNCEMENT_KEY)
    .run();

  return jsonResponse({ ok: true, announcement: null });
}

export function onRequest() {
  return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
}
