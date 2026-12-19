import {
  ensureMultiUserSchema,
  jsonResponse,
  parseJsonBody,
} from '../../../../shared/d1.js';
import {
  ensurePasskeySchema,
  getRpConfig,
  passkeyServerError,
  storeChallenge,
} from './_utils.js';

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) return passkeyServerError('login-options', new Error('D1 binding DB is unavailable.'));

  try {
    await ensureMultiUserSchema(db, context.env);
    await ensurePasskeySchema(db);
    const body = await parseJsonBody(context.request);
    if (!body) {
      return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
    }
    if (typeof body.username !== 'string') {
      return jsonResponse({ error: 'Masukkan username untuk melanjutkan dengan Sidik Jari.' }, 400);
    }
    const username = body.username.trim().toLowerCase();
    if (!username) {
      return jsonResponse({ error: 'Masukkan username untuk melanjutkan dengan Sidik Jari.' }, 400);
    }

    const user = await db.prepare(
      'SELECT id FROM users WHERE LOWER(username) = ?'
    ).bind(username).first();
    if (!user) {
      return jsonResponse({ error: 'Tidak ada Passkey untuk akun ini. Gunakan PIN.' }, 401);
    }

    const credentials = await db.prepare(
      'SELECT credential_id, transports FROM passkey_credentials WHERE user_id = ?'
    ).bind(user.id).all();
    const allowCredentials = (credentials.results || []).map((row) => ({
      id: row.credential_id,
      type: 'public-key',
      ...(row.transports ? { transports: JSON.parse(row.transports) } : {}),
    }));
    if (allowCredentials.length === 0) {
      return jsonResponse({ error: 'Tidak ada Passkey untuk akun ini. Gunakan PIN.' }, 401);
    }

    const challenge = await storeChallenge(db, { userId: user.id, purpose: 'login' });
    const rp = getRpConfig(context.request);
    return jsonResponse({
      challenge,
      rpId: rp.rpId,
      allowCredentials,
      userVerification: 'required',
    });
  } catch (error) {
    return passkeyServerError('login-options', error);
  }
}
