const LATEST_RELEASE_URL = 'https://api.github.com/repos/tse1330/kawalduit/releases/latest';
const CACHE_KEY = 'kd_latest_app_version';
const CACHE_TTL_MS = 30 * 60 * 1000;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

function normalizeVersion(value) {
  const cleaned = String(value || '').trim().replace(/^v/i, '');
  return SEMVER_PATTERN.test(cleaned) ? cleaned : '';
}

function compareCoreVersions(a, b) {
  const left = a.split(/[+-]/)[0].split('.').map(Number);
  const right = b.split(/[+-]/)[0].split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function pickNewerVersion(baseVersion, candidateVersion) {
  if (!candidateVersion) return baseVersion;
  if (!baseVersion) return candidateVersion;
  return compareCoreVersions(candidateVersion, baseVersion) > 0
    ? candidateVersion
    : baseVersion;
}

export const APP_VERSION =
  normalizeVersion(typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '') || '1.0.5';

function readCachedRelease() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const version = normalizeVersion(parsed?.version);
    const checkedAt = Number(parsed?.checkedAt);
    if (!version || !Number.isFinite(checkedAt)) return null;
    return { version, checkedAt };
  } catch {
    return null;
  }
}

function writeCachedRelease(version) {
  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ version, checkedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function getInitialAppVersion() {
  if (typeof window === 'undefined') return APP_VERSION;
  const cached = readCachedRelease();
  return pickNewerVersion(APP_VERSION, cached?.version);
}

export async function fetchLatestAppVersion() {
  const fallback = getInitialAppVersion();
  if (typeof window === 'undefined') return fallback;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return fallback;
  }

  const cached = readCachedRelease();
  if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
    return pickNewerVersion(APP_VERSION, cached.version);
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? window.setTimeout(() => controller.abort(), 5000) : null;

  try {
    const response = await fetch(LATEST_RELEASE_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller?.signal,
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    const latestVersion = normalizeVersion(data?.tag_name);
    if (!latestVersion) return fallback;

    writeCachedRelease(latestVersion);
    return pickNewerVersion(APP_VERSION, latestVersion);
  } catch {
    return fallback;
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  }
}
