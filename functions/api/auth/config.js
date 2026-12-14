import { jsonResponse } from '../../../shared/d1.js';

export async function onRequestGet({ env }) {
  const registrationMode =
    (env?.REGISTRATION_MODE || 'invite').toLowerCase() === 'public' ? 'public' : 'invite';
  return jsonResponse({ registrationMode });
}
