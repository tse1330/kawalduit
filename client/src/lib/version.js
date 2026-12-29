const LATEST_RELEASE_URL = 'https://api.github.com/repos/tse1330/kawalduit/releases/latest';
const CACHE_KEY = 'kd_latest_app_version';
const CACHE_TTL_MS = 30 * 60 * 1000;
const SEMVER_CORE_PATTERN = /^v?(\d+\.\d+\.\d+)/i;

function extractCoreVersion(value) {
  const match = String(value || '').trim().match(SEMVER_CORE_PATTERN);
  return match ? match[1] : '';
}

const RAW_BUILD_VERSION = typeof __APP_VERSION__ !== 'undefined' ? String(__APP_VERSION__).trim() : '';
const IS_DEV_BUILD = /-dev$/i.test(RAW_BUILD_VERSION);

function formatDisplayVersion(value, isDev = IS_DEV_BUILD) {
  const core = extractCoreVersion(value);
  if (!core) return '';
  return isDev ? `v${core}-dev` : `v${core}`;
}

function compareCoreVersions(a, b) {
  const left = extractCoreVersion(a).split('.').map(Number);
  const right = extractCoreVersion(b).split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function pickNewerVersion(baseVersion, candidateVersion) {
  const baseCore = extractCoreVersion(baseVersion);
  const candidateCore = extractCoreVersion(candidateVersion);
  if (!candidateCore) return formatDisplayVersion(baseCore);
  if (!baseCore) return formatDisplayVersion(candidateCore);
  return compareCoreVersions(candidateCore, baseCore) > 0
    ? formatDisplayVersion(candidateCore)
    : formatDisplayVersion(baseCore);
}

export const APP_VERSION = formatDisplayVersion(RAW_BUILD_VERSION);

function readCachedRelease() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const version = extractCoreVersion(parsed?.version);
    const checkedAt = Number(parsed?.checkedAt);
    if (!version || !Number.isFinite(checkedAt)) return null;
    return { version, checkedAt };
  } catch {
    return null;
  }
}

function writeCachedRelease(coreVersion) {
  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ version: coreVersion, checkedAt: Date.now() })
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
    const latestCore = extractCoreVersion(data?.tag_name);
    if (!latestCore) return fallback;

    writeCachedRelease(latestCore);
    return pickNewerVersion(APP_VERSION, latestCore);
  } catch {
    return fallback;
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  }
}
