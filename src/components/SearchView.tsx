import { Globe, HardDrive, Loader2 } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  CustomMusicSource,
  OnlineProvider,
  OnlineSourceFilter,
  Playlist,
  SearchScope,
  Track,
} from '../types/audio';
import { ONLINE_PROVIDER_LIST, ONLINE_PROVIDER_MAP } from '../utils/onlineMusic';
import { TrackList } from './TrackList';

interface SearchViewProps {
  t: TranslationDict;
  query: string;
  scope: SearchScope;
  onScopeChange: (scope: SearchScope) => void;
  sourceFilter: OnlineSourceFilter;
  onSourceFilterChange: (filter: OnlineSourceFilter) => void;
  disabledProviders: OnlineProvider[];
  customSources: CustomMusicSource[];
  onlineTracks: Track[];
  onlineLoading: boolean;
  onlineError: boolean;
  onRetryOnline: () => void;
  libraryTracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  cachedIds: Set<string>;
  cachingIds: Set<string>;
  playlists: Playlist[];
  onPlayTrack: (track: Track, list: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onToggleCache: (track: Track) => void;
  onDownloadToDisk: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack: (trackId: string) => void;
  onEditTrack?: (track: Track) => void;
  onBatchEditTracks?: (tracks: Track[]) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
}

export function SearchView({
  t,
  query,
  scope,
  onScopeChange,
  sourceFilter,
  onSourceFilterChange,
  disabledProviders,
  customSources,
  onlineTracks,
  onlineLoading,
  onlineError,
  onRetryOnline,
  libraryTracks,
  currentTrackId,
  isPlaying,
  likedIds,
  cachedIds,
  cachingIds,
  playlists,
  onPlayTrack,
  onToggleLike,
  onToggleCache,
  onDownloadToDisk,
  onAddToPlaylist,
  onDeleteLocalTrack,
  onEditTrack,
  onBatchEditTracks,
  onCreatePlaylistWithTrack,
}: SearchViewProps) {
  const trimmed = query.trim();
  const activeList = scope === 'online' ? onlineTracks : libraryTracks;
  const disabledSet = new Set(disabledProviders);
  const enabledProviders = ONLINE_PROVIDER_LIST.filter((p) => !disabledSet.has(p.id));
  const enabledCustomSources = customSources.filter((s) => s.enabled);

  const filterChips: { id: OnlineSourceFilter; label: string }[] = [
    { id: 'all', label: t.sourceAll },
    ...enabledProviders.map((p) => ({
      id: p.id as OnlineSourceFilter,
      label: t.providerLabels[p.id],
    })),
    ...(enabledCustomSources.length > 0
      ? [{ id: 'custom' as OnlineSourceFilter, label: t.sourceCustom }]
      : []),
  ];

  const activeProviderDomains = [
    ...enabledProviders.map((p) => p.domain),
    ...enabledCustomSources.map((s) => {
      try {
        return new URL(s.url).hostname;
      } catch {
        return s.name;
      }
    }),
  ];

  return (
    <div className="max-w-[1180px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7 pb-10 sm:pb-12">
      {/* Header + Scope toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--v-border)]">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[var(--v-text)]">
            {trimmed
              ? `${t.searchResultsFor}: «${trimmed}»`
              : scope === 'online'
                ? t.searchInternetHeading
                : t.searchLibraryHeading}
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--v-text-muted)]">
            {scope === 'online' && !trimmed
              ? t.searchPromptHint
              : `${t.foundCount}: ${t.formatTracks(activeList.length)}`}
          </p>
        </div>

        {/* Scope switcher: Online / Library */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--v-surface)] border border-[var(--v-border)]"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'online'}
            onClick={() => onScopeChange('online')}
            className={`h-9 px-4 rounded-md text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              scope === 'online'
                ? 'bg-[var(--v-accent)] text-[var(--v-accent-ink)] font-semibold'
                : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
            }`}
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>{t.searchInternetTab}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'library'}
            onClick={() => onScopeChange('library')}
            className={`h-9 px-4 rounded-md text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              scope === 'library'
                ? 'bg-[var(--v-text)] text-[var(--v-bg)] font-semibold'
                : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
            }`}
          >
            <HardDrive className="w-4 h-4 shrink-0" />
            <span>{t.searchLibraryTab}</span>
          </button>
        </div>
      </div>

      {/* Online provider filter bar */}
      {scope === 'online' && (
        <div className="py-4 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              {filterChips.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSourceFilterChange(opt.id)}
                  className={`h-8 px-3 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                    sourceFilter === opt.id
                      ? 'bg-[var(--v-track-bg)] text-[var(--v-text)]'
                      : 'bg-[var(--v-surface)] text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {!trimmed && (
              <span className="text-[12.5px] text-[var(--v-text-muted)]">{t.popularInternetTracks}</span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-[12px] text-[var(--v-text-muted)] flex items-center gap-1.5 flex-wrap">
              <Globe className="w-3.5 h-3.5 text-[var(--v-accent)] shrink-0" />
              <span>{t.sourceFromLabel}:</span>
              {sourceFilter === 'all' ? (
                <span className="font-mono text-[11.5px]">
                  {activeProviderDomains.join(' · ')}
                </span>
              ) : sourceFilter === 'custom' ? (
                <span className="font-mono text-[11.5px]">
                  {enabledCustomSources.map((s) => s.name).join(' · ')}
                </span>
              ) : (
                <span className="font-mono text-[11.5px]">
                  {ONLINE_PROVIDER_MAP[sourceFilter].domain} ·{' '}
                  {ONLINE_PROVIDER_MAP[sourceFilter].kind === 'live'
                    ? t.sourceKindLive
                    : ONLINE_PROVIDER_MAP[sourceFilter].kind === 'full'
                      ? t.sourceKindFull
                      : t.sourceKindPreview}
                </span>
              )}
            </p>
            <p className="text-[11.5px] text-[var(--v-text-muted)]/80">{t.sourceAuthNote}</p>
          </div>
        </div>
      )}

      {/* Results area */}
      <div className="mt-2">
        {scope === 'online' && onlineLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-[var(--v-text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--v-accent)]" />
            <p className="text-[14px]">{t.searching}</p>
          </div>
        ) : scope === 'online' && onlineError ? (
          <div className="py-16 px-6 text-center rounded-xl border border-dashed border-[var(--v-border)] bg-[var(--v-surface)]">
            <p className="text-[16px] font-semibold text-[var(--v-text)]">{t.searchError}</p>
            <button
              type="button"
              onClick={onRetryOnline}
              className="mt-4 h-10 px-5 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13.5px] font-semibold"
            >
              {t.retry}
            </button>
          </div>
        ) : trimmed && activeList.length === 0 ? (
          <div className="py-16 px-6 text-center rounded-xl border border-dashed border-[var(--v-border)] bg-[var(--v-surface)]">
            <p className="text-[16px] font-semibold text-[var(--v-text)]">{t.nothingFound}</p>
            <p className="mt-1.5 text-[14px] text-[var(--v-text-muted)] max-w-md mx-auto">
              По запросу «{trimmed}»{' '}
              {scope === 'online'
                ? 'в выбранном источнике совпадений не найдено. Попробуйте изменить запрос или искать по всем источникам.'
                : 'в локальной библиотеке ничего не найдено. Попробуйте поискать в интернете.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {scope === 'online' && sourceFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => onSourceFilterChange('all')}
                  className="h-9 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13px] font-semibold"
                >
                  Все источники
                </button>
              )}
              <button
                type="button"
                onClick={() => onScopeChange(scope === 'online' ? 'library' : 'online')}
                className="h-9 px-4 rounded-lg bg-[var(--v-active)] hover:bg-[var(--v-track-bg)] text-[var(--v-text)] text-[13px] font-medium"
              >
                {scope === 'online' ? 'Искать в библиотеке' : 'Искать в интернете'}
              </button>
              {scope === 'online' && (
                <button
                  type="button"
                  onClick={onRetryOnline}
                  className="h-9 px-4 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13px] font-medium"
                >
                  {t.retry}
                </button>
              )}
            </div>
          </div>
        ) : (
          <TrackList
            t={t}
            tracks={activeList}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            likedIds={likedIds}
            cachedIds={cachedIds}
            cachingIds={cachingIds}
            playlists={playlists}
            onPlayTrack={onPlayTrack}
            onToggleLike={onToggleLike}
            onToggleCache={onToggleCache}
            onDownloadToDisk={onDownloadToDisk}
            onAddToPlaylist={onAddToPlaylist}
            onDeleteLocalTrack={onDeleteLocalTrack}
            onEditTrack={onEditTrack}
            onBatchEditTracks={onBatchEditTracks}
            onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
            emptyTitle={t.nothingFound}
            emptyDescription={t.nothingFoundDesc}
            showSourceColumn={scope === 'online'}
          />
        )}
      </div>
    </div>
  );
}
