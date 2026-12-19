import {
  ensureMultiUserSchema,
  jsonResponse,
  parseJsonBody,
} from '../../../../shared/d1.js';
import {
  base64UrlDecode,
  consumeChallenge,
  decodeCbor,
  ensurePasskeySchema,
  passkeyServerError,
  parseClientDataJSON,
  parseRegisteredCredential,
  verifyClientData,
  verifyRpIdHash,
} from './_utils.js';

function hasValidTransports(value) {
  return (
    value === undefined ||
    (Array.isArray(value) && value.every((item) => typeof item === 'string'))
  );
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) return passkeyServerError('register-verify', new Error('D1 binding DB is unavailable.'));
  const user = context.data?.user;
  if (!user?.id) return jsonResponse({ error: 'Sesi tidak ditemukan.' }, 401);

  try {
    await ensureMultiUserSchema(db, context.env);
    await ensurePasskeySchema(db);
    const body = await parseJsonBody(context.request);
    if (!body) {
      return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
    }
    const credentialId = body.id;
    const response = body.response;
    if (
      typeof credentialId !== 'string' ||
      !credentialId ||
      !response ||
      typeof response !== 'object' ||
      Array.isArray(response) ||
      typeof response.attestationObject !== 'string' ||
      !response.attestationObject ||
      typeof response.clientDataJSON !== 'string' ||
      !response.clientDataJSON ||
      !hasValidTransports(body.transports) ||
      !hasValidTransports(response.transports)
    ) {
      return jsonResponse({ error: 'Data Passkey tidak lengkap.' }, 400);
    }

    const clientDataJSON = base64UrlDecode(response.clientDataJSON);
    const attestationObject = base64UrlDecode(response.attestationObject);
    const parsedClient = parseClientDataJSON(clientDataJSON);
    if (!parsedClient) {
      return jsonResponse({ error: 'Data Passkey tidak valid.' }, 400);
    }
    const challenge = await consumeChallenge(db, {
      challenge: parsedClient.challenge,
      purpose: 'register',
      userId: user.id,
    });
    if (!challenge) return jsonResponse({ error: 'Challenge Passkey kadaluarsa atau tidak valid.' }, 400);

    await verifyClientData(context.request, clientDataJSON, parsedClient.challenge, 'webauthn.create');
    const attested = decodeCbor(attestationObject);
    const authenticatorData = attested.value.get('authData');
    if (!(authenticatorData instanceof Uint8Array)) {
      return jsonResponse({ error: 'Attestation data tidak valid.' }, 400);
    }
    await verifyRpIdHash(context.request, authenticatorData);

    const parsed = parseRegisteredCredential(attestationObject);
    if (parsed.credentialId !== credentialId) {
      return jsonResponse({ error: 'Credential ID tidak cocok.' }, 400);
    }
    const transports = Array.isArray(body.transports)
      ? JSON.stringify(body.transports)
      : JSON.stringify(response.transports || []);

    await db.prepare(`
      INSERT INTO passkey_credentials
        (credential_id, user_id, public_key, sign_count, transports, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(credential_id) DO UPDATE SET
        public_key = excluded.public_key,
        transports = excluded.transports,
        sign_count = excluded.sign_count,
        last_used_at = excluded.last_used_at
    `).bind(parsed.credentialId, user.id, parsed.publicKey, 0, transports, new Date().toISOString()).run();

    return jsonResponse({ ok: true, credentialId: parsed.credentialId });
  } catch (err) {
    return passkeyServerError('register-verify', err);
  }
}
