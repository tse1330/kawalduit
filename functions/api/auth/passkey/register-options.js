import { ensureMultiUserSchema, jsonResponse } from '../../../../shared/d1.js';
import {
  bytesToBase64Url,
  ensurePasskeySchema,
  getRpConfig,
  storeChallenge,
} from './_utils.js';

export async function onRequestPost(context) {
  await ensureMultiUserSchema(context.env.DB, context.env);
  await ensurePasskeySchema(context.env.DB);
  const user = context.data?.user;
  if (!user?.id) return jsonResponse({ error: 'Sesi tidak ditemukan.' }, 401);

  const existing = await context.env.DB.prepare(
    'SELECT credential_id, transports FROM passkey_credentials WHERE user_id = ?'
  ).bind(user.id).all();
  const excludeCredentials = (existing.results || []).map((row) => ({
    id: row.credential_id,
    type: 'public-key',
    ...(row.transports ? { transports: JSON.parse(row.transports) } : {}),
  }));

  const challenge = await storeChallenge(context.env.DB, { userId: user.id, purpose: 'register' });
  const rp = getRpConfig(context.request);
  const dbUser = await context.env.DB.prepare(
    'SELECT id, username FROM users WHERE id = ?'
  ).bind(user.id).first();

  return jsonResponse({
    rp: { name: rp.rpName, id: rp.rpId },
    user: {
      id: bytesToBase64Url(new TextEncoder().encode(dbUser?.id || user.id)),
      name: dbUser?.username || user.username,
      displayName: dbUser?.username || user.username,
    },
    challenge,
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 },
      { type: 'public-key', alg: -257 },
    ],
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      residentKey: 'preferred',
      requireResidentKey: false,
      userVerification: 'required',
    },
    attestation: 'none',
    excludeCredentials,
  });
}
