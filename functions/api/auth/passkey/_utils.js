import { constantTimeEqualText, generateSessionToken, jsonResponse } from '../../../../shared/d1.js';

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const RP_NAME = 'KawalDuit';
const RP_ID = 'kawalduit.pages.dev';
let passkeySchemaPromise = null;

export function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(value) {
  const normalized = String(value).replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function parseClientDataJSON(clientDataJSON) {
  try {
    const parsed = JSON.parse(new TextDecoder().decode(clientDataJSON));
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      typeof parsed.type !== 'string' ||
      typeof parsed.challenge !== 'string' ||
      typeof parsed.origin !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function randomChallenge() {
  return bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export function getRpConfig(request) {
  const url = new URL(request.url);
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return { rpId: url.hostname, rpName: RP_NAME, origin: url.origin };
  }
  return { rpId: RP_ID, rpName: RP_NAME, origin: 'https://kawalduit.pages.dev' };
}

async function ensureColumns(db, tableName, columns) {
  const result = await db.prepare(`PRAGMA table_info(${tableName})`).all();
  const existing = new Set((result.results || []).map((column) => column.name));
  for (const [name, definition] of Object.entries(columns)) {
    if (existing.has(name)) continue;
    try {
      await db.prepare(`ALTER TABLE ${tableName} ADD COLUMN ${name} ${definition}`).run();
    } catch (error) {
      if (!String(error?.message || error).includes('duplicate column name')) throw error;
    }
  }
}

export async function ensurePasskeySchema(db) {
  if (passkeySchemaPromise) return passkeySchemaPromise;
  passkeySchemaPromise = (async () => {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS passkey_credentials (
        credential_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        public_key TEXT NOT NULL,
        sign_count INTEGER NOT NULL DEFAULT 0,
        transports TEXT,
        created_at TEXT NOT NULL,
        last_used_at TEXT
      )
    `).run();
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS webauthn_challenges (
        challenge TEXT PRIMARY KEY,
        user_id TEXT,
        purpose TEXT NOT NULL CHECK(purpose IN ('register', 'login')),
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )
    `).run();

    await ensureColumns(db, 'passkey_credentials', {
      credential_id: 'TEXT',
      user_id: 'TEXT',
      public_key: 'TEXT',
      sign_count: 'INTEGER NOT NULL DEFAULT 0',
      transports: 'TEXT',
      created_at: 'TEXT',
      last_used_at: 'TEXT',
    });
    await ensureColumns(db, 'webauthn_challenges', {
      challenge: 'TEXT',
      user_id: 'TEXT',
      purpose: "TEXT NOT NULL DEFAULT 'login'",
      expires_at: 'INTEGER NOT NULL DEFAULT 0',
      created_at: 'INTEGER NOT NULL DEFAULT 0',
    });

    await db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_passkey_credentials_user_id ON passkey_credentials(user_id)'
    ).run();
    await db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_user_id ON webauthn_challenges(user_id)'
    ).run();
    await db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_expires_at ON webauthn_challenges(expires_at)'
    ).run();
  })();

  try {
    await passkeySchemaPromise;
  } catch (error) {
    passkeySchemaPromise = null;
    throw error;
  }
  return passkeySchemaPromise;
}

export async function storeChallenge(db, { userId = null, purpose }) {
  const challenge = randomChallenge();
  const now = Date.now();
  await db.prepare(
    'INSERT INTO webauthn_challenges (challenge, user_id, purpose, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  ).bind(challenge, userId, purpose, now + CHALLENGE_TTL_MS, now).run();
  return challenge;
}

export async function consumeChallenge(db, { challenge, purpose, userId = null }) {
  if (!challenge) return null;
  const row = await db.prepare(
    'SELECT challenge, user_id, purpose, expires_at FROM webauthn_challenges WHERE challenge = ?'
  ).bind(challenge).first();
  if (!row || row.purpose !== purpose || Number(row.expires_at) < Date.now()) {
    if (row) await db.prepare('DELETE FROM webauthn_challenges WHERE challenge = ?').bind(challenge).run();
    return null;
  }
  if (userId && row.user_id !== userId) return null;
  const deleted = await db
    .prepare('DELETE FROM webauthn_challenges WHERE challenge = ? AND purpose = ?')
    .bind(challenge, purpose)
    .run();
  if (deleted?.meta?.changes !== 1) return null;
  return row;
}

export function passkeyServerError(endpoint, error) {
  console.error(`Passkey ${endpoint} failed:`, error);
  return jsonResponse(
    { error: 'Autentikasi Sidik Jari gagal diproses. Silakan coba lagi atau gunakan PIN.' },
    500
  );
}

export async function createSession(db, user) {
  const token = generateSessionToken();
  const now = Date.now();
  const expiresAt = now + 43_200_000;
  await db.prepare(
    'INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).bind(token, user.id, expiresAt, now).run();
  return { token, expiresAt };
}

export function sessionResponse(data, status = 200, token) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
  if (token) {
    headers['Set-Cookie'] =
      `kawalduit_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`;
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export async function verifyClientData(request, clientDataJSON, expectedChallenge, expectedType) {
  const parsed = parseClientDataJSON(clientDataJSON);
  if (!parsed) throw new Error('Data Client WebAuthn tidak valid.');
  if (parsed.type !== expectedType) throw new Error('Tipe autentikasi WebAuthn tidak valid.');
  if (parsed.challenge !== expectedChallenge) throw new Error('Challenge autentikasi tidak valid.');
  const config = getRpConfig(request);
  if (parsed.origin !== config.origin) throw new Error('Origin autentikasi tidak valid.');
  return parsed;
}

export function decodeCbor(data, offset = 0) {
  const initial = data[offset++];
  const major = initial >> 5;
  const additional = initial & 31;

  function readLength(info) {
    if (info < 24) return info;
    if (info === 24) return data[offset++];
    if (info === 25) {
      const result = (data[offset] << 8) | data[offset + 1];
      offset += 2;
      return result;
    }
    if (info === 26) {
      const result =
        (data[offset] * 0x1000000) +
        ((data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3]);
      offset += 4;
      return result;
    }
    throw new Error('CBOR length tidak didukung.');
  }

  let value;
  if (major === 0) value = readLength(additional);
  else if (major === 1) value = -1 - readLength(additional);
  else if (major === 2) {
    const length = readLength(additional);
    value = data.slice(offset, offset + length);
    offset += length;
  } else if (major === 3) {
    const length = readLength(additional);
    value = new TextDecoder().decode(data.slice(offset, offset + length));
    offset += length;
  } else if (major === 4) {
    const length = readLength(additional);
    value = [];
    for (let i = 0; i < length; i++) {
      const decoded = decodeCbor(data, offset);
      value.push(decoded.value);
      offset = decoded.offset;
    }
  } else if (major === 5) {
    const length = readLength(additional);
    value = new Map();
    for (let i = 0; i < length; i++) {
      const key = decodeCbor(data, offset);
      offset = key.offset;
      const val = decodeCbor(data, offset);
      offset = val.offset;
      value.set(key.value, val.value);
    }
  } else if (major === 7) {
    if (additional === 20) value = false;
    else if (additional === 21) value = true;
    else if (additional === 22) value = null;
    else value = readLength(additional);
  } else {
    throw new Error('CBOR type tidak didukung.');
  }
  return { value, offset };
}

export function parseAuthenticatorData(authenticatorData) {
  if (authenticatorData.length < 37) throw new Error('Authenticator data tidak valid.');
  const rpIdHash = authenticatorData.slice(0, 32);
  const flags = authenticatorData[32];
  const signCount =
    (authenticatorData[33] << 24) |
    (authenticatorData[34] << 16) |
    (authenticatorData[35] << 8) |
    authenticatorData[36];
  return { rpIdHash, flags, signCount: signCount >>> 0 };
}

export function parseRegisteredCredential(attestationObject) {
  const attested = decodeCbor(attestationObject);
  if (!(attested.value instanceof Map)) throw new Error('Attestation object tidak valid.');
  const authData = attested.value.get('authData');
  if (!(authData instanceof Uint8Array) || authData.length < 55) {
    throw new Error('Authenticator data tidak valid.');
  }
  const parsed = parseAuthenticatorData(authData);
  if ((parsed.flags & 0x01) === 0) throw new Error('User present flag tidak aktif.');
  if ((parsed.flags & 0x40) === 0) throw new Error('Credential tidak melampirkan public key.');
  const credIdLength = (authData[53] << 8) | authData[54];
  const credentialId = authData.slice(55, 55 + credIdLength);
  const coseStart = 55 + credIdLength;
  const cose = decodeCbor(authData, coseStart);
  if (!(cose.value instanceof Map)) throw new Error('COSE public key tidak valid.');
  return {
    credentialId: bytesToBase64Url(credentialId),
    publicKey: bytesToBase64Url(authData.slice(coseStart, cose.offset)),
  };
}

export async function verifyRpIdHash(request, authenticatorData) {
  const { rpId } = getRpConfig(request);
  const rpHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rpId));
  const expected = bytesToBase64Url(new Uint8Array(rpHash));
  const actual = bytesToBase64Url(parseAuthenticatorData(authenticatorData).rpIdHash);
  if (!constantTimeEqualText(actual, expected)) {
    throw new Error('RP ID authenticator tidak cocok.');
  }
}

export function coseToJwk(publicKeyBase64Url) {
  const cose = decodeCbor(base64UrlDecode(publicKeyBase64Url)).value;
  if (!(cose instanceof Map)) throw new Error('Public key tidak valid.');
  const kty = cose.get(1);
  if (kty === 2) {
    if (cose.get(-1) !== 1) throw new Error('Kurva Passkey tidak didukung.');
    return {
      kty: 'EC',
      crv: 'P-256',
      x: bytesToBase64Url(cose.get(-2)),
      y: bytesToBase64Url(cose.get(-3)),
    };
  }
  if (kty === 3) {
    return {
      kty: 'RSA',
      n: bytesToBase64Url(cose.get(-1)),
      e: bytesToBase64Url(cose.get(-2)),
    };
  }
  throw new Error('Algoritma public key Passkey tidak didukung.');
}

function derToRawP1363(signature) {
  if (signature[0] !== 0x30) return signature;
  let offset = 2;
  if (signature[1] & 0x80) offset = 2 + (signature[1] & 0x7f);
  const rLen = signature[offset + 1];
  let r = signature.slice(offset + 2, offset + 2 + rLen);
  const sOffset = offset + 2 + rLen;
  const sLen = signature[sOffset + 1];
  let s = signature.slice(sOffset + 2, sOffset + 2 + sLen);
  if (r[0] === 0) r = r.slice(1);
  if (s[0] === 0) s = s.slice(1);
  const raw = new Uint8Array(64);
  raw.set(r, 32 - r.length);
  raw.set(s, 64 - s.length);
  return raw;
}

export async function verifyAssertionSignature({
  publicKeyBase64Url,
  authenticatorData,
  clientDataJSON,
  signature,
}) {
  const jwk = coseToJwk(publicKeyBase64Url);
  let keyAlgorithm;
  let verifyAlgorithm;
  if (jwk.kty === 'EC') {
    keyAlgorithm = { name: 'ECDSA', namedCurve: 'P-256' };
    verifyAlgorithm = { name: 'ECDSA', hash: 'SHA-256' };
  } else {
    keyAlgorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    verifyAlgorithm = { name: 'RSASSA-PKCS1-v1_5' };
  }
  const key = await crypto.subtle.importKey('jwk', jwk, keyAlgorithm, false, ['verify']);
  const signedData = new Uint8Array(authenticatorData.length + 32);
  signedData.set(authenticatorData, 0);
  signedData.set(
    new Uint8Array(await crypto.subtle.digest('SHA-256', clientDataJSON)),
    authenticatorData.length,
  );
  const normalizedSignature = jwk.kty === 'EC' ? derToRawP1363(signature) : signature;
  return crypto.subtle.verify(verifyAlgorithm, key, normalizedSignature, signedData);
}
