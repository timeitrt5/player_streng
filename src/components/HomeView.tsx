import {
  Globe,
  HardDrive,
  HardDriveDownload,
  Heart,
  ListMusic,
  Loader2,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { MoodFilter, Playlist, Track, WaveFilters, WaveSource } from '../types/audio';
import { matchesWaveFilters } from '../utils/onlineMusic';
import { CoverArt } from './CoverArt';
import { TrackList } from './TrackList';

const MOOD_IDS: MoodFilter[] = ['all', 'evening', 'focus', 'energy', 'calm'];

const GENRE_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'Любой жанр' },
  { id: 'electronic', label: 'Электроника' },
  { id: 'rock', label: 'Рок / Инди' },
  { id: 'pop', label: 'Поп' },
  { id: 'hiphop', label: 'Хип-хоп / Рэп' },
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'jazz', label: 'Джаз / Соул' },
  { id: 'classical', label: 'Классика' },
  { id: 'acoustic', label: 'Акустика' },
];

const VIBE_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'Любой характер' },
  { id: 'chill', label: 'Спокойный' },
  { id: 'drive', label: 'Драйвовый' },
  { id: 'dark', label: 'Мрачный / Ночной' },
  { id: 'nostalgic', label: 'Ностальгический' },
  { id: 'atmospheric', label: 'Атмосферный' },
];

interface HomeViewProps {
  t: TranslationDict;
  tracks: Track[];
  internetWaveTracks: Track[];
  internetWaveLoading: boolean;
  internetWaveError: boolean;
  waveSource: WaveSource;
  onWaveSourceChange: (src: WaveSource) => void;
  onRefreshInternetWave: () => void;
  playlists: Playlist[];
  mood: MoodFilter;
  onMoodChange: (mood: MoodFilter) => void;
  waveFilters: WaveFilters;
  onWaveFiltersChange: (next: WaveFilters) => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  cachedIds: Set<string>;
  cachingIds: Set<string>;
  onStartWave: () => void;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onOpenLiked: () => void;
  onOpenCache: () => void;
  onOpenPlaylist: (id: string) => void;
  onPlayPlaylist: (playlist: Playlist) => void;
  onToggleLike: (trackId: string) => void;
  onToggleCache: (track: Track) => void;
  onDownloadToDisk: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteLocalTrack: (trackId: string) => void;
  onEditTrack?: (track: Track) => void;
  onBatchEditTracks?: (tracks: Track[]) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
  onImportFiles: () => void;
}

export function HomeView({
  t,
  tracks,
  internetWaveTracks,
  internetWaveLoading,
  internetWaveError,
  waveSource,
  onWaveSourceChange,
  onRefreshInternetWave,
  playlists,
  mood,
  onMoodChange,
  waveFilters,
  onWaveFiltersChange,
  currentTrack,
  isPlaying,
  likedIds,
  cachedIds,
  cachingIds,
  onStartWave,
  onPlayTrack,
  onOpenLiked,
  onOpenCache,
  onOpenPlaylist,
  onPlayPlaylist,
  onToggleLike,
  onToggleCache,
  onDownloadToDisk,
  onAddToPlaylist,
  onDeleteLocalTrack,
  onEditTrack,
  onBatchEditTracks,
  onCreatePlaylistWithTrack,
  onImportFiles,
}: HomeViewProps) {
  const savedTracksFiltered = tracks.filter((tr) => matchesWaveFilters(tr, mood, waveFilters));
  const displayedTracks = waveSource === 'internet' ? internetWaveTracks : savedTracksFiltered;
  const hasActiveWaveFilters =
    mood !== 'all' ||
    waveFilters.genre !== 'all' ||
    waveFilters.vibe !== 'all' ||
    waveFilters.russianOnly;
  const resetWaveFilters = () => {
    onMoodChange('all');
    onWaveFiltersChange({ genre: 'all', vibe: 'all', russianOnly: false });
  };

  const isWavePlaying =
    isPlaying &&
    currentTrack !== null &&
    displayedTracks.some((tr) => tr.id === currentTrack.id);

  const heroTrack = currentTrack ?? displayedTracks[0] ?? tracks[0];
  const heroAccent = heroTrack?.accentColor ?? '#8B6F3E';
  const featured = (waveSource === 'internet' && internetWaveTracks.length >= 6
    ? internetWaveTracks
    : tracks
  ).slice(0, 6);

  const trackById = new Map(tracks.map((tr) => [tr.id, tr]));

  return (
    <div className="max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-10 sm:pb-12">
      {/* Hero: «Моя волна» with source toggle (Internet / Downloaded & Saved) */}
      <section
        className="relative rounded-2xl border border-[var(--v-border)] bg-[var(--v-surface)] p-4 sm:p-7 lg:p-9 overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5 md:gap-8"
        style={{
          backgroundImage: `radial-gradient(ellipse 65% 110% at 85% 50%, ${heroAccent}44, transparent 70%)`,
        }}
      >
        <div className="max-w-2xl min-w-0 flex-1">
          {/* Wave source selector */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--v-surface-alt)]/80 border border-[var(--v-border)] mb-4"
            role="tablist"
            aria-label={t.myWave}
          >
            <button
              type="button"
              role="tab"
              aria-selected={waveSource === 'internet'}
              onClick={() => onWaveSourceChange('internet')}
              className={`h-8 px-3.5 rounded-md text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                waveSource === 'internet'
                  ? 'bg-[var(--v-accent)] text-[var(--v-accent-ink)] font-semibold'
                  : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>{t.waveSourceInternet}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={waveSource === 'saved'}
              onClick={() => onWaveSourceChange('saved')}
              className={`h-8 px-3.5 rounded-md text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                waveSource === 'saved'
                  ? 'bg-[var(--v-text)] text-[var(--v-bg)] font-semibold'
                  : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5 shrink-0" />
              <span>Локальная волна</span>
            </button>
          </div>

          <h1 className="text-[clamp(1.75rem,4vw,2.75rem)] font-extrabold tracking-tight text-[var(--v-text)] leading-[1.08] text-balance">
            {t.myWave}
          </h1>
          <p className="mt-2.5 text-[15px] text-[var(--v-text-muted)] leading-relaxed max-w-xl">
            {waveSource === 'internet' ? t.myWaveSubtitleInternet : t.myWaveSubtitleSaved}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartWave}
              disabled={waveSource === 'internet' && internetWaveLoading && displayedTracks.length === 0}
              className="h-11 px-6 rounded-full bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] disabled:opacity-50 active:scale-[0.98] text-[var(--v-accent-ink)] text-[14.5px] font-bold inline-flex items-center gap-2 transition-transform whitespace-nowrap shadow-md"
            >
              {waveSource === 'internet' && internetWaveLoading && displayedTracks.length === 0 ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.loadingWave}</span>
                </>
              ) : isWavePlaying ? (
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

            {waveSource === 'internet' && (
              <button
                type="button"
                onClick={onRefreshInternetWave}
                disabled={internetWaveLoading}
                title={t.refreshWave}
                aria-label={t.refreshWave}
                className="w-10 h-10 rounded-full bg-[var(--v-active)] hover:bg-[var(--v-track-bg)] text-[var(--v-text)] flex items-center justify-center transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`w-4 h-4 ${internetWaveLoading ? 'animate-spin' : ''}`} />
              </button>
            )}

            {/* Mood filters */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--v-surface-alt)]/75 border border-[var(--v-border)] overflow-x-auto max-w-full"
              role="group"
              aria-label={t.moodPrefix}
            >
              {MOOD_IDS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onMoodChange(m)}
                  className={`h-8 px-3 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mood === m
                      ? 'bg-[var(--v-text)] text-[var(--v-bg)]'
                      : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
                  }`}
                >
                  {t.moods[m]}
                </button>
              ))}
            </div>
          </div>

          {/* Wave filters: Genre, Vibe, Russian-only */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[12px] text-[var(--v-text-muted)]">
              <span className="shrink-0">Жанр</span>
              <select
                value={waveFilters.genre}
                onChange={(e) => onWaveFiltersChange({ ...waveFilters, genre: e.target.value })}
                aria-label="Жанр"
                className="h-8 px-2.5 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[12.5px] font-medium text-[var(--v-text)] focus:border-[var(--v-accent)] focus:outline-none"
              >
                {GENRE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[12px] text-[var(--v-text-muted)]">
              <span className="shrink-0">Характер</span>
              <select
                value={waveFilters.vibe}
                onChange={(e) => onWaveFiltersChange({ ...waveFilters, vibe: e.target.value })}
                aria-label="Характер"
                className="h-8 px-2.5 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[12.5px] font-medium text-[var(--v-text)] focus:border-[var(--v-accent)] focus:outline-none"
              >
                {VIBE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              role="switch"
              aria-checked={waveFilters.russianOnly}
              onClick={() =>
                onWaveFiltersChange({ ...waveFilters, russianOnly: !waveFilters.russianOnly })
              }
              className={`h-8 px-3 rounded-lg border text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                waveFilters.russianOnly
                  ? 'bg-[var(--v-accent)]/20 border-[var(--v-accent)] text-[var(--v-accent)]'
                  : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
              }`}
            >
              <span>Только русские песни</span>
            </button>

            {hasActiveWaveFilters && (
              <button
                type="button"
                onClick={resetWaveFilters}
                className="h-8 px-2.5 rounded-lg text-[12px] text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors"
              >
                Сбросить фильтры
              </button>
            )}
          </div>
        </div>

        {/* Hero artwork anchor */}
        {heroTrack && (
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <CoverArt
              src={heroTrack.coverUrl}
              alt={heroTrack.title}
              accentColor={heroTrack.accentColor}
              className="w-[152px] h-[152px] lg:w-[172px] lg:h-[172px] rounded-xl shadow-2xl border border-[var(--v-border)]"
              iconClassName="w-12 h-12"
            />
          </div>
        )}
      </section>

      {/* Quick access grid */}
      <section className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onOpenLiked}
          className="group h-[64px] rounded-xl bg-[var(--v-surface)] v-hover-surface border border-[var(--v-border)] flex items-center gap-3.5 pr-4 overflow-hidden text-left transition-colors"
        >
          <div className="w-[64px] h-[64px] bg-[var(--v-accent)]/20 flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5 text-[var(--v-accent)]" fill="currentColor" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-[var(--v-text)] truncate">{t.navLiked}</p>
            <p className="text-[12px] text-[var(--v-text-muted)]">{t.formatTracks(likedIds.size)}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenCache}
          className="group h-[64px] rounded-xl bg-[var(--v-surface)] v-hover-surface border border-[var(--v-border)] flex items-center gap-3.5 pr-4 overflow-hidden text-left transition-colors"
        >
          <div className="w-[64px] h-[64px] bg-[var(--v-success)]/15 flex items-center justify-center shrink-0">
            <HardDriveDownload className="w-5 h-5 text-[var(--v-success)]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-[var(--v-text)] truncate">{t.navCache}</p>
            <p className="text-[12px] text-[var(--v-text-muted)]">{t.formatTracks(cachedIds.size)}</p>
          </div>
        </button>

        {playlists.slice(0, 4).map((pl) => {
          const firstCover = pl.trackIds
            .map((id) => trackById.get(id)?.coverUrl)
            .find((url): url is string => Boolean(url));
          return (
            <div
              key={pl.id}
              className="group h-[64px] rounded-xl bg-[var(--v-surface)] v-hover-surface border border-[var(--v-border)] flex items-center gap-3.5 pr-3 overflow-hidden transition-colors"
            >
              <button
                type="button"
                onClick={() => onOpenPlaylist(pl.id)}
                className="flex items-center gap-3.5 flex-1 min-w-0 h-full text-left"
              >
                {firstCover ? (
                  <CoverArt
                    src={firstCover}
                    alt={pl.name}
                    accentColor={pl.coverColor}
                    className="w-[64px] h-[64px] rounded-none"
                  />
                ) : (
                  <div
                    className="w-[64px] h-[64px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${pl.coverColor}44` }}
                  >
                    <ListMusic className="w-5 h-5 text-[var(--v-text)]/70" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[var(--v-text)] truncate">{pl.name}</p>
                  <p className="text-[12px] text-[var(--v-text-muted)]">{t.formatTracks(pl.trackIds.length)}</p>
                </div>
              </button>
              {pl.trackIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onPlayPlaylist(pl)}
                  aria-label={`${t.play} ${pl.name}`}
                  className="w-9 h-9 rounded-full bg-[var(--v-accent)] text-[var(--v-accent-ink)] flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[var(--v-accent-hover)] transition-opacity shrink-0 shadow-md"
                >
                  <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
                </button>
              )}
            </div>
          );
        })}
      </section>

      {/* Featured releases */}
      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-[20px] font-bold tracking-tight text-[var(--v-text)]">{t.featuredDay}</h2>
          <span className="text-[12.5px] text-[var(--v-text-muted)]">{t.featuredSubtitle}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {featured.map((track) => {
            const isCurrent = currentTrack?.id === track.id;
            const isRowPlaying = isCurrent && isPlaying;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onPlayTrack(track, waveSource === 'internet' ? internetWaveTracks : tracks)}
                className="group text-left flex flex-col min-w-0"
              >
                <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-[var(--v-surface-alt)]">
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    accentColor={track.accentColor}
                    className="w-full h-full rounded-lg transition-transform duration-300 group-hover:scale-[1.03]"
                    iconClassName="w-10 h-10"
                  />
                  <span
                    className={`absolute right-2.5 bottom-2.5 w-10 h-10 rounded-full bg-[var(--v-accent)] text-[var(--v-accent-ink)] flex items-center justify-center shadow-lg transition-all duration-200 ${
                      isRowPlaying
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {isRowPlaying ? (
                      <Pause className="w-4 h-4" fill="currentColor" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
                    )}
                  </span>
                </div>
                <p
                  className={`mt-2.5 text-[14px] font-semibold truncate ${
                    isCurrent ? 'text-[var(--v-accent)]' : 'text-[var(--v-text)]'
                  }`}
                >
                  {track.title}
                </p>
                <p className="text-[12.5px] text-[var(--v-text-muted)] truncate">{track.artist}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main wave track list */}
      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-[20px] font-bold tracking-tight text-[var(--v-text)]">
            {waveSource === 'internet'
              ? `${t.internetWaveNow} · ${t.moods[mood]}`
              : mood === 'all'
                ? t.yourLibrary
                : `${t.moodPrefix}: ${t.moods[mood]}`}
          </h2>
          <span className="text-[12.5px] font-mono tabular-nums text-[var(--v-text-muted)]">
            {t.formatTracks(displayedTracks.length)}
          </span>
        </div>

        {waveSource === 'internet' && internetWaveLoading && internetWaveTracks.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 rounded-xl border border-[var(--v-border)] bg-[var(--v-surface)] text-[var(--v-text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--v-accent)]" />
            <p className="text-[14px]">{t.loadingWave}</p>
          </div>
        ) : waveSource === 'internet' && internetWaveError && internetWaveTracks.length === 0 ? (
          <div className="py-14 px-6 text-center rounded-xl border border-dashed border-[var(--v-border)] bg-[var(--v-surface)]">
            <p className="text-[16px] font-semibold text-[var(--v-text)]">{t.noInternetTracks}</p>
            <p className="mt-1.5 text-[14px] text-[var(--v-text-muted)] max-w-md mx-auto">
              {t.noInternetTracksDesc}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onRefreshInternetWave}
                className="h-10 px-5 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13.5px] font-semibold"
              >
                {t.retry}
              </button>
              <button
                type="button"
                onClick={() => onWaveSourceChange('saved')}
                className="h-10 px-4 rounded-lg bg-[var(--v-active)] hover:bg-[var(--v-track-bg)] text-[var(--v-text)] text-[13.5px] font-medium"
              >
                {t.waveSourceSaved}
              </button>
              {hasActiveWaveFilters && (
                <button
                  type="button"
                  onClick={resetWaveFilters}
                  className="h-10 px-4 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13.5px] font-medium"
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          </div>
        ) : (
          <TrackList
            t={t}
            tracks={displayedTracks}
            currentTrackId={currentTrack?.id ?? null}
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
            emptyTitle={hasActiveWaveFilters && tracks.length > 0 ? 'По выбранным фильтрам треки не найдены' : t.emptySavedWaveTitle}
            emptyDescription={
              hasActiveWaveFilters && tracks.length > 0
                ? 'Попробуйте ослабить жанр, настроение, характер или отключить фильтр русских песен.'
                : t.emptySavedWaveDesc
            }
            emptyActionLabel={hasActiveWaveFilters && tracks.length > 0 ? 'Сбросить фильтры' : t.addFilesBtn}
            onEmptyAction={hasActiveWaveFilters && tracks.length > 0 ? resetWaveFilters : onImportFiles}
          />
        )}
      </section>
    </div>
  );
}
