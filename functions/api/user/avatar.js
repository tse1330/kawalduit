import { jsonResponse } from '../../../shared/d1.js';

const ALLOWED_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/webp;base64,',
  'data:image/png;base64,',
];
const MAX_AVATAR_LENGTH = 40000;
const MAX_AVATAR_BODY_BYTES = 48000;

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
    const hasAllowedPrefix = ALLOWED_PREFIXES.some((prefix) => rawAvatar.startsWith(prefix));
    if (!hasAllowedPrefix) {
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
    nextAvatar = rawAvatar;
  }

  await env.DB.prepare('UPDATE users SET avatar_url = ? WHERE id = ?')
    .bind(nextAvatar, userId)
    .run();

  return jsonResponse({ ok: true, avatarUrl: nextAvatar });
}
