export const THEME_STORAGE_KEY = 'kawalduit_theme';
export const DEFAULT_THEME = 'black-gothic';

export const THEMES = [
  {
    id: 'gore-brutal',
    name: 'Radikal Gore',
    shortName: 'Radikal Gore',
    modeLabel: 'MODE: RADIKAL GORE // BLOOD LEDGER',
    themeColor: '#0F0305',
    isDark: true,
    swatches: ['#0F0305', '#B91C1C', '#DC2626'],
    chartPalette: {
      categories: ['#EF4444', '#F59E0B', '#10B981', '#06B6D4', '#8B5CF6', '#F43F5E'],
      sliceStroke: '#1A0609',
      grid: '#3F1016',
      axisLabel: '#FECDD3',
      cursor: '#7F1D1D',
      incomeBar: '#10B981',
      expenseBar: '#EF4444',
      barStroke: '#991B1B',
      barStrokeWidth: 1,
      barRadius: [3, 3, 0, 0],
      progress: {
        track: '#26090E',
        over: { fill: '#EF4444', text: '#FFF1F2' },
        warning: { fill: '#B91C1C', text: '#FECDD3' },
        normal: { fill: '#7F1D1D', text: '#FCA5A5' },
      },
    },
  },
  {
    id: 'solarpaper',
    name: 'SOLAR PAPER',
    shortName: 'SOLAR PAPER',
    modeLabel: 'MODE: E-INK // RETRO RECEIPT',
    themeColor: '#F4F1EA',
    isDark: false,
    swatches: ['#F4F1EA', '#EA580C', '#1C1917'],
    chartPalette: {
      categories: ['#FACC15', '#F43F5E', '#06B6D4', '#10B981', '#A855F7', '#FB923C', '#3B82F6'],
      sliceStroke: '#FFFDF9',
      grid: '#D6D3CD',
      axisLabel: '#1C1917',
      cursor: '#EAE5DC',
      incomeBar: '#15803D',
      expenseBar: '#EA580C',
      barStroke: '#1C1917',
      barStrokeWidth: 2,
      barRadius: [0, 0, 0, 0],
      progress: {
        track: '#C3C1BB',
        over: { fill: '#F43F5E', text: '#1C1917' },
        warning: { fill: '#FBBF24', text: '#111827' },
        normal: { fill: '#34D399', text: '#111827' },
      },
    },
  },
  {
    id: 'black-gothic',
    name: 'Black Gothic',
    shortName: 'Black Gothic',
    modeLabel: 'MODE: BLACK GOTHIC // OBSIDIAN LEDGER',
    themeColor: '#0B090A',
    isDark: true,
    swatches: ['#0B090A', '#4A3D44', '#1E191C'],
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
  if (rawTheme === 'dark') return DEFAULT_THEME;
  if (typeof rawTheme === 'string' && VALID_THEME_IDS.has(rawTheme)) {
    return rawTheme;
  }
  return DEFAULT_THEME;
}

export function getThemeMeta(themeId) {
  const normalized = normalizeTheme(themeId);
  return (
    THEMES.find((t) => t.id === normalized) ||
    THEMES.find((t) => t.id === DEFAULT_THEME)
  );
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
