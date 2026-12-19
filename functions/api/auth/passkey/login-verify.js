import {
  checkRateLimit,
  clearAuthFailures,
  ensureMultiUserSchema,
  jsonResponse,
  recordAuthFailure,
} from '../../../../shared/d1.js';
import {
  base64UrlDecode,
  consumeChallenge,
  createSession,
  ensurePasskeySchema,
  parseAuthenticatorData,
  sessionResponse,
  verifyAssertionSignature,
  verifyClientData,
  verifyRpIdHash,
} from './_utils.js';

export async function onRequestPost(context) {
  await ensureMultiUserSchema(context.env.DB, context.env);
  await ensurePasskeySchema(context.env.DB);

  try {
    const body = await context.request.json();
    const response = body?.response;
    const credentialId = body?.id;
    if (!credentialId || !response?.authenticatorData || !response?.clientDataJSON || !response?.signature) {
      return jsonResponse({ error: 'Data Passkey tidak lengkap.' }, 400);
    }

    const credential = await context.env.DB.prepare(`
      SELECT pc.credential_id, pc.user_id, pc.public_key, pc.sign_count,
             u.id, u.username, u.avatar_url
      FROM passkey_credentials pc
      JOIN users u ON u.id = pc.user_id
      WHERE pc.credential_id = ?
    `).bind(credentialId).first();
    if (!credential) return jsonResponse({ error: 'Passkey tidak dikenali.' }, 401);

    const ip = context.request.headers.get('CF-Connecting-IP') || 'unknown';
    const rateKey = `login-passkey:${ip}:${credential.user_id}`;
    const limitCheck = await checkRateLimit(context.env.DB, rateKey);
    if (limitCheck.limited) {
      return jsonResponse({
        error: `Terlalu banyak percobaan Passkey salah. Coba lagi dalam ${limitCheck.remainingMinutes} menit.`,
      }, 429);
    }

    const clientDataJSON = base64UrlDecode(response.clientDataJSON);
    const authenticatorData = base64UrlDecode(response.authenticatorData);
    const signature = base64UrlDecode(response.signature);
    const parsedClient = JSON.parse(new TextDecoder().decode(clientDataJSON));

    const challenge = await consumeChallenge(context.env.DB, {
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
      const failure = await recordAuthFailure(context.env.DB, rateKey);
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

    await context.env.DB.batch([
      context.env.DB.prepare(
        'UPDATE passkey_credentials SET sign_count = ?, last_used_at = ? WHERE credential_id = ?'
      ).bind(authData.signCount, new Date().toISOString(), credentialId),
      context.env.DB.prepare('DELETE FROM webauthn_challenges WHERE expires_at < ?')
        .bind(Date.now()),
    ]);
    await clearAuthFailures(context.env.DB, rateKey);

    const session = await createSession(context.env.DB, {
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
    return jsonResponse({ error: err.message || 'Gagal memverifikasi Passkey.' }, 400);
  }
}
