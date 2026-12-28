import {
  ensureMultiUserSchema,
  jsonResponse,
} from '../../shared/d1.js';

const ALLOWED_ORIGINS = new Set([
  'https://kawalduit.pages.dev',
  'http://localhost:5173',
]);

const SESSION_TTL_MS = 43_200_000;

const PUBLIC_API_PATHS = new Set([
  '/api/health',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/register',
  '/api/auth/recover',
  '/api/auth/reset-pin',
  '/api/auth/config',
  '/api/auth/passkey/login-options',
  '/api/auth/passkey/login-verify',
]);

function applyCors(response, origin) {
  const res = new Response(response.body, response);
  res.headers.set(
    'Access-Control-Allow-Origin',
    ALLOWED_ORIGINS.has(origin) ? origin : 'https://kawalduit.pages.dev'
  );
  res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type, x-session-token');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export async function onRequest(context) {
  const origin = context.request.headers.get('Origin') || '';

  if (context.request.method === 'OPTIONS') {
    return applyCors(new Response(null, { status: 204 }), origin);
  }

  try {
    const url = new URL(context.request.url);
    const pathname = url.pathname.replace(/\/+$/, '');

    if (context.env?.DB) {
      await ensureMultiUserSchema(context.env.DB, context.env);
    }

    if (!PUBLIC_API_PATHS.has(pathname)) {
      const headerToken = (context.request.headers.get('x-session-token') || '').trim();
      const cookieToken = (context.request.headers.get('Cookie') || '')
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith('kawalduit_session='))
        ?.slice('kawalduit_session='.length);
      const token = headerToken || (cookieToken ? decodeURIComponent(cookieToken) : '');
      if (!token) {
        return applyCors(
          jsonResponse({ error: 'Sesi tidak ditemukan. Silakan masuk ulang.' }, 401),
          origin
        );
      }

      const session = await context.env.DB.prepare(
        `SELECT s.token, s.expires_at, s.created_at, u.id, u.username, u.display_name, u.avatar_url
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
        .bind(token)
        .first();

      const createdAt = session ? Number(session.created_at) : NaN;
      const expiresAt = session
        ? Math.min(Number(session.expires_at), createdAt + SESSION_TTL_MS)
        : NaN;
      if (!session || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        if (session) {
          await context.env.DB.prepare('DELETE FROM sessions WHERE token = ?')
            .bind(token)
            .run();
        }
        return applyCors(
          jsonResponse({ error: 'Sesi habis. Silakan masuk ulang.' }, 401),
          origin
        );
      }

      context.data = context.data || {};
      context.data.user = {
        id: session.id,
        username: session.username,
        displayName: session.display_name || null,
        isOwner: session.id === 'niko',
        avatarUrl: session.avatar_url || null,
        sessionExpiresAt: expiresAt,
      };
    }

    const res = await context.next();
    return applyCors(res, origin);
  } catch (err) {
    console.error('API Error:', err);
    return applyCors(jsonResponse({ error: 'Terjadi kesalahan pada server.' }, 500), origin);
  }
}