import { jsonResponse } from '../../../shared/d1.js';

const ALLOWED_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/webp;base64,',
  'data:image/png;base64,',
];
const BASE64_BODY_REGEX = /^[A-Za-z0-9+/]+=*$/;
const MAX_AVATAR_LENGTH = 40000;
const MAX_AVATAR_BODY_BYTES = 48000;

function hasValidImageMagicBytes(prefix, base64Body) {
  if (!BASE64_BODY_REGEX.test(base64Body) || base64Body.length < 16) return false;
  try {
    const sample = atob(base64Body.slice(0, 24));
    const bytes = Uint8Array.from(sample, (ch) => ch.charCodeAt(0));
    if (prefix === 'data:image/jpeg;base64,') {
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (prefix === 'data:image/png;base64,') {
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    }
    if (prefix === 'data:image/webp;base64,') {
      return (
        bytes.length >= 12 &&
        sample.slice(0, 4) === 'RIFF' &&
        sample.slice(8, 12) === 'WEBP'
      );
    }
    return false;
  } catch {
    return false;
  }
}

async function parseAvatarRequestBody(request) {
  const contentLength = request.headers.get('content-length');
  if (
    contentLength &&
    /^\d+$/.test(contentLength) &&
    Number(contentLength) > MAX_AVATAR_BODY_BYTES
  ) {
    return { body: null, tooLarge: true };
  }

  const reader = request.body?.getReader();
  if (!reader) return { body: null, tooLarge: false };

  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_AVATAR_BODY_BYTES) {
      await reader.cancel();
      return { body: null, tooLarge: true };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { body: JSON.parse(new TextDecoder().decode(bytes)), tooLarge: false };
  } catch {
    return { body: null, tooLarge: false };
  }
}

export async function onRequestPost({ request, env, data }) {
  const userId = data?.user?.id;
  if (!userId) {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }

  const { body, tooLarge } = await parseAvatarRequestBody(request);
  if (tooLarge) {
    return jsonResponse(
      { error: `Request body melebihi batas (${MAX_AVATAR_BODY_BYTES} byte).` },
      413,
    );
  }
  if (!body || !Object.prototype.hasOwnProperty.call(body, 'avatarUrl')) {
    return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
  }

  const rawAvatar = body.avatarUrl;
  let nextAvatar = null;

  if (rawAvatar !== null && rawAvatar !== '') {
    if (typeof rawAvatar !== 'string') {
      return jsonResponse({ error: 'Format avatar tidak valid.' }, 400);
    }
    const matchedPrefix = ALLOWED_PREFIXES.find((prefix) => rawAvatar.startsWith(prefix));
    if (!matchedPrefix) {
      return jsonResponse(
        { error: 'Avatar harus berupa gambar JPEG, WebP, atau PNG base64.' },
        400
      );
    }
    if (rawAvatar.length > MAX_AVATAR_LENGTH) {
      return jsonResponse(
        { error: `Ukuran avatar melebihi batas (${MAX_AVATAR_LENGTH} karakter).` },
        400
      );
    }
    const base64Body = rawAvatar.slice(matchedPrefix.length);
    if (!hasValidImageMagicBytes(matchedPrefix, base64Body)) {
      return jsonResponse(
        { error: 'Isi berkas gambar tidak valid atau rusak.' },
        400
      );
    }
    nextAvatar = rawAvatar;
  }

  await env.DB.prepare('UPDATE users SET avatar_url = ? WHERE id = ?')
    .bind(nextAvatar, userId)
    .run();

  return jsonResponse({ ok: true, avatarUrl: nextAvatar });
}
