export const THEME_STORAGE_KEY = 'kawalduit_theme';
export const DEFAULT_THEME = 'black-gothic';

export const THEMES = [
  {
    id: 'gore-brutal',
    name: 'Radikal Gore',
    shortName: 'Radikal Gore',
    modeLabel: 'MODE: RADIKAL GORE // BLOOD LEDGER',
    themeColor: '#070506',
    isDark: true,
    swatches: ['#070506', '#DC2626', '#7F1D1D'],
  },
  {
    id: 'solarpaper',
    name: 'SOLAR PAPER',
    shortName: 'SOLAR PAPER',
    modeLabel: 'MODE: E-INK // RETRO RECEIPT',
    themeColor: '#F4F1EA',
    isDark: false,
    swatches: ['#F4F1EA', '#EA580C', '#1C1917'],
  },
  {
    id: 'black-gothic',
    name: 'Black Gothic',
    shortName: 'Black Gothic',
    modeLabel: 'MODE: BLACK GOTHIC // OBSIDIAN LEDGER',
    themeColor: '#0B090A',
    isDark: true,
    swatches: ['#0B090A', '#4A3D44', '#1E191C'],
  },
];

const VALID_THEME_IDS = new Set(THEMES.map((t) => t.id));

export function normalizeTheme(rawTheme) {
  if (rawTheme === 'dark') return DEFAULT_THEME;
  if (typeof rawTheme === 'string' && VALID_THEME_IDS.has(rawTheme)) {
    return rawTheme;
  }
  return DEFAULT_THEME;
}

export function getThemeMeta(themeId) {
  const normalized = normalizeTheme(themeId);
  return THEMES.find((t) => t.id === normalized) || THEMES[0];
}

function getUserThemeStorageKey(username) {
  const normalizedUsername = String(username || '').trim().toLowerCase();
  return normalizedUsername
    ? `${THEME_STORAGE_KEY}:${encodeURIComponent(normalizedUsername)}`
    : THEME_STORAGE_KEY;
}

export function getStoredTheme(username) {
  try {
    const storageKey = getUserThemeStorageKey(username);
    const storedTheme = localStorage.getItem(storageKey);
    if (storedTheme) {
      const normalizedTheme = normalizeTheme(storedTheme);
      if (normalizedTheme !== storedTheme) {
        localStorage.setItem(storageKey, normalizedTheme);
      }
      return normalizedTheme;
    }

    if (username) {
      const legacyTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (legacyTheme) {
        const normalizedTheme = normalizeTheme(legacyTheme);
        localStorage.setItem(storageKey, normalizedTheme);
        if (normalizedTheme !== legacyTheme) {
          localStorage.setItem(THEME_STORAGE_KEY, normalizedTheme);
        }
        return normalizedTheme;
      }
    }

    return DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(themeId, username) {
  const normalized = normalizeTheme(themeId);
  try {
    localStorage.setItem(getUserThemeStorageKey(username), normalized);
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

export function applyThemeToDocument(themeId) {
  const meta = getThemeMeta(themeId);
  document.documentElement.setAttribute('data-theme', meta.id);
  document.documentElement.classList.toggle('dark', meta.isDark);
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', meta.themeColor);
  }
  return meta.id;
}
