import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  FileDown,
  Globe,
  Heart,
  ListPlus,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Trash2,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { Playlist, Track } from '../types/audio';
import { formatShortQuality, formatTime } from '../utils/format';
import { ONLINE_PROVIDER_MAP } from '../utils/onlineMusic';
import { CoverArt } from './CoverArt';

interface TrackListProps {
  t: TranslationDict;
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  cachedIds: Set<string>;
  cachingIds: Set<string>;
  playlists: Playlist[];
  playlistContextId?: string;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onToggleCache: (track: Track) => void;
  onDownloadToDisk?: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onRemoveFromPlaylist?: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack?: (trackId: string) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  showSourceColumn?: boolean;
}

export function TrackList({
  t,
  tracks,
  currentTrackId,
  isPlaying,
  likedIds,
  cachedIds,
  cachingIds,
  playlists,
  playlistContextId,
  onPlayTrack,
  onToggleLike,
  onToggleCache,
  onDownloadToDisk,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onDeleteLocalTrack,
  onCreatePlaylistWithTrack,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  onEmptyAction,
  showSourceColumn = false,
}: TrackListProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuId]);

  if (tracks.length === 0) {
    return (
      <div className="py-16 px-6 text-center border border-dashed border-[var(--v-border)] rounded-xl bg-[var(--v-surface)]">
        <p className="text-[16px] font-semibold text-[var(--v-text)]">
          {emptyTitle ?? t.noTracksTitle}
        </p>
        <p className="mt-1.5 text-[14px] text-[var(--v-text-muted)] max-w-md mx-auto">
          {emptyDescription ?? t.noTracksDesc}
        </p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13.5px] font-semibold transition-colors whitespace-nowrap"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Table header */}
      <div className="grid grid-cols-[36px_minmax(0,2fr)_minmax(0,1.1fr)_190px_44px_96px] gap-3 px-3 pb-2 border-b border-[var(--v-border)] text-[12px] font-medium text-[var(--v-text-muted)] select-none">
        <span className="text-center">#</span>
        <span>{t.colTitle}</span>
        <span className="hidden md:block">{t.colAlbum}</span>
        <span className="hidden sm:block text-right">
          {showSourceColumn ? t.colSource : t.colFormat}
        </span>
        <span className="text-center">{t.colCache}</span>
        <span className="flex items-center justify-end pr-2">
          <Clock className="w-3.5 h-3.5" />
        </span>
      </div>

      {/* Rows */}
      <div className="mt-1 flex flex-col">
        {tracks.map((track, idx) => {
          const isCurrent = track.id === currentTrackId;
          const isRowPlaying = isCurrent && isPlaying;
          const isLiked = likedIds.has(track.id);
          const isCached = cachedIds.has(track.id);
          const isCaching = cachingIds.has(track.id);
          const menuOpen = openMenuId === track.id;
          const isOnline = track.source === 'online';
          const providerDomain =
            track.sourceDomain ||
            (track.onlineProvider ? ONLINE_PROVIDER_MAP[track.onlineProvider]?.domain : undefined);
          const sourceTooltip = providerDomain
            ? `${t.sourceFromLabel}: ${track.sourceUrl || `https://${providerDomain}`}`
            : undefined;

          return (
            <div
              key={`${track.id}-${idx}`}
              onDoubleClick={() => onPlayTrack(track, tracks)}
              className={`group relative grid grid-cols-[36px_minmax(0,2fr)_minmax(0,1.1fr)_190px_44px_96px] gap-3 items-center h-[56px] px-3 rounded-lg transition-colors ${
                isCurrent ? 'bg-[var(--v-hover)]' : 'v-hover-surface'
              }`}
            >
              {/* Index / Play */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, tracks)}
                  aria-label={isRowPlaying ? `${t.pause}: ${track.title}` : `${t.play}: ${track.title}`}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
                >
                  {isRowPlaying ? (
                    <Pause className="w-4 h-4 text-[var(--v-accent)]" fill="currentColor" />
                  ) : (
                    <>
                      <span
                        className={`text-[13px] font-mono tabular-nums group-hover:hidden ${
                          isCurrent ? 'text-[var(--v-accent)] font-medium' : 'text-[var(--v-text-muted)]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <Play
                        className={`w-4 h-4 hidden group-hover:block ml-0.5 ${
                          isCurrent ? 'text-[var(--v-accent)]' : 'text-[var(--v-text)]'
                        }`}
                        fill="currentColor"
                      />
                    </>
                  )}
                </button>
              </div>

              {/* Cover + Title + Artist */}
              <div className="flex items-center gap-3 min-w-0">
                <CoverArt
                  src={track.coverUrl}
                  alt={track.title}
                  accentColor={track.accentColor}
                  className="w-10 h-10 rounded"
                  iconClassName="w-4 h-4"
                />
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, tracks)}
                    className={`block max-w-full text-left text-[14px] font-medium truncate ${
                      isCurrent ? 'text-[var(--v-accent)]' : 'text-[var(--v-text)]'
                    }`}
                  >
                    {track.title}
                  </button>
                  <p className="text-[12.5px] text-[var(--v-text-muted)] truncate">
                    {track.artist}
                    {providerDomain && (
                      <span className="sm:hidden"> · {providerDomain}</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Album */}
              <div className="hidden md:block text-[13px] text-[var(--v-text-muted)] truncate">
                {track.album || t.unknownAlbum}
              </div>

              {/* Source website / Format — clean unboxed tabular metadata */}
              <div
                className="hidden sm:flex flex-col items-end justify-center min-w-0 leading-tight"
                title={sourceTooltip}
              >
                {providerDomain && (isOnline || showSourceColumn) ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--v-text)] truncate max-w-full">
                      <Globe className="w-3 h-3 text-[var(--v-accent)] shrink-0" />
                      <span className="truncate">{providerDomain}</span>
                    </span>
                    <span className="mt-0.5 text-[11px] font-mono tabular-nums text-[var(--v-text-muted)] truncate">
                      {track.isLive
                        ? `${track.format} · ${t.liveBadge}`
                        : track.isPreview
                          ? `${track.format} · 30s`
                          : track.format}
                    </span>
                  </>
                ) : (
                  <span className="text-[11.5px] font-mono tabular-nums text-[var(--v-text-muted)] truncate">
                    {formatShortQuality(track)}
                  </span>
                )}
              </div>

              {/* Cache / Download button */}
              <div className="flex items-center justify-center">
                {!track.isLive && (
                  <button
                    type="button"
                    onClick={() => onToggleCache(track)}
                    disabled={isCaching}
                    title={
                      isCached
                        ? t.savedOffline
                        : isOnline
                          ? t.downloadToLibrary
                          : t.saveToCache
                    }
                    aria-label={isCached ? t.savedOffline : isOnline ? t.downloadToLibrary : t.saveToCache}
                    className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                      isCached
                        ? 'text-[var(--v-success)]'
                        : isOnline
                          ? 'text-[var(--v-text-muted)] hover:text-[var(--v-accent)] hover:bg-[var(--v-hover)]'
                          : 'text-[var(--v-text-muted)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
                    }`}
                  >
                    {isCaching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin opacity-100" />
                    ) : isCached ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {/* Like + Duration + Menu */}
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => onToggleLike(track.id)}
                  aria-label={isLiked ? t.trackUnlike : t.trackLike}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                    isLiked
                      ? 'text-[var(--v-accent)]'
                      : 'text-[var(--v-text-muted)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--v-text)]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" fill={isLiked ? 'currentColor' : 'none'} />
                </button>
                <span className="w-10 text-right text-[12.5px] font-mono tabular-nums text-[var(--v-text-muted)]">
                  {track.isLive ? t.liveBadge : formatTime(track.duration)}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenMenuId(menuOpen ? null : track.id)}
                  aria-label={t.trackActions}
                  className={`w-7 h-7 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-active)] transition-opacity ${
                    menuOpen
                      ? 'opacity-100 bg-[var(--v-active)]'
                      : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              {/* Context dropdown */}
              {menuOpen && (
                <div
                  ref={menuRef}
                  className="absolute right-4 top-12 z-40 w-60 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] shadow-2xl py-1.5 text-[13px]"
                >
                  {onDownloadToDisk && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onDownloadToDisk(track);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors"
                      >
                        <FileDown className="w-3.5 h-3.5 text-[var(--v-accent)] shrink-0" />
                        <span>{t.saveFileToDisk}</span>
                      </button>
                      <div className="my-1 h-px bg-[var(--v-active)]" />
                    </>
                  )}

                  <div className="px-3 py-1.5 text-[11.5px] font-medium text-[var(--v-text-muted)]">
                    {t.addToPlaylist}
                  </div>
                  {playlists.map((pl) => {
                    const exists = pl.trackIds.includes(track.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          onAddToPlaylist(pl.id, track.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between text-left text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors"
                      >
                        <span className="truncate flex items-center gap-2">
                          <ListPlus className="w-3.5 h-3.5 text-[var(--v-text-muted)] shrink-0" />
                          <span className="truncate">{pl.name}</span>
                        </span>
                        {exists && <Check className="w-3.5 h-3.5 text-[var(--v-accent)] shrink-0" />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      onCreatePlaylistWithTrack(track.id);
                      setOpenMenuId(null);
                    }}
                    className="w-full px-3 py-2 text-left text-[var(--v-accent)] hover:bg-[var(--v-hover)] transition-colors"
                  >
                    {t.newPlaylistOption}
                  </button>

                  {playlistContextId && onRemoveFromPlaylist && (
                    <>
                      <div className="my-1 h-px bg-[var(--v-active)]" />
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveFromPlaylist(playlistContextId, track.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 flex items-center gap-2 text-left text-[#F87171] hover:bg-[var(--v-hover)] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.removeFromPlaylist}</span>
                      </button>
                    </>
                  )}

                  {!playlistContextId && track.source === 'local' && onDeleteLocalTrack && (
                    <>
                      <div className="my-1 h-px bg-[var(--v-active)]" />
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteLocalTrack(track.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3 py-2 flex items-center gap-2 text-left text-[#F87171] hover:bg-[var(--v-hover)] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.deleteFromLibrary}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
