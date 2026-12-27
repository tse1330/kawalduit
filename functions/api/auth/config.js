import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestGet() {
  return jsonResponse({ registrationMode: 'public' });
}
