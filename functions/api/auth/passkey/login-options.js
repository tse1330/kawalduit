import {
  ensureMultiUserSchema,
  jsonResponse,
} from '../../../../shared/d1.js';
import {
  ensurePasskeySchema,
  getRpConfig,
  storeChallenge,
} from './_utils.js';

export async function onRequestPost(context) {
  await ensureMultiUserSchema(context.env.DB, context.env);
  await ensurePasskeySchema(context.env.DB);
  const body = await context.request.json().catch(() => ({}));
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  let userId = null;
  let allowCredentials = [];

  if (username) {
    const user = await context.env.DB.prepare(
      'SELECT id FROM users WHERE LOWER(username) = ?'
    ).bind(username).first();
    if (user) {
      userId = user.id;
      const credentials = await context.env.DB.prepare(
        'SELECT credential_id, transports FROM passkey_credentials WHERE user_id = ?'
      ).bind(user.id).all();
      allowCredentials = (credentials.results || []).map((row) => ({
        id: row.credential_id,
        type: 'public-key',
        ...(row.transports ? { transports: JSON.parse(row.transports) } : {}),
      }));
    }
  }

  const challenge = await storeChallenge(context.env.DB, { userId, purpose: 'login' });
  const rp = getRpConfig(context.request);
  return jsonResponse({
    challenge,
    rpId: rp.rpId,
    allowCredentials,
    userVerification: 'required',
  });
}
