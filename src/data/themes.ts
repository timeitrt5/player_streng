export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  accent: string;
  border: string;
  success: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  colors: ThemeColors;
  isCustom?: boolean;
}

export type StyleFontId = 'manrope' | 'inter' | 'space' | 'serif' | 'mono';
export type StyleDensity = 'compact' | 'normal' | 'spacious';
export type StyleSurface = 'elevated' | 'glass' | 'bordered' | 'flat';
export type StyleCoverShape = 'rounded' | 'sharp' | 'soft' | 'circle';
export type StyleBackground = 'solid' | 'glow' | 'aurora' | 'grid';

export interface AppStyleConfig {
  colors: ThemeColors;
  radius: number; // 0..24 px
  font: StyleFontId;
  density: StyleDensity;
  surface: StyleSurface;
  coverShape: StyleCoverShape;
  background: StyleBackground;
  glowStrength: number; // 0..100
  uiScale: number; // 92..110 (%)
}

export interface StylePreset {
  id: string;
  name: string;
  style: AppStyleConfig;
  isCustom?: boolean;
}

export const FONT_STACKS: Record<StyleFontId, string> = {
  manrope: '"Manrope", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  inter: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  space: '"Space Grotesk", "Manrope", system-ui, sans-serif',
  serif: '"Playfair Display", Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

export const COVER_SHAPE_RADIUS: Record<StyleCoverShape, string> = {
  sharp: '2px',
  rounded: '10px',
  soft: '18px',
  circle: '9999px',
};

export const DEFAULT_THEME_COLORS: ThemeColors = {
  bg: '#0C0D0F',
  surface: '#121316',
  surfaceAlt: '#17191D',
  text: '#F2F3F5',
  textMuted: '#8C92A0',
  accent: '#F5C518',
  border: '#25272E',
  success: '#4ADE80',
};

export const DEFAULT_STYLE_CONFIG: AppStyleConfig = {
  colors: { ...DEFAULT_THEME_COLORS },
  radius: 12,
  font: 'manrope',
  density: 'normal',
  surface: 'elevated',
  coverShape: 'rounded',
  background: 'solid',
  glowStrength: 28,
  uiScale: 100,
};

export const BUILTIN_STYLE_PRESETS: StylePreset[] = [
  {
    id: 'volna-studio',
    name: 'Волна Студия',
    style: { ...DEFAULT_STYLE_CONFIG, colors: { ...DEFAULT_THEME_COLORS } },
  },
  {
    id: 'spotify-soft',
    name: 'Spotify Мягкий',
    style: {
      colors: {
        bg: '#0A0A0A',
        surface: '#121212',
        surfaceAlt: '#1B1B1B',
        text: '#F5F5F5',
        textMuted: '#A0A0A0',
        accent: '#1DB954',
        border: '#262626',
        success: '#1DB954',
      },
      radius: 16,
      font: 'inter',
      density: 'normal',
      surface: 'flat',
      coverShape: 'soft',
      background: 'glow',
      glowStrength: 35,
      uiScale: 100,
    },
  },
  {
    id: 'glass-aurora',
    name: 'Стекло и сияние',
    style: {
      colors: {
        bg: '#070C17',
        surface: '#0F182B',
        surfaceAlt: '#16233D',
        text: '#EDF3FF',
        textMuted: '#8FA4C7',
        accent: '#38BDF8',
        border: '#223556',
        success: '#34D399',
      },
      radius: 18,
      font: 'manrope',
      density: 'spacious',
      surface: 'glass',
      coverShape: 'soft',
      background: 'aurora',
      glowStrength: 62,
      uiScale: 100,
    },
  },
  {
    id: 'cyber-neon',
    name: 'Неон и сетка',
    style: {
      colors: {
        bg: '#090710',
        surface: '#120D1F',
        surfaceAlt: '#1B1430',
        text: '#F7F1FF',
        textMuted: '#A492C7',
        accent: '#EC4899',
        border: '#2F214F',
        success: '#22D3EE',
      },
      radius: 6,
      font: 'space',
      density: 'compact',
      surface: 'bordered',
      coverShape: 'sharp',
      background: 'grid',
      glowStrength: 75,
      uiScale: 98,
    },
  },
  {
    id: 'vinyl-classic',
    name: 'Тёплый винил',
    style: {
      colors: {
        bg: '#130F0C',
        surface: '#1C1612',
        surfaceAlt: '#261E18',
        text: '#F5ECE2',
        textMuted: '#A89482',
        accent: '#E09F5A',
        border: '#3A2E25',
        success: '#7BC96F',
      },
      radius: 12,
      font: 'serif',
      density: 'spacious',
      surface: 'elevated',
      coverShape: 'circle',
      background: 'glow',
      glowStrength: 42,
      uiScale: 102,
    },
  },
  {
    id: 'minimal-paper',
    name: 'Светлая бумага',
    style: {
      colors: {
        bg: '#F4F5F7',
        surface: '#FFFFFF',
        surfaceAlt: '#EAECEF',
        text: '#111318',
        textMuted: '#5C6370',
        accent: '#D97706',
        border: '#D9DDE3',
        success: '#16A34A',
      },
      radius: 14,
      font: 'inter',
      density: 'normal',
      surface: 'elevated',
      coverShape: 'rounded',
      background: 'solid',
      glowStrength: 12,
      uiScale: 100,
    },
  },
  {
    id: 'brutalist-mono',
    name: 'Моно-терминал',
    style: {
      colors: {
        bg: '#080808',
        surface: '#0F0F0F',
        surfaceAlt: '#161616',
        text: '#E6E6E6',
        textMuted: '#848484',
        accent: '#FFFFFF',
        border: '#343434',
        success: '#A3E635',
      },
      radius: 0,
      font: 'mono',
      density: 'compact',
      surface: 'bordered',
      coverShape: 'sharp',
      background: 'grid',
      glowStrength: 10,
      uiScale: 96,
    },
  },
];

// Backward-compatible list for older callers
export const BUILTIN_THEME_PRESETS: ThemePreset[] = BUILTIN_STYLE_PRESETS.map((p) => ({
  id: p.id,
  name: p.name,
  colors: p.style.colors,
}));

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex) ?? '#000000';
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const chan = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

export function getContrastInk(hex: string): string {
  return getRelativeLuminance(hex) > 0.44 ? '#0C0D0F' : '#FFFFFF';
}

export function shiftBrightness(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const nr = clamp(r + amount);
  const ng = clamp(g + amount);
  const nb = clamp(b + amount);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb
    .toString(16)
    .padStart(2, '0')}`.toUpperCase();
}

export function isLightTheme(colors: ThemeColors): boolean {
  return getRelativeLuminance(colors.bg) > 0.5;
}

export function sanitizeStyleConfig(raw: Partial<AppStyleConfig> | null | undefined): AppStyleConfig {
  const colors: ThemeColors = { ...DEFAULT_THEME_COLORS };
  if (raw?.colors && typeof raw.colors === 'object') {
    for (const key of Object.keys(DEFAULT_THEME_COLORS) as (keyof ThemeColors)[]) {
      const val = raw.colors[key];
      if (typeof val === 'string') {
        const norm = normalizeHex(val);
        if (norm) colors[key] = norm;
      }
    }
  }
  const font: StyleFontId =
    raw?.font && raw.font in FONT_STACKS ? raw.font : DEFAULT_STYLE_CONFIG.font;
  const density: StyleDensity =
    raw?.density === 'compact' || raw?.density === 'normal' || raw?.density === 'spacious'
      ? raw.density
      : DEFAULT_STYLE_CONFIG.density;
  const surface: StyleSurface =
    raw?.surface === 'elevated' ||
    raw?.surface === 'glass' ||
    raw?.surface === 'bordered' ||
    raw?.surface === 'flat'
      ? raw.surface
      : DEFAULT_STYLE_CONFIG.surface;
  const coverShape: StyleCoverShape =
    raw?.coverShape && raw.coverShape in COVER_SHAPE_RADIUS
      ? raw.coverShape
      : DEFAULT_STYLE_CONFIG.coverShape;
  const background: StyleBackground =
    raw?.background === 'solid' ||
    raw?.background === 'glow' ||
    raw?.background === 'aurora' ||
    raw?.background === 'grid'
      ? raw.background
      : DEFAULT_STYLE_CONFIG.background;
  const radius =
    typeof raw?.radius === 'number' && Number.isFinite(raw.radius)
      ? Math.max(0, Math.min(24, Math.round(raw.radius)))
      : DEFAULT_STYLE_CONFIG.radius;
  const glowStrength =
    typeof raw?.glowStrength === 'number' && Number.isFinite(raw.glowStrength)
      ? Math.max(0, Math.min(100, Math.round(raw.glowStrength)))
      : DEFAULT_STYLE_CONFIG.glowStrength;
  const uiScale =
    typeof raw?.uiScale === 'number' && Number.isFinite(raw.uiScale)
      ? Math.max(92, Math.min(110, Math.round(raw.uiScale)))
      : DEFAULT_STYLE_CONFIG.uiScale;

  return {
    colors,
    radius,
    font,
    density,
    surface,
    coverShape,
    background,
    glowStrength,
    uiScale,
  };
}

export function applyThemeToDocument(colors: ThemeColors): void {
  const root = document.documentElement;
  const light = isLightTheme(colors);
  const accentInk = getContrastInk(colors.accent);
  const accentLum = getRelativeLuminance(colors.accent);
  const accentHover = shiftBrightness(colors.accent, accentLum > 0.72 ? -22 : 22);

  root.style.setProperty('--v-bg', colors.bg);
  root.style.setProperty('--v-surface', colors.surface);
  root.style.setProperty('--v-surface-alt', colors.surfaceAlt);
  root.style.setProperty('--v-text', colors.text);
  root.style.setProperty('--v-text-muted', colors.textMuted);
  root.style.setProperty('--v-accent', colors.accent);
  root.style.setProperty('--v-accent-hover', accentHover);
  root.style.setProperty('--v-accent-ink', accentInk);
  root.style.setProperty('--v-border', colors.border);
  root.style.setProperty('--v-success', colors.success);

  const { r: tr, g: tg, b: tb } = hexToRgb(colors.text);
  root.style.setProperty('--v-hover', `rgba(${tr}, ${tg}, ${tb}, 0.06)`);
  root.style.setProperty('--v-active', `rgba(${tr}, ${tg}, ${tb}, 0.1)`);
  root.style.setProperty('--v-track-bg', `rgba(${tr}, ${tg}, ${tb}, 0.14)`);
  root.style.setProperty('--v-scroll', `rgba(${tr}, ${tg}, ${tb}, ${light ? 0.2 : 0.14})`);
  root.style.setProperty('--v-scroll-hover', `rgba(${tr}, ${tg}, ${tb}, ${light ? 0.34 : 0.26})`);

  root.style.colorScheme = light ? 'light' : 'dark';
  root.classList.toggle('dark', !light);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', colors.bg);
  }
}

export function applyStyleToDocument(style: AppStyleConfig): void {
  applyThemeToDocument(style.colors);
  const root = document.documentElement;
  const light = isLightTheme(style.colors);

  const radius = Math.max(0, Math.min(24, style.radius));
  const radiusSm = Math.max(0, Math.round(radius * 0.65));
  const radiusLg = Math.min(28, Math.round(radius * 1.3));
  const glow = Math.max(0, Math.min(1, style.glowStrength / 100));

  root.style.setProperty('--v-radius', `${radius}px`);
  root.style.setProperty('--v-radius-sm', `${radiusSm}px`);
  root.style.setProperty('--v-radius-lg', `${radiusLg}px`);
  root.style.setProperty('--v-font', FONT_STACKS[style.font]);
  root.style.setProperty('--v-cover-radius', COVER_SHAPE_RADIUS[style.coverShape]);
  root.style.setProperty('--v-glow', String(glow));
  root.style.setProperty('--v-glow-alpha', `${Math.round(glow * (light ? 16 : 26))}%`);
  root.style.setProperty('--v-ui-scale', `${style.uiScale}%`);

  if (style.surface === 'glass') {
    root.style.setProperty('--v-surface-blur', '14px');
    root.style.setProperty('--v-surface-shadow', light ? '0 8px 30px rgba(15,23,42,0.08)' : '0 10px 32px rgba(0,0,0,0.38)');
  } else if (style.surface === 'elevated') {
    root.style.setProperty('--v-surface-blur', '0px');
    root.style.setProperty('--v-surface-shadow', light ? '0 6px 20px rgba(15,23,42,0.06)' : '0 8px 24px rgba(0,0,0,0.32)');
  } else {
    root.style.setProperty('--v-surface-blur', '0px');
    root.style.setProperty('--v-surface-shadow', 'none');
  }

  // Surface opacity adjustment for glass mode
  if (style.surface === 'glass') {
    root.style.setProperty('--v-surface-panel', hexToRgba(style.colors.surface, light ? 0.72 : 0.68));
  } else {
    root.style.setProperty('--v-surface-panel', style.colors.surface);
  }

  root.dataset.surface = style.surface;
  root.dataset.bg = style.background;
  root.dataset.density = style.density;
  root.dataset.coverShape = style.coverShape;
}

export function colorsEqual(a: ThemeColors, b: ThemeColors): boolean {
  return (
    a.bg.toLowerCase() === b.bg.toLowerCase() &&
    a.surface.toLowerCase() === b.surface.toLowerCase() &&
    a.surfaceAlt.toLowerCase() === b.surfaceAlt.toLowerCase() &&
    a.text.toLowerCase() === b.text.toLowerCase() &&
    a.textMuted.toLowerCase() === b.textMuted.toLowerCase() &&
    a.accent.toLowerCase() === b.accent.toLowerCase() &&
    a.border.toLowerCase() === b.border.toLowerCase() &&
    a.success.toLowerCase() === b.success.toLowerCase()
  );
}

export function stylesEqual(a: AppStyleConfig, b: AppStyleConfig): boolean {
  return (
    colorsEqual(a.colors, b.colors) &&
    a.radius === b.radius &&
    a.font === b.font &&
    a.density === b.density &&
    a.surface === b.surface &&
    a.coverShape === b.coverShape &&
    a.background === b.background &&
    a.glowStrength === b.glowStrength &&
    a.uiScale === b.uiScale
  );
}
