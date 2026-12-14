import { jsonResponse, parseJsonBody } from '../../../shared/d1.js';

const ALLOWED_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/webp;base64,',
  'data:image/png;base64,',
];
const MAX_AVATAR_LENGTH = 40000;

export async function onRequestPost({ request, env, data }) {
  const userId = data?.user?.id;
  if (!userId) {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }

  const body = await parseJsonBody(request);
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
