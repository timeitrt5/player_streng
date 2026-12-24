import { useState } from 'react';
import { DownloadCloud, Loader2, Trash2 } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { CacheStats, Playlist, Track } from '../types/audio';
import { formatBytes } from '../utils/format';
import { TrackList } from './TrackList';

interface CacheViewProps {
  t: TranslationDict;
  allTracks: Track[];
  stats: CacheStats;
  currentTrackId: string | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  cachedIds: Set<string>;
  cachingIds: Set<string>;
  isCachingAll: boolean;
  playlists: Playlist[];
  onCacheAll: () => void;
  onClearCache: () => void;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onToggleCache: (track: Track) => void;
  onDownloadToDisk: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack: (trackId: string) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
}

export function CacheView({
  t,
  allTracks,
  stats,
  currentTrackId,
  isPlaying,
  likedIds,
  cachedIds,
  cachingIds,
  isCachingAll,
  playlists,
  onCacheAll,
  onClearCache,
  onPlayTrack,
  onToggleLike,
  onToggleCache,
  onDownloadToDisk,
  onAddToPlaylist,
  onDeleteLocalTrack,
  onCreatePlaylistWithTrack,
}: CacheViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const cachedTracks = allTracks.filter((tr) => cachedIds.has(tr.id));
  const uncachedCount = allTracks.filter((tr) => !cachedIds.has(tr.id) && tr.source === 'demo').length;
  const usagePct =
    stats.quotaBytes > 0
      ? Math.min(100, Math.max(stats.totalBytes > 0 ? 1 : 0, (stats.totalBytes / stats.quotaBytes) * 100))
      : 0;

  return (
    <div className="max-w-[1120px] mx-auto px-6 lg:px-8 py-7">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[var(--v-border)]">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--v-text)]">{t.cacheTitle}</h1>
          <p className="mt-1 text-[14px] text-[var(--v-text-muted)]">{t.cacheSubtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onCacheAll}
            disabled={isCachingAll || uncachedCount === 0}
            className="h-10 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] disabled:opacity-45 text-[var(--v-accent-ink)] text-[13.5px] font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            {isCachingAll ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <DownloadCloud className="w-4 h-4" />
            )}
            <span>
              {isCachingAll
                ? t.cachingProgress
                : uncachedCount > 0
                  ? `${t.cacheAllBtn} (${uncachedCount})`
                  : t.cacheAllDone}
            </span>
          </button>

          {stats.count > 0 &&
            (!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="h-10 px-4 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13.5px] font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.clearCache}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearCache();
                    setConfirmClear(false);
                  }}
                  className="h-10 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-white text-[13px] font-semibold whitespace-nowrap"
                >
                  {t.confirmClearCache}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-10 px-3 rounded-lg text-[13px] text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
                >
                  {t.cancel}
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* Storage metrics */}
      <div className="my-6 p-5 rounded-xl bg-[var(--v-surface)] border border-[var(--v-border)]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-4">
          <div>
            <p className="text-[12.5px] text-[var(--v-text-muted)]">{t.cacheUsed}</p>
            <p className="mt-1 text-[24px] font-bold font-mono tabular-nums text-[var(--v-text)]">
              {formatBytes(stats.totalBytes)}
            </p>
          </div>
          <div>
            <p className="text-[12.5px] text-[var(--v-text-muted)]">{t.cacheSavedTracks}</p>
            <p className="mt-1 text-[24px] font-bold font-mono tabular-nums text-[var(--v-text)]">
              {cachedTracks.length}
              <span className="text-[14px] font-normal text-[var(--v-text-muted)]"> / {allTracks.length}</span>
            </p>
          </div>
          <div>
            <p className="text-[12.5px] text-[var(--v-text-muted)]">{t.cacheQuota}</p>
            <p className="mt-1 text-[24px] font-bold font-mono tabular-nums text-[var(--v-text-muted)]">
              {formatBytes(stats.quotaBytes)}
            </p>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--v-active)] overflow-hidden">
          <div
            className="h-full bg-[var(--v-accent)] rounded-full transition-all duration-300"
            style={{ width: `${usagePct}%` }}
          />
        </div>
        <p className="mt-2.5 text-[12px] text-[var(--v-text-muted)]">{t.cacheHint}</p>
      </div>

      {/* Cached tracks list */}
      <div className="mt-6">
        <h2 className="text-[16px] font-semibold text-[var(--v-text)] mb-3">
          {t.availableOffline} ·{' '}
          <span className="text-[var(--v-text-muted)] font-normal">{t.formatTracks(cachedTracks.length)}</span>
        </h2>
        <TrackList
          t={t}
          tracks={cachedTracks}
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
          onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
          emptyTitle={t.cacheEmptyTitle}
          emptyDescription={t.cacheEmptyDesc}
          emptyActionLabel={uncachedCount > 0 ? t.cacheAllBtn : undefined}
          onEmptyAction={uncachedCount > 0 ? onCacheAll : undefined}
        />
      </div>
    </div>
  );
}
