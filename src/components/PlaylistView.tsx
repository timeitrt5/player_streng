import { useEffect, useState } from 'react';
import { Download, Edit3, FolderPlus, Heart, Library, ListMusic, Pause, Play, Shuffle, Trash2, Upload } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { Playlist, Track } from '../types/audio';
import { CoverArt } from './CoverArt';
import { TrackList } from './TrackList';

interface PlaylistViewProps {
  t: TranslationDict;
  mode: 'playlist' | 'liked' | 'library';
  playlist?: Playlist | null;
  tracks: Track[];
  allPlaylists: Playlist[];
  currentTrackId: string | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  cachedIds: Set<string>;
  cachingIds: Set<string>;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onShufflePlay: (list: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onToggleCache: (track: Track) => void;
  onDownloadToDisk: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onRemoveFromPlaylist?: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack?: (trackId: string) => void;
  onEditTrack?: (track: Track) => void;
  onBatchEditTracks?: (tracks: Track[]) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
  onEditPlaylist?: (playlist: Playlist) => void;
  onDeletePlaylist?: (playlistId: string) => void;
  onImportFiles?: () => void;
  onExportPlaylistM3u?: (playlist: Playlist, tracks: Track[]) => void;
  onExportPlaylistJson?: (playlist: Playlist, tracks: Track[]) => void;
  onImportPlaylist?: () => void;
}

export function PlaylistView({
  t,
  mode,
  playlist,
  tracks,
  allPlaylists,
  currentTrackId,
  isPlaying,
  likedIds,
  cachedIds,
  cachingIds,
  onPlayTrack,
  onShufflePlay,
  onToggleLike,
  onToggleCache,
  onDownloadToDisk,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onDeleteLocalTrack,
  onEditTrack,
  onBatchEditTracks,
  onCreatePlaylistWithTrack,
  onEditPlaylist,
  onDeletePlaylist,
  onImportFiles,
  onExportPlaylistM3u,
  onExportPlaylistJson,
  onImportPlaylist,
}: PlaylistViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
  }, [playlist?.id, mode]);

  const title =
    mode === 'liked'
      ? t.navLiked
      : mode === 'library'
        ? t.navLibrary
        : playlist?.name ?? t.playlists;

  const subtitle =
    mode === 'liked'
      ? t.likedSubtitle
      : mode === 'library'
        ? t.librarySubtitle
        : playlist?.description || '';

  const accent =
    mode === 'liked' ? '#8B6F2E' : mode === 'library' ? '#4D5C66' : playlist?.coverColor ?? '#7A6340';

  const mosaicCovers = tracks
    .map((tr) => tr.coverUrl)
    .filter((u): u is string => Boolean(u))
    .slice(0, 4);

  const isThisListPlaying =
    isPlaying && currentTrackId !== null && tracks.some((tr) => tr.id === currentTrackId);

  const totalSec = tracks.reduce((sum, tr) => sum + (tr.duration || 0), 0);

  const handlePrimaryPlay = () => {
    if (tracks.length === 0) return;
    const active = tracks.find((tr) => tr.id === currentTrackId) ?? tracks[0];
    onPlayTrack(active, tracks);
  };

  return (
    <div
      className="min-h-full"
      style={{
        backgroundImage: `linear-gradient(180deg, ${accent}2E 0%, transparent 320px)`,
      }}
    >
      <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 pb-10 sm:pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end gap-6 pb-7">
          {mode === 'playlist' && mosaicCovers.length >= 4 ? (
            <div className="w-[168px] h-[168px] rounded-xl overflow-hidden grid grid-cols-2 grid-rows-2 shadow-2xl border border-[var(--v-border)] shrink-0">
              {mosaicCovers.map((url, i) => (
                <CoverArt
                  key={`${url}-${i}`}
                  src={url}
                  alt={title}
                  className="w-full h-full rounded-none"
                />
              ))}
            </div>
          ) : mode === 'playlist' && mosaicCovers.length > 0 ? (
            <CoverArt
              src={mosaicCovers[0]}
              alt={title}
              accentColor={accent}
              className="w-[168px] h-[168px] rounded-xl shadow-2xl border border-[var(--v-border)]"
            />
          ) : (
            <div
              className="w-[168px] h-[168px] rounded-xl shadow-2xl border border-[var(--v-border)] flex items-center justify-center shrink-0"
              style={{
                backgroundImage: `linear-gradient(135deg, ${accent}88, var(--v-surface-alt))`,
              }}
            >
              {mode === 'liked' ? (
                <Heart className="w-16 h-16 text-[var(--v-accent)]" fill="currentColor" />
              ) : mode === 'library' ? (
                <Library className="w-16 h-16 text-[var(--v-text)]/75" strokeWidth={1.6} />
              ) : (
                <ListMusic className="w-16 h-16 text-[var(--v-text)]/75" strokeWidth={1.6} />
              )}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="text-[32px] lg:text-[42px] font-extrabold tracking-tight text-[var(--v-text)] leading-tight text-balance">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-[14.5px] text-[var(--v-text-muted)] max-w-2xl">{subtitle}</p>
            )}
            <p className="mt-2.5 text-[13px] text-[var(--v-text-muted)] flex items-center gap-2">
              <span className="font-mono tabular-nums">{t.formatTracks(tracks.length)}</span>
              {tracks.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{t.formatDurationLong(totalSec)}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pb-6 border-b border-[var(--v-border)]">
          <button
            type="button"
            onClick={handlePrimaryPlay}
            disabled={tracks.length === 0}
            className="h-11 px-6 rounded-full bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] disabled:opacity-40 text-[var(--v-accent-ink)] text-[14px] font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            {isThisListPlaying ? (
              <>
                <Pause className="w-4 h-4" fill="currentColor" />
                <span>{t.pause}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
                <span>{t.play}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onShufflePlay(tracks)}
            disabled={tracks.length < 2}
            className="h-10 px-4 rounded-lg bg-[var(--v-hover)] hover:bg-[var(--v-active)] disabled:opacity-40 text-[var(--v-text)] text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Shuffle className="w-4 h-4" />
            <span>{t.shuffle}</span>
          </button>

          {mode === 'library' && onImportFiles && (
            <button
              type="button"
              onClick={onImportFiles}
              className="h-10 px-4 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{t.addFilesBtn}</span>
            </button>
          )}

          {mode === 'playlist' && playlist && onEditPlaylist && (
            <button
              type="button"
              onClick={() => onEditPlaylist(playlist)}
              className="h-10 px-3.5 rounded-lg text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" />
              <span>{t.edit}</span>
            </button>
          )}

          {mode === 'playlist' && playlist && onExportPlaylistM3u && (
            <button
              type="button"
              onClick={() => onExportPlaylistM3u(playlist, tracks)}
              title="Экспорт плейлиста в .m3u (UTF-8)"
              className="h-10 px-3 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.M3U</span>
            </button>
          )}

          {mode === 'playlist' && playlist && onExportPlaylistJson && (
            <button
              type="button"
              onClick={() => onExportPlaylistJson(playlist, tracks)}
              title="Экспорт плейлиста в .json"
              className="h-10 px-3 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.JSON</span>
            </button>
          )}

          {mode === 'playlist' && onImportPlaylist && (
            <button
              type="button"
              onClick={onImportPlaylist}
              title="Импорт плейлиста (.m3u / .json)"
              className="h-10 px-3 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text-muted)] hover:text-[var(--v-text)] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Импорт</span>
            </button>
          )}

          {mode === 'playlist' &&
            playlist &&
            onDeletePlaylist &&
            (!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="h-10 px-3.5 rounded-lg text-[var(--v-text-muted)] hover:text-[#F87171] hover:bg-[var(--v-hover)] text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ml-auto"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.delete}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    onDeletePlaylist(playlist.id);
                    setConfirmDelete(false);
                  }}
                  className="h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-white text-[13px] font-semibold"
                >
                  {t.confirmDeletePlaylist}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="h-9 px-3 rounded-lg text-[13px] text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
                >
                  {t.cancel}
                </button>
              </div>
            ))}
        </div>

        <div className="mt-5">
          <TrackList
            t={t}
            tracks={tracks}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            likedIds={likedIds}
            cachedIds={cachedIds}
            cachingIds={cachingIds}
            playlists={allPlaylists}
            playlistContextId={mode === 'playlist' ? playlist?.id : undefined}
            onPlayTrack={onPlayTrack}
            onToggleLike={onToggleLike}
            onToggleCache={onToggleCache}
            onDownloadToDisk={onDownloadToDisk}
            onAddToPlaylist={onAddToPlaylist}
            onRemoveFromPlaylist={onRemoveFromPlaylist}
            onDeleteLocalTrack={onDeleteLocalTrack}
            onEditTrack={onEditTrack}
            onBatchEditTracks={onBatchEditTracks}
            onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
            emptyTitle={
              mode === 'liked'
                ? t.emptyLikedTitle
                : mode === 'playlist'
                  ? t.emptyPlaylistTitle
                  : t.emptyLibraryTitle
            }
            emptyDescription={
              mode === 'liked'
                ? t.emptyLikedDesc
                : mode === 'playlist'
                  ? t.emptyPlaylistDesc
                  : t.emptyLibraryDesc
            }
            emptyActionLabel={mode === 'library' ? t.addMusicBtn : undefined}
            onEmptyAction={mode === 'library' ? onImportFiles : undefined}
          />
        </div>
      </div>
    </div>
  );
}
