import { useEffect, useRef, useState } from 'react';
import { AudioLines, Power, RotateCcw, Save, ShieldCheck, X } from 'lucide-react';
import { BUILTIN_EQ_PRESETS, EQ_LABELS } from '../data/eqPresets';
import { hexToRgba, type ThemeColors } from '../data/themes';
import type { TranslationDict } from '../i18n/translations';
import type { EqPreset, EqSettings } from '../types/audio';
import type { VolnaAudioEngine } from '../utils/audioEngine';

interface EqualizerViewProps {
  t: TranslationDict;
  themeColors: ThemeColors;
  settings: EqSettings;
  customPresets: EqPreset[];
  isPlaying: boolean;
  engine: VolnaAudioEngine;
  onChange: (next: EqSettings) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
}

export function EqualizerView({
  t,
  themeColors,
  settings,
  customPresets,
  isPlaying,
  engine,
  onChange,
  onSavePreset,
  onDeletePreset,
}: EqualizerViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [presetName, setPresetName] = useState('');

  const allPresets = [...BUILTIN_EQ_PRESETS, ...customPresets];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    let hidden = typeof document !== 'undefined' && document.hidden;
    const fftData = new Uint8Array(new ArrayBuffer(1024));

    const draw = (now = 0) => {
      if (isPlaying && hidden) return;
      if (isPlaying && now > 0 && now - lastDraw < 32) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      ctx.lineWidth = 1;
      for (const db of [-12, -6, 0, 6, 12]) {
        const y = height / 2 - (db / 14) * (height / 2);
        ctx.strokeStyle =
          db === 0 ? hexToRgba(themeColors.text, 0.2) : hexToRgba(themeColors.text, 0.07);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const hasData = isPlaying && engine.getFrequencyData(fftData);
      const barCount = 56;
      const barGap = 4;
      const barWidth = Math.max(2, (width - barGap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        let magnitude = 0;
        if (hasData) {
          const logStart = Math.floor(Math.pow(fftData.length - 1, i / barCount));
          const logEnd = Math.max(logStart + 1, Math.floor(Math.pow(fftData.length - 1, (i + 1) / barCount)));
          let sum = 0;
          for (let j = logStart; j < logEnd && j < fftData.length; j++) {
            sum += fftData[j];
          }
          magnitude = sum / (logEnd - logStart) / 255;
        }
        const barH = Math.max(2, magnitude * (height * 0.88));
        const x = i * (barWidth + barGap);
        ctx.fillStyle = settings.enabled
          ? hexToRgba(themeColors.accent, 0.14 + magnitude * 0.44)
          : hexToRgba(themeColors.textMuted, 0.12 + magnitude * 0.22);
        ctx.fillRect(x, height - barH, barWidth, barH);
      }

      const padX = 24;
      const usableW = width - padX * 2;
      const points = settings.gains.map((gain, i) => {
        const x = padX + (i / (settings.gains.length - 1)) * usableW;
        const effectiveGain = settings.enabled ? gain : 0;
        const y = height / 2 - (effectiveGain / 14) * (height / 2);
        return { x, y };
      });

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 0; i < points.length - 1; i++) {
        const midX = (points[i].x + points[i + 1].x) / 2;
        const midY = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last.x, last.y);

      ctx.strokeStyle = settings.enabled
        ? themeColors.accent
        : hexToRgba(themeColors.textMuted, 0.45);
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.lineTo(last.x, height / 2);
      ctx.lineTo(points[0].x, height / 2);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(
        0,
        settings.enabled ? hexToRgba(themeColors.accent, 0.22) : hexToRgba(themeColors.text, 0.05),
      );
      grad.addColorStop(0.5, hexToRgba(themeColors.accent, 0.02));
      grad.addColorStop(
        1,
        settings.enabled ? hexToRgba(themeColors.accent, 0.16) : hexToRgba(themeColors.text, 0.05),
      );
      ctx.fillStyle = grad;
      ctx.fill();

      for (const pt of points) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = themeColors.bg;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = settings.enabled
          ? themeColors.accent
          : hexToRgba(themeColors.textMuted, 0.55);
        ctx.stroke();
      }

      if (isPlaying && !hidden) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const onVisibility = () => {
      hidden = document.hidden;
      cancelAnimationFrame(rafId);
      if (!hidden) draw(0);
    };
    document.addEventListener('visibilitychange', onVisibility);
    draw(0);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [engine, isPlaying, settings, themeColors]);

  const handleBandChange = (index: number, value: number) => {
    const nextGains = [...settings.gains];
    nextGains[index] = value;
    onChange({ ...settings, gains: nextGains, activePresetId: 'custom' });
  };

  const handleApplyPreset = (preset: EqPreset) => {
    onChange({
      ...settings,
      enabled: true,
      gains: [...preset.gains],
      preamp: preset.preamp,
      activePresetId: preset.id,
    });
  };

  const handleReset = () => {
    onChange({
      ...settings,
      gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      preamp: 0,
      activePresetId: 'flat',
    });
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
    setSaving(false);
  };

  return (
    <div className="max-w-[1120px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--v-border)]">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--v-text)]">{t.eqTitle}</h1>
          <p className="mt-1 text-[14px] text-[var(--v-text-muted)]">{t.eqSubtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onChange({ ...settings, enabled: !settings.enabled })}
            className={`h-10 px-4 rounded-lg flex items-center gap-2 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              settings.enabled
                ? 'bg-[var(--v-accent)] text-[var(--v-accent-ink)] hover:bg-[var(--v-accent-hover)]'
                : 'bg-[var(--v-surface-alt)] text-[var(--v-text)] border border-[var(--v-border)] v-hover-active'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{settings.enabled ? t.eqEnabled : t.eqDisabled}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...settings, limiter: !settings.limiter })}
            className={`h-10 px-4 rounded-lg flex items-center gap-2 text-[13.5px] font-medium border transition-colors whitespace-nowrap ${
              settings.limiter
                ? 'bg-[var(--v-active)] border-[var(--v-border)] text-[var(--v-text)]'
                : 'bg-transparent border-[var(--v-border)] text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{settings.limiter ? t.eqLimiterOn : t.eqLimiterOff}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...settings, normalize: !settings.normalize })}
            title="Выравнивает воспринимаемую громкость радиопотоков и локальных FLAC"
            className={`h-10 px-4 rounded-lg flex items-center gap-2 text-[13.5px] font-medium border transition-colors whitespace-nowrap ${
              settings.normalize
                ? 'bg-[var(--v-active)] border-[var(--v-accent)]/50 text-[var(--v-text)]'
                : 'bg-transparent border-[var(--v-border)] text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
            }`}
          >
            <AudioLines className="w-4 h-4" />
            <span>{settings.normalize ? 'Выравнивание вкл' : 'Выравнивание выкл'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="h-10 px-3.5 rounded-lg flex items-center gap-2 text-[13.5px] font-medium text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.eqReset}</span>
          </button>
        </div>
      </div>

      {/* Presets bar */}
      <div className="py-5">
        <div className="flex items-center justify-between gap-4 mb-3">
          <span className="text-[13px] font-semibold text-[var(--v-text-muted)]">{t.eqPresets}</span>
          {!saving ? (
            <button
              type="button"
              onClick={() => setSaving(true)}
              className="text-[13px] font-medium text-[var(--v-accent)] hover:underline flex items-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t.eqSaveCurrent}</span>
            </button>
          ) : (
            <form onSubmit={handleSaveSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder={t.eqPresetPlaceholder}
                maxLength={28}
                autoFocus
                className="h-8 px-3 rounded-md bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)] placeholder:text-[var(--v-text-muted)] w-48"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded-md bg-[var(--v-accent)] text-[var(--v-accent-ink)] text-[12.5px] font-semibold hover:bg-[var(--v-accent-hover)]"
              >
                {t.save}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSaving(false);
                  setPresetName('');
                }}
                aria-label={t.cancel}
                className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {allPresets.map((preset) => {
            const active = settings.activePresetId === preset.id;
            const label = preset.isCustom
              ? preset.name
              : t.eqPresetNames[preset.id] ?? preset.name;
            return (
              <div key={preset.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`h-9 px-3.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    preset.isCustom ? 'rounded-l-lg' : 'rounded-lg'
                  } ${
                    active
                      ? 'bg-[var(--v-text)] text-[var(--v-bg)]'
                      : 'bg-[var(--v-surface-alt)] text-[var(--v-text-muted)] v-hover-active hover:text-[var(--v-text)]'
                  }`}
                >
                  {label}
                </button>
                {preset.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    aria-label={`${t.delete} ${preset.name}`}
                    className={`h-9 px-2 rounded-r-lg border-l border-[var(--v-border)] transition-colors ${
                      active
                        ? 'bg-[var(--v-text)] text-[var(--v-bg)] hover:bg-[var(--v-text)]'
                        : 'bg-[var(--v-surface-alt)] text-[var(--v-text-muted)] hover:text-[#F87171] v-hover-active'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Analyzer Canvas + Sliders */}
      <div className="rounded-xl bg-[var(--v-surface)] border border-[var(--v-border)] p-5 lg:p-6">
        <div className="relative h-[156px] w-full rounded-lg bg-[var(--v-bg)] overflow-hidden border border-[var(--v-border)]">
          <canvas ref={canvasRef} className="w-full h-full block" />
          <div className="pointer-events-none absolute left-3 top-2 bottom-2 flex flex-col justify-between text-[10.5px] font-mono tabular-nums text-[var(--v-text-muted)]">
            <span>+12 dB</span>
            <span>0 dB</span>
            <span>−12 dB</span>
          </div>
          {!isPlaying && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-end p-3">
              <span className="text-[12px] text-[var(--v-text-muted)]">{t.eqSpectrumHint}</span>
            </div>
          )}
        </div>

        <div className="mt-7 flex items-stretch gap-4 overflow-x-auto pb-2">
          <div className="pr-5 border-r border-[var(--v-border)] flex flex-col items-center gap-3 shrink-0">
            <span className="text-[11.5px] font-mono tabular-nums text-[var(--v-accent)] w-14 text-center">
              {settings.preamp > 0 ? `+${settings.preamp.toFixed(1)}` : settings.preamp.toFixed(1)}
            </span>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={settings.preamp}
              disabled={!settings.enabled}
              onChange={(e) => onChange({ ...settings, preamp: parseFloat(e.target.value) })}
              aria-label={t.eqPreamp}
              className="eq-slider disabled:opacity-40"
            />
            <span className="text-[12px] font-medium text-[var(--v-text-muted)] whitespace-nowrap">
              {t.eqPreamp}
            </span>
          </div>

          <div className="flex-1 grid grid-cols-10 gap-2 min-w-[600px]">
            {EQ_LABELS.map((label, idx) => {
              const val = settings.gains[idx] ?? 0;
              return (
                <div key={label} className="flex flex-col items-center gap-3">
                  <span
                    className={`text-[11.5px] font-mono tabular-nums w-12 text-center ${
                      !settings.enabled
                        ? 'text-[var(--v-text-muted)]'
                        : val !== 0
                          ? 'text-[var(--v-text)]'
                          : 'text-[var(--v-text-muted)]'
                    }`}
                  >
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={val}
                    disabled={!settings.enabled}
                    onChange={(e) => handleBandChange(idx, parseFloat(e.target.value))}
                    aria-label={`${label} ${t.eqHz}`}
                    className="eq-slider disabled:opacity-40"
                  />
                  <span className="text-[12px] font-mono tabular-nums text-[var(--v-text-muted)] whitespace-nowrap">
                    {label} {t.eqHz}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Crossfade & Gapless */}
      <div className="mt-5 rounded-xl bg-[var(--v-surface)] border border-[var(--v-border)] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-[var(--v-text)]">Кроссфейд и переход без пауз</p>
          <p className="mt-0.5 text-[12.5px] text-[var(--v-text-muted)]">
            {(settings.crossfadeSec ?? 0) > 0
              ? 'Плавное наложение треков за счёт двойного аудиотракта.'
              : 'При 0 сек следующий трек предзагружается заранее для перехода без паузы.'}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <input
            type="range"
            min={0}
            max={10}
            step={0.5}
            value={settings.crossfadeSec ?? 0}
            onChange={(e) =>
              onChange({ ...settings, crossfadeSec: parseFloat(e.target.value) || 0 })
            }
            aria-label="Длительность кроссфейда"
            className="w-40 accent-[var(--v-accent)] cursor-pointer"
          />
          <span className="w-16 text-right text-[13px] font-mono tabular-nums text-[var(--v-text)]">
            {(settings.crossfadeSec ?? 0) === 0
              ? '0 сек'
              : `${(settings.crossfadeSec ?? 0).toFixed(1)} сек`}
          </span>
        </div>
      </div>
    </div>
  );
}
