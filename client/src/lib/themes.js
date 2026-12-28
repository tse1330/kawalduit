import auraCssUrl from '../css/aura.css?url';
import retroCssUrl from '../css/retro-8bit.css?url';

export const THEME_STORAGE_KEY = 'kawalduit_theme';
export const AURA_MODE_STORAGE_KEY = 'kawalduit_aura_mode';
export const DEFAULT_THEME = 'aura';
export const DEFAULT_AURA_MODE = 'dark';

const THEME_STYLESHEET_ID = 'kd-theme-stylesheet';
const THEME_CSS_URLS = {
  aura: auraCssUrl,
  '8bit': retroCssUrl,
};

export const THEMES = [
  {
    id: 'aura',
    name: 'Modern Aura',
    shortName: 'Aura',
    modeLabel: 'MODE: DYNAMIC AURA // MINIMALIST',
    toastLabel: 'Dynamic Aura Aktif',
    themeColor: '#0B111A',
    lightThemeColor: '#F3F9F7',
    isDark: true,
    swatches: ['#090C0E', '#10B981', '#06B6D2'],
    chartPalette: {
      categories: ['#64748B', '#F59E0B', '#06B6D4', '#38BDF8', '#A78BFA', '#F43F5E', '#10B981'],
      sliceStroke: '#090C0E',
      grid: 'rgba(255, 255, 255, 0.06)',
      axisLabel: '#94A3B8',
      cursor: 'rgba(255, 255, 255, 0.08)',
      incomeBar: '#10B981',
      expenseBar: '#F43F5E',
      barStroke: 'transparent',
      barStrokeWidth: 0,
      barRadius: [4, 4, 0, 0],
      progress: {
        track: 'rgba(255, 255, 255, 0.08)',
        over: { fill: '#F43F5E', text: '#FDA4AF' },
        warning: { fill: '#F59E0B', text: '#FCD34D' },
        normal: { fill: '#10B981', text: '#6EE7B7' },
      },
    },
  },
  {
    id: '8bit',
    name: 'Retro 8-Bit',
    shortName: '8-Bit',
    modeLabel: 'MODE: RETRO 8-BIT // PIXEL LEDGER',
    toastLabel: '8-Bit Mode Aktif',
    themeColor: '#0B090A',
    isDark: true,
    swatches: ['#0B090A', '#4A3D44', '#5E1B24'],
    chartPalette: {
      categories: ['#FACC15', '#F43F5E', '#06B6D4', '#10B981', '#A855F7', '#FB923C', '#3B82F6'],
      sliceStroke: '#141113',
      grid: '#4A3D44',
      axisLabel: '#A89CA1',
      cursor: '#1E191C',
      incomeBar: '#7FA38D',
      expenseBar: '#D8CFD2',
      barStroke: '#4A3D44',
      barStrokeWidth: 2,
      barRadius: [0, 0, 0, 0],
      progress: {
        track: '#2C292B',
        over: { fill: '#F43F5E', text: '#FFFFFF' },
        warning: { fill: '#FBBF24', text: '#111827' },
        normal: { fill: '#34D399', text: '#111827' },
      },
    },
  },
];

const VALID_THEME_IDS = new Set(THEMES.map((t) => t.id));

export function normalizeTheme(rawTheme) {
  if (rawTheme === 'black-gothic' || rawTheme === 'gore-brutal' || rawTheme === 'solarpaper') {
    return '8bit';
  }
  if (typeof rawTheme === 'string' && VALID_THEME_IDS.has(rawTheme)) {
    return rawTheme;
  }
  return DEFAULT_THEME;
}

export function normalizeAuraMode(rawMode) {
  return rawMode === 'light' ? 'light' : DEFAULT_AURA_MODE;
}

export function isRetroTheme(themeId) {
  return normalizeTheme(themeId) === '8bit';
}

export function getThemeMeta(themeId) {
  const normalized = normalizeTheme(themeId);
  return (
    THEMES.find((t) => t.id === normalized) ||
    THEMES.find((t) => t.id === DEFAULT_THEME)
  );
}

export function getToggledTheme(themeId) {
  return normalizeTheme(themeId) === '8bit' ? 'aura' : '8bit';
}

function getUserThemeStorageKey(username) {
  const normalizedUsername = String(username || '').trim().toLowerCase();
  return normalizedUsername
    ? `${THEME_STORAGE_KEY}:${encodeURIComponent(normalizedUsername)}`
    : THEME_STORAGE_KEY;
}

function persistTheme(themeId, username) {
  const storageKey = getUserThemeStorageKey(username);
  localStorage.setItem(storageKey, themeId);
  if (storageKey !== THEME_STORAGE_KEY) {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  }
}

export function getStoredTheme(username) {
  try {
    const storageKey = getUserThemeStorageKey(username);
    const storedTheme =
      localStorage.getItem(storageKey) ||
      (username ? localStorage.getItem(THEME_STORAGE_KEY) : null);
    const normalizedTheme = normalizeTheme(storedTheme);
    persistTheme(normalizedTheme, username);
    return normalizedTheme;
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(themeId, username) {
  const normalized = normalizeTheme(themeId);
  try {
    persistTheme(normalized, username);
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

export function getStoredAuraMode() {
  try {
    return normalizeAuraMode(localStorage.getItem(AURA_MODE_STORAGE_KEY));
  } catch {
    return DEFAULT_AURA_MODE;
  }
}

export function saveAuraMode(mode) {
  const normalized = normalizeAuraMode(mode);
  try {
    localStorage.setItem(AURA_MODE_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

export function ensureThemeStylesheet(themeId) {
  if (typeof document === 'undefined') return;
  const normalized = normalizeTheme(themeId);
  const nextHref = THEME_CSS_URLS[normalized] || THEME_CSS_URLS[DEFAULT_THEME];
  const current = document.getElementById(THEME_STYLESHEET_ID);

  if (current && current.getAttribute('data-theme-css') === normalized) {
    return;
  }

  if (!current) {
    const link = document.createElement('link');
    link.id = THEME_STYLESHEET_ID;
    link.rel = 'stylesheet';
    link.href = nextHref;
    link.setAttribute('data-theme-css', normalized);
    document.head.appendChild(link);
    return;
  }

  const nextLink = document.createElement('link');
  nextLink.rel = 'stylesheet';
  nextLink.href = nextHref;
  nextLink.setAttribute('data-theme-css', normalized);
  const finalize = () => {
    current.remove();
    nextLink.id = THEME_STYLESHEET_ID;
  };
  nextLink.addEventListener('load', finalize, { once: true });
  nextLink.addEventListener('error', finalize, { once: true });
  current.after(nextLink);
}

export function applyThemeToDocument(themeId, auraMode) {
  const meta = getThemeMeta(themeId);
  const resolvedAuraMode = normalizeAuraMode(auraMode ?? getStoredAuraMode());
  const isAuraLight = meta.id === 'aura' && resolvedAuraMode === 'light';

  ensureThemeStylesheet(meta.id);
  document.documentElement.setAttribute('data-theme', meta.id);

  if (meta.id === 'aura') {
    document.documentElement.setAttribute('data-aura-mode', resolvedAuraMode);
    document.documentElement.classList.toggle('dark', !isAuraLight);
  } else {
    document.documentElement.removeAttribute('data-aura-mode');
    document.documentElement.classList.add('dark');
  }

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute(
      'content',
      isAuraLight ? meta.lightThemeColor : meta.themeColor
    );
  }
  return meta.id;
}
