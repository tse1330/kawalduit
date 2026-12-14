import { jsonResponse } from '../../shared/d1.js';

export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const pathname = url.pathname.replace(/\/+$/, '');
    const appPin = context.env?.APP_PIN ? String(context.env.APP_PIN) : '';

    if (appPin && pathname !== '/api/health') {
      const providedPin = context.request.headers.get('x-app-pin') || '';
      if (providedPin !== appPin) {
        return jsonResponse({ error: 'PIN tidak valid atau belum dimasukkan.' }, 401);
      }
    }

    return await context.next();
  } catch (err) {
    console.error('API Error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan pada server.' }, 500);
  }
}
