import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestPost(context) {
  const token = context.request.headers.get('x-session-token');
  if (token && context.env?.DB) {
    await context.env.DB.prepare('DELETE FROM sessions WHERE token = ?')
      .bind(token)
      .run();
  }
  const response = jsonResponse({ ok: true });
  response.headers.set(
    'Set-Cookie',
    'kawalduit_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'
  );
  return response;
}