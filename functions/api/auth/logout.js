import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestPost(context) {
  const token = context.request.headers.get('x-session-token');
  if (token && context.env?.DB) {
    await context.env.DB.prepare('DELETE FROM sessions WHERE token = ?')
      .bind(token)
      .run();
  }
  return jsonResponse({ ok: true });
}