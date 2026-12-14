import { jsonResponse } from '../../shared/d1.js';

export async function onRequest(context) {
  try {
    return await context.next();
  } catch (err) {
    console.error('API Error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan pada server.' }, 500);
  }
}
