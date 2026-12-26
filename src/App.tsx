import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, PanelLeft, Search, Square, Upload, X } from 'lucide-react';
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
import { readCustomFonts } from './components/ThemeEditor';
import {
  TrackMetadataEditor,
  type BatchMetadataPatch,
} from './components/TrackMetadataEditor';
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
  TrackMetadataOverride,
  TrackMetadataRecord,
  ViewId,
  WaveFilters,
  WaveSource,
} from './types/audio';
import { VolnaAudioEngine } from './utils/audioEngine';
import {
  deleteTrackMetadata,
  getAllTrackMetadata,
  putTrackMetadata,
  putTrackMetadataBatch,
} from './utils/cacheDb';
import {
  clearDownloadedTracks,
  deleteDownloadedTrack,
  getDownloadedTrackUrl,
  getDownloadsStats,
  openDownloadsFolder,
  readDownloadedTrackBlob,
  saveDownloadedTrack,
} from './utils/diskStorage';
import {
  applyMetadataRecord,
  captureOriginalSnapshot,
  exportTrackWithTags,
  getMediaMimeFromCoverUrl,
  triggerBlobDownload,
} from './utils/metadataEditor';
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
  matchesWaveFilters,
  searchOnlineMusic,
  triggerDiskDownload,
} from './utils/onlineMusic';
import {
  exportPlaylistJson,
  exportPlaylistM3u,
  matchPlaylistEntries,
  parsePlaylistFile,
} from './utils/playlistBackup';
import {
  GITHUB_RELEASES_FALLBACK_URL,
  checkForAppUpdate,
  getBundledAppVersion,
  getCurrentAppVersion,
  openExternalUrl,
  type UpdateInfo,
} from './utils/updateChecker';
import {
  getCustomBackgroundBlob,
  getFontBlob,
  injectGoogleFontStylesheet,
  loadFontFaceFromBuffer,
  setActiveUploadedBgCss,
} from './utils/styleAssetsDb';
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
  sidebarCollapsed: 'volna_sidebar_collapsed_v1',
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

async function collectDroppedFiles(dataTransfer: DataTransfer): Promise<File[]> {
  const items = Array.from(dataTransfer.items ?? []);
  const entries = items
    .map((item) =>
      typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null,
    )
    .filter((entry): entry is FileSystemEntry => entry !== null);

  if (entries.length === 0) {
    return Array.from(dataTransfer.files);
  }

  const collected: File[] = [];
  const readEntry = async (entry: FileSystemEntry, depth: number): Promise<void> => {
    if (depth > 8 || collected.length >= 2000) return;
    if (entry.isFile) {
      const file = await new Promise<File | null>((resolve) => {
        (entry as FileSystemFileEntry).file(resolve, () => resolve(null));
      });
      if (file) collected.push(file);
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      let batch: FileSystemEntry[] = [];
      do {
        batch = await new Promise<FileSystemEntry[]>((resolve) => {
          reader.readEntries(resolve, () => resolve([]));
        });
        for (const child of batch) {
          await readEntry(child, depth + 1);
          if (collected.length >= 2000) return;
        }
      } while (batch.length > 0);
    }
  };

  for (const entry of entries) {
    await readEntry(entry, 0);
  }
  return collected;
}

export function App() {
  const isElectron = Boolean(window.volnaDesktop?.isElectron);
  const [minimizeToTray, setMinimizeToTray] = useState(true);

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

  // Persisted collections (filter out any legacy demo items)
  const [localTracks, setLocalTracks] = useState<Track[]>(() =>
    readJson<Track[]>(STORAGE_KEYS.localTracks, []).filter(
      (tr) => tr.source !== 'demo' && !tr.id.startsWith('demo-'),
    ),
  );
  const [lyricsOverrides, setLyricsOverrides] = useState<Record<string, string>>(() =>
    readJson<Record<string, string>>(STORAGE_KEYS.lyricsOverrides, {}),
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() =>
    readJson<Playlist[]>(STORAGE_KEYS.playlists, []).map((pl) => ({
      ...pl,
      trackIds: pl.trackIds.filter((id) => !id.startsWith('demo-')),
    })),
  );
  const [likedIdsList, setLikedIdsList] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.liked, []).filter((id) => !id.startsWith('demo-')),
  );
  const [eqSettings, setEqSettings] = useState<EqSettings>(() =>
    readJson<EqSettings>(STORAGE_KEYS.eq, DEFAULT_EQ_SETTINGS),
  );
  const [customPresets, setCustomPresets] = useState<EqPreset[]>(() =>
    readJson<EqPreset[]>(STORAGE_KEYS.presets, []),
  );
  const [metadataMap, setMetadataMap] = useState<Record<string, TrackMetadataRecord>>({});
  const [editorTracks, setEditorTracks] = useState<Track[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);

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

  // Combined saved library (local imported + downloaded online tracks)
  // Merged with IndexedDB metadata overrides (covers, tags, gain, trim, accents)
  const savedTracks = useMemo<Track[]>(() => {
    return localTracks.map((tr) => {
      const withMeta = applyMetadataRecord(tr, metadataMap[tr.id]);
      if (withMeta.hasCustomMetadata && metadataMap[tr.id]?.edited.lrcText !== undefined) {
        return withMeta;
      }
      return lyricsOverrides[tr.id] !== undefined
        ? { ...withMeta, lrcText: lyricsOverrides[tr.id] }
        : withMeta;
    });
  }, [localTracks, lyricsOverrides, metadataMap]);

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
    // Saved tracks override online entries with same ID (e.g. after downloading / editing)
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

  // Downloads state (disk-backed with no quota cap)
  const [cacheStats, setCacheStats] = useState<CacheStats>({
    count: 0,
    totalBytes: 0,
    cachedIds: [],
  });
  const [cachingIds, setCachingIds] = useState<Set<string>>(new Set());
  const cachedIds = useMemo(() => new Set(cacheStats.cachedIds), [cacheStats.cachedIds]);
  const cachedIdsRef = useRef(cachedIds);
  cachedIdsRef.current = cachedIds;

  // UI state
  const [mood, setMood] = useState<MoodFilter>('all');
  const [waveFilters, setWaveFilters] = useState<WaveFilters>({
    genre: 'all',
    vibe: 'all',
    russianOnly: false,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [queueOpen, setQueueOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.sidebarCollapsed, false),
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [pendingTrackForPlaylist, setPendingTrackForPlaylist] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [searchingLyrics, setSearchingLyrics] = useState(false);
  const [generatingLyrics, setGeneratingLyrics] = useState(false);
  const [lyricsNotFoundIds, setLyricsNotFoundIds] = useState<Set<string>>(() => new Set());
  const autoSearchedLyricsRef = useRef<Set<string>>(new Set());
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo>(() => ({
    status: 'idle',
    currentVersion: getBundledAppVersion(),
    latestVersion: null,
    releaseUrl: GITHUB_RELEASES_FALLBACK_URL,
  }));
  const [updateDismissed, setUpdateDismissed] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sidebarCollapsed, JSON.stringify(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSidebarOpen]);

  const [sleepTimerMode, setSleepTimerMode] = useState<'off' | 'end' | number>('off');
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const sleepTimerModeRef = useRef<'off' | 'end' | number>('off');
  sleepTimerModeRef.current = sleepTimerMode;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const playlistFileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const handleCheckUpdate = useCallback(
    async (manual = false) => {
      const currentVersion = await getCurrentAppVersion();
      setUpdateInfo((prev) => ({ ...prev, status: 'checking', currentVersion }));
      const result = await checkForAppUpdate(currentVersion);
      setUpdateInfo(result);
      if (result.status === 'outdated') {
        if (manual) setUpdateDismissed(false);
      } else if (manual) {
        showToast(
          result.status === 'up-to-date'
            ? 'Установлена актуальная версия'
            : result.error
              ? `Не удалось проверить обновления: ${result.error}`
              : 'Не удалось проверить обновления',
        );
      }
    },
    [showToast],
  );

  useEffect(() => {
    void handleCheckUpdate(false);
    // Run once on startup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshCacheStats = useCallback(async () => {
    const stats = await getDownloadsStats();
    setCacheStats(stats);
  }, []);

  useEffect(() => {
    void refreshCacheStats();
    void getAllTrackMetadata().then((map) => setMetadataMap(map));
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

  // Hydrate persisted custom fonts and uploaded background blob on startup
  useEffect(() => {
    const fonts = readCustomFonts();
    for (const entry of fonts) {
      if (entry.kind === 'google' && entry.url) {
        injectGoogleFontStylesheet(entry.id, entry.url);
      } else if (entry.kind === 'file') {
        void getFontBlob(entry.id)
          .then((rec) => {
            if (rec) return loadFontFaceFromBuffer(rec.family, rec.buffer);
          })
          .catch(() => {});
      }
    }
    if (styleConfig.hasUploadedBg) {
      void getCustomBackgroundBlob()
        .then((blob) => {
          if (blob) setActiveUploadedBgCss(URL.createObjectURL(blob));
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    async (
      targetMood: MoodFilter,
      sourceOverride?: OnlineSourceFilter,
      filtersOverride?: WaveFilters,
    ) => {
      setInternetWaveLoading(true);
      setInternetWaveError(false);
      try {
        const list = await fetchInternetWave(targetMood, sourceOverride ?? defaultOnlineSource, {
          disabledProviders,
          customSources,
          waveFilters: filtersOverride ?? waveFilters,
        });
        setInternetWaveTracks(list);
        if (list.length === 0) setInternetWaveError(true);
      } catch {
        setInternetWaveError(true);
      } finally {
        setInternetWaveLoading(false);
      }
    },
    [defaultOnlineSource, disabledProviders, customSources, waveFilters],
  );

  useEffect(() => {
    if (waveSource === 'internet') {
      void loadInternetWave(mood, undefined, waveFilters);
    }
  }, [waveSource, mood, waveFilters, loadInternetWave]);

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
          setLyricsNotFoundIds((prev) => {
            if (!prev.has(track.id)) return prev;
            const next = new Set(prev);
            next.delete(track.id);
            return next;
          });
          if (!silent) {
            showToast(result.synced ? t.toastLyricsFoundOnline : t.toastLyricsPlainFound);
          }
        } else {
          setLyricsNotFoundIds((prev) => {
            if (prev.has(track.id)) return prev;
            const next = new Set(prev);
            next.add(track.id);
            return next;
          });
          if (!silent) {
            showToast('Текст не найден');
          }
        }
      } finally {
        setSearchingLyrics(false);
      }
    },
    [showToast, t.toastLyricsFoundOnline, t.toastLyricsPlainFound],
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
        setLyricsNotFoundIds((prev) => {
          if (!prev.has(track.id)) return prev;
          const next = new Set(prev);
          next.delete(track.id);
          return next;
        });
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
      !autoSearchedLyricsRef.current.has(currentTrack.id)
    ) {
      autoSearchedLyricsRef.current.add(currentTrack.id);
      void handleFetchOnlineLyrics(currentTrack, true);
    }
  }, [activeView, autoFetchLyrics, currentTrack, handleFetchOnlineLyrics]);

  const crossfadeSecRef = useRef(eqSettings.crossfadeSec ?? 0);
  crossfadeSecRef.current = eqSettings.crossfadeSec ?? 0;
  const crossfadeTriggeredForRef = useRef<string | null>(null);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Load & play a track (supports gapless promotion & dual-deck crossfade)
  const loadAndPlayTrack = useCallback(
    async (
      track: Track,
      autoPlay = true,
      opts?: { crossfadeSec?: number; gapless?: boolean },
    ) => {
      setIsLoadingAudio(true);
      setCurrentTrackId(track.id);
      crossfadeTriggeredForRef.current = null;
      const startAt = track.trimStartSec && track.trimStartSec > 0 ? track.trimStartSec : 0;
      pendingTrimStartRef.current = startAt > 0 ? startAt : null;
      setCurrentTime(startAt);
      setDuration(track.duration);

      const useCrossfade =
        autoPlay && !track.isLive && (opts?.crossfadeSec ?? 0) > 0 && isPlayingRef.current;

      try {
        if (!useCrossfade && opts?.gapless && startAt === 0) {
          const promoted = await engine.promotePreloaded(track.id, autoPlay);
          if (promoted) {
            setHasLoadedSrc(true);
            return;
          }
        }

        if (cachedIdsRef.current.has(track.id)) {
          const diskUrl = getDownloadedTrackUrl(track.id);
          if (diskUrl) {
            try {
              if (useCrossfade) {
                await engine.crossfadeTo({ key: track.id, url: diskUrl }, opts!.crossfadeSec!, startAt);
                pendingTrimStartRef.current = null;
              } else {
                await engine.loadUrl(diskUrl, autoPlay);
              }
              setHasLoadedSrc(true);
              return;
            } catch {
              // Fall back to reading blob (e.g. legacy IndexedDB-only entry)
            }
          }
          const cachedBlob = await readDownloadedTrackBlob(track.id);
          if (cachedBlob) {
            if (useCrossfade) {
              await engine.crossfadeTo({ key: track.id, blob: cachedBlob }, opts!.crossfadeSec!, startAt);
              pendingTrimStartRef.current = null;
            } else {
              await engine.loadBlob(cachedBlob, autoPlay);
            }
            setHasLoadedSrc(true);
            return;
          }
        }

        if (track.streamUrl) {
          if (useCrossfade) {
            await engine.crossfadeTo({ key: track.id, url: track.streamUrl }, opts!.crossfadeSec!, startAt);
            pendingTrimStartRef.current = null;
          } else {
            await engine.loadUrl(track.streamUrl, autoPlay);
          }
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

  const handleNext = useCallback(
    (autoTransition: unknown = false) => {
      if (queue.length === 0) return;
      const transitionOpts =
        autoTransition === true
          ? {
              crossfadeSec: crossfadeSecRef.current > 0 ? crossfadeSecRef.current : undefined,
              gapless: crossfadeSecRef.current === 0,
            }
          : undefined;
      if (shuffle && queue.length > 1) {
        const candidates = queue.filter((tr) => tr.id !== currentTrackId);
        const next = candidates[Math.floor(Math.random() * candidates.length)];
        if (next) void loadAndPlayTrack(next, true, transitionOpts);
        return;
      }
      const idx = queue.findIndex((tr) => tr.id === currentTrackId);
      if (idx === -1) {
        void loadAndPlayTrack(queue[0], true, transitionOpts);
        return;
      }
      if (idx + 1 < queue.length) {
        void loadAndPlayTrack(queue[idx + 1], true, transitionOpts);
      } else if (repeat === 'all') {
        void loadAndPlayTrack(queue[0], true, transitionOpts);
      } else {
        setIsPlaying(false);
      }
    },
    [queue, shuffle, currentTrackId, repeat, loadAndPlayTrack],
  );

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
  const currentTrackRef = useRef<Track | null>(currentTrack);
  currentTrackRef.current = currentTrack;
  const pendingTrimStartRef = useRef<number | null>(null);

  // Sync per-track ReplayGain / amplifier without interrupting playback
  useEffect(() => {
    engine.setTrackGain(currentTrack?.gainPercent ?? 100);
  }, [currentTrack?.id, currentTrack?.gainPercent, engine]);

  // Preload upcoming track on standby deck for gapless transition (or instant crossfade start)
  useEffect(() => {
    if (!currentTrack || shuffle || queue.length < 2) return;
    const idx = queue.findIndex((tr) => tr.id === currentTrack.id);
    if (idx === -1) return;
    const nextTrack =
      idx + 1 < queue.length ? queue[idx + 1] : repeat === 'all' ? queue[0] : null;
    if (!nextTrack || nextTrack.id === currentTrack.id || nextTrack.isLive) return;

    let cancelled = false;
    const preload = async () => {
      if (cachedIds.has(nextTrack.id)) {
        const diskUrl = getDownloadedTrackUrl(nextTrack.id);
        if (diskUrl) {
          engine.preloadNextUrl(nextTrack.id, diskUrl);
          return;
        }
        const blob = await readDownloadedTrackBlob(nextTrack.id);
        if (!cancelled && blob) {
          engine.preloadNextBlob(nextTrack.id, blob);
        }
      } else if (nextTrack.streamUrl) {
        engine.preloadNextUrl(nextTrack.id, nextTrack.streamUrl);
      }
    };
    void preload();
    return () => {
      cancelled = true;
    };
  }, [currentTrack?.id, queue, repeat, shuffle, cachedIds, engine]);

  const lastTimeUpdateRef = useRef(0);

  useEffect(() => {
    engine.setEvents({
      onPlay: () => setIsPlaying(true),
      onPause: () => setIsPlaying(false),
      onTimeUpdate: (time, dur) => {
        const active = currentTrackRef.current;
        const trimEnd = active?.trimEndSec;
        const trimStart = active?.trimStartSec ?? 0;
        const effectiveEnd =
          trimEnd && trimEnd > trimStart + 0.5
            ? trimEnd
            : Number.isFinite(dur) && dur > 0
              ? dur
              : 0;

        if (trimEnd && trimEnd > trimStart + 0.5 && time >= trimEnd) {
          if (sleepTimerModeRef.current === 'end') {
            engine.pause();
            engine.setSleepFade(1);
            setSleepTimerMode('off');
            setSleepRemainingSec(null);
            showToast('Таймер сна: воспроизведение остановлено');
            return;
          }
          if (repeatRef.current === 'one') {
            engine.seek(trimStart);
            void engine.play();
          } else {
            handleNextRef.current(true);
          }
          return;
        }

        if (sleepTimerModeRef.current === 'end' && active && !active.isLive && effectiveEnd > 0) {
          const left = effectiveEnd - time;
          if (left <= 5 && left > 0) {
            engine.setSleepFade(left / 5);
          }
        }

        const fade = crossfadeSecRef.current;
        if (
          active &&
          !active.isLive &&
          fade > 0 &&
          sleepTimerModeRef.current !== 'end' &&
          repeatRef.current !== 'one' &&
          effectiveEnd > fade + 1.5 &&
          time >= effectiveEnd - fade &&
          crossfadeTriggeredForRef.current !== active.id
        ) {
          crossfadeTriggeredForRef.current = active.id;
          handleNextRef.current(true);
          return;
        }

        const now = performance.now();
        if (now - lastTimeUpdateRef.current >= 120) {
          lastTimeUpdateRef.current = now;
          setCurrentTime(time);
        }
      },
      onLoadedMetadata: (dur) => {
        if (Number.isFinite(dur) && dur > 0) {
          setDuration(dur);
        }
        const pendingStart = pendingTrimStartRef.current;
        if (pendingStart !== null && pendingStart > 0 && Number.isFinite(dur)) {
          if (pendingStart < dur - 0.5) {
            engine.seek(pendingStart);
            setCurrentTime(pendingStart);
          }
          pendingTrimStartRef.current = null;
        }
      },
      onEnded: () => {
        if (sleepTimerModeRef.current === 'end') {
          engine.pause();
          engine.setSleepFade(1);
          setSleepTimerMode('off');
          setSleepRemainingSec(null);
          showToast('Таймер сна: воспроизведение остановлено');
          return;
        }
        const trimStart = currentTrackRef.current?.trimStartSec ?? 0;
        if (repeatRef.current === 'one') {
          engine.seek(trimStart);
          void engine.play();
        } else {
          handleNextRef.current(true);
        }
      },
    });
    return () => {
      engine.setEvents({});
    };
  }, [engine, showToast]);

  const handleSelectSleepTimer = useCallback(
    (preset: 'off' | 'end' | 15 | 30 | 45 | 60) => {
      engine.setSleepFade(1);
      if (preset === 'off') {
        setSleepTimerMode('off');
        setSleepRemainingSec(null);
        showToast('Таймер сна выключен');
      } else if (preset === 'end') {
        setSleepTimerMode('end');
        setSleepRemainingSec(null);
        showToast('Таймер сна: до конца трека');
      } else {
        setSleepTimerMode(Date.now() + preset * 60_000);
        setSleepRemainingSec(preset * 60);
        showToast(`Таймер сна: ${preset} мин`);
      }
    },
    [engine, showToast],
  );

  // Live countdown + smooth 5s fade-out for timed sleep timer
  useEffect(() => {
    if (typeof sleepTimerMode !== 'number') return;
    const timer = window.setInterval(() => {
      const rem = Math.max(0, (sleepTimerMode - Date.now()) / 1000);
      setSleepRemainingSec(Math.ceil(rem));
      if (rem <= 5 && rem > 0) {
        engine.setSleepFade(rem / 5);
      } else if (rem <= 0) {
        window.clearInterval(timer);
        engine.pause();
        engine.setSleepFade(1);
        setSleepTimerMode('off');
        setSleepRemainingSec(null);
        showToast('Таймер сна: воспроизведение остановлено');
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [sleepTimerMode, engine, showToast]);

  // Windows Media Session API — updates instantly when metadata/cover changes
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    const mime = getMediaMimeFromCoverUrl(currentTrack.coverUrl);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      artwork: currentTrack.coverUrl
        ? [
            {
              src: currentTrack.coverUrl,
              ...(mime ? { type: mime } : {}),
            },
          ]
        : [],
    });
    navigator.mediaSession.setActionHandler('play', () => void engine.play());
    navigator.mediaSession.setActionHandler('pause', () => engine.pause());
    navigator.mediaSession.setActionHandler('previoustrack', handlePrev);
    navigator.mediaSession.setActionHandler('nexttrack', handleNext);
    try {
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
          engine.seek(details.seekTime);
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // seekto unsupported on older environments
    }
  }, [currentTrack, engine, handlePrev, handleNext]);

  // Keep OS Media Session playback state in sync
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
  }, [isPlaying]);

  // Keep OS Media Session playback progress in sync
  useEffect(() => {
    if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') {
      return;
    }
    if (!currentTrack || !Number.isFinite(duration) || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.max(0, Math.min(duration, currentTime)),
      });
    } catch {
      // Ignore unsupported states (e.g. live streams)
    }
  }, [currentTrack, currentTime, duration]);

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
        : savedTracks.filter((tr) => matchesWaveFilters(tr, mood, waveFilters));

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
  }, [waveSource, internetWaveTracks, mood, waveFilters, savedTracks, isPlaying, currentTrackId, hasLoadedSrc, engine, loadAndPlayTrack]);

  // Download / remove from disk folder
  const handleToggleCache = useCallback(
    async (track: Track) => {
      if (cachedIds.has(track.id)) {
        if (track.source === 'local') {
          showToast(t.toastLocalKeptInCache);
          return;
        }
        await deleteDownloadedTrack(track.id);
        await refreshCacheStats();
        showToast(`«${track.title}» ${t.toastRemovedFromCache}`);
        return;
      }

      setCachingIds((prev) => new Set(prev).add(track.id));
      try {
        if (track.source === 'online' && track.streamUrl) {
          if (track.isLive) {
            showToast(t.toastLiveNoDownload);
            return;
          }
          const blob = await downloadTrackAudioBlob(track);
          const savedSize = await saveDownloadedTrack(track.id, blob, track);
          // Permanently save metadata in localTracks so it appears in Library & Saved Wave
          const savedCopy: Track = {
            ...track,
            source: 'local',
            fileSize: savedSize,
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
      t.toastDownloadedToLibrary,
      t.toastDownloadError,
      t.toastCacheError,
      t.toastLiveNoDownload,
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
        let blob = await readDownloadedTrackBlob(track.id);
        if (!blob && track.streamUrl) {
          blob = await downloadTrackAudioBlob(track);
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

  const handleOpenDownloadsFolder = useCallback(async () => {
    const res = await openDownloadsFolder();
    if (!res.opened) {
      showToast(res.dir ? `Папка загрузок: ${res.dir}` : 'Не удалось открыть папку загрузок');
    }
  }, [showToast]);

  const handleClearCache = useCallback(async () => {
    const keepLocal = new Set(localTracks.map((tr) => tr.id));
    await clearDownloadedTracks(keepLocal);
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

        await saveDownloadedTrack(id, file, track);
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

  // Electron tray preference sync
  useEffect(() => {
    if (!isElectron) return;
    void window.volnaDesktop?.getMinimizeToTray?.().then((val) => {
      if (typeof val === 'boolean') setMinimizeToTray(val);
    });
    const off = window.volnaDesktop?.onMinimizeToTrayChanged?.((val) => {
      setMinimizeToTray(val);
    });
    return () => off?.();
  }, [isElectron]);

  const handleTogglePlayRef = useRef(handleTogglePlay);
  handleTogglePlayRef.current = handleTogglePlay;
  const handlePrevRef = useRef(handlePrev);
  handlePrevRef.current = handlePrev;

  // Electron global media hotkeys & tray menu actions
  useEffect(() => {
    const off = window.volnaDesktop?.onMediaAction?.((action) => {
      if (action === 'playpause') handleTogglePlayRef.current();
      else if (action === 'next') handleNextRef.current();
      else if (action === 'prev') handlePrevRef.current();
    });
    return () => off?.();
  }, []);

  // Prevent browser default navigation when files/folders are dropped anywhere
  useEffect(() => {
    const prevent = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', prevent);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', prevent);
    };
  }, []);

  const handleDeleteLocalTrack = useCallback(
    async (trackId: string) => {
      setLocalTracks((prev) => prev.filter((tr) => tr.id !== trackId));
      setPlaylists((prev) =>
        prev.map((pl) => ({ ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) })),
      );
      setLikedIdsList((prev) => prev.filter((id) => id !== trackId));
      setQueue((prev) => prev.filter((tr) => tr.id !== trackId));
      await deleteDownloadedTrack(trackId);
      await deleteTrackMetadata(trackId);
      setMetadataMap((prev) => {
        if (!(trackId in prev)) return prev;
        const next = { ...prev };
        delete next[trackId];
        return next;
      });
      await refreshCacheStats();
      showToast(t.toastTrackDeleted);
    },
    [refreshCacheStats, showToast, t.toastTrackDeleted],
  );

  // Track Metadata Editor handlers (IndexedDB-backed, non-destructive originals)
  const openEditTrack = useCallback((track: Track) => {
    setEditorTracks([track]);
    setEditorOpen(true);
  }, []);

  const openBatchEditTracks = useCallback((tracksToEdit: Track[]) => {
    if (tracksToEdit.length === 0) return;
    setEditorTracks(tracksToEdit);
    setEditorOpen(true);
  }, []);

  const getRawBaseTrack = useCallback(
    (trackId: string): Track | undefined => localTracks.find((tr) => tr.id === trackId),
    [localTracks],
  );

  const handleSaveSingleMetadata = useCallback(
    async (
      track: Track,
      override: TrackMetadataOverride,
      options: { isLiked: boolean; playlistIds: string[] },
    ) => {
      const existing = metadataMap[track.id];
      const baseTrack = getRawBaseTrack(track.id) ?? track;
      const record: TrackMetadataRecord = {
        id: track.id,
        original: existing?.original ?? captureOriginalSnapshot(baseTrack),
        edited: override,
        updatedAt: Date.now(),
      };
      await putTrackMetadata(record);
      setMetadataMap((prev) => ({ ...prev, [track.id]: record }));

      // Sync lyrics override state so LyricsView & editor stay aligned
      if (override.lrcText !== undefined) {
        setLyricsOverrides((prev) => ({ ...prev, [track.id]: override.lrcText! }));
      } else if (lyricsOverrides[track.id] !== undefined) {
        setLyricsOverrides((prev) => {
          const next = { ...prev };
          delete next[track.id];
          return next;
        });
      }

      // Sync liked state
      setLikedIdsList((prev) => {
        const has = prev.includes(track.id);
        if (options.isLiked && !has) return [...prev, track.id];
        if (!options.isLiked && has) return prev.filter((id) => id !== track.id);
        return prev;
      });

      // Sync playlist membership
      const desired = new Set(options.playlistIds);
      setPlaylists((prev) =>
        prev.map((pl) => {
          const has = pl.trackIds.includes(track.id);
          const want = desired.has(pl.id);
          if (want && !has) return { ...pl, trackIds: [...pl.trackIds, track.id] };
          if (!want && has) {
            return { ...pl, trackIds: pl.trackIds.filter((id) => id !== track.id) };
          }
          return pl;
        }),
      );

      // Update queue entries immediately so QueuePanel reflects new metadata without reload
      setQueue((prev) =>
        prev.map((item) => (item.id === track.id ? applyMetadataRecord(baseTrack, record) : item)),
      );

      showToast('Метаданные сохранены');
    },
    [getRawBaseTrack, lyricsOverrides, metadataMap, showToast],
  );

  const handleSaveBatchMetadata = useCallback(
    async (tracksToEdit: Track[], patch: BatchMetadataPatch) => {
      const now = Date.now();
      const updatedRecords: TrackMetadataRecord[] = [];
      for (const tr of tracksToEdit) {
        const existing = metadataMap[tr.id];
        const baseTrack = getRawBaseTrack(tr.id) ?? tr;
        const edited: TrackMetadataOverride = {
          ...(existing?.edited ?? {}),
          updatedAt: now,
        };
        if (patch.applyArtist && patch.artist !== undefined) edited.artist = patch.artist;
        if (patch.applyAlbum && patch.album !== undefined) edited.album = patch.album;
        if (patch.applyAlbumArtist) edited.albumArtist = patch.albumArtist;
        if (patch.applyYear) edited.year = patch.year;
        if (patch.applyGenre) edited.genre = patch.genre;
        if (patch.applyMood && patch.mood) edited.mood = patch.mood;
        if (patch.applyRating) edited.rating = patch.rating;
        if (patch.applyComment) edited.comment = patch.comment;
        if (patch.applyCustomTags) edited.customTags = patch.customTags;
        if (patch.applyGain && patch.gainPercent !== undefined) {
          edited.gainPercent = patch.gainPercent;
        }
        if (patch.applyCover && patch.coverDataUrl) {
          edited.coverDataUrl = patch.coverDataUrl;
          edited.coverResetToNone = false;
          if (patch.dynamicAccent !== undefined) edited.dynamicAccent = patch.dynamicAccent;
          if (patch.accentColor) edited.accentColor = patch.accentColor;
        }

        updatedRecords.push({
          id: tr.id,
          original: existing?.original ?? captureOriginalSnapshot(baseTrack),
          edited,
          updatedAt: now,
        });
      }

      await putTrackMetadataBatch(updatedRecords);
      setMetadataMap((prev) => {
        const next = { ...prev };
        for (const rec of updatedRecords) next[rec.id] = rec;
        return next;
      });
      setQueue((prev) =>
        prev.map((item) => {
          const rec = updatedRecords.find((r) => r.id === item.id);
          if (!rec) return item;
          const base = getRawBaseTrack(item.id) ?? item;
          return applyMetadataRecord(base, rec);
        }),
      );
      showToast(`Обновлено треков: ${updatedRecords.length}`);
    },
    [getRawBaseTrack, metadataMap, showToast],
  );

  const handleResetTrackMetadata = useCallback(
    async (track: Track) => {
      const existing = metadataMap[track.id];
      const baseTrack = getRawBaseTrack(track.id);
      await deleteTrackMetadata(track.id);
      setMetadataMap((prev) => {
        const next = { ...prev };
        delete next[track.id];
        return next;
      });
      if (existing?.original?.lrcText !== undefined) {
        setLyricsOverrides((prev) => ({ ...prev, [track.id]: existing.original.lrcText! }));
      } else {
        setLyricsOverrides((prev) => {
          if (!(track.id in prev)) return prev;
          const next = { ...prev };
          delete next[track.id];
          return next;
        });
      }
      if (baseTrack) {
        setQueue((prev) => prev.map((item) => (item.id === track.id ? baseTrack : item)));
        setEditorTracks([baseTrack]);
      }
      showToast('Изменения сброшены к оригиналу');
    },
    [getRawBaseTrack, metadataMap, showToast],
  );

  const handleExportTaggedTrack = useCallback(
    async (track: Track, previewOverride?: TrackMetadataOverride) => {
      let blob = await readDownloadedTrackBlob(track.id);
      if (!blob && track.streamUrl) {
        blob = await downloadTrackAudioBlob(track);
      }
      if (!blob) {
        return {
          tagged: false,
          error: 'Аудиофайл не найден в локальном кэше. Сначала скачайте трек.',
        };
      }
      const effectiveTrack = previewOverride
        ? applyMetadataRecord(track, {
            id: track.id,
            original: {},
            edited: previewOverride,
            updatedAt: Date.now(),
          })
        : track;
      const result = await exportTrackWithTags(blob, effectiveTrack);
      triggerBlobDownload(result.blob, result.filename);
      if (result.warning) {
        showToast('Файл скачан (ID3-теги поддерживаются только для MP3)');
      } else {
        showToast('Файл MP3 скачан с новыми тегами');
      }
      return { tagged: result.tagged, warning: result.warning };
    },
    [showToast],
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

  const handleExportPlaylistM3u = useCallback(
    (pl: Playlist, list: Track[]) => {
      exportPlaylistM3u(pl, list);
      showToast(`Экспортирован «${pl.name}.m3u»`);
    },
    [showToast],
  );

  const handleExportPlaylistJson = useCallback(
    (pl: Playlist, list: Track[]) => {
      exportPlaylistJson(pl, list);
      showToast(`Экспортирован «${pl.name}.json»`);
    },
    [showToast],
  );

  const handleImportPlaylistFile = useCallback(
    async (file: File) => {
      try {
        const parsed = await parsePlaylistFile(file);
        const libraryPool = Array.from(allKnownTracksMap.values());
        const { trackIds, skipped } = matchPlaylistEntries(parsed.entries, libraryPool);
        const newPl: Playlist = {
          id: `pl-${Date.now()}`,
          name: parsed.name,
          description: parsed.description,
          trackIds,
          coverColor: parsed.coverColor || '#7A6340',
          createdAt: Date.now(),
        };
        setPlaylists((prev) => [...prev, newPl]);
        navigate('playlist', newPl.id);
        showToast(
          skipped > 0
            ? `Импорт «${parsed.name}»: ${trackIds.length} трек., пропущено: ${skipped}`
            : `Импорт «${parsed.name}»: ${trackIds.length} трек.`,
        );
      } catch {
        showToast('Не удалось прочитать файл плейлиста (.m3u / .json)');
      }
    },
    [allKnownTracksMap, navigate, showToast],
  );

  const handleUpdateLyrics = useCallback(
    (trackId: string, lrcText: string) => {
      setLyricsOverrides((prev) => ({ ...prev, [trackId]: lrcText }));
      setLyricsNotFoundIds((prev) => {
        if (!prev.has(trackId)) return prev;
        const next = new Set(prev);
        next.delete(trackId);
        return next;
      });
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
      className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[var(--v-bg)] text-[var(--v-text)] relative"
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
        const dt = e.dataTransfer;
        if (window.volnaDesktop?.importPaths && window.volnaDesktop?.getPathForFile) {
          const paths = Array.from(dt.files)
            .map((file) => window.volnaDesktop!.getPathForFile!(file))
            .filter(Boolean);
          if (paths.length > 0) {
            void window.volnaDesktop.importPaths(paths).then((res) => {
              if (res.count === 0) showToast(t.toastSupportedFormats);
            });
            return;
          }
        }
        void collectDroppedFiles(dt).then((files) => {
          if (files.length > 0) void importFiles(files);
        });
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

      <input
        ref={playlistFileInputRef}
        type="file"
        accept=".m3u,.m3u8,.json,audio/x-mpegurl,application/json"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleImportPlaylistFile(file);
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
          onImportPlaylist={() => playlistFileInputRef.current?.click()}
          onImportFiles={() => fileInputRef.current?.click()}
          isElectron={isElectron}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <div className="relative flex-1 min-w-0 flex flex-col overflow-hidden bg-[var(--v-bg)]">
          <div className="volna-bg-layer" aria-hidden="true" />
          <header
            className={`relative z-10 h-14 shrink-0 px-2.5 sm:px-5 md:px-6 border-b border-[var(--v-border)] flex items-center justify-between gap-2 sm:gap-4 ${
              isElectron ? 'electron-drag' : ''
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-3 flex-1 max-w-lg min-w-0 electron-no-drag">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 768) setMobileSidebarOpen((o) => !o);
                  else setSidebarCollapsed((c) => !c);
                }}
                aria-label={sidebarCollapsed ? 'Показать боковую панель' : 'Скрыть боковую панель'}
                title={sidebarCollapsed ? 'Показать боковую панель' : 'Скрыть боковую панель'}
                className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] shrink-0 transition-colors"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <div className="hidden sm:flex items-center gap-1 shrink-0">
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

            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 electron-no-drag">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label={t.addMusic}
                title={t.addMusic}
                className="h-9 px-2.5 sm:px-4 rounded-lg border border-[var(--v-border)] bg-[var(--v-active)] hover:bg-[var(--v-track-bg)] text-[var(--v-text)] text-[13px] font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5 sm:hidden" />
                <span className="hidden sm:inline">{t.addMusic}</span>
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

          <main className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden min-h-0 min-w-0">
            {activeView === 'home' && (
              <HomeView
                t={t}
                tracks={savedTracks}
                internetWaveTracks={internetWaveTracks}
                internetWaveLoading={internetWaveLoading}
                internetWaveError={internetWaveError}
                waveSource={waveSource}
                onWaveSourceChange={setWaveSource}
                onRefreshInternetWave={() => void loadInternetWave(mood, undefined, waveFilters)}
                playlists={playlists}
                mood={mood}
                onMoodChange={setMood}
                waveFilters={waveFilters}
                onWaveFiltersChange={setWaveFilters}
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
                onEditTrack={openEditTrack}
                onBatchEditTracks={openBatchEditTracks}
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
                onEditTrack={openEditTrack}
                onBatchEditTracks={openBatchEditTracks}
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
                onEditTrack={openEditTrack}
                onBatchEditTracks={openBatchEditTracks}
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
                onEditTrack={openEditTrack}
                onBatchEditTracks={openBatchEditTracks}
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
                onEditTrack={openEditTrack}
                onBatchEditTracks={openBatchEditTracks}
                onCreatePlaylistWithTrack={openCreatePlaylistWithTrack}
                onEditPlaylist={(pl) => {
                  setEditingPlaylist(pl);
                  setPlaylistModalOpen(true);
                }}
                onDeletePlaylist={handleDeletePlaylist}
                onExportPlaylistM3u={handleExportPlaylistM3u}
                onExportPlaylistJson={handleExportPlaylistJson}
                onImportPlaylist={() => playlistFileInputRef.current?.click()}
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
                playlists={playlists}
                onOpenDownloadsFolder={() => void handleOpenDownloadsFolder()}
                onClearCache={() => void handleClearCache()}
                onPlayTrack={handlePlayTrack}
                onToggleLike={handleToggleLike}
                onToggleCache={handleToggleCache}
                onDownloadToDisk={handleDownloadToDisk}
                onAddToPlaylist={handleAddToPlaylist}
                onDeleteLocalTrack={handleDeleteLocalTrack}
                onEditTrack={openEditTrack}
                onBatchEditTracks={openBatchEditTracks}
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
                lyricsNotFound={currentTrack ? lyricsNotFoundIds.has(currentTrack.id) : false}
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
                minimizeToTray={minimizeToTray}
                onMinimizeToTrayChange={(val) => {
                  setMinimizeToTray(val);
                  void window.volnaDesktop?.setMinimizeToTray?.(val);
                }}
                updateInfo={updateInfo}
                onCheckUpdate={() => void handleCheckUpdate(true)}
                onDownloadUpdate={() => openExternalUrl(updateInfo.releaseUrl)}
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
        onEditCurrentTrack={openEditTrack}
        sleepTimerMode={sleepTimerMode}
        sleepRemainingSec={sleepRemainingSec}
        onSelectSleepTimer={handleSelectSleepTimer}
      />

      <TrackMetadataEditor
        open={editorOpen}
        tracks={editorTracks}
        metadataMap={metadataMap}
        playlists={playlists}
        likedIds={likedIds}
        currentTrackId={currentTrackId}
        currentTime={currentTime}
        onClose={() => setEditorOpen(false)}
        onSaveSingle={handleSaveSingleMetadata}
        onSaveBatch={handleSaveBatchMetadata}
        onResetToOriginal={handleResetTrackMetadata}
        onExportTagged={handleExportTaggedTrack}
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

      {updateInfo.status === 'outdated' && !updateDismissed && (
        <div
          role="alert"
          className="fixed bottom-[98px] left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-24px)] max-w-xl px-4 py-3 rounded-xl bg-[var(--v-surface-alt)] border border-[#F97316]/60 shadow-2xl flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F97316] shrink-0" aria-hidden="true" />
            <p className="text-[13.5px] font-medium text-[var(--v-text)]">
              Версия не актуальна
              {updateInfo.latestVersion ? ` — доступно обновление v${updateInfo.latestVersion}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => openExternalUrl(updateInfo.releaseUrl)}
              className="h-8 px-3.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[12.5px] font-semibold transition-colors"
            >
              Скачать
            </button>
            <button
              type="button"
              onClick={() => setUpdateDismissed(true)}
              className="h-8 px-3 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text-muted)] hover:text-[var(--v-text)] text-[12.5px] font-medium transition-colors"
            >
              Позже
            </button>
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
