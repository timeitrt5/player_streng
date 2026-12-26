import { memo, useMemo, useState } from 'react';
import { FolderOpen, Trash2 } from 'lucide-react';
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
  playlists: Playlist[];
  onOpenDownloadsFolder: () => void;
  onClearCache: () => void;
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

export const CacheView = memo(function CacheView({
  t,
  allTracks,
  stats,
  currentTrackId,
  isPlaying,
  likedIds,
  cachedIds,
  cachingIds,
  playlists,
  onOpenDownloadsFolder,
  onClearCache,
  onPlayTrack,
  onToggleLike,
  onToggleCache,
  onDownloadToDisk,
  onAddToPlaylist,
  onDeleteLocalTrack,
  onEditTrack,
  onBatchEditTracks,
  onCreatePlaylistWithTrack,
}: CacheViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const cachedTracks = useMemo(
    () => allTracks.filter((tr) => cachedIds.has(tr.id)),
    [allTracks, cachedIds],
  );

  return (
    <div className="max-w-[1120px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[var(--v-border)]">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--v-text)]">{t.cacheTitle}</h1>
          <p className="mt-1 text-[14px] text-[var(--v-text-muted)]">{t.cacheSubtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenDownloadsFolder}
            className="h-10 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13.5px] font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4" />
            <span>Открыть папку</span>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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
              {allTracks.length > cachedTracks.length && (
                <span className="text-[14px] font-normal text-[var(--v-text-muted)]"> / {allTracks.length}</span>
              )}
            </p>
          </div>
        </div>
        {stats.folderPath && (
          <p className="mt-3 text-[12px] font-mono text-[var(--v-text-muted)] truncate" title={stats.folderPath}>
            {stats.folderPath}
          </p>
        )}
        <p className="mt-2 text-[12px] text-[var(--v-text-muted)]">{t.cacheHint}</p>
      </div>

      {/* Downloaded tracks list */}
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
          onEditTrack={onEditTrack}
          onBatchEditTracks={onBatchEditTracks}
          onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
          emptyTitle={t.cacheEmptyTitle}
          emptyDescription={t.cacheEmptyDesc}
        />
      </div>
    </div>
  );
});
