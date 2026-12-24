import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Search, Square, Upload, X } from 'lucide-react';
import { CacheView } from './components/CacheView';
import { EqualizerView } from './components/EqualizerView';
import { HomeView } from './components/HomeView';
import { LyricsView } from './components/LyricsView';
import { PlayerBar } from './components/PlayerBar';
import { PlaylistModal } from './components/PlaylistModal';
import { PlaylistView } from './components/PlaylistView';
import { QueuePanel } from './components/QueuePanel';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { DEMO_TRACKS, INITIAL_PLAYLISTS } from './data/demoLibrary';
import { DEFAULT_EQ_SETTINGS } from './data/eqPresets';
import {
  DEFAULT_STYLE_CONFIG,
  DEFAULT_THEME_COLORS,
  applyStyleToDocument,
  sanitizeStyleConfig,
  type AppStyleConfig,
  type StylePreset,
  type ThemeColors,
} from './data/themes';
import { TRANSLATIONS } from './i18n/translations';
import type {
  CacheStats,
  CustomMusicSource,
  EqPreset,
  EqSettings,
  LanguageCode,
  MoodFilter,
  OnlineProvider,
  OnlineSourceFilter,
  Playlist,
  RepeatMode,
  SearchScope,
  SourceHealthResult,
  Track,
  ViewId,
  WaveSource,
} from './types/audio';
import { VolnaAudioEngine } from './utils/audioEngine';
import {
  clearAudioCache,
  deleteAudioBlob,
  getAudioBlob,
  getCacheStats,
  putAudioBlob,
} from './utils/cacheDb';
import { renderDemoTrackBlob } from './utils/demoSynth';
import {
  detectAudioFormat,
  isLrcFile,
  isSupportedAudioFile,
} from './utils/format';
import { extractAudioMetadata, parseFileNameFallback } from './utils/metadataParser';
import {
  autoSyncPlainLyrics,
  downloadTrackAudioBlob,
  fetchInternetWave,
  fetchLyricsOnlineMulti,
  generateLyricsAi,
  searchOnlineMusic,
  triggerDiskDownload,
} from './utils/onlineMusic';
import type { BeforeInstallPromptEvent } from './vite-env';

const STORAGE_KEYS = {
  localTracks: 'volna_local_tracks_v1',
  playlists: 'volna_playlists_v1',
  liked: 'volna_liked_v1',
  eq: 'volna_eq_v1',
  presets: 'volna_eq_presets_v1',
  lyricsOverrides: 'volna_lyrics_v1',
  volume: 'volna_volume_v1',
  language: 'volna_language_v1',
  waveSource: 'volna_wave_source_v1',
  onlineSource: 'volna_online_source_v1',
  autoLyrics: 'volna_auto_lyrics_v1',
  theme: 'volna_theme_v1',
  customThemes: 'volna_custom_themes_v1',
  style: 'volna_style_v1',
  customStyles: 'volna_custom_styles_v1',
  disabledProviders: 'volna_disabled_providers_v1',
  customSources: 'volna_custom_sources_v1',
};

const LOCAL_ACCENTS = ['#7A6340', '#4D5C66', '#6A5344', '#4B5E54', '#5A5468', '#8B6F3E'];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface NavEntry {
  view: ViewId;
  playlistId: string | null;
}

export function App() {
  const isElectron = Boolean(window.volnaDesktop?.isElectron);

  // Settings & i18n
  const [language, setLanguage] = useState<LanguageCode>(() => {
    const stored = readJson<LanguageCode>(STORAGE_KEYS.language, 'ru');
    return stored in TRANSLATIONS ? stored : 'ru';
  });
  const t = TRANSLATIONS[language];

  const [waveSource, setWaveSource] = useState<WaveSource>(() =>
    readJson<WaveSource>(STORAGE_KEYS.waveSource, 'internet'),
  );
  const [defaultOnlineSource, setDefaultOnlineSource] = useState<OnlineSourceFilter>(() =>
    readJson<OnlineSourceFilter>(STORAGE_KEYS.onlineSource, 'audius'),
  );
  const [autoFetchLyrics, setAutoFetchLyrics] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.autoLyrics, true),
  );
  const [styleConfig, setStyleConfig] = useState<AppStyleConfig>(() => {
    const storedStyle = readJson<Partial<AppStyleConfig> | null>(STORAGE_KEYS.style, null);
    if (storedStyle) return sanitizeStyleConfig(storedStyle);
    const legacyColors = readJson<Partial<ThemeColors> | null>(STORAGE_KEYS.theme, null);
    if (legacyColors) {
      return sanitizeStyleConfig({
        ...DEFAULT_STYLE_CONFIG,
        colors: { ...DEFAULT_THEME_COLORS, ...legacyColors },
      });
    }
    return { ...DEFAULT_STYLE_CONFIG, colors: { ...DEFAULT_THEME_COLORS } };
  });
  const themeColors = styleConfig.colors;
  const [customStyles, setCustomStyles] = useState<StylePreset[]>(() =>
    readJson<StylePreset[]>(STORAGE_KEYS.customStyles, []),
  );
  const [disabledProviders, setDisabledProviders] = useState<OnlineProvider[]>(() =>
    readJson<OnlineProvider[]>(STORAGE_KEYS.disabledProviders, []),
  );
  const [customSources, setCustomSources] = useState<CustomMusicSource[]>(() =>
    readJson<CustomMusicSource[]>(STORAGE_KEYS.customSources, []),
  );
  const [sourceHealthMap, setSourceHealthMap] = useState<Record<string, SourceHealthResult>>({});

  // Persisted collections
  const [localTracks, setLocalTracks] = useState<Track[]>(() =>
    readJson<Track[]>(STORAGE_KEYS.localTracks, []),
  );
  const [lyricsOverrides, setLyricsOverrides] = useState<Record<string, string>>(() =>
    readJson<Record<string, string>>(STORAGE_KEYS.lyricsOverrides, {}),
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() =>
    readJson<Playlist[]>(STORAGE_KEYS.playlists, INITIAL_PLAYLISTS),
  );
  const [likedIdsList, setLikedIdsList] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.liked, ['demo-rain-window', 'demo-tape-echo']),
  );
  const [eqSettings, setEqSettings] = useState<EqSettings>(() =>
    readJson<EqSettings>(STORAGE_KEYS.eq, DEFAULT_EQ_SETTINGS),
  );
  const [customPresets, setCustomPresets] = useState<EqPreset[]>(() =>
    readJson<EqPreset[]>(STORAGE_KEYS.presets, []),
  );

  // Online tracks pool (so currentTrack / likes / playlists can resolve streamed tracks)
  const [internetWaveTracks, setInternetWaveTracks] = useState<Track[]>([]);
  const [internetWaveLoading, setInternetWaveLoading] = useState(false);
  const [internetWaveError, setInternetWaveError] = useState(false);

  const [onlineSearchTracks, setOnlineSearchTracks] = useState<Track[]>([]);
  const [onlineSearchLoading, setOnlineSearchLoading] = useState(false);
  const [onlineSearchError, setOnlineSearchError] = useState(false);
  const [searchScope, setSearchScope] = useState<SearchScope>('online');
  const [searchSourceFilter, setSearchSourceFilter] = useState<OnlineSourceFilter>(() =>
    readJson<OnlineSourceFilter>(STORAGE_KEYS.onlineSource, 'all'),
  );
  const searchReqIdRef = useRef(0);

  // Combined saved library (local imported + downloaded online + demo tracks)
  const savedTracks = useMemo<Track[]>(() => {
    const merged = [...localTracks, ...DEMO_TRACKS];
    return merged.map((tr) =>
      lyricsOverrides[tr.id] !== undefined ? { ...tr, lrcText: lyricsOverrides[tr.id] } : tr,
    );
  }, [localTracks, lyricsOverrides]);

  // All known tracks (saved + live internet pools) for lookup
  const allKnownTracksMap = useMemo(() => {
    const map = new Map<string, Track>();
    for (const tr of internetWaveTracks) {
      map.set(
        tr.id,
        lyricsOverrides[tr.id] !== undefined ? { ...tr, lrcText: lyricsOverrides[tr.id] } : tr,
      );
    }
    for (const tr of onlineSearchTracks) {
      map.set(
        tr.id,
        lyricsOverrides[tr.id] !== undefined ? { ...tr, lrcText: lyricsOverrides[tr.id] } : tr,
      );
    }
    // Saved tracks override online entries with same ID (e.g. after downloading)
    for (const tr of savedTracks) {
      map.set(tr.id, tr);
    }
    return map;
  }, [savedTracks, internetWaveTracks, onlineSearchTracks, lyricsOverrides]);

  const likedIds = useMemo(() => new Set(likedIdsList), [likedIdsList]);

  // Navigation history
  const [history, setHistory] = useState<NavEntry[]>([{ view: 'home', playlistId: null }]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const currentNav = history[historyIdx] ?? { view: 'home', playlistId: null };
  const activeView = currentNav.view;
  const activePlaylistId = currentNav.playlistId;

  const navigate = useCallback(
    (view: ViewId, playlistId: string | null = null) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        const last = sliced[sliced.length - 1];
        if (last && last.view === view && last.playlistId === playlistId) return sliced;
        return [...sliced, { view, playlistId }];
      });
      setHistoryIdx((prev) => prev + 1);
    },
    [historyIdx],
  );

  useEffect(() => {
    if (historyIdx >= history.length) {
      setHistoryIdx(Math.max(0, history.length - 1));
    }
  }, [history.length, historyIdx]);

  // Playback engine
  const engineRef = useRef<VolnaAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new VolnaAudioEngine(eqSettings);
  }
  const engine = engineRef.current;

  const [queue, setQueue] = useState<Track[]>(savedTracks);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(savedTracks[0]?.id ?? null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [hasLoadedSrc, setHasLoadedSrc] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState<number>(() => readJson<number>(STORAGE_KEYS.volume, 0.85));
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');

  // Cache state
  const [cacheStats, setCacheStats] = useState<CacheStats>({
    count: 0,
    totalBytes: 0,
    quotaBytes: 512 * 1024 * 1024,
    cachedIds: [],
  });
  const [cachingIds, setCachingIds] = useState<Set<string>>(new Set());
  const [isCachingAll, setIsCachingAll] = useState(false);
  const cachedIds = useMemo(() => new Set(cacheStats.cachedIds), [cacheStats.cachedIds]);

  // UI state
  const [mood, setMood] = useState<MoodFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [queueOpen, setQueueOpen] = useState(false);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [pendingTrackForPlaylist, setPendingTrackForPlaylist] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [searchingLyrics, setSearchingLyrics] = useState(false);
  const [generatingLyrics, setGeneratingLyrics] = useState(false);
  const autoSearchedLyricsRef = useRef<Set<string>>(new Set());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshCacheStats = useCallback(async () => {
    const stats = await getCacheStats();
    setCacheStats(stats);
  }, []);

  useEffect(() => {
    void refreshCacheStats();
  }, [refreshCacheStats]);

  // Persist settings & data
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.language, JSON.stringify(language));
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.waveSource, JSON.stringify(waveSource));
  }, [waveSource]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.onlineSource, JSON.stringify(defaultOnlineSource));
  }, [defaultOnlineSource]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.autoLyrics, JSON.stringify(autoFetchLyrics));
  }, [autoFetchLyrics]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.style, JSON.stringify(styleConfig));
    applyStyleToDocument(styleConfig);
  }, [styleConfig]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customStyles, JSON.stringify(customStyles));
  }, [customStyles]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.disabledProviders, JSON.stringify(disabledProviders));
  }, [disabledProviders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customSources, JSON.stringify(customSources));
  }, [customSources]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.localTracks, JSON.stringify(localTracks));
  }, [localTracks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.liked, JSON.stringify(likedIdsList));
  }, [likedIdsList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lyricsOverrides, JSON.stringify(lyricsOverrides));
  }, [lyricsOverrides]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.eq, JSON.stringify(eqSettings));
    engine.applyEq(eqSettings);
  }, [eqSettings, engine]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(customPresets));
  }, [customPresets]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.volume, JSON.stringify(volume));
    engine.setVolume(volume);
  }, [volume, engine]);

  useEffect(() => {
    engine.setMuted(muted);
  }, [muted, engine]);

  // Fetch Internet Wave tracks when mood or source changes
  const loadInternetWave = useCallback(
    async (targetMood: MoodFilter, sourceOverride?: OnlineSourceFilter) => {
      setInternetWaveLoading(true);
      setInternetWaveError(false);
      try {
        const list = await fetchInternetWave(targetMood, sourceOverride ?? defaultOnlineSource, {
          disabledProviders,
          customSources,
        });
        setInternetWaveTracks(list);
        if (list.length === 0) setInternetWaveError(true);
      } catch {
        setInternetWaveError(true);
      } finally {
        setInternetWaveLoading(false);
      }
    },
    [defaultOnlineSource, disabledProviders, customSources],
  );

  useEffect(() => {
    if (waveSource === 'internet') {
      void loadInternetWave(mood);
    }
  }, [waveSource, mood, loadInternetWave]);

  // Debounced Internet Music Search
  const runOnlineSearch = useCallback(
    async (q: string, src: OnlineSourceFilter) => {
      const reqId = ++searchReqIdRef.current;
      setOnlineSearchLoading(true);
      setOnlineSearchError(false);
      try {
        const results = await searchOnlineMusic(q, src, {
          disabledProviders,
          customSources,
        });
        if (reqId !== searchReqIdRef.current) return;
        setOnlineSearchTracks(results);
      } catch {
        if (reqId !== searchReqIdRef.current) return;
        setOnlineSearchError(true);
      } finally {
        if (reqId === searchReqIdRef.current) {
          setOnlineSearchLoading(false);
        }
      }
    },
    [disabledProviders, customSources],
  );

  useEffect(() => {
    if (activeView !== 'search' || searchScope !== 'online') return;
    const timer = window.setTimeout(() => {
      void runOnlineSearch(searchQuery, searchSourceFilter);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [activeView, searchScope, searchQuery, searchSourceFilter, runOnlineSearch]);

  // PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleTriggerPwaInstall = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      showToast(t.toastAppInstalled);
      setInstallPrompt(null);
    }
  }, [installPrompt, showToast, t.toastAppInstalled]);

  const currentTrack = useMemo(
    () => (currentTrackId ? allKnownTracksMap.get(currentTrackId) ?? null : null),
    [allKnownTracksMap, currentTrackId],
  );

  // Sync window title
  useEffect(() => {
    if (currentTrack && isPlaying) {
      document.title = `${currentTrack.title} — ${currentTrack.artist} · ${t.appName}`;
    } else {
      document.title = `${t.appName} — ${t.appTagline}`;
    }
  }, [currentTrack, isPlaying, t.appName, t.appTagline]);

  // Multi-catalog online lyrics search (LRCLib exact + fuzzy + Lyrics.ovh)
  const handleFetchOnlineLyrics = useCallback(
    async (track: Track, silent = false) => {
      setSearchingLyrics(true);
      try {
        const result = await fetchLyricsOnlineMulti(
          track.artist,
          track.title,
          track.duration > 0 ? track.duration : undefined,
        );
        if (result) {
          setLyricsOverrides((prev) => ({ ...prev, [track.id]: result.lrc }));
          if (!silent) {
            showToast(result.synced ? t.toastLyricsFoundOnline : t.toastLyricsPlainFound);
          }
        } else if (!silent) {
          showToast(t.lyricsNotFound);
        }
      } finally {
        setSearchingLyrics(false);
      }
    },
    [showToast, t.toastLyricsFoundOnline, t.toastLyricsPlainFound, t.lyricsNotFound],
  );

  // Server-side AI lyrics creation / LRC timing sync
  const handleGenerateLyrics = useCallback(
    async (track: Track, mode: 'create' | 'sync') => {
      setGeneratingLyrics(true);
      try {
        const lrc = await generateLyricsAi({
          mode,
          title: track.title,
          artist: track.artist,
          album: track.album,
          mood: track.mood,
          duration: track.duration > 0 ? track.duration : 180,
          language,
          plainLyrics: mode === 'sync' ? track.lrcText : undefined,
        });
        setLyricsOverrides((prev) => ({ ...prev, [track.id]: lrc }));
        showToast(mode === 'sync' ? t.toastLyricsSynced : t.toastLyricsGenerated);
      } catch (err) {
        if (mode === 'sync' && track.lrcText) {
          // Graceful client-side even distribution fallback when backend is unavailable
          const fallback = autoSyncPlainLyrics(track.lrcText, track.duration > 0 ? track.duration : 180);
          if (fallback) {
            setLyricsOverrides((prev) => ({ ...prev, [track.id]: fallback }));
            showToast(t.toastLyricsSynced);
            return;
          }
        }
        const msg = err instanceof Error ? err.message : '';
        showToast(msg ? `${t.toastLyricsGenError}: ${msg}` : t.toastLyricsGenError);
      } finally {
        setGeneratingLyrics(false);
      }
    },
    [language, showToast, t.toastLyricsGenerated, t.toastLyricsSynced, t.toastLyricsGenError],
  );

  useEffect(() => {
    if (
      activeView === 'lyrics' &&
      autoFetchLyrics &&
      currentTrack &&
      !currentTrack.lrcText &&
      currentTrack.source !== 'demo' &&
      !autoSearchedLyricsRef.current.has(currentTrack.id)
    ) {
      autoSearchedLyricsRef.current.add(currentTrack.id);
      void handleFetchOnlineLyrics(currentTrack, true);
    }
  }, [activeView, autoFetchLyrics, currentTrack, handleFetchOnlineLyrics]);

  // Load & play a track (from IndexedDB cache first, then demo synth or online stream URL)
  const loadAndPlayTrack = useCallback(
    async (track: Track, autoPlay = true) => {
      setIsLoadingAudio(true);
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);

      try {
        const cachedBlob = await getAudioBlob(track.id);
        if (cachedBlob) {
          await engine.loadBlob(cachedBlob, autoPlay);
          setHasLoadedSrc(true);
          return;
        }

        if (track.source === 'demo' && track.demoKey) {
          const blob = await renderDemoTrackBlob(track.demoKey);
          await engine.loadBlob(blob, autoPlay);
          setHasLoadedSrc(true);
          return;
        }

        if (track.streamUrl) {
          await engine.loadUrl(track.streamUrl, autoPlay);
          setHasLoadedSrc(true);
          return;
        }

        showToast(t.toastCacheMissing);
        setIsPlaying(false);
      } catch (err) {
        console.error('Playback error:', err);
        showToast(t.toastPlayError);
        setIsPlaying(false);
      } finally {
        setIsLoadingAudio(false);
      }
    },
    [engine, showToast, t.toastCacheMissing, t.toastPlayError],
  );

  const handleNext = useCallback(() => {
    if (queue.length === 0) return;
    if (shuffle && queue.length > 1) {
      const candidates = queue.filter((tr) => tr.id !== currentTrackId);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      if (next) void loadAndPlayTrack(next, true);
      return;
    }
    const idx = queue.findIndex((tr) => tr.id === currentTrackId);
    if (idx === -1) {
      void loadAndPlayTrack(queue[0], true);
      return;
    }
    if (idx + 1 < queue.length) {
      void loadAndPlayTrack(queue[idx + 1], true);
    } else if (repeat === 'all') {
      void loadAndPlayTrack(queue[0], true);
    } else {
      setIsPlaying(false);
    }
  }, [queue, shuffle, currentTrackId, repeat, loadAndPlayTrack]);

  const handlePrev = useCallback(() => {
    if (currentTime > 3) {
      engine.seek(0);
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    const idx = queue.findIndex((tr) => tr.id === currentTrackId);
    const prevIdx = idx <= 0 ? queue.length - 1 : idx - 1;
    void loadAndPlayTrack(queue[prevIdx], true);
  }, [currentTime, engine, queue, currentTrackId, loadAndPlayTrack]);

  const handleNextRef = useRef(handleNext);
  handleNextRef.current = handleNext;
  const repeatRef = useRef(repeat);
  repeatRef.current = repeat;

  useEffect(() => {
    const audio = engine.element;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        void engine.play();
      } else {
        handleNextRef.current();
      }
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, [engine]);

  // Windows Media Session API
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      artwork: currentTrack.coverUrl ? [{ src: currentTrack.coverUrl }] : [],
    });
    navigator.mediaSession.setActionHandler('play', () => void engine.play());
    navigator.mediaSession.setActionHandler('pause', () => engine.pause());
    navigator.mediaSession.setActionHandler('previoustrack', handlePrev);
    navigator.mediaSession.setActionHandler('nexttrack', handleNext);
  }, [currentTrack, engine, handlePrev, handleNext]);

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack) {
      const pool = waveSource === 'internet' && internetWaveTracks.length > 0 ? internetWaveTracks : savedTracks;
      if (pool.length > 0) {
        setQueue(pool);
        void loadAndPlayTrack(pool[0], true);
      }
      return;
    }
    if (!hasLoadedSrc) {
      void loadAndPlayTrack(currentTrack, true);
      return;
    }
    if (isPlaying) engine.pause();
    else void engine.play();
  }, [currentTrack, waveSource, internetWaveTracks, savedTracks, hasLoadedSrc, isPlaying, engine, loadAndPlayTrack]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        engine.seek(currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        engine.seek(Math.max(0, currentTime - 5));
      } else if (e.code === 'KeyM') {
        setMuted((m) => !m);
      } else if (e.code === 'KeyL') {
        if (activeView === 'lyrics') navigate('home');
        else navigate('lyrics');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, engine, currentTime, activeView, navigate]);

  const handlePlayTrack = useCallback(
    (track: Track, list: Track[]) => {
      setQueue(list);
      if (track.id === currentTrackId && hasLoadedSrc) {
        if (isPlaying) engine.pause();
        else void engine.play();
        return;
      }
      void loadAndPlayTrack(track, true);
    },
    [currentTrackId, hasLoadedSrc, isPlaying, engine, loadAndPlayTrack],
  );

  const handleShufflePlay = useCallback(
    (list: Track[]) => {
      if (list.length === 0) return;
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      setShuffle(true);
      setQueue(copy);
      void loadAndPlayTrack(copy[0], true);
    },
    [loadAndPlayTrack],
  );

  const handleStartWave = useCallback(() => {
    const pool =
      waveSource === 'internet'
        ? internetWaveTracks
        : mood === 'all'
          ? savedTracks
          : savedTracks.filter((tr) => tr.mood === mood);

    if (pool.length === 0) return;
    if (isPlaying && pool.some((tr) => tr.id === currentTrackId)) {
      engine.pause();
      return;
    }
    if (currentTrackId && hasLoadedSrc && pool.some((tr) => tr.id === currentTrackId)) {
      void engine.play();
      return;
    }
    setQueue(pool);
    void loadAndPlayTrack(pool[0], true);
  }, [waveSource, internetWaveTracks, mood, savedTracks, isPlaying, currentTrackId, hasLoadedSrc, engine, loadAndPlayTrack]);

  // Cache / Download into player library
  const handleToggleCache = useCallback(
    async (track: Track) => {
      if (cachedIds.has(track.id)) {
        if (track.source === 'local') {
          showToast(t.toastLocalKeptInCache);
          return;
        }
        await deleteAudioBlob(track.id);
        await refreshCacheStats();
        showToast(`«${track.title}» ${t.toastRemovedFromCache}`);
        return;
      }

      setCachingIds((prev) => new Set(prev).add(track.id));
      try {
        if (track.source === 'demo' && track.demoKey) {
          const blob = await renderDemoTrackBlob(track.demoKey);
          await putAudioBlob(track.id, blob);
          await refreshCacheStats();
          showToast(`«${track.title}» ${t.toastAddedToCache}`);
        } else if (track.source === 'online' && track.streamUrl) {
          if (track.isLive) {
            showToast(t.toastLiveNoDownload);
            return;
          }
          const blob = await downloadTrackAudioBlob(track);
          await putAudioBlob(track.id, blob);
          // Permanently save metadata in localTracks so it appears in Library & Saved Wave
          const savedCopy: Track = {
            ...track,
            source: 'local',
            fileSize: blob.size,
            addedAt: Date.now(),
          };
          setLocalTracks((prev) =>
            prev.some((item) => item.id === savedCopy.id) ? prev : [savedCopy, ...prev],
          );
          await refreshCacheStats();
          showToast(`«${track.title}» ${t.toastDownloadedToLibrary}`);
        }
      } catch {
        showToast(track.source === 'online' ? t.toastDownloadError : t.toastCacheError);
      } finally {
        setCachingIds((prev) => {
          const next = new Set(prev);
          next.delete(track.id);
          return next;
        });
      }
    },
    [
      cachedIds,
      refreshCacheStats,
      showToast,
      t.toastLocalKeptInCache,
      t.toastRemovedFromCache,
      t.toastAddedToCache,
      t.toastDownloadedToLibrary,
      t.toastDownloadError,
      t.toastCacheError,
    ],
  );

  // Download audio file directly to user's computer
  const handleDownloadToDisk = useCallback(
    async (track: Track) => {
      if (track.isLive) {
        showToast(t.toastLiveNoDownload);
        return;
      }
      try {
        let blob = await getAudioBlob(track.id);
        if (!blob) {
          if (track.source === 'demo' && track.demoKey) {
            blob = await renderDemoTrackBlob(track.demoKey);
          } else if (track.streamUrl) {
            blob = await downloadTrackAudioBlob(track);
          }
        }
        if (!blob) throw new Error('No blob');
        triggerDiskDownload(blob, track);
        showToast(t.toastDiskSaved);
      } catch {
        showToast(t.toastDiskSaveError);
      }
    },
    [showToast, t.toastDiskSaved, t.toastDiskSaveError, t.toastLiveNoDownload],
  );

  const handleCacheAll = useCallback(async () => {
    const toCache = savedTracks.filter((tr) => !cachedIds.has(tr.id) && tr.source === 'demo' && tr.demoKey);
    if (toCache.length === 0) return;
    setIsCachingAll(true);
    try {
      for (const track of toCache) {
        const blob = await renderDemoTrackBlob(track.demoKey!);
        await putAudioBlob(track.id, blob);
      }
      await refreshCacheStats();
      showToast(`${t.toastCachedCount}: ${t.formatTracks(toCache.length)}`);
    } catch {
      showToast(t.toastCacheError);
    } finally {
      setIsCachingAll(false);
    }
  }, [savedTracks, cachedIds, refreshCacheStats, showToast, t]);

  const handleClearCache = useCallback(async () => {
    const keepLocal = new Set(localTracks.map((tr) => tr.id));
    await clearAudioCache(keepLocal);
    await refreshCacheStats();
    showToast(keepLocal.size > 0 ? t.toastCacheClearedKept : t.toastCacheClearedAll);
  }, [localTracks, refreshCacheStats, showToast, t.toastCacheClearedKept, t.toastCacheClearedAll]);

  // Import local audio & .lrc files
  const importFiles = useCallback(
    async (fileList: File[]) => {
      const audioFiles = fileList.filter(isSupportedAudioFile);
      const lrcFiles = fileList.filter(isLrcFile);

      if (audioFiles.length === 0 && lrcFiles.length === 0) {
        showToast(t.toastSupportedFormats);
        return;
      }

      const lrcMap = new Map<string, string>();
      for (const lrc of lrcFiles) {
        const base = lrc.name.replace(/\.lrc$/i, '').toLowerCase();
        lrcMap.set(base, await lrc.text());
      }

      if (lrcFiles.length > 0 && audioFiles.length === 0 && currentTrack) {
        const text = await lrcFiles[0].text();
        setLyricsOverrides((prev) => ({ ...prev, [currentTrack.id]: text }));
        showToast(`${t.toastLyricsLoaded}: «${currentTrack.title}»`);
        return;
      }

      const created: Track[] = [];
      for (let i = 0; i < audioFiles.length; i++) {
        const file = audioFiles[i];
        const id = `local-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`;
        const fallback = parseFileNameFallback(file.name);
        const meta = await extractAudioMetadata(file);
        const format = detectAudioFormat(file.name, file.type);

        let trackDuration = meta.duration ?? 0;
        if (!trackDuration) {
          trackDuration = await new Promise<number>((resolve) => {
            const tmp = new Audio();
            const url = URL.createObjectURL(file);
            tmp.preload = 'metadata';
            tmp.onloadedmetadata = () => {
              const d = Number.isFinite(tmp.duration) ? tmp.duration : 0;
              URL.revokeObjectURL(url);
              resolve(d);
            };
            tmp.onerror = () => {
              URL.revokeObjectURL(url);
              resolve(0);
            };
            tmp.src = url;
          });
        }

        const bitrateKbps =
          trackDuration > 0 ? Math.round((file.size * 8) / trackDuration / 1000) : undefined;
        const baseName = file.name.replace(/\.[^/.]+$/, '').toLowerCase();
        const matchedLrc = lrcMap.get(baseName) ?? meta.lyrics;

        const track: Track = {
          id,
          title: meta.title || fallback.title,
          artist: meta.artist || fallback.artist,
          album: meta.album || t.unknownAlbum,
          year: meta.year,
          duration: trackDuration,
          format,
          sampleRate: meta.sampleRate,
          bitDepth: meta.bitDepth,
          bitrateKbps,
          channels: meta.channels,
          fileSize: file.size,
          coverUrl: meta.coverDataUrl,
          accentColor: LOCAL_ACCENTS[(localTracks.length + i) % LOCAL_ACCENTS.length],
          mood: 'focus',
          source: 'local',
          lrcText: matchedLrc,
          addedAt: Date.now() + i,
        };

        await putAudioBlob(id, file);
        created.push(track);
      }

      if (created.length > 0) {
        setLocalTracks((prev) => [...created, ...prev]);
        await refreshCacheStats();
        showToast(`${t.toastImportedCount}: ${t.formatTracks(created.length)}`);
        if (!isPlaying) {
          setQueue((prev) => [...created, ...prev]);
          void loadAndPlayTrack(created[0], true);
        }
      }
    },
    [currentTrack, isPlaying, loadAndPlayTrack, localTracks.length, refreshCacheStats, showToast, t],
  );

  // Electron file-open hook
  useEffect(() => {
    const off = window.volnaDesktop?.onOpenFiles?.((files) => {
      const converted = files.map((f) => new File([f.buffer], f.name));
      void importFiles(converted);
    });
    return () => off?.();
  }, [importFiles]);

  const handleDeleteLocalTrack = useCallback(
    async (trackId: string) => {
      setLocalTracks((prev) => prev.filter((tr) => tr.id !== trackId));
      setPlaylists((prev) =>
        prev.map((pl) => ({ ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) })),
      );
      setLikedIdsList((prev) => prev.filter((id) => id !== trackId));
      setQueue((prev) => prev.filter((tr) => tr.id !== trackId));
      await deleteAudioBlob(trackId);
      await refreshCacheStats();
      showToast(t.toastTrackDeleted);
    },
    [refreshCacheStats, showToast, t.toastTrackDeleted],
  );

  // Likes & Playlists
  const handleToggleLike = useCallback((trackId: string) => {
    setLikedIdsList((prev) =>
      prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId],
    );
  }, []);

  const handleAddToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.trackIds.includes(trackId)) return pl;
          return { ...pl, trackIds: [...pl.trackIds, trackId] };
        }),
      );
      const target = playlists.find((p) => p.id === playlistId);
      if (target) showToast(`${t.toastAddedToPlaylist}: «${target.name}»`);
    },
    [playlists, showToast, t.toastAddedToPlaylist],
  );

  const handleRemoveFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) } : pl,
      ),
    );
  }, []);

  const handleSubmitPlaylist = useCallback(
    (name: string, description: string, coverColor: string) => {
      if (editingPlaylist) {
        setPlaylists((prev) =>
          prev.map((pl) =>
            pl.id === editingPlaylist.id ? { ...pl, name, description, coverColor } : pl,
          ),
        );
        setEditingPlaylist(null);
        showToast(t.toastPlaylistUpdated);
        return;
      }

      const newPl: Playlist = {
        id: `pl-${Date.now()}`,
        name,
        description,
        trackIds: pendingTrackForPlaylist ? [pendingTrackForPlaylist] : [],
        coverColor,
        createdAt: Date.now(),
      };
      setPlaylists((prev) => [...prev, newPl]);
      setPendingTrackForPlaylist(null);
      navigate('playlist', newPl.id);
      showToast(`${t.toastPlaylistCreated}: «${name}»`);
    },
    [editingPlaylist, pendingTrackForPlaylist, navigate, showToast, t.toastPlaylistUpdated, t.toastPlaylistCreated],
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      navigate('home');
      showToast(t.toastPlaylistDeleted);
    },
    [navigate, showToast, t.toastPlaylistDeleted],
  );

  const handleUpdateLyrics = useCallback(
    (trackId: string, lrcText: string) => {
      setLyricsOverrides((prev) => ({ ...prev, [trackId]: lrcText }));
      showToast(t.toastLyricsSaved);
    },
    [showToast, t.toastLyricsSaved],
  );

  // EQ custom presets
  const handleSavePreset = useCallback(
    (name: string) => {
      const preset: EqPreset = {
        id: `custom-${Date.now()}`,
        name,
        gains: [...eqSettings.gains],
        preamp: eqSettings.preamp,
        isCustom: true,
      };
      setCustomPresets((prev) => [...prev, preset]);
      setEqSettings((prev) => ({ ...prev, activePresetId: preset.id }));
      showToast(`${t.toastPresetSaved}: «${name}»`);
    },
    [eqSettings, showToast, t.toastPresetSaved],
  );

  const handleDeletePreset = useCallback((id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
    setEqSettings((prev) =>
      prev.activePresetId === id ? { ...prev, activePresetId: 'custom' } : prev,
    );
  }, []);

  // Library search results
  const librarySearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedTracks;
    return savedTracks.filter(
      (tr) =>
        tr.title.toLowerCase().includes(q) ||
        tr.artist.toLowerCase().includes(q) ||
        tr.album.toLowerCase().includes(q) ||
        tr.format.toLowerCase().includes(q) ||
        (tr.lrcText && tr.lrcText.toLowerCase().includes(q)),
    );
  }, [savedTracks, searchQuery]);

  const likedTracks = useMemo(
    () =>
      likedIdsList
        .map((id) => allKnownTracksMap.get(id))
        .filter((tr): tr is Track => Boolean(tr)),
    [likedIdsList, allKnownTracksMap],
  );

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activePlaylistId) ?? null,
    [playlists, activePlaylistId],
  );

  const activePlaylistTracks = useMemo(() => {
    if (!activePlaylist) return [];
    return activePlaylist.trackIds
      .map((id) => allKnownTracksMap.get(id))
      .filter((tr): tr is Track => Boolean(tr));
  }, [activePlaylist, allKnownTracksMap]);

  const handlePlayPlaylist = useCallback(
    (pl: Playlist) => {
      const list = pl.trackIds
        .map((id) => allKnownTracksMap.get(id))
        .filter((tr): tr is Track => Boolean(tr));
      if (list.length > 0) handlePlayTrack(list[0], list);
    },
    [allKnownTracksMap, handlePlayTrack],
  );

  const openCreatePlaylistWithTrack = (trackId: string) => {
    setEditingPlaylist(null);
    setPendingTrackForPlaylist(trackId);
    setPlaylistModalOpen(true);
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col bg-[var(--v-bg)] text-[var(--v-text)] relative"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingFiles) setIsDraggingFiles(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFiles(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) void importFiles(files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".flac,.mp3,.wav,.ogg,.m4a,.aac,.opus,.lrc,audio/*"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) void importFiles(files);
          e.target.value = '';
        }}
        className="hidden"
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          t={t}
          activeView={activeView}
          activePlaylistId={activePlaylistId}
          playlists={playlists}
          likedCount={likedIds.size}
          cachedCount={cachedIds.size}
          onNavigate={(view, plId) => navigate(view, plId ?? null)}
          onCreatePlaylist={() => {
            setEditingPlaylist(null);
            setPendingTrackForPlaylist(null);
            setPlaylistModalOpen(true);
          }}
          onImportFiles={() => fileInputRef.current?.click()}
          isElectron={isElectron}
        />

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[var(--v-bg)]">
          <header
            className={`h-14 shrink-0 px-6 border-b border-[var(--v-border)] flex items-center justify-between gap-6 ${
              isElectron ? 'electron-drag' : ''
            }`}
          >
            <div className="flex items-center gap-3 flex-1 max-w-lg min-w-0 electron-no-drag">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={historyIdx <= 0}
                  onClick={() => setHistoryIdx((i) => Math.max(0, i - 1))}
                  aria-label={t.back}
                  className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={historyIdx >= history.length - 1}
                  onClick={() => setHistoryIdx((i) => Math.min(history.length - 1, i + 1))}
                  aria-label={t.forward}
                  className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] disabled:opacity-30 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[var(--v-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => {
                    if (activeView !== 'search') navigate('search');
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (activeView !== 'search') navigate('search');
                  }}
                  placeholder={t.searchPlaceholder}
                  className="w-full h-9 pl-9 pr-8 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] text-[var(--v-text)] placeholder:text-[var(--v-text-muted)] focus:border-[var(--v-accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t.clearSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 electron-no-drag">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-4 rounded-lg border border-[var(--v-border)] bg-[var(--v-active)] hover:bg-[var(--v-track-bg)] text-[var(--v-text)] text-[13px] font-medium whitespace-nowrap transition-colors"
              >
                {t.addMusic}
              </button>

              {isElectron && (
                <div className="flex items-center ml-2 border-l border-[var(--v-border)] pl-2">
                  <button
                    type="button"
                    onClick={() => window.volnaDesktop?.minimize?.()}
                    aria-label={t.minimize}
                    className="w-9 h-8 rounded flex items-center justify-center text-[var(--v-text-muted)] hover:bg-[var(--v-active)] hover:text-[var(--v-text)]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.volnaDesktop?.maximize?.()}
                    aria-label={t.maximize}
                    className="w-9 h-8 rounded flex items-center justify-center text-[var(--v-text-muted)] hover:bg-[var(--v-active)] hover:text-[var(--v-text)]"
                  >
                    <Square className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.volnaDesktop?.close?.()}
                    aria-label={t.close}
                    className="w-9 h-8 rounded flex items-center justify-center text-[var(--v-text-muted)] hover:bg-[#DC2626] hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto min-h-0">
            {activeView === 'home' && (
              <HomeView
                t={t}
                tracks={savedTracks}
                internetWaveTracks={internetWaveTracks}
                internetWaveLoading={internetWaveLoading}
                internetWaveError={internetWaveError}
                waveSource={waveSource}
                onWaveSourceChange={setWaveSource}
                onRefreshInternetWave={() => void loadInternetWave(mood)}
                playlists={playlists}
                mood={mood}
                onMoodChange={setMood}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                likedIds={likedIds}
                cachedIds={cachedIds}
                cachingIds={cachingIds}
                onStartWave={handleStartWave}
                onPlayTrack={handlePlayTrack}
                onOpenLiked={() => navigate('liked')}
                onOpenCache={() => navigate('cache')}
                onOpenPlaylist={(id) => navigate('playlist', id)}
                onPlayPlaylist={handlePlayPlaylist}
                onToggleLike={handleToggleLike}
                onToggleCache={handleToggleCache}
                onDownloadToDisk={handleDownloadToDisk}
                onAddToPlaylist={handleAddToPlaylist}
                onDeleteLocalTrack={handleDeleteLocalTrack}
                onCreatePlaylistWithTrack={openCreatePlaylistWithTrack}
                onImportFiles={() => fileInputRef.current?.click()}
              />
            )}

            {activeView === 'search' && (
              <SearchView
                t={t}
                query={searchQuery}
                scope={searchScope}
                onScopeChange={setSearchScope}
                sourceFilter={searchSourceFilter}
                onSourceFilterChange={setSearchSourceFilter}
                disabledProviders={disabledProviders}
                customSources={customSources}
                onlineTracks={onlineSearchTracks}
                onlineLoading={onlineSearchLoading}
                onlineError={onlineSearchError}
                onRetryOnline={() => void runOnlineSearch(searchQuery, searchSourceFilter)}
                libraryTracks={librarySearchResults}
                currentTrackId={currentTrackId}
                isPlaying={isPlaying}
                likedIds={likedIds}
                cachedIds={cachedIds}
                cachingIds={cachingIds}
                playlists={playlists}
                onPlayTrack={handlePlayTrack}
                onToggleLike={handleToggleLike}
                onToggleCache={handleToggleCache}
                onDownloadToDisk={handleDownloadToDisk}
                onAddToPlaylist={handleAddToPlaylist}
                onDeleteLocalTrack={handleDeleteLocalTrack}
                onCreatePlaylistWithTrack={openCreatePlaylistWithTrack}
              />
            )}

            {activeView === 'library' && (
              <PlaylistView
                t={t}
                mode="library"
                tracks={savedTracks}
                allPlaylists={playlists}
                currentTrackId={currentTrackId}
                isPlaying={isPlaying}
                likedIds={likedIds}
                cachedIds={cachedIds}
                cachingIds={cachingIds}
                onPlayTrack={handlePlayTrack}
                onShufflePlay={handleShufflePlay}
                onToggleLike={handleToggleLike}
                onToggleCache={handleToggleCache}
                onDownloadToDisk={handleDownloadToDisk}
                onAddToPlaylist={handleAddToPlaylist}
                onDeleteLocalTrack={handleDeleteLocalTrack}
                onCreatePlaylistWithTrack={openCreatePlaylistWithTrack}
                onImportFiles={() => fileInputRef.current?.click()}
              />
            )}

            {activeView === 'liked' && (
              <PlaylistView
                t={t}
                mode="liked"
                tracks={likedTracks}
                allPlaylists={playlists}
                currentTrackId={currentTrackId}
                isPlaying={isPlaying}
                likedIds={likedIds}
                cachedIds={cachedIds}
                cachingIds={cachingIds}
                onPlayTrack={handlePlayTrack}
                onShufflePlay={handleShufflePlay}
                onToggleLike={handleToggleLike}
                onToggleCache={handleToggleCache}
                onDownloadToDisk={handleDownloadToDisk}
                onAddToPlaylist={handleAddToPlaylist}
                onDeleteLocalTrack={handleDeleteLocalTrack}
                onCreatePlaylistWithTrack={openCreatePlaylistWithTrack}
              />
            )}

            {activeView === 'playlist' && (
              <PlaylistView
                t={t}
                mode="playlist"
                playlist={activePlaylist}
                tracks={activePlaylistTracks}
                allPlaylists={playlists}
                currentTrackId={currentTrackId}
                isPlaying={isPlaying}
                likedIds={likedIds}
                cachedIds={cachedIds}
                cachingIds={cachingIds}
                onPlayTrack={handlePlayTrack}
                onShufflePlay={handleShufflePlay}
                onToggleLike={handleToggleLike}
                onToggleCache={handleToggleCache}
                onDownloadToDisk={handleDownloadToDisk}
                onAddToPlaylist={handleAddToPlaylist}
                onRemoveFromPlaylist={handleRemoveFromPlaylist}
                onCreatePlaylistWithTrack={openCreatePlaylistWithTrack}
                onEditPlaylist={(pl) => {
                  setEditingPlaylist(pl);
                  setPlaylistModalOpen(true);
                }}
                onDeletePlaylist={handleDeletePlaylist}
              />
            )}

            {activeView === 'equalizer' && (
              <EqualizerView
                t={t}
                themeColors={themeColors}
                settings={eqSettings}
                customPresets={customPresets}
                isPlaying={isPlaying}
                engine={engine}
                onChange={setEqSettings}
                onSavePreset={handleSavePreset}
                onDeletePreset={handleDeletePreset}
              />
            )}

            {activeView === 'cache' && (
              <CacheView
                t={t}
                allTracks={savedTracks}
                stats={cacheStats}
                currentTrackId={currentTrackId}
                isPlaying={isPlaying}
                likedIds={likedIds}
                cachedIds={cachedIds}
                cachingIds={cachingIds}
                isCachingAll={isCachingAll}
                playlists={playlists}
                onCacheAll={() => void handleCacheAll()}
                onClearCache={() => void handleClearCache()}
                onPlayTrack={handlePlayTrack}
                onToggleLike={handleToggleLike}
                onToggleCache={handleToggleCache}
                onDownloadToDisk={handleDownloadToDisk}
                onAddToPlaylist={handleAddToPlaylist}
                onDeleteLocalTrack={handleDeleteLocalTrack}
                onCreatePlaylistWithTrack={openCreatePlaylistWithTrack}
              />
            )}

            {activeView === 'lyrics' && (
              <LyricsView
                t={t}
                track={currentTrack}
                currentTime={currentTime}
                isPlaying={isPlaying}
                searchingOnline={searchingLyrics}
                generatingAi={generatingLyrics}
                getPlaybackTime={() => engine.element.currentTime}
                getFrequencyData={(target) => engine.getFrequencyData(target)}
                onSeek={(time) => engine.seek(time)}
                onUpdateLyrics={handleUpdateLyrics}
                onFetchOnlineLyrics={(tr) => void handleFetchOnlineLyrics(tr, false)}
                onGenerateLyrics={(tr, mode) => void handleGenerateLyrics(tr, mode)}
                onClose={() => {
                  if (historyIdx > 0) setHistoryIdx((i) => i - 1);
                  else navigate('home');
                }}
              />
            )}

            {activeView === 'settings' && (
              <SettingsView
                t={t}
                language={language}
                onLanguageChange={setLanguage}
                styleConfig={styleConfig}
                customStyles={customStyles}
                onStyleChange={setStyleConfig}
                onSaveStyle={(name) => {
                  const next: StylePreset = {
                    id: `style-${Date.now()}`,
                    name,
                    style: { ...styleConfig, colors: { ...styleConfig.colors } },
                    isCustom: true,
                  };
                  setCustomStyles((prev) => [...prev, next]);
                  showToast(`${t.toastThemeSaved}: «${name}»`);
                }}
                onDeleteStyle={(id) => {
                  setCustomStyles((prev) => prev.filter((item) => item.id !== id));
                }}
                onResetStyle={() => {
                  setStyleConfig({
                    ...DEFAULT_STYLE_CONFIG,
                    colors: { ...DEFAULT_THEME_COLORS },
                  });
                  showToast(t.toastThemeReset);
                }}
                disabledProviders={disabledProviders}
                onToggleProvider={(id) => {
                  setDisabledProviders((prev) =>
                    prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
                  );
                }}
                customSources={customSources}
                onAddCustomSource={(src) => {
                  const next: CustomMusicSource = {
                    ...src,
                    id: `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    enabled: true,
                    addedAt: Date.now(),
                  };
                  setCustomSources((prev) => [next, ...prev]);
                }}
                onToggleCustomSource={(id) => {
                  setCustomSources((prev) =>
                    prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
                  );
                }}
                onDeleteCustomSource={(id) => {
                  setCustomSources((prev) => prev.filter((s) => s.id !== id));
                }}
                sourceHealthMap={sourceHealthMap}
                onUpdateSourceHealth={(key, result) => {
                  setSourceHealthMap((prev) => ({ ...prev, [key]: result }));
                }}
                onNotify={showToast}
                defaultOnlineSource={defaultOnlineSource}
                onDefaultOnlineSourceChange={(src) => {
                  setDefaultOnlineSource(src);
                  setSearchSourceFilter(src);
                }}
                defaultWaveSource={waveSource}
                onDefaultWaveSourceChange={setWaveSource}
                autoFetchLyrics={autoFetchLyrics}
                onAutoFetchLyricsChange={setAutoFetchLyrics}
                installPrompt={installPrompt}
                onTriggerPwaInstall={handleTriggerPwaInstall}
                isElectron={isElectron}
              />
            )}
          </main>
        </div>

        {queueOpen && (
          <QueuePanel
            t={t}
            queue={queue}
            currentTrack={currentTrack}
            onSelectTrack={(track) => void loadAndPlayTrack(track, true)}
            onRemoveFromQueue={(index) =>
              setQueue((prev) => prev.filter((_, idx) => idx !== index))
            }
            onClose={() => setQueueOpen(false)}
          />
        )}
      </div>

      <PlayerBar
        t={t}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        isLoading={isLoadingAudio}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        muted={muted}
        shuffle={shuffle}
        repeat={repeat}
        isLiked={currentTrack ? likedIds.has(currentTrack.id) : false}
        isCached={currentTrack ? cachedIds.has(currentTrack.id) : false}
        isCaching={currentTrack ? cachingIds.has(currentTrack.id) : false}
        lyricsOpen={activeView === 'lyrics'}
        eqOpen={activeView === 'equalizer'}
        eqEnabled={eqSettings.enabled}
        queueOpen={queueOpen}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={(time) => {
          engine.seek(time);
          setCurrentTime(time);
        }}
        onVolumeChange={(v) => {
          setVolume(v);
          if (muted && v > 0) setMuted(false);
        }}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={() =>
          setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
        }
        onToggleLike={() => currentTrack && handleToggleLike(currentTrack.id)}
        onToggleCache={() => currentTrack && void handleToggleCache(currentTrack)}
        onToggleLyrics={() => {
          if (activeView === 'lyrics') {
            if (historyIdx > 0) setHistoryIdx((i) => i - 1);
            else navigate('home');
          } else {
            navigate('lyrics');
          }
        }}
        onOpenEq={() => navigate(activeView === 'equalizer' ? 'home' : 'equalizer')}
        onToggleQueue={() => setQueueOpen((q) => !q)}
      />

      <PlaylistModal
        t={t}
        open={playlistModalOpen}
        editingPlaylist={editingPlaylist}
        onClose={() => {
          setPlaylistModalOpen(false);
          setEditingPlaylist(null);
          setPendingTrackForPlaylist(null);
        }}
        onSubmit={handleSubmitPlaylist}
      />

      {isDraggingFiles && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-[var(--v-bg)]/85 backdrop-blur-xs flex items-center justify-center p-8">
          <div className="w-full max-w-lg rounded-2xl border-2 border-dashed border-[var(--v-accent)] bg-[var(--v-surface)] p-12 text-center">
            <Upload className="w-10 h-10 text-[var(--v-accent)] mx-auto mb-3" />
            <p className="text-[20px] font-bold text-[var(--v-text)]">{t.toastDropTitle}</p>
            <p className="mt-1.5 text-[14px] text-[var(--v-text-muted)]">{t.toastDropSubtitle}</p>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[102px] left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[var(--v-text)] text-[13.5px] font-medium shadow-2xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
