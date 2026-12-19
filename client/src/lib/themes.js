export const THEME_STORAGE_KEY = 'kawalduit_theme';
export const DEFAULT_THEME = 'solarpaper';

export const THEMES = [
  {
    id: '8bit-dark',
    name: '8-Bit Arcade Dark',
    shortName: '8-Bit Dark',
    modeLabel: 'MODE: 8-BIT // D1 SYNCED',
    themeColor: '#0B0D14',
    isDark: true,
    swatches: ['#0B0D14', '#FACC15', '#FB923C'],
  },
  {
    id: '8bit-light',
    name: '8-Bit Paper Light',
    shortName: '8-Bit Light',
    modeLabel: 'MODE: 8-BIT // PAPER RPG',
    themeColor: '#F3EFE6',
    isDark: false,
    swatches: ['#F3EFE6', '#111827', '#38BDF8'],
  },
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
    id: 'black-gothic',
    name: 'Black Gothic',
    shortName: 'Black Gothic',
    modeLabel: 'MODE: BLACK GOTHIC // OBSIDIAN LEDGER',
    themeColor: '#0B0A0B',
    isDark: true,
    swatches: ['#0B0A0B', '#A64B59', '#2A2425'],
  },
  {
    id: 'cyber-neon',
    name: 'Cyberpunk Neon',
    shortName: 'Cyberpunk',
    modeLabel: 'MODE: CYBERPUNK // NETRUN D1',
    themeColor: '#090414',
    isDark: true,
    swatches: ['#090414', '#06B6D4', '#EC4899'],
  },
  {
    id: 'noir-gold',
    name: 'Noir Luxury',
    shortName: 'Noir Gold',
    modeLabel: 'NOIR LUXURY // D1 LEDGER',
    themeColor: '#0F0F11',
    isDark: true,
    swatches: ['#0F0F11', '#D4AF37', '#27272A'],
  },
  {
    id: 'gameboy',
    name: 'GAMEBOY 1989',
    shortName: 'GAMEBOY 1989',
    modeLabel: 'MODE: DMG-01 // LCD 1989',
    themeColor: '#8BAC0F',
    isDark: false,
    swatches: ['#9BBC0F', '#306230', '#0F380F'],
  },
  {
    id: 'pipboy',
    name: 'PIP-BOY CRT',
    shortName: 'PIP-BOY CRT',
    modeLabel: 'MODE: VAULT-TEC // CRT 3000',
    themeColor: '#040804',
    isDark: true,
    swatches: ['#040804', '#14FE17', '#8CFF8E'],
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
    id: 'sakura',
    name: 'SAKURA COZY',
    shortName: 'SAKURA COZY',
    modeLabel: 'MODE: NIGHT RPG // SAKURA',
    themeColor: '#1A1320',
    isDark: true,
    swatches: ['#1A1320', '#FF7EB6', '#7AF8CA'],
  },
];

const VALID_THEME_IDS = new Set(THEMES.map((t) => t.id));

export function normalizeTheme(rawTheme) {
  if (rawTheme === 'dark') return '8bit-dark';
  if (rawTheme === 'light') return '8bit-light';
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
    if (storedTheme) return normalizeTheme(storedTheme);

    if (username) {
      const legacyTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (legacyTheme) {
        const normalizedTheme = normalizeTheme(legacyTheme);
        localStorage.setItem(storageKey, normalizedTheme);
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
