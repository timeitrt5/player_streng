import { useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FolderArchive,
  Globe,
  MonitorDown,
  Palette,
  Radio,
  RefreshCw,
  Server,
} from 'lucide-react';
import {
  BUILTIN_STYLE_PRESETS,
  stylesEqual,
  type AppStyleConfig,
  type StylePreset,
} from '../data/themes';
import { LANGUAGE_OPTIONS, type TranslationDict } from '../i18n/translations';
import type {
  CustomMusicSource,
  LanguageCode,
  OnlineProvider,
  OnlineSourceFilter,
  SourceHealthResult,
  WaveSource,
} from '../types/audio';
import { ONLINE_PROVIDER_LIST } from '../utils/onlineMusic';
import type { UpdateInfo } from '../utils/updateChecker';
import type { BeforeInstallPromptEvent } from '../vite-env';
import { SourcesManager } from './SourcesManager';
import { ThemeEditor } from './ThemeEditor';

type SettingsSectionId = 'language' | 'theme' | 'sources' | 'online' | 'installer';

interface SettingsViewProps {
  t: TranslationDict;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  styleConfig: AppStyleConfig;
  customStyles: StylePreset[];
  onStyleChange: (next: AppStyleConfig) => void;
  onSaveStyle: (name: string) => void;
  onDeleteStyle: (id: string) => void;
  onResetStyle: () => void;
  disabledProviders: OnlineProvider[];
  onToggleProvider: (id: OnlineProvider) => void;
  customSources: CustomMusicSource[];
  onAddCustomSource: (source: Omit<CustomMusicSource, 'id' | 'addedAt' | 'enabled'>) => void;
  onToggleCustomSource: (id: string) => void;
  onDeleteCustomSource: (id: string) => void;
  sourceHealthMap: Record<string, SourceHealthResult>;
  onUpdateSourceHealth: (key: string, result: SourceHealthResult) => void;
  onNotify: (msg: string) => void;
  defaultOnlineSource: OnlineSourceFilter;
  onDefaultOnlineSourceChange: (src: OnlineSourceFilter) => void;
  defaultWaveSource: WaveSource;
  onDefaultWaveSourceChange: (src: WaveSource) => void;
  autoFetchLyrics: boolean;
  onAutoFetchLyricsChange: (val: boolean) => void;
  installPrompt: BeforeInstallPromptEvent | null;
  onTriggerPwaInstall: () => Promise<void>;
  isElectron: boolean;
  minimizeToTray?: boolean;
  onMinimizeToTrayChange?: (val: boolean) => void;
  updateInfo: UpdateInfo;
  onCheckUpdate: () => void;
  onDownloadUpdate: () => void;
}

const BAT_CONTENT = `@echo off
chcp 65001 >nul
title Volna Windows Installer Build
echo.
echo ==================================================
echo   Volna - Building Windows Installer (.exe)
echo ==================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [Error] Node.js not found. Install Node.js 20+ LTS from https://nodejs.org
  pause
  exit /b 1
)

echo [1/3] Installing dependencies...
call npm install
if %errorlevel% neq 0 exit /b %errorlevel%

echo [2/3] Installing Electron and electron-builder...
call npm install -D electron electron-builder
if %errorlevel% neq 0 exit /b %errorlevel%

echo [3/3] Building UI and NSIS installer (.exe)...
call npm run electron:build
if %errorlevel% neq 0 exit /b %errorlevel%

echo.
echo Done! Installer saved inside "release" folder.
if exist release explorer release
pause
`;

export function SettingsView({
  t,
  language,
  onLanguageChange,
  styleConfig,
  customStyles,
  onStyleChange,
  onSaveStyle,
  onDeleteStyle,
  onResetStyle,
  disabledProviders,
  onToggleProvider,
  customSources,
  onAddCustomSource,
  onToggleCustomSource,
  onDeleteCustomSource,
  sourceHealthMap,
  onUpdateSourceHealth,
  onNotify,
  defaultOnlineSource,
  onDefaultOnlineSourceChange,
  defaultWaveSource,
  onDefaultWaveSourceChange,
  autoFetchLyrics,
  onAutoFetchLyricsChange,
  installPrompt,
  onTriggerPwaInstall,
  isElectron,
  minimizeToTray = true,
  onMinimizeToTrayChange,
  updateInfo,
  onCheckUpdate,
  onDownloadUpdate,
}: SettingsViewProps) {
  const [openSection, setOpenSection] = useState<SettingsSectionId | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const toggleSection = (id: SettingsSectionId) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadBat = () => {
    const blob = new Blob([BAT_CONTENT], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'build-windows.bat';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const steps = [
    { num: '01', title: t.step1Title, desc: t.step1Desc, cmd: null },
    {
      num: '02',
      title: t.step2Title,
      desc: t.step2Desc,
      cmd: 'npm install && npm install -D electron electron-builder && npm run electron:build',
    },
    { num: '03', title: t.step3Title, desc: t.step3Desc, cmd: null },
  ];

  const sourceOptions: { id: OnlineSourceFilter; label: string }[] = [
    { id: 'all', label: t.sourceAll },
    ...ONLINE_PROVIDER_LIST.map((p) => ({
      id: p.id as OnlineSourceFilter,
      label: t.providerLabels[p.id],
    })),
    ...(customSources.length > 0
      ? [{ id: 'custom' as OnlineSourceFilter, label: t.sourceCustom }]
      : []),
  ];

  const currentLangLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.nativeName ?? language;

  const matchedPreset = [...BUILTIN_STYLE_PRESETS, ...customStyles].find((p) =>
    stylesEqual(p.style, styleConfig),
  );
  const currentThemeLabel = matchedPreset
    ? matchedPreset.isCustom
      ? matchedPreset.name
      : t.themePresetNames[matchedPreset.id] ?? matchedPreset.name
    : styleConfig.colors.accent.toUpperCase();

  const enabledBuiltInCount = ONLINE_PROVIDER_LIST.length - disabledProviders.length;
  const enabledCustomCount = customSources.filter((s) => s.enabled).length;
  const totalSourcesCount = ONLINE_PROVIDER_LIST.length + customSources.length;
  const sourcesSummary = `${enabledBuiltInCount + enabledCustomCount} / ${totalSourcesCount}`;

  const currentOnlineLabel =
    defaultWaveSource === 'internet' ? t.waveSourceInternet : t.waveSourceSaved;

  const chapters: {
    id: SettingsSectionId;
    icon: typeof Globe;
    title: string;
    subtitle: string;
    summary: string;
    showSwatch?: boolean;
  }[] = [
    {
      id: 'language',
      icon: Globe,
      title: t.languageSectionTitle,
      subtitle: t.languageSectionDesc,
      summary: currentLangLabel,
    },
    {
      id: 'theme',
      icon: Palette,
      title: t.themeSectionTitle,
      subtitle: t.themeSectionDesc,
      summary: currentThemeLabel,
      showSwatch: true,
    },
    {
      id: 'sources',
      icon: Server,
      title: t.sourcesSectionTitle,
      subtitle: t.sourcesSectionSubtitle,
      summary: sourcesSummary,
    },
    {
      id: 'online',
      icon: Radio,
      title: t.onlineSectionTitle,
      subtitle: t.onlineSectionDesc,
      summary: currentOnlineLabel,
    },
    {
      id: 'installer',
      icon: MonitorDown,
      title: t.installerSectionTitle,
      subtitle: t.installerSectionDesc,
      summary: 'NSIS .exe',
    },
  ];

  return (
    <div className="max-w-[1040px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7 pb-12 sm:pb-14">
      {/* Header */}
      <div className="pb-6 border-b border-[var(--v-border)]">
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--v-text)]">
          {t.settingsTitle}
        </h1>
        <p className="mt-1.5 text-[14.5px] text-[var(--v-text-muted)]">{t.settingsSubtitle}</p>
      </div>

      {/* App version & GitHub update checker */}
      <div className="mt-5 rounded-xl border border-[var(--v-border)] bg-[var(--v-surface)] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
          <span className="text-[13.5px] font-semibold font-mono tabular-nums text-[var(--v-text)]">
            Текущая версия: v{updateInfo.currentVersion}
          </span>
          <span className="inline-flex items-center gap-2 text-[13px] font-medium">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                updateInfo.status === 'up-to-date'
                  ? 'bg-[#22C55E]'
                  : updateInfo.status === 'outdated'
                    ? 'bg-[#F97316]'
                    : 'bg-[var(--v-text-muted)]/60'
              }`}
              aria-hidden="true"
            />
            <span
              className={
                updateInfo.status === 'up-to-date'
                  ? 'text-[#22C55E]'
                  : updateInfo.status === 'outdated'
                    ? 'text-[#F97316]'
                    : 'text-[var(--v-text-muted)]'
              }
            >
              {updateInfo.status === 'up-to-date'
                ? 'Актуальная версия'
                : updateInfo.status === 'outdated'
                  ? updateInfo.latestVersion
                    ? `Версия не актуальна (доступна v${updateInfo.latestVersion})`
                    : 'Версия не актуальна'
                  : updateInfo.status === 'checking'
                    ? 'Проверка обновлений…'
                    : updateInfo.error
                      ? `Ошибка проверки: ${updateInfo.error}`
                      : 'Статус не проверен'}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {updateInfo.status === 'outdated' && (
            <button
              type="button"
              onClick={onDownloadUpdate}
              className="h-9 px-3.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Скачать</span>
            </button>
          )}
          <button
            type="button"
            disabled={updateInfo.status === 'checking'}
            onClick={onCheckUpdate}
            className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] bg-[var(--v-surface-alt)] hover:bg-[var(--v-hover)] disabled:opacity-50 text-[var(--v-text)] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 shrink-0 ${
                updateInfo.status === 'checking' ? 'animate-spin' : ''
              }`}
            />
            <span>Проверить обновления</span>
          </button>
        </div>
      </div>

      {/* Collapsible sub-chapters */}
      <div className="mt-5 flex flex-col gap-3">
        {chapters.map((chapter) => {
          const Icon = chapter.icon;
          const isOpen = openSection === chapter.id;

          return (
            <section
              key={chapter.id}
              className={`rounded-xl border transition-colors overflow-hidden ${
                isOpen
                  ? 'border-[var(--v-accent)]/60 bg-[var(--v-surface)]'
                  : 'border-[var(--v-border)] bg-[var(--v-surface)]'
              }`}
            >
              {/* Chapter header button */}
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleSection(chapter.id)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left v-hover-surface transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? 'bg-[var(--v-accent)] text-[var(--v-accent-ink)]'
                        : 'bg-[var(--v-surface-alt)] text-[var(--v-accent)]'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-semibold text-[var(--v-text)] truncate">
                      {chapter.title}
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[var(--v-text-muted)] truncate">
                      {chapter.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-2 text-[12.5px] font-medium text-[var(--v-text-muted)] tabular-nums">
                    {chapter.showSwatch && (
                      <span
                        className="w-3 h-3 rounded-full border border-[var(--v-border)]"
                        style={{ backgroundColor: styleConfig.colors.accent }}
                        aria-hidden="true"
                      />
                    )}
                    <span>{chapter.summary}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--v-text-muted)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[var(--v-accent)]' : ''
                    }`}
                  />
                </div>
              </button>

              {/* Expanded chapter body */}
              {isOpen && (
                <div className="px-5 pb-6 pt-4 border-t border-[var(--v-border)]">
                  {chapter.id === 'language' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {LANGUAGE_OPTIONS.map((opt) => {
                        const active = language === opt.code;
                        return (
                          <button
                            key={opt.code}
                            type="button"
                            onClick={() => onLanguageChange(opt.code)}
                            className={`h-14 px-4 rounded-xl border text-left flex items-center justify-between transition-colors ${
                              active
                                ? 'bg-[var(--v-accent)]/15 border-[var(--v-accent)] text-[var(--v-text)]'
                                : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] v-hover-surface hover:text-[var(--v-text)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-[14.5px] font-semibold truncate">
                                {opt.nativeName}
                              </p>
                              <p className="text-[11.5px] font-mono text-[var(--v-text-muted)]">
                                {opt.short}
                              </p>
                            </div>
                            {active && (
                              <Check className="w-4 h-4 text-[var(--v-accent)] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {chapter.id === 'theme' && (
                    <ThemeEditor
                      t={t}
                      style={styleConfig}
                      customStyles={customStyles}
                      onChange={onStyleChange}
                      onSaveStyle={onSaveStyle}
                      onDeleteStyle={onDeleteStyle}
                      onResetStyle={onResetStyle}
                      onNotify={onNotify}
                    />
                  )}

                  {chapter.id === 'sources' && (
                    <SourcesManager
                      t={t}
                      disabledProviders={disabledProviders}
                      onToggleProvider={onToggleProvider}
                      customSources={customSources}
                      onAddCustomSource={onAddCustomSource}
                      onToggleCustomSource={onToggleCustomSource}
                      onDeleteCustomSource={onDeleteCustomSource}
                      healthMap={sourceHealthMap}
                      onUpdateHealth={onUpdateSourceHealth}
                      onNotify={onNotify}
                    />
                  )}

                  {chapter.id === 'online' && (
                    <div className="flex flex-col gap-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span className="text-[14px] font-medium text-[var(--v-text)]">
                          {t.defaultWaveSourceLabel}
                        </span>
                        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] self-start sm:self-auto">
                          <button
                            type="button"
                            onClick={() => onDefaultWaveSourceChange('internet')}
                            className={`h-8 px-3.5 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors ${
                              defaultWaveSource === 'internet'
                                ? 'bg-[var(--v-text)] text-[var(--v-bg)]'
                                : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
                            }`}
                          >
                            {t.waveSourceInternet}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDefaultWaveSourceChange('saved')}
                            className={`h-8 px-3.5 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors ${
                              defaultWaveSource === 'saved'
                                ? 'bg-[var(--v-text)] text-[var(--v-bg)]'
                                : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
                            }`}
                          >
                            {t.waveSourceSaved}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2.5">
                        <span className="text-[14px] font-medium text-[var(--v-text)]">
                          {t.defaultSourceLabel}
                        </span>
                        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] self-start flex-wrap">
                          {sourceOptions.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onDefaultOnlineSourceChange(opt.id)}
                              className={`h-8 px-3 rounded-md text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                                defaultOnlineSource === opt.id
                                  ? 'bg-[var(--v-text)] text-[var(--v-bg)]'
                                  : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[var(--v-text)]">
                            {t.autoLyricsLabel}
                          </p>
                          <p className="text-[12.5px] text-[var(--v-text-muted)]">
                            {t.autoLyricsDesc}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={autoFetchLyrics}
                          onClick={() => onAutoFetchLyricsChange(!autoFetchLyrics)}
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                            autoFetchLyrics ? 'bg-[var(--v-accent)]' : 'bg-[var(--v-track-bg)]'
                          }`}
                        >
                          <span
                            className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-[var(--v-bg)] transition-transform ${
                              autoFetchLyrics ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {isElectron && onMinimizeToTrayChange && (
                        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[var(--v-border)]">
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium text-[var(--v-text)]">
                              Сворачивать в трей при закрытии
                            </p>
                            <p className="text-[12.5px] text-[var(--v-text-muted)]">
                              Кнопка закрытия прячет окно в область уведомлений вместо выхода
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={minimizeToTray}
                            onClick={() => onMinimizeToTrayChange(!minimizeToTray)}
                            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                              minimizeToTray ? 'bg-[var(--v-accent)]' : 'bg-[var(--v-track-bg)]'
                            }`}
                          >
                            <span
                              className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-[var(--v-bg)] transition-transform ${
                                minimizeToTray ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {chapter.id === 'installer' && (
                    <div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2.5 text-[var(--v-text)] font-semibold text-[15px]">
                              <FolderArchive className="w-4 h-4 text-[var(--v-accent)]" />
                              <span>{t.installerCardTitle}</span>
                            </div>
                            <p className="mt-1.5 text-[13px] text-[var(--v-text-muted)] leading-relaxed">
                              {t.installerCardDesc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleDownloadBat}
                            className="h-10 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                          >
                            <Download className="w-4 h-4" />
                            <span>{t.downloadBatBtn}</span>
                          </button>
                        </div>

                        {!isElectron && (
                          <div className="p-4 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] flex flex-col justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2.5 text-[var(--v-text)] font-semibold text-[15px]">
                                <MonitorDown className="w-4 h-4 text-[var(--v-text)]" />
                                <span>{t.pwaCardTitle}</span>
                              </div>
                              <p className="mt-1.5 text-[13px] text-[var(--v-text-muted)] leading-relaxed">
                                {t.pwaCardDesc}
                              </p>
                            </div>
                            {installPrompt ? (
                              <button
                                type="button"
                                onClick={() => void onTriggerPwaInstall()}
                                className="h-10 px-4 rounded-lg bg-[var(--v-active)] hover:bg-[var(--v-track-bg)] text-[var(--v-text)] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                              >
                                <MonitorDown className="w-4 h-4" />
                                <span>{t.pwaInstallBtn}</span>
                              </button>
                            ) : (
                              <div className="h-10 px-3.5 rounded-lg border border-[var(--v-border)] text-[var(--v-text-muted)] text-[12.5px] inline-flex items-center justify-center gap-2">
                                <FileCode2 className="w-4 h-4 shrink-0" />
                                <span className="truncate">{t.pwaHint}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-6 flex flex-col divide-y divide-[var(--v-border)] border-t border-b border-[var(--v-border)]">
                        {steps.map((step) => (
                          <div
                            key={step.num}
                            className="py-4 flex flex-col sm:flex-row gap-3 sm:gap-5"
                          >
                            <span className="text-[13.5px] font-mono tabular-nums text-[var(--v-accent)] font-medium shrink-0 w-7 pt-0.5">
                              {step.num}.
                            </span>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-[15px] font-semibold text-[var(--v-text)]">
                                {step.title}
                              </h3>
                              <p className="mt-1 text-[13px] text-[var(--v-text-muted)] leading-relaxed">
                                {step.desc}
                              </p>
                              {step.cmd && (
                                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-lg bg-[var(--v-bg)] border border-[var(--v-border)] px-3.5 py-2">
                                  <code className="text-[12px] font-mono text-[var(--v-text)] overflow-x-auto whitespace-nowrap">
                                    {step.cmd}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() => void handleCopy(step.num, step.cmd!)}
                                    className="h-7 px-2.5 rounded-md bg-[var(--v-hover)] hover:bg-[var(--v-track-bg)] text-[var(--v-text)] text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors"
                                  >
                                    {copiedKey === step.num ? (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-[var(--v-success)]" />
                                        <span>{t.copied}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>{t.copy}</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-5 text-[13px]">
                        <div>
                          <p className="text-[var(--v-text-muted)]">{t.specArch}</p>
                          <p className="mt-0.5 font-medium text-[var(--v-text)]">
                            Windows x64 / arm64
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--v-text-muted)]">{t.specFormats}</p>
                          <p className="mt-0.5 font-medium text-[var(--v-text)]">
                            FLAC, WAV, MP3, OGG, M4A
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--v-text-muted)]">{t.specInstaller}</p>
                          <p className="mt-0.5 font-medium text-[var(--v-text)]">
                            {t.specInstallerValue}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--v-text-muted)]">{t.specBuildReq}</p>
                          <p className="mt-0.5 font-medium text-[var(--v-text)]">
                            Node.js 20+ LTS
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
