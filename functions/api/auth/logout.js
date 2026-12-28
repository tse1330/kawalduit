import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestPost(context) {
  const cookieToken = (context.request.headers.get('Cookie') || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('kawalduit_session='))
    ?.slice('kawalduit_session='.length);
  const token =
    context.request.headers.get('x-session-token') ||
    (cookieToken ? decodeURIComponent(cookieToken) : '');
  if (token && context.env?.DB) {
    await context.env.DB.prepare('DELETE FROM sessions WHERE token = ?')
      .bind(token)
      .run();
  }
  const response = jsonResponse({ ok: true });
  response.headers.set(
    'Set-Cookie',
    'kawalduit_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
  );
  return response;
}