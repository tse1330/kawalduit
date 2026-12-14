import {
  checkRateLimit,
  clearAuthFailures,
  ensureMultiUserSchema,
  hashPin,
  jsonResponse,
  recordAuthFailure,
} from '../../shared/d1.js';

const PUBLIC_API_PATHS = new Set([
  '/api/health',
  '/api/auth/register',
  '/api/auth/reset-pin',
  '/api/auth/config',
]);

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

      const ip = context.request.headers.get('CF-Connecting-IP') || 'unknown';
      const rateKey = `login:${ip}:${username}`;
      const limitCheck = await checkRateLimit(context.env.DB, rateKey);
      if (limitCheck.limited) {
        return jsonResponse(
          {
            error: `Terlalu banyak percobaan salah (3x). Coba lagi dalam ${limitCheck.remainingMinutes} menit.`,
          },
          429
        );
      }

      const pinHash = await hashPin(pin);
      const user = await context.env.DB.prepare(
        'SELECT id, username, pin_hash, avatar_url FROM users WHERE username = ?'
      )
        .bind(username)
        .first();

      if (!user || user.pin_hash !== pinHash) {
        const failure = await recordAuthFailure(context.env.DB, rateKey);
        if (failure.locked) {
          return jsonResponse(
            { error: 'Terlalu banyak percobaan salah (3x). Akun dikunci 15 menit.' },
            429
          );
        }
        return jsonResponse(
          {
            error: `Username atau PIN tidak valid. Sisa percobaan: ${failure.remaining}x.`,
          },
          401
        );
      }

      await clearAuthFailures(context.env.DB, rateKey);
      context.data = context.data || {};
      context.data.user = {
        id: user.id,
        username: user.username,
        isOwner: user.id === 'niko',
        avatarUrl: user.avatar_url || null,
      };
    }

    return await context.next();
  } catch (err) {
    console.error('API Error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan pada server.' }, 500);
  }
}
