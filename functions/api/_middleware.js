import { ensureMultiUserSchema, hashPin, jsonResponse } from '../../shared/d1.js';

const PUBLIC_API_PATHS = new Set(['/api/health', '/api/auth/register', '/api/auth/reset-pin']);

export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const pathname = url.pathname.replace(/\/+$/, '');

    if (context.env?.DB) {
      await ensureMultiUserSchema(context.env.DB, context.env);
    }

    if (!PUBLIC_API_PATHS.has(pathname)) {
      const username = (context.request.headers.get('x-app-user') || '').trim();
      const pin = context.request.headers.get('x-app-pin') || '';

      if (!username || !pin) {
        return jsonResponse({ error: 'Username dan PIN wajib diisi.' }, 401);
      }

      const pinHash = await hashPin(pin);
      const user = await context.env.DB.prepare(
        'SELECT id, username, pin_hash FROM users WHERE username = ?'
      )
        .bind(username)
        .first();

      if (!user || user.pin_hash !== pinHash) {
        return jsonResponse({ error: 'Username atau PIN tidak valid.' }, 401);
      }

      context.data = context.data || {};
      context.data.user = { id: user.id, username: user.username };
    }

    return await context.next();
  } catch (err) {
    console.error('API Error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan pada server.' }, 500);
  }
}
