import { memo, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  Check,
  CheckSquare,
  Clock,
  Download,
  FileDown,
  Globe,
  Heart,
  Layers,
  ListPlus,
  Loader2,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Square,
  Star,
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
  onEditTrack?: (track: Track) => void;
  onBatchEditTracks?: (tracks: Track[]) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  showSourceColumn?: boolean;
}

interface TrackRowProps {
  t: TranslationDict;
  track: Track;
  index: number;
  allTracks: Track[];
  isCurrent: boolean;
  isRowPlaying: boolean;
  isLiked: boolean;
  isCached: boolean;
  isCaching: boolean;
  isSelected: boolean;
  menuOpen: boolean;
  canSelect: boolean;
  canEditThis: boolean;
  showSourceColumn: boolean;
  playlists: Playlist[];
  playlistContextId?: string;
  menuRef: RefObject<HTMLDivElement | null>;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onToggleSelect: (trackId: string) => void;
  onToggleMenu: (trackId: string | null) => void;
  onToggleLike: (trackId: string) => void;
  onToggleCache: (track: Track) => void;
  onDownloadToDisk?: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onRemoveFromPlaylist?: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack?: (trackId: string) => void;
  onEditTrack?: (track: Track) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
}

const TrackRow = memo(function TrackRow({
  t,
  track,
  index,
  allTracks,
  isCurrent,
  isRowPlaying,
  isLiked,
  isCached,
  isCaching,
  isSelected,
  menuOpen,
  canSelect,
  canEditThis,
  showSourceColumn,
  playlists,
  playlistContextId,
  menuRef,
  onPlayTrack,
  onToggleSelect,
  onToggleMenu,
  onToggleLike,
  onToggleCache,
  onDownloadToDisk,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onDeleteLocalTrack,
  onEditTrack,
  onCreatePlaylistWithTrack,
}: TrackRowProps) {
  const isOnline = track.source === 'online';
  const providerDomain =
    track.sourceDomain ||
    (track.onlineProvider ? ONLINE_PROVIDER_MAP[track.onlineProvider]?.domain : undefined);
  const sourceTooltip = providerDomain
    ? `${t.sourceFromLabel}: ${track.sourceUrl || `https://${providerDomain}`}`
    : undefined;
  const effectiveDur =
    track.trimEndSec && track.trimEndSec > (track.trimStartSec ?? 0)
      ? track.trimEndSec - (track.trimStartSec ?? 0)
      : Math.max(0, track.duration - (track.trimStartSec ?? 0));

  return (
    <div
      onDoubleClick={() => onPlayTrack(track, allTracks)}
      onContextMenu={(e) => {
        e.preventDefault();
        onToggleMenu(track.id);
      }}
      className={`volna-track-row group relative grid grid-cols-[28px_minmax(0,1fr)_32px_78px] sm:grid-cols-[32px_minmax(0,1.6fr)_minmax(110px,155px)_36px_112px] md:grid-cols-[36px_minmax(0,2fr)_minmax(0,1.1fr)_170px_44px_124px] gap-2 sm:gap-3 items-center h-[56px] px-2 sm:px-3 rounded-lg transition-colors ${
        isSelected
          ? 'bg-[var(--v-accent)]/10'
          : isCurrent
            ? 'bg-[var(--v-hover)]'
            : 'v-hover-surface'
      }`}
    >
      {/* Index / Play / Multi-select */}
      <div className="flex items-center justify-center">
        {canSelect && track.source !== 'online' && isSelected ? (
          <button
            type="button"
            onClick={() => onToggleSelect(track.id)}
            aria-label="Снять выбор"
            className="w-7 h-7 flex items-center justify-center rounded-md text-[var(--v-accent)]"
          >
            <CheckSquare className="w-4 h-4" />
          </button>
        ) : (
          <div className="relative flex items-center justify-center">
            {canSelect && track.source !== 'online' ? (
              <>
                <span
                  className={`text-[13px] font-mono tabular-nums group-hover:hidden ${
                    isCurrent ? 'text-[var(--v-accent)] font-medium' : 'text-[var(--v-text-muted)]'
                  }`}
                >
                  {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleSelect(track.id)}
                  aria-label={`Выбрать трек: ${track.title}`}
                  className="w-7 h-7 hidden group-hover:flex items-center justify-center rounded-md text-[var(--v-text-muted)] hover:text-[var(--v-accent)]"
                >
                  <Square className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onPlayTrack(track, allTracks)}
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
                      {index + 1}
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
            )}
          </div>
        )}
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
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => onPlayTrack(track, allTracks)}
              className={`block max-w-full text-left text-[14px] font-medium truncate ${
                isCurrent ? 'text-[var(--v-accent)]' : 'text-[var(--v-text)]'
              }`}
            >
              {track.title}
            </button>
            {track.hasCustomMetadata && (
              <span
                title="Метаданные отредактированы"
                className="w-1.5 h-1.5 rounded-full bg-[var(--v-accent)] shrink-0"
              />
            )}
            {track.rating && track.rating > 0 ? (
              <span className="hidden lg:inline-flex items-center gap-0.5 text-[11px] font-mono text-[var(--v-accent)] shrink-0">
                <Star className="w-2.5 h-2.5" fill="currentColor" />
                {track.rating}
              </span>
            ) : null}
          </div>
          <p className="text-[12.5px] text-[var(--v-text-muted)] truncate">
            {track.artist}
            {track.genre && <span className="hidden lg:inline"> · {track.genre}</span>}
            {providerDomain && <span className="sm:hidden"> · {providerDomain}</span>}
          </p>
        </div>
      </div>

      {/* Album */}
      <div className="hidden md:block text-[13px] text-[var(--v-text-muted)] truncate">
        {track.album || t.unknownAlbum}
      </div>

      {/* Source website / Format */}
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

      {/* Edit + Like + Duration + Menu */}
      <div className="flex items-center justify-end gap-0.5 sm:gap-1 min-w-0">
        {canEditThis && (
          <button
            type="button"
            onClick={() => onEditTrack?.(track)}
            title="Редактировать метаданные"
            aria-label={`Редактировать: ${track.title}`}
            className="hidden sm:flex w-7 h-7 rounded-md items-center justify-center text-[var(--v-text-muted)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--v-accent)] hover:bg-[var(--v-hover)] transition-opacity"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onToggleLike(track.id)}
          aria-label={isLiked ? t.trackUnlike : t.trackLike}
          className={`w-7 h-7 rounded-md items-center justify-center transition-colors ${
            isLiked
              ? 'flex text-[var(--v-accent)]'
              : 'hidden sm:flex text-[var(--v-text-muted)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--v-text)]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" fill={isLiked ? 'currentColor' : 'none'} />
        </button>
        <span className="w-9 sm:w-10 text-right text-[12px] sm:text-[12.5px] font-mono tabular-nums text-[var(--v-text-muted)] shrink-0">
          {track.isLive ? t.liveBadge : formatTime(effectiveDur)}
        </span>
        <button
          type="button"
          onClick={() => onToggleMenu(menuOpen ? null : track.id)}
          aria-label={t.trackActions}
          className={`w-7 h-7 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-active)] transition-opacity shrink-0 ${
            menuOpen
              ? 'opacity-100 bg-[var(--v-active)]'
              : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100'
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
          {canEditThis && (
            <>
              <button
                type="button"
                onClick={() => {
                  onEditTrack?.(track);
                  onToggleMenu(null);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-[var(--v-accent)] shrink-0" />
                <span>Редактировать метаданные</span>
              </button>
              {canSelect && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleSelect(track.id);
                    onToggleMenu(null);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[var(--v-text-muted)] shrink-0" />
                  <span>{isSelected ? 'Снять выделение' : 'Выбрать для пакетного ред.'}</span>
                </button>
              )}
              <div className="my-1 h-px bg-[var(--v-active)]" />
            </>
          )}
          {onDownloadToDisk && (
            <>
              <button
                type="button"
                onClick={() => {
                  onDownloadToDisk(track);
                  onToggleMenu(null);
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
                  onToggleMenu(null);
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
              onToggleMenu(null);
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
                  onToggleMenu(null);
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
                  onToggleMenu(null);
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
});

export const TrackList = memo(function TrackList({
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
  onEditTrack,
  onBatchEditTracks,
  onCreatePlaylistWithTrack,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  onEmptyAction,
  showSourceColumn = false,
}: TrackListProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const menuRef = useRef<HTMLDivElement | null>(null);

  const canSelect = Boolean(onBatchEditTracks);
  const editableTracks = useMemo(
    () => tracks.filter((tr) => tr.source !== 'online'),
    [tracks],
  );
  const selectedEditableTracks = useMemo(
    () => editableTracks.filter((tr) => selectedIds.has(tr.id)),
    [editableTracks, selectedIds],
  );

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const validIds = new Set(tracks.map((tr) => tr.id));
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) next.add(id);
      }
      return next.size === prev.size ? prev : next;
    });
  }, [tracks]);

  const toggleSelectTrack = useCallback((trackId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  }, []);

  const toggleSelectAll = () => {
    if (selectedEditableTracks.length === editableTracks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(editableTracks.map((tr) => tr.id)));
    }
  };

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
      {/* Batch selection toolbar */}
      {canSelect && selectedEditableTracks.length > 0 && (
        <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-accent)]/45 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 text-[13px]">
            <span className="font-semibold text-[var(--v-text)] tabular-nums">
              Выбрано: {selectedEditableTracks.length}
            </span>
            <button
              type="button"
              onClick={toggleSelectAll}
              className="text-[12.5px] text-[var(--v-accent)] hover:underline"
            >
              {selectedEditableTracks.length === editableTracks.length ? 'Снять все' : 'Выбрать все'}
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-[12.5px] text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
            >
              Очистить
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onBatchEditTracks?.(selectedEditableTracks);
            }}
            className="h-8 px-3.5 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[12.5px] font-semibold inline-flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Редактировать выбранные</span>
          </button>
        </div>
      )}

      {/* Table header */}
      <div className="grid grid-cols-[28px_minmax(0,1fr)_32px_78px] sm:grid-cols-[32px_minmax(0,1.6fr)_minmax(110px,155px)_36px_112px] md:grid-cols-[36px_minmax(0,2fr)_minmax(0,1.1fr)_170px_44px_124px] gap-2 sm:gap-3 px-2 sm:px-3 pb-2 border-b border-[var(--v-border)] text-[12px] font-medium text-[var(--v-text-muted)] select-none">
        <span className="flex items-center justify-center">
          {canSelect && editableTracks.length > 0 ? (
            <button
              type="button"
              onClick={toggleSelectAll}
              aria-label="Выбрать все треки для пакетного редактирования"
              className="w-6 h-6 flex items-center justify-center rounded text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
            >
              {selectedEditableTracks.length > 0 && selectedEditableTracks.length === editableTracks.length ? (
                <CheckSquare className="w-3.5 h-3.5 text-[var(--v-accent)]" />
              ) : (
                <Square className="w-3.5 h-3.5 opacity-60" />
              )}
            </button>
          ) : (
            '#'
          )}
        </span>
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
          return (
            <TrackRow
              key={`${track.id}-${idx}`}
              t={t}
              track={track}
              index={idx}
              allTracks={tracks}
              isCurrent={isCurrent}
              isRowPlaying={isCurrent && isPlaying}
              isLiked={likedIds.has(track.id)}
              isCached={cachedIds.has(track.id)}
              isCaching={cachingIds.has(track.id)}
              isSelected={selectedIds.has(track.id)}
              menuOpen={openMenuId === track.id}
              canSelect={canSelect}
              canEditThis={Boolean(onEditTrack) && track.source !== 'online'}
              showSourceColumn={showSourceColumn}
              playlists={playlists}
              playlistContextId={playlistContextId}
              menuRef={menuRef}
              onPlayTrack={onPlayTrack}
              onToggleSelect={toggleSelectTrack}
              onToggleMenu={setOpenMenuId}
              onToggleLike={onToggleLike}
              onToggleCache={onToggleCache}
              onDownloadToDisk={onDownloadToDisk}
              onAddToPlaylist={onAddToPlaylist}
              onRemoveFromPlaylist={onRemoveFromPlaylist}
              onDeleteLocalTrack={onDeleteLocalTrack}
              onEditTrack={onEditTrack}
              onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
            />
          );
        })}
      </div>
    </div>
  );
});
