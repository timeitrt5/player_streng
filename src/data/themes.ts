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

export type StyleFontId =
  | 'manrope'
  | 'inter'
  | 'montserrat'
  | 'oswald'
  | 'comfortaa'
  | 'space'
  | 'serif'
  | 'mono'
  | 'pixel';

export type StyleDensity = 'compact' | 'normal' | 'spacious';
export type StyleSurface = 'elevated' | 'glass' | 'bordered' | 'flat';
export type StyleCoverShape = 'rounded' | 'sharp' | 'soft' | 'circle';
export type StyleBackground =
  | 'solid'
  | 'glow'
  | 'aurora'
  | 'grid'
  | 'cyber-city'
  | 'synth-horizon'
  | 'deep-space'
  | 'witcher-mist'
  | 'neon-waves'
  | 'custom';

export type StyleCategory = 'classic' | 'games' | 'players';

export interface CustomFontEntry {
  id: string;
  name: string;
  family: string;
  kind: 'file' | 'google';
  url?: string;
}

export interface AppStyleConfig {
  colors: ThemeColors;
  radius: number; // 0..24 px
  font: StyleFontId;
  customFontId?: string;
  customFontFamily?: string;
  density: StyleDensity;
  surface: StyleSurface;
  coverShape: StyleCoverShape;
  background: StyleBackground;
  bgImageUrl?: string;
  hasUploadedBg?: boolean;
  bgDim?: number; // 0..90 %
  bgBlur?: number; // 0..24 px
  glowStrength: number; // 0..100
  uiScale: number; // 92..110 (%)
}

export interface StylePreset {
  id: string;
  name: string;
  category?: StyleCategory;
  style: AppStyleConfig;
  isCustom?: boolean;
}

export const FONT_STACKS: Record<StyleFontId, string> = {
  manrope: '"Manrope", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  inter: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  montserrat: '"Montserrat", "Inter", system-ui, sans-serif',
  oswald: '"Oswald", "Inter", system-ui, sans-serif',
  comfortaa: '"Comfortaa", "Manrope", system-ui, sans-serif',
  space: '"Space Grotesk", "Manrope", system-ui, sans-serif',
  serif: '"Playfair Display", Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  pixel: '"Press Start 2P", "JetBrains Mono", ui-monospace, monospace',
};

export const FONT_OPTIONS: { id: StyleFontId; label: string }[] = [
  { id: 'manrope', label: 'Manrope' },
  { id: 'inter', label: 'Inter' },
  { id: 'montserrat', label: 'Montserrat' },
  { id: 'oswald', label: 'Oswald' },
  { id: 'comfortaa', label: 'Comfortaa' },
  { id: 'mono', label: 'JetBrains Mono' },
  { id: 'pixel', label: 'Pixel Retro' },
  { id: 'space', label: 'Space Grotesk' },
  { id: 'serif', label: 'Playfair' },
];

export const COVER_SHAPE_RADIUS: Record<StyleCoverShape, string> = {
  sharp: '2px',
  rounded: '10px',
  soft: '18px',
  circle: '9999px',
};

// Self-contained SVG data-URI art presets (no external links, never break offline)
const svgUri = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

export const BUILTIN_BG_ART: Record<string, string> = {
  'cyber-city': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#090B10"/><stop offset="55%" stop-color="#111827"/><stop offset="100%" stop-color="#071B24"/></linearGradient><radialGradient id="y" cx="18%" cy="15%" r="48%"><stop offset="0%" stop-color="#FCEE0A" stop-opacity="0.32"/><stop offset="100%" stop-color="#FCEE0A" stop-opacity="0"/></radialGradient><radialGradient id="c" cx="85%" cy="28%" r="52%"><stop offset="0%" stop-color="#00F0FF" stop-opacity="0.28"/><stop offset="100%" stop-color="#00F0FF" stop-opacity="0"/></radialGradient></defs><rect width="1280" height="720" fill="url(#g)"/><rect width="1280" height="720" fill="url(#y)"/><rect width="1280" height="720" fill="url(#c)"/><g stroke="#00F0FF" stroke-opacity="0.14" stroke-width="1"><path d="M0 540 L1280 540M0 580 L1280 580M0 630 L1280 630M0 690 L1280 690"/><path d="M640 500 L0 720M640 500 L220 720M640 500 L440 720M640 500 L640 720M640 500 L840 720M640 500 L1060 720M640 500 L1280 720"/></g><g fill="#0A0F18" fill-opacity="0.65"><rect x="40" y="340" width="90" height="200"/><rect x="140" y="290" width="60" height="250"/><rect x="210" y="370" width="110" height="170"/><rect x="960" y="320" width="85" height="220"/><rect x="1060" y="260" width="75" height="280"/><rect x="1150" y="360" width="95" height="180"/></g><g stroke="#FCEE0A" stroke-opacity="0.35" stroke-width="2"><line x1="0" y1="120" x2="420" y2="0"/><line x1="1280" y1="90" x2="860" y2="0"/></g></svg>`,
  ),
  'synth-horizon': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0B0418"/><stop offset="56%" stop-color="#290D47"/><stop offset="68%" stop-color="#FF2A85" stop-opacity="0.48"/><stop offset="100%" stop-color="#090314"/></linearGradient><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFE45E"/><stop offset="55%" stop-color="#FF6B4A"/><stop offset="100%" stop-color="#FF2A85"/></linearGradient></defs><rect width="1280" height="720" fill="url(#sky)"/><circle cx="640" cy="390" r="150" fill="url(#sun)" opacity="0.82"/><g fill="#1F0A38"><rect x="470" y="370" width="340" height="8"/><rect x="470" y="395" width="340" height="10"/><rect x="470" y="424" width="340" height="14"/><rect x="470" y="454" width="340" height="20"/></g><rect y="480" width="1280" height="240" fill="#0B0418"/><g stroke="#00E5FF" stroke-opacity="0.28" stroke-width="1.3"><path d="M0 480 L1280 480M0 508 L1280 508M0 545 L1280 545M0 595 L1280 595M0 660 L1280 660"/><path d="M640 480 L-120 720M640 480 L140 720M640 480 L380 720M640 480 L640 720M640 480 L900 720M640 480 L1140 720M640 480 L1400 720"/></g></svg>`,
  ),
  'deep-space': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><radialGradient id="n1" cx="25%" cy="22%" r="50%"><stop offset="0%" stop-color="#3B82F6" stop-opacity="0.28"/><stop offset="100%" stop-color="#05070D" stop-opacity="0"/></radialGradient><radialGradient id="n2" cx="78%" cy="72%" r="52%"><stop offset="0%" stop-color="#A855F7" stop-opacity="0.24"/><stop offset="100%" stop-color="#05070D" stop-opacity="0"/></radialGradient><radialGradient id="n3" cx="62%" cy="18%" r="36%"><stop offset="0%" stop-color="#06B6D4" stop-opacity="0.18"/><stop offset="100%" stop-color="#05070D" stop-opacity="0"/></radialGradient></defs><rect width="1280" height="720" fill="#05070D"/><rect width="1280" height="720" fill="url(#n1)"/><rect width="1280" height="720" fill="url(#n2)"/><rect width="1280" height="720" fill="url(#n3)"/><g fill="#E2E8F0"><circle cx="95" cy="80" r="1.4" opacity=".8"/><circle cx="210" cy="190" r="1" opacity=".6"/><circle cx="340" cy="60" r="1.8" opacity=".9"/><circle cx="480" cy="240" r="1.1" opacity=".5"/><circle cx="620" cy="120" r="1.5" opacity=".75"/><circle cx="770" cy="95" r="1.2" opacity=".6"/><circle cx="910" cy="210" r="1.7" opacity=".85"/><circle cx="1080" cy="110" r="1.3" opacity=".7"/><circle cx="1180" cy="290" r="1.5" opacity=".65"/><circle cx="145" cy="460" r="1.3" opacity=".55"/><circle cx="290" cy="610" r="1.6" opacity=".7"/><circle cx="520" cy="530" r="1.1" opacity=".5"/><circle cx="840" cy="490" r="1.4" opacity=".65"/><circle cx="990" cy="630" r="1.8" opacity=".8"/><circle cx="1140" cy="560" r="1.1" opacity=".55"/></g><circle cx="980" cy="175" r="68" fill="#0B1224" stroke="#67E8F9" stroke-opacity="0.22" stroke-width="1.5"/></svg>`,
  ),
  'witcher-mist': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><radialGradient id="g1" cx="50%" cy="42%" r="60%"><stop offset="0%" stop-color="#D4A24C" stop-opacity="0.22"/><stop offset="55%" stop-color="#3D2B14" stop-opacity="0.16"/><stop offset="100%" stop-color="#0D0B09" stop-opacity="1"/></radialGradient><radialGradient id="e" cx="20%" cy="85%" r="45%"><stop offset="0%" stop-color="#B45309" stop-opacity="0.22"/><stop offset="100%" stop-color="#0D0B09" stop-opacity="0"/></radialGradient></defs><rect width="1280" height="720" fill="#0D0B09"/><rect width="1280" height="720" fill="url(#g1)"/><rect width="1280" height="720" fill="url(#e)"/><g fill="none" stroke="#D4A24C" stroke-opacity="0.14" stroke-width="1.4"><circle cx="640" cy="360" r="220"/><circle cx="640" cy="360" r="172" stroke-dasharray="10 8"/><polygon points="640,168 806,456 474,456"/><polygon points="640,552 474,264 806,264"/></g></svg>`,
  ),
  'neon-waves': svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#090714"/><stop offset="100%" stop-color="#06131E"/></linearGradient><linearGradient id="w1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#EC4899" stop-opacity="0.34"/><stop offset="100%" stop-color="#06B6D4" stop-opacity="0.3"/></linearGradient><linearGradient id="w2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.28"/><stop offset="100%" stop-color="#22D3EE" stop-opacity="0.22"/></linearGradient></defs><rect width="1280" height="720" fill="url(#bg)"/><path d="M0 440 C260 320, 460 560, 740 410 C980 280, 1140 430, 1280 350 L1280 720 L0 720 Z" fill="url(#w1)"/><path d="M0 510 C240 600, 520 390, 780 510 C1020 620, 1160 470, 1280 520 L1280 720 L0 720 Z" fill="url(#w2)"/><path d="M0 430 C260 310, 460 550, 740 400 C980 270, 1140 420, 1280 340" fill="none" stroke="#F472B6" stroke-opacity="0.35" stroke-width="2"/></svg>`,
  ),
};

export const BG_ART_PRESETS: { id: StyleBackground; label: string; preview: string }[] = [
  { id: 'solid', label: 'Сплошной', preview: 'none' },
  { id: 'glow', label: 'Свечение', preview: 'glow' },
  { id: 'aurora', label: 'Сияние', preview: 'aurora' },
  { id: 'grid', label: 'Сетка', preview: 'grid' },
  { id: 'cyber-city', label: 'Кибер-город', preview: BUILTIN_BG_ART['cyber-city'] },
  { id: 'synth-horizon', label: 'Синтвейв', preview: BUILTIN_BG_ART['synth-horizon'] },
  { id: 'deep-space', label: 'Тёмный космос', preview: BUILTIN_BG_ART['deep-space'] },
  { id: 'witcher-mist', label: 'RPG / Руны', preview: BUILTIN_BG_ART['witcher-mist'] },
  { id: 'neon-waves', label: 'Неон-волны', preview: BUILTIN_BG_ART['neon-waves'] },
];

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
  bgDim: 55,
  bgBlur: 0,
  glowStrength: 28,
  uiScale: 100,
};

export const BUILTIN_STYLE_PRESETS: StylePreset[] = [
  // === Games ===
  {
    id: 'cyberpunk-2077',
    name: 'Cyberpunk 2077',
    category: 'games',
    style: {
      colors: {
        bg: '#090B10',
        surface: '#0F131C',
        surfaceAlt: '#161C29',
        text: '#F8FAFC',
        textMuted: '#8DA4BA',
        accent: '#FCEE0A',
        border: '#1E2D3D',
        success: '#00F0FF',
      },
      radius: 4,
      font: 'oswald',
      density: 'compact',
      surface: 'bordered',
      coverShape: 'sharp',
      background: 'cyber-city',
      bgDim: 58,
      bgBlur: 0,
      glowStrength: 78,
      uiScale: 100,
    },
  },
  {
    id: 'witcher-rpg',
    name: 'Ведьмак / RPG',
    category: 'games',
    style: {
      colors: {
        bg: '#0E0D0B',
        surface: '#171410',
        surfaceAlt: '#211C16',
        text: '#F3EBDD',
        textMuted: '#A89B86',
        accent: '#D4A24C',
        border: '#3A3123',
        success: '#84CC16',
      },
      radius: 8,
      font: 'serif',
      density: 'spacious',
      surface: 'elevated',
      coverShape: 'rounded',
      background: 'witcher-mist',
      bgDim: 52,
      bgBlur: 0,
      glowStrength: 46,
      uiScale: 100,
    },
  },
  {
    id: 'retro-synthwave',
    name: 'Retro Synthwave',
    category: 'games',
    style: {
      colors: {
        bg: '#0D061A',
        surface: '#150B29',
        surfaceAlt: '#1F113B',
        text: '#FDF2FF',
        textMuted: '#B39AD6',
        accent: '#FF2A85',
        border: '#371D5E',
        success: '#00E5FF',
      },
      radius: 8,
      font: 'montserrat',
      density: 'normal',
      surface: 'glass',
      coverShape: 'rounded',
      background: 'synth-horizon',
      bgDim: 50,
      bgBlur: 2,
      glowStrength: 82,
      uiScale: 100,
    },
  },

  // === Music players ===
  {
    id: 'yandex-music',
    name: 'Яндекс Музыка',
    category: 'players',
    style: {
      colors: {
        bg: '#0F0F0F',
        surface: '#181818',
        surfaceAlt: '#222222',
        text: '#FFFFFF',
        textMuted: '#999999',
        accent: '#FFCC00',
        border: '#2C2C2C',
        success: '#4ADE80',
      },
      radius: 14,
      font: 'inter',
      density: 'normal',
      surface: 'flat',
      coverShape: 'rounded',
      background: 'glow',
      bgDim: 55,
      bgBlur: 0,
      glowStrength: 34,
      uiScale: 100,
    },
  },
  {
    id: 'spotify-soft',
    name: 'Spotify',
    category: 'players',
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
      bgDim: 55,
      bgBlur: 0,
      glowStrength: 35,
      uiScale: 100,
    },
  },
  {
    id: 'apple-music-dark',
    name: 'Apple Music (тёмная)',
    category: 'players',
    style: {
      colors: {
        bg: '#111113',
        surface: '#1A1A1E',
        surfaceAlt: '#232329',
        text: '#F5F5F7',
        textMuted: '#98989F',
        accent: '#FA2D48',
        border: '#2E2E35',
        success: '#30D158',
      },
      radius: 14,
      font: 'inter',
      density: 'normal',
      surface: 'glass',
      coverShape: 'rounded',
      background: 'glow',
      bgDim: 55,
      bgBlur: 0,
      glowStrength: 32,
      uiScale: 100,
    },
  },
  {
    id: 'apple-music-light',
    name: 'Apple Music (светлая)',
    category: 'players',
    style: {
      colors: {
        bg: '#FAFAFC',
        surface: '#FFFFFF',
        surfaceAlt: '#F0F0F5',
        text: '#1D1D1F',
        textMuted: '#6E6E73',
        accent: '#FA243C',
        border: '#DCDCE2',
        success: '#28CD41',
      },
      radius: 14,
      font: 'inter',
      density: 'normal',
      surface: 'elevated',
      coverShape: 'rounded',
      background: 'solid',
      bgDim: 55,
      bgBlur: 0,
      glowStrength: 14,
      uiScale: 100,
    },
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    category: 'players',
    style: {
      colors: {
        bg: '#111111',
        surface: '#191919',
        surfaceAlt: '#242424',
        text: '#F2F2F2',
        textMuted: '#9A9A9A',
        accent: '#FF5500',
        border: '#303030',
        success: '#22C55E',
      },
      radius: 8,
      font: 'montserrat',
      density: 'normal',
      surface: 'elevated',
      coverShape: 'sharp',
      background: 'glow',
      bgDim: 55,
      bgBlur: 0,
      glowStrength: 30,
      uiScale: 100,
    },
  },

  // === Classic ===
  {
    id: 'volna-studio',
    name: 'Волна Студия',
    category: 'classic',
    style: { ...DEFAULT_STYLE_CONFIG, colors: { ...DEFAULT_THEME_COLORS } },
  },
  {
    id: 'glass-aurora',
    name: 'Стекло и сияние',
    category: 'classic',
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
      bgDim: 50,
      bgBlur: 0,
      glowStrength: 62,
      uiScale: 100,
    },
  },
  {
    id: 'vinyl-classic',
    name: 'Тёплый винил',
    category: 'classic',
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
      bgDim: 55,
      bgBlur: 0,
      glowStrength: 42,
      uiScale: 102,
    },
  },
  {
    id: 'minimal-paper',
    name: 'Светлая бумага',
    category: 'classic',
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
      bgDim: 55,
      bgBlur: 0,
      glowStrength: 12,
      uiScale: 100,
    },
  },
  {
    id: 'brutalist-mono',
    name: 'Моно-терминал',
    category: 'classic',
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
      bgDim: 55,
      bgBlur: 0,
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

const VALID_BGS: Set<StyleBackground> = new Set([
  'solid',
  'glow',
  'aurora',
  'grid',
  'cyber-city',
  'synth-horizon',
  'deep-space',
  'witcher-mist',
  'neon-waves',
  'custom',
]);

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
    raw?.background && VALID_BGS.has(raw.background)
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
  const bgDim =
    typeof raw?.bgDim === 'number' && Number.isFinite(raw.bgDim)
      ? Math.max(0, Math.min(90, Math.round(raw.bgDim)))
      : DEFAULT_STYLE_CONFIG.bgDim;
  const bgBlur =
    typeof raw?.bgBlur === 'number' && Number.isFinite(raw.bgBlur)
      ? Math.max(0, Math.min(24, Math.round(raw.bgBlur)))
      : DEFAULT_STYLE_CONFIG.bgBlur;
  const bgImageUrl =
    typeof raw?.bgImageUrl === 'string' && /^https?:\/\//i.test(raw.bgImageUrl.trim())
      ? raw.bgImageUrl.trim()
      : undefined;
  const customFontId =
    typeof raw?.customFontId === 'string' && raw.customFontId.trim()
      ? raw.customFontId.trim()
      : undefined;
  const customFontFamily =
    typeof raw?.customFontFamily === 'string' && raw.customFontFamily.trim()
      ? raw.customFontFamily.trim()
      : undefined;

  return {
    colors,
    radius,
    font,
    customFontId,
    customFontFamily,
    density,
    surface,
    coverShape,
    background,
    bgImageUrl,
    hasUploadedBg: Boolean(raw?.hasUploadedBg),
    bgDim,
    bgBlur,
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
  const bgDim = Math.max(0, Math.min(90, style.bgDim ?? 55)) / 100;
  const bgBlur = Math.max(0, Math.min(24, style.bgBlur ?? 0));

  root.style.setProperty('--v-radius', `${radius}px`);
  root.style.setProperty('--v-radius-sm', `${radiusSm}px`);
  root.style.setProperty('--v-radius-lg', `${radiusLg}px`);

  const fontValue = style.customFontFamily
    ? `"${style.customFontFamily.replace(/"/g, '')}", system-ui, sans-serif`
    : FONT_STACKS[style.font];
  root.style.setProperty('--v-font', fontValue);
  root.style.setProperty('--v-cover-radius', COVER_SHAPE_RADIUS[style.coverShape]);
  root.style.setProperty('--v-glow', String(glow));
  root.style.setProperty('--v-glow-alpha', `${Math.round(glow * (light ? 16 : 26))}%`);
  root.style.setProperty('--v-ui-scale', `${style.uiScale}%`);

  // Background image/art layer variables
  const artUri = BUILTIN_BG_ART[style.background];
  if (style.background === 'custom') {
    if (style.bgImageUrl) {
      root.style.setProperty('--v-bg-layer-image', `url("${style.bgImageUrl.replace(/"/g, '%22')}")`);
    } else if (style.hasUploadedBg) {
      root.style.setProperty('--v-bg-layer-image', 'var(--v-bg-uploaded, none)');
    } else {
      root.style.setProperty('--v-bg-layer-image', 'none');
    }
  } else if (artUri) {
    root.style.setProperty('--v-bg-layer-image', artUri);
  } else {
    root.style.setProperty('--v-bg-layer-image', 'none');
  }
  root.style.setProperty('--v-bg-layer-blur', `${bgBlur}px`);
  root.style.setProperty('--v-bg-layer-dim', hexToRgba(style.colors.bg, bgDim));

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

  if (style.surface === 'glass') {
    root.style.setProperty('--v-surface-panel', hexToRgba(style.colors.surface, light ? 0.72 : 0.68));
  } else {
    root.style.setProperty('--v-surface-panel', style.colors.surface);
  }

  root.dataset.surface = style.surface;
  root.dataset.bg = style.background;
  root.dataset.density = style.density;
  root.dataset.coverShape = style.coverShape;
  root.dataset.hasBgLayer = artUri || (style.background === 'custom' && (style.bgImageUrl || style.hasUploadedBg)) ? '1' : '0';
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
    (a.customFontId ?? '') === (b.customFontId ?? '') &&
    a.density === b.density &&
    a.surface === b.surface &&
    a.coverShape === b.coverShape &&
    a.background === b.background &&
    (a.bgImageUrl ?? '') === (b.bgImageUrl ?? '') &&
    Boolean(a.hasUploadedBg) === Boolean(b.hasUploadedBg) &&
    (a.bgDim ?? 55) === (b.bgDim ?? 55) &&
    (a.bgBlur ?? 0) === (b.bgBlur ?? 0) &&
    a.glowStrength === b.glowStrength &&
    a.uiScale === b.uiScale
  );
}
