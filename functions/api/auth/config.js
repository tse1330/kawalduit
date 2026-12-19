import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestGet({ env }) {
  const registrationMode =
    (typeof env?.REGISTRATION_MODE === 'string' ? env.REGISTRATION_MODE : 'invite').toLowerCase() ===
    'public'
      ? 'public'
      : 'invite';
  return jsonResponse({ registrationMode });
}
