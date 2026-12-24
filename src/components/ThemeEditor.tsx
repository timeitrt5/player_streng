import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Disc3,
  Heart,
  Home,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Upload,
  X,
} from 'lucide-react';
import {
  BUILTIN_STYLE_PRESETS,
  COVER_SHAPE_RADIUS,
  DEFAULT_STYLE_CONFIG,
  FONT_STACKS,
  getContrastInk,
  hexToRgba,
  isLightTheme,
  normalizeHex,
  sanitizeStyleConfig,
  stylesEqual,
  type AppStyleConfig,
  type StyleBackground,
  type StyleCoverShape,
  type StyleDensity,
  type StyleFontId,
  type StylePreset,
  type StyleSurface,
  type ThemeColors,
} from '../data/themes';
import type { TranslationDict } from '../i18n/translations';

interface ThemeEditorProps {
  t: TranslationDict;
  style: AppStyleConfig;
  customStyles: StylePreset[];
  onChange: (next: AppStyleConfig) => void;
  onSaveStyle: (name: string) => void;
  onDeleteStyle: (id: string) => void;
  onResetStyle: () => void;
  onNotify: (msg: string) => void;
}

const COLOR_FIELDS: {
  key: keyof ThemeColors;
  labelKey:
    | 'themeColorBg'
    | 'themeColorSurface'
    | 'themeColorSurfaceAlt'
    | 'themeColorText'
    | 'themeColorTextMuted'
    | 'themeColorAccent'
    | 'themeColorBorder'
    | 'themeColorSuccess';
}[] = [
  { key: 'bg', labelKey: 'themeColorBg' },
  { key: 'surface', labelKey: 'themeColorSurface' },
  { key: 'surfaceAlt', labelKey: 'themeColorSurfaceAlt' },
  { key: 'text', labelKey: 'themeColorText' },
  { key: 'textMuted', labelKey: 'themeColorTextMuted' },
  { key: 'accent', labelKey: 'themeColorAccent' },
  { key: 'border', labelKey: 'themeColorBorder' },
  { key: 'success', labelKey: 'themeColorSuccess' },
];

type EditorTab = 'style' | 'colors';

export function ThemeEditor({
  t,
  style,
  customStyles,
  onChange,
  onSaveStyle,
  onDeleteStyle,
  onResetStyle,
  onNotify,
}: ThemeEditorProps) {
  const [tab, setTab] = useState<EditorTab>('style');
  const [saving, setSaving] = useState(false);
  const [styleName, setStyleName] = useState('');
  const [hexDrafts, setHexDrafts] = useState<Partial<Record<keyof ThemeColors, string>>>({});
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const allPresets = [...BUILTIN_STYLE_PRESETS, ...customStyles];
  const isDefault = stylesEqual(style, DEFAULT_STYLE_CONFIG);
  const colors = style.colors;

  const updateColor = (key: keyof ThemeColors, value: string) => {
    const norm = normalizeHex(value);
    if (!norm) return;
    onChange({ ...style, colors: { ...colors, [key]: norm } });
    setHexDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleHexInput = (key: keyof ThemeColors, raw: string) => {
    setHexDrafts((prev) => ({ ...prev, [key]: raw }));
    const norm = normalizeHex(raw);
    if (norm) {
      onChange({ ...style, colors: { ...colors, [key]: norm } });
    }
  };

  const handleHexBlur = (key: keyof ThemeColors) => {
    setHexDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = styleName.trim();
    if (!trimmed) return;
    onSaveStyle(trimmed);
    setStyleName('');
    setSaving(false);
  };

  const handleExportJson = async () => {
    const payload = JSON.stringify(style, null, 2);
    try {
      await navigator.clipboard.writeText(payload);
      onNotify(t.toastThemeExported);
    } catch {
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'volna-style.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify(t.toastThemeExported);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text()) as Record<string, unknown>;
      if (raw && typeof raw === 'object' && 'colors' in raw) {
        onChange(sanitizeStyleConfig(raw as Partial<AppStyleConfig>));
        onNotify(t.toastThemeImported);
        return;
      }
      // Backward compatible with legacy color-only JSON files
      const mergedColors: ThemeColors = { ...colors };
      let changed = false;
      for (const field of COLOR_FIELDS) {
        const val = raw[field.key];
        if (typeof val === 'string') {
          const norm = normalizeHex(val);
          if (norm) {
            mergedColors[field.key] = norm;
            changed = true;
          }
        }
      }
      if (!changed) throw new Error('Empty');
      onChange({ ...style, colors: mergedColors });
      onNotify(t.toastThemeImported);
    } catch {
      onNotify(t.toastThemeImportError);
    }
  };

  const accentInk = getContrastInk(colors.accent);
  const previewLight = isLightTheme(colors);
  const glowRatio = style.glowStrength / 100;
  const previewGlowAlpha = glowRatio * (previewLight ? 0.22 : 0.34);

  const previewBgStyle = (): React.CSSProperties => {
    if (style.background === 'glow') {
      return {
        backgroundColor: colors.bg,
        backgroundImage: `radial-gradient(ellipse 90% 55% at 50% 0%, ${hexToRgba(colors.accent, previewGlowAlpha)}, transparent 72%)`,
      };
    }
    if (style.background === 'aurora') {
      return {
        backgroundColor: colors.bg,
        backgroundImage: `radial-gradient(ellipse 75% 50% at 15% 0%, ${hexToRgba(colors.accent, previewGlowAlpha)}, transparent 72%), radial-gradient(ellipse 65% 55% at 90% 25%, ${hexToRgba(colors.success, previewGlowAlpha * 0.75)}, transparent 75%)`,
      };
    }
    if (style.background === 'grid') {
      return {
        backgroundColor: colors.bg,
        backgroundImage: `linear-gradient(to right, ${hexToRgba(colors.text, 0.06)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(colors.text, 0.06)} 1px, transparent 1px), radial-gradient(ellipse 75% 45% at 50% 0%, ${hexToRgba(colors.accent, previewGlowAlpha)}, transparent 70%)`,
        backgroundSize: '18px 18px, 18px 18px, 100% 100%',
      };
    }
    return { backgroundColor: colors.bg };
  };

  const previewCardStyle = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      borderRadius: `${Math.max(0, Math.round(style.radius * 0.75))}px`,
      borderColor: colors.border,
      borderWidth: style.surface === 'flat' ? 0 : 1,
      borderStyle: 'solid',
    };
    if (style.surface === 'glass') {
      return {
        ...base,
        backgroundColor: hexToRgba(colors.surfaceAlt, previewLight ? 0.72 : 0.62),
        backdropFilter: 'blur(10px)',
        boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
      };
    }
    if (style.surface === 'elevated') {
      return {
        ...base,
        backgroundColor: colors.surfaceAlt,
        boxShadow: previewLight
          ? '0 4px 14px rgba(15,23,42,0.08)'
          : '0 6px 18px rgba(0,0,0,0.34)',
      };
    }
    if (style.surface === 'bordered') {
      return {
        ...base,
        backgroundColor: colors.surfaceAlt,
        borderColor: hexToRgba(colors.text, 0.24),
      };
    }
    return { ...base, backgroundColor: colors.surfaceAlt };
  };

  const fontOptions: { id: StyleFontId; label: string }[] = [
    { id: 'manrope', label: 'Manrope' },
    { id: 'inter', label: 'Inter' },
    { id: 'space', label: 'Space Grotesk' },
    { id: 'serif', label: 'Playfair' },
    { id: 'mono', label: 'JetBrains Mono' },
  ];

  const surfaceOptions: { id: StyleSurface; label: string }[] = [
    { id: 'elevated', label: t.styleSurfaceElevated },
    { id: 'glass', label: t.styleSurfaceGlass },
    { id: 'bordered', label: t.styleSurfaceBordered },
    { id: 'flat', label: t.styleSurfaceFlat },
  ];

  const coverOptions: { id: StyleCoverShape; label: string }[] = [
    { id: 'rounded', label: t.styleCoverRounded },
    { id: 'soft', label: t.styleCoverSoft },
    { id: 'sharp', label: t.styleCoverSharp },
    { id: 'circle', label: t.styleCoverCircle },
  ];

  const bgOptions: { id: StyleBackground; label: string }[] = [
    { id: 'solid', label: t.styleBgSolid },
    { id: 'glow', label: t.styleBgGlow },
    { id: 'aurora', label: t.styleBgAurora },
    { id: 'grid', label: t.styleBgGrid },
  ];

  const densityOptions: { id: StyleDensity; label: string }[] = [
    { id: 'compact', label: t.styleDensityCompact },
    { id: 'normal', label: t.styleDensityNormal },
    { id: 'spacious', label: t.styleDensitySpacious },
  ];

  const previewRowPad =
    style.density === 'compact' ? 'py-1.5' : style.density === 'spacious' ? 'py-3' : 'py-2';

  return (
    <div>
      <input
        ref={importInputRef}
        type="file"
        accept=".json"
        onChange={(e) => void handleImportFile(e)}
        className="hidden"
      />

      {/* Action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-[var(--v-text-muted)] max-w-[54ch]">
          {t.themeSectionDesc}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="h-9 px-3 rounded-lg border border-[var(--v-border)] v-hover-surface text-[var(--v-text)] text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t.themeExportBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="h-9 px-3 rounded-lg border border-[var(--v-border)] v-hover-surface text-[var(--v-text)] text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t.themeImportBtn}</span>
          </button>
          <button
            type="button"
            disabled={isDefault}
            onClick={onResetStyle}
            className="h-9 px-3 rounded-lg text-[var(--v-text-muted)] hover:text-[var(--v-text)] v-hover-surface disabled:opacity-40 text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.themeResetBtn}</span>
          </button>
        </div>
      </div>

      {/* Presets grid */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <span className="text-[13px] font-semibold text-[var(--v-text-muted)]">
            {t.stylePresetsLabel}
          </span>
          {!saving ? (
            <button
              type="button"
              onClick={() => setSaving(true)}
              className="text-[13px] font-medium text-[var(--v-accent)] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t.styleSaveBtn}</span>
            </button>
          ) : (
            <form onSubmit={handleSaveSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={styleName}
                onChange={(e) => setStyleName(e.target.value)}
                placeholder={t.themeNamePlaceholder}
                maxLength={24}
                autoFocus
                className="h-8 px-3 rounded-md bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)] placeholder:text-[var(--v-text-muted)] w-44"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded-md bg-[var(--v-accent)] text-[var(--v-accent-ink)] text-[12.5px] font-semibold"
              >
                {t.save}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSaving(false);
                  setStyleName('');
                }}
                aria-label={t.cancel}
                className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] v-hover-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {allPresets.map((preset) => {
            const active = stylesEqual(style, preset.style);
            const label = preset.isCustom
              ? preset.name
              : t.themePresetNames[preset.id] ?? preset.name;
            const pc = preset.style.colors;
            return (
              <div key={preset.id} className="relative group">
                <button
                  type="button"
                  onClick={() => {
                    onChange({
                      ...preset.style,
                      colors: { ...preset.style.colors },
                    });
                    setHexDrafts({});
                  }}
                  className={`w-full p-2.5 border text-left transition-all flex flex-col gap-2 ${
                    active
                      ? 'border-[var(--v-accent)] bg-[var(--v-surface-alt)]'
                      : 'border-[var(--v-border)] bg-[var(--v-surface)] v-hover-surface'
                  }`}
                  style={{ borderRadius: `${Math.min(18, Math.max(4, preset.style.radius))}px` }}
                >
                  {/* Miniature swatch card showing colors + radius + cover shape */}
                  <div
                    className="h-11 w-full px-2 flex items-center gap-2 border overflow-hidden"
                    style={{
                      backgroundColor: pc.bg,
                      borderColor: pc.border,
                      borderRadius: `${Math.max(0, Math.round(preset.style.radius * 0.5))}px`,
                      backgroundImage:
                        preset.style.background === 'grid'
                          ? `linear-gradient(to right, ${hexToRgba(pc.text, 0.08)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(pc.text, 0.08)} 1px, transparent 1px)`
                          : preset.style.background === 'aurora' || preset.style.background === 'glow'
                            ? `radial-gradient(ellipse at 20% 20%, ${hexToRgba(pc.accent, 0.35)}, transparent 70%)`
                            : undefined,
                      backgroundSize: preset.style.background === 'grid' ? '8px 8px' : undefined,
                    }}
                  >
                    <span
                      className="w-6 h-6 shrink-0"
                      style={{
                        backgroundColor: pc.accent,
                        borderRadius: COVER_SHAPE_RADIUS[preset.style.coverShape],
                      }}
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <span
                        className="h-1.5 w-4/5 rounded-full block"
                        style={{ backgroundColor: pc.text }}
                      />
                      <span
                        className="h-1 w-1/2 rounded-full block opacity-60"
                        style={{ backgroundColor: pc.textMuted }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 min-w-0">
                    <span
                      className="text-[12.5px] font-medium text-[var(--v-text)] truncate"
                      style={{ fontFamily: FONT_STACKS[preset.style.font] }}
                    >
                      {label}
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[var(--v-accent)] shrink-0" />}
                  </div>
                </button>
                {preset.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteStyle(preset.id)}
                    aria-label={`${t.delete} ${preset.name}`}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[var(--v-text-muted)] hover:text-[#EF4444] hidden group-hover:flex items-center justify-center shadow"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Editor + Rich Live Miniature Player Preview */}
      <div className="mt-6 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div>
          {/* Tabs: Style & Shape / Colors */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] mb-4">
            <button
              type="button"
              onClick={() => setTab('style')}
              className={`h-8 px-3.5 rounded-md text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'style'
                  ? 'bg-[var(--v-text)] text-[var(--v-bg)]'
                  : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{t.styleTabShape}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('colors')}
              className={`h-8 px-3.5 rounded-md text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'colors'
                  ? 'bg-[var(--v-text)] text-[var(--v-bg)]'
                  : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{t.styleTabColors}</span>
            </button>
          </div>

          {tab === 'style' ? (
            <div className="flex flex-col gap-5">
              {/* Sliders: Corner Radius, Glow, UI Scale */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-xl bg-[var(--v-surface-alt)]/60 border border-[var(--v-border)]">
                  <div className="flex items-center justify-between text-[12.5px] mb-2">
                    <span className="font-medium text-[var(--v-text)]">{t.styleRadiusLabel}</span>
                    <span className="font-mono tabular-nums text-[var(--v-accent)]">
                      {style.radius} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={style.radius}
                    onChange={(e) => onChange({ ...style, radius: Number(e.target.value) })}
                    className="w-full accent-[var(--v-accent)]"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--v-surface-alt)]/60 border border-[var(--v-border)]">
                  <div className="flex items-center justify-between text-[12.5px] mb-2">
                    <span className="font-medium text-[var(--v-text)]">{t.styleGlowLabel}</span>
                    <span className="font-mono tabular-nums text-[var(--v-accent)]">
                      {style.glowStrength}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={style.glowStrength}
                    onChange={(e) => onChange({ ...style, glowStrength: Number(e.target.value) })}
                    className="w-full accent-[var(--v-accent)]"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--v-surface-alt)]/60 border border-[var(--v-border)]">
                  <div className="flex items-center justify-between text-[12.5px] mb-2">
                    <span className="font-medium text-[var(--v-text)]">{t.styleScaleLabel}</span>
                    <span className="font-mono tabular-nums text-[var(--v-accent)]">
                      {style.uiScale}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={92}
                    max={110}
                    step={1}
                    value={style.uiScale}
                    onChange={(e) => onChange({ ...style, uiScale: Number(e.target.value) })}
                    className="w-full accent-[var(--v-accent)]"
                  />
                </div>
              </div>

              {/* Font family */}
              <div>
                <p className="text-[12.5px] font-semibold text-[var(--v-text-muted)] mb-2">
                  {t.styleFontLabel}
                </p>
                <div className="flex flex-wrap gap-2">
                  {fontOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ ...style, font: opt.id })}
                      className={`h-9 px-3.5 rounded-lg border text-[13px] font-medium transition-colors ${
                        style.font === opt.id
                          ? 'bg-[var(--v-accent)]/15 border-[var(--v-accent)] text-[var(--v-text)]'
                          : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] v-hover-surface hover:text-[var(--v-text)]'
                      }`}
                      style={{ fontFamily: FONT_STACKS[opt.id] }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Surface material & Background atmosphere */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-[12.5px] font-semibold text-[var(--v-text-muted)] mb-2">
                    {t.styleSurfaceLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {surfaceOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ ...style, surface: opt.id })}
                        className={`h-9 px-3 rounded-lg border text-[12.5px] font-medium transition-colors ${
                          style.surface === opt.id
                            ? 'bg-[var(--v-accent)]/15 border-[var(--v-accent)] text-[var(--v-text)]'
                            : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] v-hover-surface hover:text-[var(--v-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[12.5px] font-semibold text-[var(--v-text-muted)] mb-2">
                    {t.styleBgLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {bgOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ ...style, background: opt.id })}
                        className={`h-9 px-3 rounded-lg border text-[12.5px] font-medium transition-colors ${
                          style.background === opt.id
                            ? 'bg-[var(--v-accent)]/15 border-[var(--v-accent)] text-[var(--v-text)]'
                            : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] v-hover-surface hover:text-[var(--v-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cover shape & Density */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-[12.5px] font-semibold text-[var(--v-text-muted)] mb-2">
                    {t.styleCoverLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {coverOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ ...style, coverShape: opt.id })}
                        className={`h-9 px-3 rounded-lg border text-[12.5px] font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                          style.coverShape === opt.id
                            ? 'bg-[var(--v-accent)]/15 border-[var(--v-accent)] text-[var(--v-text)]'
                            : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] v-hover-surface hover:text-[var(--v-text)]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 border border-current shrink-0"
                          style={{ borderRadius: COVER_SHAPE_RADIUS[opt.id] }}
                        />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[12.5px] font-semibold text-[var(--v-text-muted)] mb-2">
                    {t.styleDensityLabel}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {densityOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ ...style, density: opt.id })}
                        className={`h-9 px-2 rounded-lg border text-[12.5px] font-medium transition-colors ${
                          style.density === opt.id
                            ? 'bg-[var(--v-accent)]/15 border-[var(--v-accent)] text-[var(--v-text)]'
                            : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] v-hover-surface hover:text-[var(--v-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COLOR_FIELDS.map(({ key, labelKey }) => {
                const value = colors[key];
                const displayHex = hexDrafts[key] ?? value.toUpperCase();
                return (
                  <div
                    key={key}
                    className="h-14 px-3 rounded-xl bg-[var(--v-surface)] border border-[var(--v-border)] flex items-center gap-3"
                  >
                    <label className="relative w-9 h-9 rounded-lg overflow-hidden border border-[var(--v-border)] shrink-0 cursor-pointer shadow-xs">
                      <span className="block w-full h-full" style={{ backgroundColor: value }} />
                      <input
                        type="color"
                        value={value}
                        onChange={(e) => updateColor(key, e.target.value)}
                        aria-label={t[labelKey]}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </label>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-[var(--v-text)] truncate">
                        {t[labelKey]}
                      </p>
                      <input
                        type="text"
                        value={displayHex}
                        maxLength={7}
                        onChange={(e) => handleHexInput(key, e.target.value)}
                        onBlur={() => handleHexBlur(key)}
                        aria-label={`${t[labelKey]} HEX`}
                        className="w-24 bg-transparent text-[12px] font-mono text-[var(--v-text-muted)] focus:text-[var(--v-text)] outline-none uppercase"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Live Miniature Player Preview */}
        <div className="xl:sticky xl:top-6">
          <p className="text-[13px] font-semibold text-[var(--v-text-muted)] mb-2.5">
            {t.themePreviewLabel}
          </p>
          <div
            className="overflow-hidden border"
            style={{
              ...previewBgStyle(),
              borderColor: colors.border,
              borderRadius: `${style.radius}px`,
              fontFamily: FONT_STACKS[style.font],
              boxShadow:
                glowRatio > 0
                  ? `0 12px 32px rgba(0,0,0,0.32), 0 0 ${Math.round(glowRatio * 28)}px ${hexToRgba(colors.accent, glowRatio * 0.22)}`
                  : '0 10px 24px rgba(0,0,0,0.25)',
            }}
          >
            {/* Mini workspace body */}
            <div className="grid grid-cols-[54px_minmax(0,1fr)] min-h-[212px]">
              {/* Mini sidebar */}
              <div
                className="p-2.5 flex flex-col items-center gap-3 border-r"
                style={{
                  backgroundColor:
                    style.surface === 'glass'
                      ? hexToRgba(colors.surface, previewLight ? 0.72 : 0.65)
                      : colors.surface,
                  borderColor: colors.border,
                  backdropFilter: style.surface === 'glass' ? 'blur(10px)' : undefined,
                }}
              >
                <div
                  className="w-7 h-7 flex items-center justify-center font-bold text-[12px]"
                  style={{
                    backgroundColor: colors.accent,
                    color: accentInk,
                    borderRadius: `${Math.max(2, Math.round(style.radius * 0.5))}px`,
                  }}
                >
                  В
                </div>
                <Home className="w-4 h-4" style={{ color: colors.accent }} />
                <Search className="w-4 h-4 opacity-55" style={{ color: colors.textMuted }} />
                <Heart className="w-4 h-4 opacity-55" style={{ color: colors.textMuted }} />
              </div>

              {/* Mini content */}
              <div className="p-3.5 flex flex-col gap-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-bold truncate" style={{ color: colors.text }}>
                    {t.myWave}
                  </span>
                  <span className="text-[10.5px] font-mono" style={{ color: colors.success }}>
                    FLAC 24-bit
                  </span>
                </div>

                {/* Active card */}
                <div className="p-2.5 flex items-center gap-2.5" style={previewCardStyle()}>
                  <div
                    className="w-10 h-10 shrink-0 flex items-center justify-center"
                    style={{
                      background: `linear-gradient(135deg, ${colors.accent}, ${colors.success})`,
                      borderRadius: COVER_SHAPE_RADIUS[style.coverShape],
                    }}
                  >
                    <Disc3
                      className={`w-5 h-5 ${previewPlaying ? 'animate-spin' : ''}`}
                      style={{ color: accentInk, animationDuration: '5s' }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-[12.5px] font-semibold truncate"
                      style={{ color: colors.text }}
                    >
                      Ночной проспект
                    </p>
                    <p className="text-[11px] truncate" style={{ color: colors.textMuted }}>
                      Северный Свет
                    </p>
                  </div>
                  {previewPlaying && (
                    <div className="flex items-end gap-[2px] h-4 shrink-0" aria-hidden="true">
                      <span
                        className="w-[3px] h-full rounded-full lyric-eq-bar"
                        style={{ backgroundColor: colors.accent, animationDelay: '0ms' }}
                      />
                      <span
                        className="w-[3px] h-full rounded-full lyric-eq-bar"
                        style={{ backgroundColor: colors.accent, animationDelay: '220ms' }}
                      />
                      <span
                        className="w-[3px] h-full rounded-full lyric-eq-bar"
                        style={{ backgroundColor: colors.accent, animationDelay: '440ms' }}
                      />
                    </div>
                  )}
                </div>

                {/* Mini track list rows reflecting density */}
                <div className="flex flex-col">
                  {[
                    { title: 'Тихий горизонт', artist: 'Kino Lab', dur: '03:42' },
                    { title: 'Дождь на стекле', artist: 'Aura', dur: '04:15' },
                  ].map((item, idx) => (
                    <div
                      key={item.title}
                      className={`flex items-center justify-between gap-2 px-2 ${previewRowPad}`}
                      style={{
                        borderTop: idx > 0 ? `1px solid ${hexToRgba(colors.border, 0.7)}` : 'none',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-5 h-5 shrink-0 block"
                          style={{
                            backgroundColor: hexToRgba(colors.accent, idx === 0 ? 0.3 : 0.16),
                            borderRadius: COVER_SHAPE_RADIUS[style.coverShape],
                          }}
                        />
                        <div className="min-w-0">
                          <p
                            className="text-[11.5px] font-medium truncate leading-tight"
                            style={{ color: colors.text }}
                          >
                            {item.title}
                          </p>
                          <p
                            className="text-[10px] truncate leading-tight"
                            style={{ color: colors.textMuted }}
                          >
                            {item.artist}
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-[10px] font-mono tabular-nums shrink-0"
                        style={{ color: colors.textMuted }}
                      >
                        {item.dur}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Mini player bar */}
            <div
              className="px-3.5 py-2.5 border-t flex flex-col gap-2"
              style={{
                backgroundColor:
                  style.surface === 'glass'
                    ? hexToRgba(colors.surface, previewLight ? 0.78 : 0.72)
                    : colors.surface,
                borderColor: colors.border,
                backdropFilter: style.surface === 'glass' ? 'blur(12px)' : undefined,
              }}
            >
              <div
                className="h-1.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: hexToRgba(colors.text, 0.14) }}
              >
                <div
                  className="h-full w-3/5 rounded-full"
                  style={{ backgroundColor: colors.accent }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] font-mono tabular-nums"
                  style={{ color: colors.textMuted }}
                >
                  01:48 / 03:45
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewPlaying((p) => !p)}
                  aria-label={t.play}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-95"
                  style={{
                    backgroundColor: colors.accent,
                    color: accentInk,
                    boxShadow:
                      glowRatio > 0.2
                        ? `0 0 ${Math.round(glowRatio * 18)}px ${hexToRgba(colors.accent, 0.45)}`
                        : undefined,
                  }}
                >
                  {previewPlaying ? (
                    <Pause className="w-3.5 h-3.5" fill="currentColor" />
                  ) : (
                    <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
