import {
  Check,
  Download,
  Heart,
  ListVideo,
  Loader2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { RepeatMode, Track } from '../types/audio';
import { formatShortQuality, formatTime } from '../utils/format';
import { CoverArt } from './CoverArt';

interface PlayerBarProps {
  t: TranslationDict;
  currentTrack: Track | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isLiked: boolean;
  isCached: boolean;
  isCaching: boolean;
  lyricsOpen: boolean;
  eqOpen: boolean;
  eqEnabled: boolean;
  queueOpen: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: () => void;
  onToggleCache: () => void;
  onToggleLyrics: () => void;
  onOpenEq: () => void;
  onToggleQueue: () => void;
}

export function PlayerBar({
  t,
  currentTrack,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  isLiked,
  isCached,
  isCaching,
  lyricsOpen,
  eqOpen,
  eqEnabled,
  queueOpen,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onToggleCache,
  onToggleLyrics,
  onOpenEq,
  onToggleQueue,
}: PlayerBarProps) {
  const safeDuration = duration > 0 ? duration : currentTrack?.duration ?? 0;
  const progressPct = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;
  const effectiveVolume = muted ? 0 : volume;
  const volumePct = Math.round(effectiveVolume * 100);

  const VolumeIcon = effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  return (
    <footer className="h-[84px] shrink-0 bg-[var(--v-surface)] border-t border-[var(--v-border)] px-4 lg:px-5 flex items-center justify-between gap-4 select-none z-20">
      {/* Left: Track info */}
      <div className="w-[260px] lg:w-[310px] min-w-0 flex items-center gap-3 shrink-0">
        {currentTrack ? (
          <>
            <button
              type="button"
              onClick={onToggleLyrics}
              title={t.openLyrics}
              className="shrink-0 rounded-md overflow-hidden hover:opacity-90 transition-opacity"
            >
              <CoverArt
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                accentColor={currentTrack.accentColor}
                className="w-[52px] h-[52px] rounded-md"
              />
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={onToggleLyrics}
                className="block w-full text-left text-[14px] font-semibold text-[var(--v-text)] truncate hover:underline"
              >
                {currentTrack.title}
              </button>
              <p className="text-[12.5px] text-[var(--v-text-muted)] truncate">{currentTrack.artist}</p>
              <p className="text-[11px] font-mono tabular-nums text-[var(--v-text-muted)] truncate">
                {currentTrack.source === 'online'
                  ? `${
                      currentTrack.sourceDomain ||
                      (currentTrack.onlineProvider
                        ? t.providerLabels[currentTrack.onlineProvider]
                        : 'Web')
                    } · ${currentTrack.isPreview ? '30s' : currentTrack.format}`
                  : currentTrack.sourceDomain
                    ? `${formatShortQuality(currentTrack)} · ${currentTrack.sourceDomain}`
                    : formatShortQuality(currentTrack)}
              </p>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={onToggleLike}
                aria-label={isLiked ? t.trackUnlike : t.trackLike}
                title={isLiked ? t.trackUnlike : t.trackLike}
                className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                  isLiked
                    ? 'text-[var(--v-accent)]'
                    : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
                }`}
              >
                <Heart className="w-4 h-4" fill={isLiked ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                onClick={onToggleCache}
                disabled={isCaching}
                aria-label={
                  isCached
                    ? t.savedOffline
                    : currentTrack.source === 'online'
                      ? t.downloadToLibrary
                      : t.saveToCache
                }
                title={
                  isCached
                    ? t.savedOffline
                    : currentTrack.source === 'online'
                      ? t.downloadToLibrary
                      : t.saveToCache
                }
                className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                  isCached
                    ? 'text-[var(--v-success)]'
                    : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
                }`}
              >
                {isCaching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isCached ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="text-[13px] text-[var(--v-text-muted)]">{t.chooseTrackPrompt}</div>
        )}
      </div>

      {/* Center: Transport & Seek */}
      <div className="flex-1 max-w-[600px] min-w-[240px] flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label={t.shuffle}
            title={t.shuffle}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              shuffle
                ? 'text-[var(--v-accent)]'
                : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!currentTrack}
            aria-label={t.prevTrack}
            title={t.prevTrack}
            className="w-9 h-9 rounded-md flex items-center justify-center text-[var(--v-text)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] disabled:opacity-40 transition-colors"
          >
            <SkipBack className="w-[18px] h-[18px]" fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? t.pause : t.play}
            title={isPlaying ? t.pause : t.play}
            className="w-10 h-10 rounded-full bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] active:scale-95 text-[var(--v-accent-ink)] flex items-center justify-center transition-transform shadow-sm"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-[18px] h-[18px]" fill="currentColor" />
            ) : (
              <Play className="w-[18px] h-[18px] ml-0.5" fill="currentColor" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!currentTrack}
            aria-label={t.nextTrack}
            title={t.nextTrack}
            className="w-9 h-9 rounded-md flex items-center justify-center text-[var(--v-text)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] disabled:opacity-40 transition-colors"
          >
            <SkipForward className="w-[18px] h-[18px]" fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label={t.repeatAll}
            title={
              repeat === 'off' ? t.repeatOff : repeat === 'all' ? t.repeatAll : t.repeatOne
            }
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              repeat !== 'off'
                ? 'text-[var(--v-accent)]'
                : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
            }`}
          >
            {repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full flex items-center gap-2.5">
          {currentTrack?.isLive ? (
            <div className="w-full flex items-center justify-center gap-2 h-4 text-[11.5px] font-mono tracking-wider text-[var(--v-accent)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--v-accent)] animate-pulse" aria-hidden="true" />
              <span>{t.liveBadge}</span>
            </div>
          ) : (
            <>
              <span className="w-10 text-right text-[11.5px] font-mono tabular-nums text-[var(--v-text-muted)] shrink-0">
                {formatTime(currentTime)}
              </span>
              <div className="relative flex-1 h-4 flex items-center group">
                <div className="w-full h-1 rounded-full bg-[var(--v-track-bg)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--v-accent)] rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={safeDuration || 1}
                  step={0.1}
                  value={Math.min(currentTime, safeDuration || 0)}
                  disabled={!currentTrack}
                  onChange={(e) => onSeek(parseFloat(e.target.value))}
                  aria-label={t.seekLabel}
                  className="volna-range absolute inset-0 w-full h-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                />
              </div>
              <span className="w-10 text-left text-[11.5px] font-mono tabular-nums text-[var(--v-text-muted)] shrink-0">
                {formatTime(safeDuration)}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Lyrics, EQ, Queue, Volume */}
      <div className="w-[230px] lg:w-[270px] flex items-center justify-end gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleLyrics}
          aria-label={t.openLyrics}
          title={`${t.openLyrics} (L)`}
          className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors ${
            lyricsOpen
              ? 'text-[var(--v-accent)] bg-[var(--v-active)]'
              : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
          }`}
        >
          <Mic2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenEq}
          aria-label={t.openEqualizer}
          title={eqEnabled ? t.eqOnTooltip : t.eqOffTooltip}
          className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors ${
            eqOpen
              ? 'text-[var(--v-accent)] bg-[var(--v-active)]'
              : eqEnabled
                ? 'text-[var(--v-text)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
                : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleQueue}
          aria-label={t.openQueue}
          title={t.openQueue}
          className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors ${
            queueOpen
              ? 'text-[var(--v-accent)] bg-[var(--v-active)]'
              : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]'
          }`}
        >
          <ListVideo className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-[var(--v-active)] mx-1 hidden sm:block" />

        <div className="hidden sm:flex items-center gap-1.5 w-[112px]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.unmute : t.mute}
            title={`${muted ? t.unmute : t.mute} (M)`}
            className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] shrink-0 transition-colors"
          >
            <VolumeIcon className="w-4 h-4" />
          </button>
          <div className="relative flex-1 h-4 flex items-center group">
            <div className="w-full h-1 rounded-full bg-[var(--v-track-bg)] overflow-hidden">
              <div
                className="h-full bg-[var(--v-text)] group-hover:bg-[var(--v-accent)] rounded-full transition-colors"
                style={{ width: `${volumePct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={effectiveVolume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label={t.volume}
              className="volna-range absolute inset-0 w-full h-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
