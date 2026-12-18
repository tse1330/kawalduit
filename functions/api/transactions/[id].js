import { jsonResponse } from '../../../shared/d1.js';

function readOnlyResponse() {
  return jsonResponse({ error: 'Riwayat transaksi bersifat read-only.' }, 403);
}

export function onRequestPut() {
  return readOnlyResponse();
}

export function onRequestPatch() {
  return readOnlyResponse();
}

export function onRequestDelete() {
  return readOnlyResponse();
}
