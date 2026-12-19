import {
  checkRateLimit,
  clearAuthFailures,
  ensureMultiUserSchema,
  jsonResponse,
  parseJsonBody,
  recordAuthFailure,
} from '../../../../shared/d1.js';
import {
  base64UrlDecode,
  consumeChallenge,
  createSession,
  ensurePasskeySchema,
  passkeyServerError,
  parseClientDataJSON,
  parseAuthenticatorData,
  sessionResponse,
  verifyAssertionSignature,
  verifyClientData,
  verifyRpIdHash,
} from './_utils.js';

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) return passkeyServerError('login-verify', new Error('D1 binding DB is unavailable.'));

  try {
    await ensureMultiUserSchema(db, context.env);
    await ensurePasskeySchema(db);
    const body = await parseJsonBody(context.request);
    if (!body) {
      return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
    }
    const response = body.response;
    const credentialId = body.id;
    if (
      typeof credentialId !== 'string' ||
      !credentialId ||
      !response ||
      typeof response !== 'object' ||
      Array.isArray(response) ||
      typeof response.authenticatorData !== 'string' ||
      !response.authenticatorData ||
      typeof response.clientDataJSON !== 'string' ||
      !response.clientDataJSON ||
      typeof response.signature !== 'string' ||
      !response.signature
    ) {
      return jsonResponse({ error: 'Data Passkey tidak lengkap.' }, 400);
    }

    const credential = await db.prepare(`
      SELECT pc.credential_id, pc.user_id, pc.public_key, pc.sign_count,
             u.id, u.username, u.avatar_url
      FROM passkey_credentials pc
      JOIN users u ON u.id = pc.user_id
      WHERE pc.credential_id = ?
    `).bind(credentialId).first();
    if (!credential) return jsonResponse({ error: 'Passkey tidak dikenali.' }, 401);

    const ip = context.request.headers.get('CF-Connecting-IP') || 'unknown';
    const rateKey = `login-passkey:${ip}:${credential.user_id}`;
    const limitCheck = await checkRateLimit(db, rateKey);
    if (limitCheck.limited) {
      return jsonResponse({
        error: `Terlalu banyak percobaan Passkey salah. Coba lagi dalam ${limitCheck.remainingMinutes} menit.`,
      }, 429);
    }

    const clientDataJSON = base64UrlDecode(response.clientDataJSON);
    const authenticatorData = base64UrlDecode(response.authenticatorData);
    const signature = base64UrlDecode(response.signature);
    const parsedClient = parseClientDataJSON(clientDataJSON);
    if (!parsedClient) {
      return jsonResponse({ error: 'Data Passkey tidak valid.' }, 400);
    }

    const challenge = await consumeChallenge(db, {
      challenge: parsedClient.challenge,
      purpose: 'login',
      userId: credential.user_id,
    });
    if (!challenge) return jsonResponse({ error: 'Challenge Passkey kadaluarsa atau tidak valid.' }, 400);

    await verifyClientData(context.request, clientDataJSON, parsedClient.challenge, 'webauthn.get');
    await verifyRpIdHash(context.request, authenticatorData);

    const authData = parseAuthenticatorData(authenticatorData);
    if ((authData.flags & 0x01) === 0) {
      return jsonResponse({ error: 'Verifikasi biometrik tidak terdeteksi.' }, 401);
    }
    if ((authData.flags & 0x04) === 0) {
      return jsonResponse({ error: 'User verification wajib aktif.' }, 401);
    }

    const valid = await verifyAssertionSignature({
      publicKeyBase64Url: credential.public_key,
      authenticatorData,
      clientDataJSON,
      signature,
    });
    if (!valid) {
      const failure = await recordAuthFailure(db, rateKey);
      if (failure.locked) {
        return jsonResponse({ error: 'Terlalu banyak percobaan salah (3x). Akun dikunci 15 menit.' }, 429);
      }
      return jsonResponse({
        error: `Signature Passkey tidak valid. Sisa percobaan: ${failure.remaining}x.`,
      }, 401);
    }

    if (authData.signCount && authData.signCount < Number(credential.sign_count || 0)) {
      return jsonResponse({ error: 'Counter Passkey mundur dan dicurigai replay.' }, 401);
    }

    await db.batch([
      db.prepare(
        'UPDATE passkey_credentials SET sign_count = ?, last_used_at = ? WHERE credential_id = ?'
      ).bind(authData.signCount, new Date().toISOString(), credentialId),
      db.prepare('DELETE FROM webauthn_challenges WHERE expires_at < ?')
        .bind(Date.now()),
    ]);
    await clearAuthFailures(db, rateKey);

    const session = await createSession(db, {
      id: credential.id,
    });
    const user = {
      id: credential.id,
      username: credential.username,
      isOwner: credential.id === 'niko',
      avatarUrl: credential.avatar_url || null,
    };
    return sessionResponse({ token: session.token, user }, 200, session.token);
  } catch (err) {
    return passkeyServerError('login-verify', err);
  }
}
