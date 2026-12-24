import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  CustomMusicSource,
  CustomSourceType,
  OnlineProvider,
  SourceHealthResult,
} from '../types/audio';
import { ONLINE_PROVIDER_LIST, checkMusicSourceHealth } from '../utils/onlineMusic';

interface SourcesManagerProps {
  t: TranslationDict;
  disabledProviders: OnlineProvider[];
  onToggleProvider: (id: OnlineProvider) => void;
  customSources: CustomMusicSource[];
  onAddCustomSource: (source: Omit<CustomMusicSource, 'id' | 'addedAt' | 'enabled'>) => void;
  onToggleCustomSource: (id: string) => void;
  onDeleteCustomSource: (id: string) => void;
  healthMap: Record<string, SourceHealthResult>;
  onUpdateHealth: (key: string, result: SourceHealthResult) => void;
  onNotify: (msg: string) => void;
}

function getPingColorClass(health: SourceHealthResult | undefined): string {
  if (!health) return 'text-[var(--v-text-muted)]';
  if (!health.reachable) return 'text-[#EF4444]';
  if (health.latencyMs === null) return 'text-[var(--v-text-muted)]';
  if (health.latencyMs < 300) return 'text-[var(--v-success)]';
  if (health.latencyMs < 800) return 'text-[#F59E0B]';
  return 'text-[#EF4444]';
}

function isValidHttpUrl(input: string): boolean {
  try {
    const parsed = new URL(input.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function SourcesManager({
  t,
  disabledProviders,
  onToggleProvider,
  customSources,
  onAddCustomSource,
  onToggleCustomSource,
  onDeleteCustomSource,
  healthMap,
  onUpdateHealth,
  onNotify,
}: SourcesManagerProps) {
  const [checkingKeys, setCheckingKeys] = useState<Set<string>>(new Set());
  const [checkingAll, setCheckingAll] = useState(false);

  // Add custom source form
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState<CustomSourceType>('stream');
  const [formError, setFormError] = useState<string | null>(null);
  const [testingNew, setTestingNew] = useState(false);
  const [newTestResult, setNewTestResult] = useState<SourceHealthResult | null>(null);

  const disabledSet = new Set(disabledProviders);

  const runSingleCheck = async (key: string, url: string, sampleStreamUrl?: string) => {
    setCheckingKeys((prev) => new Set(prev).add(key));
    try {
      const result = await checkMusicSourceHealth(url, sampleStreamUrl);
      onUpdateHealth(key, result);
      return result;
    } finally {
      setCheckingKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleCheckAll = async () => {
    if (checkingAll) return;
    setCheckingAll(true);
    try {
      const tasks: Promise<unknown>[] = ONLINE_PROVIDER_LIST.map((p) =>
        runSingleCheck(`builtin:${p.id}`, p.probeUrl, p.sampleStreamUrl),
      );
      for (const cs of customSources) {
        tasks.push(
          runSingleCheck(
            `custom:${cs.id}`,
            cs.url,
            cs.type === 'stream' ? cs.url : undefined,
          ),
        );
      }
      await Promise.allSettled(tasks);
      onNotify(t.sourcesCheckAllDone);
    } finally {
      setCheckingAll(false);
    }
  };

  const handleTestNewUrl = async () => {
    const trimmedUrl = newUrl.trim();
    if (!isValidHttpUrl(trimmedUrl)) {
      setFormError(t.sourcesInvalidUrl);
      setNewTestResult(null);
      return;
    }
    setFormError(null);
    setTestingNew(true);
    try {
      const res = await checkMusicSourceHealth(
        trimmedUrl,
        newType === 'stream' ? trimmedUrl : undefined,
      );
      setNewTestResult(res);
    } finally {
      setTestingNew(false);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedUrl = newUrl.trim();
    if (!trimmedName) {
      setFormError(t.sourcesNameRequired);
      return;
    }
    if (!isValidHttpUrl(trimmedUrl)) {
      setFormError(t.sourcesInvalidUrl);
      return;
    }
    setFormError(null);
    onAddCustomSource({ name: trimmedName, url: trimmedUrl, type: newType });
    setNewName('');
    setNewUrl('');
    setNewTestResult(null);
    onNotify(t.sourcesAddedToast);
  };

  const renderHealthMeta = (health: SourceHealthResult | undefined, isChecking: boolean) => {
    if (isChecking) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--v-text-muted)]">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--v-accent)]" />
          <span>{t.sourcesChecking}</span>
        </span>
      );
    }
    if (!health) {
      return (
        <span className="text-[12px] text-[var(--v-text-muted)]/75">{t.sourcesNotChecked}</span>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] font-mono tabular-nums">
        <span className={`inline-flex items-center gap-1 ${getPingColorClass(health)}`}>
          {health.reachable ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <XCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>
            {health.reachable && health.latencyMs !== null
              ? `${health.latencyMs} ms`
              : health.error || t.sourcesOffline}
          </span>
        </span>

        {health.reachable && (
          <span
            className={`inline-flex items-center gap-1 font-sans ${
              health.audioPlayable ? 'text-[var(--v-success)]' : 'text-[var(--v-text-muted)]'
            }`}
          >
            {health.audioPlayable ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{health.audioPlayable ? t.sourcesAudioOk : t.sourcesAudioUnknown}</span>
          </span>
        )}

        {health.corsOk !== null && health.reachable && (
          <span
            className={`text-[11px] font-mono ${
              health.corsOk ? 'text-[var(--v-text-muted)]' : 'text-[#F59E0B]'
            }`}
          >
            CORS: {health.corsOk ? 'OK' : 'NO'}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-[var(--v-text-muted)] max-w-[60ch]">
          {t.sourcesManagerDesc}
        </p>
        <button
          type="button"
          disabled={checkingAll}
          onClick={() => void handleCheckAll()}
          className="h-9 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] disabled:opacity-60 text-[var(--v-accent-ink)] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          {checkingAll ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Activity className="w-4 h-4" />
          )}
          <span>{checkingAll ? t.sourcesCheckingAll : t.sourcesCheckAllBtn}</span>
        </button>
      </div>

      {/* Add Custom Site Form */}
      <form
        onSubmit={handleAddSubmit}
        className="p-4 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-semibold text-[var(--v-text)] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[var(--v-accent)]" />
            <span>{t.sourcesAddTitle}</span>
          </h3>
          <span className="text-[11.5px] text-[var(--v-text-muted)]">{t.sourcesAddTypesHint}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[180px_minmax(0,1fr)_150px] gap-2.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t.sourcesNamePlaceholder}
            maxLength={40}
            className="h-10 px-3 rounded-lg bg-[var(--v-bg)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)] placeholder:text-[var(--v-text-muted)]"
          />
          <input
            type="url"
            value={newUrl}
            onChange={(e) => {
              setNewUrl(e.target.value);
              setFormError(null);
            }}
            placeholder={t.sourcesUrlPlaceholder}
            className="h-10 px-3 rounded-lg bg-[var(--v-bg)] border border-[var(--v-border)] text-[13px] font-mono text-[var(--v-text)] placeholder:text-[var(--v-text-muted)]"
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as CustomSourceType)}
            aria-label={t.sourcesTypeLabel}
            className="h-10 px-3 rounded-lg bg-[var(--v-bg)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)]"
          >
            <option value="stream">{t.sourcesTypeStream}</option>
            <option value="playlist">{t.sourcesTypePlaylist}</option>
            <option value="json">{t.sourcesTypeJson}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-h-[24px]">
            {formError ? (
              <span className="text-[12.5px] text-[#EF4444]">{formError}</span>
            ) : (
              renderHealthMeta(newTestResult ?? undefined, testingNew)
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={testingNew || !newUrl.trim()}
              onClick={() => void handleTestNewUrl()}
              className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] v-hover-surface disabled:opacity-50 text-[var(--v-text)] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {testingNew ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{t.sourcesTestUrlBtn}</span>
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[var(--v-text)] text-[var(--v-bg)] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.sourcesAddBtn}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Custom Sources List */}
      {customSources.length > 0 && (
        <div>
          <h3 className="text-[13px] font-semibold text-[var(--v-text-muted)] mb-2.5">
            {t.sourcesCustomListTitle} ({customSources.length})
          </h3>
          <div className="flex flex-col divide-y divide-[var(--v-border)] rounded-xl border border-[var(--v-border)] bg-[var(--v-surface-alt)]/40 overflow-hidden">
            {customSources.map((src) => {
              const key = `custom:${src.id}`;
              const health = healthMap[key];
              const isChecking = checkingKeys.has(key);
              const typeLabel =
                src.type === 'stream'
                  ? t.sourcesTypeStream
                  : src.type === 'playlist'
                    ? t.sourcesTypePlaylist
                    : t.sourcesTypeJson;

              return (
                <div
                  key={src.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={src.enabled}
                      onClick={() => onToggleCustomSource(src.id)}
                      className={`mt-0.5 relative w-10 h-5 rounded-full transition-colors shrink-0 ${
                        src.enabled ? 'bg-[var(--v-accent)]' : 'bg-[var(--v-track-bg)]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[var(--v-bg)] transition-transform ${
                          src.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span className="text-[14px] font-semibold text-[var(--v-text)] truncate">
                          {src.name}
                        </span>
                        <span className="text-[11.5px] text-[var(--v-text-muted)]">
                          {typeLabel}
                        </span>
                      </div>
                      <p className="text-[11.5px] font-mono text-[var(--v-text-muted)] truncate">
                        {src.url}
                      </p>
                      <div className="mt-1">{renderHealthMeta(health, isChecking)}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={isChecking}
                      onClick={() =>
                        void runSingleCheck(
                          key,
                          src.url,
                          src.type === 'stream' ? src.url : undefined,
                        )
                      }
                      className="h-8 px-3 rounded-lg border border-[var(--v-border)] v-hover-surface text-[var(--v-text)] text-[12px] font-medium inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                      <span>{t.sourcesCheckBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomSource(src.id)}
                      aria-label={`${t.delete} ${src.name}`}
                      className="h-8 w-8 rounded-lg border border-[var(--v-border)] v-hover-surface text-[var(--v-text-muted)] hover:text-[#EF4444] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Built-in 13 Sites List */}
      <div>
        <h3 className="text-[13px] font-semibold text-[var(--v-text-muted)] mb-2.5">
          {t.sourcesBuiltinListTitle} ({ONLINE_PROVIDER_LIST.length})
        </h3>
        <div className="flex flex-col divide-y divide-[var(--v-border)] rounded-xl border border-[var(--v-border)] bg-[var(--v-surface-alt)]/30 overflow-hidden">
          {ONLINE_PROVIDER_LIST.map((provider) => {
            const enabled = !disabledSet.has(provider.id);
            const key = `builtin:${provider.id}`;
            const health = healthMap[key];
            const isChecking = checkingKeys.has(key);
            const kindLabel =
              provider.kind === 'live'
                ? t.sourceKindLive
                : provider.kind === 'full'
                  ? t.sourceKindFull
                  : t.sourceKindPreview;

            return (
              <div
                key={provider.id}
                className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-opacity ${
                  enabled ? 'opacity-100' : 'opacity-55'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => onToggleProvider(provider.id)}
                    className={`mt-0.5 relative w-10 h-5 rounded-full transition-colors shrink-0 ${
                      enabled ? 'bg-[var(--v-accent)]' : 'bg-[var(--v-track-bg)]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[var(--v-bg)] transition-transform ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span className="text-[14px] font-semibold text-[var(--v-text)]">
                        {t.providerLabels[provider.id]}
                      </span>
                      <span className="text-[12px] font-mono text-[var(--v-text-muted)]">
                        {provider.domain}
                      </span>
                      <span className="text-[11.5px] text-[var(--v-text-muted)]">· {kindLabel}</span>
                    </div>
                    <div className="mt-1">{renderHealthMeta(health, isChecking)}</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isChecking}
                  onClick={() =>
                    void runSingleCheck(key, provider.probeUrl, provider.sampleStreamUrl)
                  }
                  className="h-8 px-3 rounded-lg border border-[var(--v-border)] v-hover-surface text-[var(--v-text)] text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0 self-end sm:self-center"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                  <span>{t.sourcesCheckBtn}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
