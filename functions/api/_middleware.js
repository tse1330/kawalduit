import {
  ensureMultiUserSchema,
  jsonResponse,
} from '../../shared/d1.js';

const ALLOWED_ORIGINS = new Set([
  'https://kawalduit.pages.dev',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SESSION_TTL_MS = 43_200_000;
const MAX_REQUEST_BYTES = 64 * 1024;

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
  if (ALLOWED_ORIGINS.has(origin)) {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Vary', 'Origin');
  }
  res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type, x-session-token');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'no-referrer');
  res.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

function isOriginAllowed(request) {
  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  if (origin) {
    return origin === url.origin || ALLOWED_ORIGINS.has(origin);
  }
  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      return refOrigin === url.origin || ALLOWED_ORIGINS.has(refOrigin);
    } catch {
      return false;
    }
  }
  return true;
}

export async function onRequest(context) {
  const origin = context.request.headers.get('Origin') || '';
  const method = context.request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return applyCors(new Response(null, { status: 204 }), origin);
  }

  try {
    const url = new URL(context.request.url);
    const pathname = url.pathname.replace(/\/+$/, '');

    if (MUTATING_METHODS.has(method)) {
      if (!isOriginAllowed(context.request)) {
        return applyCors(
          jsonResponse({ error: 'Origin permintaan tidak diizinkan.' }, 403),
          origin
        );
      }
      const contentLength = context.request.headers.get('content-length');
      if (
        contentLength &&
        /^\d+$/.test(contentLength) &&
        Number(contentLength) > MAX_REQUEST_BYTES
      ) {
        return applyCors(
          jsonResponse({ error: 'Ukuran payload melebihi batas maksimal.' }, 413),
          origin
        );
      }
    }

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