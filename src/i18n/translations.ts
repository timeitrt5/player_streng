import type { LanguageCode, MoodFilter, OnlineProvider } from '../types/audio';

export const LANGUAGE_OPTIONS: { code: LanguageCode; nativeName: string; short: string }[] = [
  { code: 'ru', nativeName: 'Русский', short: 'RU' },
  { code: 'en', nativeName: 'English', short: 'EN' },
  { code: 'tr', nativeName: 'Türkçe', short: 'TR' },
  { code: 'de', nativeName: 'Deutsch', short: 'DE' },
];

export interface TranslationDict {
  appName: string;
  appTagline: string;
  navHome: string;
  navSearch: string;
  navLibrary: string;
  navLiked: string;
  navEqualizer: string;
  navCache: string;
  navSettings: string;
  playlists: string;
  createPlaylist: string;
  createFirstPlaylist: string;
  importFiles: string;
  addMusic: string;
  searchPlaceholder: string;
  clearSearch: string;
  back: string;
  forward: string;
  minimize: string;
  maximize: string;
  close: string;

  // Wave / Home
  myWave: string;
  myWaveSubtitleInternet: string;
  myWaveSubtitleSaved: string;
  waveSourceInternet: string;
  waveSourceSaved: string;
  refreshWave: string;
  loadingWave: string;
  play: string;
  pause: string;
  shuffle: string;
  moods: Record<MoodFilter, string>;
  featuredDay: string;
  featuredSubtitle: string;
  yourLibrary: string;
  moodPrefix: string;
  internetWaveNow: string;
  noInternetTracks: string;
  noInternetTracksDesc: string;
  retry: string;

  // Track list & actions
  colTitle: string;
  colAlbum: string;
  colFormat: string;
  colSource: string;
  colCache: string;
  unknownAlbum: string;
  noTracksTitle: string;
  noTracksDesc: string;
  addToPlaylist: string;
  newPlaylistOption: string;
  removeFromPlaylist: string;
  deleteFromLibrary: string;
  saveToCache: string;
  savedOffline: string;
  downloadToLibrary: string;
  downloaded: string;
  saveFileToDisk: string;
  trackActions: string;
  preview30s: string;
  fullTrack: string;
  trackLike: string;
  trackUnlike: string;
  emptySavedWaveTitle: string;
  emptySavedWaveDesc: string;
  addFilesBtn: string;

  // Search
  searchInternetTab: string;
  searchLibraryTab: string;
  sourceAll: string;
  sourceAudius: string;
  sourceHearthis: string;
  sourceJamendo: string;
  sourceFma: string;
  sourceArchive: string;
  sourceRadio: string;
  sourceDeezer: string;
  sourceItunes: string;
  sourceWikimedia: string;
  sourceRadioparadise: string;
  sourceNightride: string;
  sourceFip: string;
  sourceKexp: string;
  sourceCustom: string;
  sourceFromLabel: string;
  sourceKindFull: string;
  sourceKindPreview: string;
  sourceKindLive: string;
  sourceAuthNote: string;
  liveBadge: string;
  searchResultsFor: string;
  searchLibraryHeading: string;
  searchInternetHeading: string;
  foundCount: string;
  popularInternetTracks: string;
  searching: string;
  nothingFound: string;
  nothingFoundDesc: string;
  searchError: string;
  searchPromptHint: string;

  // Player bar
  chooseTrackPrompt: string;
  openLyrics: string;
  openEqualizer: string;
  openQueue: string;
  prevTrack: string;
  nextTrack: string;
  repeatOff: string;
  repeatAll: string;
  repeatOne: string;
  mute: string;
  unmute: string;
  volume: string;
  seekLabel: string;
  eqOnTooltip: string;
  eqOffTooltip: string;

  // Queue
  queueTitle: string;
  nowPlaying: string;
  upNext: string;
  queueEmpty: string;
  removeFromQueue: string;

  // Playlist & Library views
  likedSubtitle: string;
  librarySubtitle: string;
  edit: string;
  delete: string;
  confirmDeletePlaylist: string;
  cancel: string;
  emptyLikedTitle: string;
  emptyLikedDesc: string;
  emptyPlaylistTitle: string;
  emptyPlaylistDesc: string;
  emptyLibraryTitle: string;
  emptyLibraryDesc: string;
  addMusicBtn: string;

  // Playlist modal
  newPlaylistModalTitle: string;
  editPlaylistModalTitle: string;
  playlistNameLabel: string;
  playlistNamePlaceholder: string;
  playlistDescLabel: string;
  playlistDescPlaceholder: string;
  playlistColorLabel: string;
  save: string;
  create: string;

  // Equalizer
  eqTitle: string;
  eqSubtitle: string;
  eqEnabled: string;
  eqDisabled: string;
  eqLimiterOn: string;
  eqLimiterOff: string;
  eqReset: string;
  eqPresets: string;
  eqSaveCurrent: string;
  eqPresetPlaceholder: string;
  eqPreamp: string;
  eqHz: string;
  eqSpectrumHint: string;
  eqPresetNames: Record<string, string>;

  // Cache view
  cacheTitle: string;
  cacheSubtitle: string;
  cacheAllBtn: string;
  cacheAllDone: string;
  cachingProgress: string;
  clearCache: string;
  confirmClearCache: string;
  cacheUsed: string;
  cacheSavedTracks: string;
  cacheQuota: string;
  cacheHint: string;
  availableOffline: string;
  cacheEmptyTitle: string;
  cacheEmptyDesc: string;

  // Lyrics view
  noActiveTrack: string;
  noActiveTrackDesc: string;
  lyricsSyncedHeader: string;
  lyricsPlainHeader: string;
  lyricsEditorHeader: string;
  editLrc: string;
  addLyrics: string;
  lrcFileBtn: string;
  findLyricsOnline: string;
  searchingLyrics: string;
  createLyricsAi: string;
  generatingLyrics: string;
  autoSyncLyrics: string;
  lyricsWordSyncMode: string;
  lyricsLineSyncMode: string;
  lyricsOffsetHint: string;
  lyricsHint: string;
  insertTimestamp: string;
  noLyricsTitle: string;
  noLyricsDesc: string;
  loadLrcBtn: string;
  openEditorBtn: string;
  lyricsNotFound: string;

  // Settings view
  settingsTitle: string;
  settingsSubtitle: string;
  languageSectionTitle: string;
  languageSectionDesc: string;
  onlineSectionTitle: string;
  onlineSectionDesc: string;
  defaultSourceLabel: string;
  autoLyricsLabel: string;
  autoLyricsDesc: string;
  defaultWaveSourceLabel: string;
  themeSectionTitle: string;
  themeSectionDesc: string;
  themePresetsLabel: string;
  themeCustomColorsLabel: string;
  themePreviewLabel: string;
  themeResetBtn: string;
  themeSaveBtn: string;
  themeNamePlaceholder: string;
  themeExportBtn: string;
  themeImportBtn: string;
  themeColorBg: string;
  themeColorSurface: string;
  themeColorSurfaceAlt: string;
  themeColorText: string;
  themeColorTextMuted: string;
  themeColorAccent: string;
  themeColorBorder: string;
  themeColorSuccess: string;
  themePresetNames: Record<string, string>;
  toastThemeSaved: string;
  toastThemeExported: string;
  toastThemeImported: string;
  toastThemeImportError: string;
  toastThemeReset: string;
  // Style Studio
  stylePresetsLabel: string;
  styleSaveBtn: string;
  styleTabShape: string;
  styleTabColors: string;
  styleRadiusLabel: string;
  styleGlowLabel: string;
  styleScaleLabel: string;
  styleFontLabel: string;
  styleSurfaceLabel: string;
  styleSurfaceElevated: string;
  styleSurfaceGlass: string;
  styleSurfaceBordered: string;
  styleSurfaceFlat: string;
  styleBgLabel: string;
  styleBgSolid: string;
  styleBgGlow: string;
  styleBgAurora: string;
  styleBgGrid: string;
  styleCoverLabel: string;
  styleCoverRounded: string;
  styleCoverSoft: string;
  styleCoverSharp: string;
  styleCoverCircle: string;
  styleDensityLabel: string;
  styleDensityCompact: string;
  styleDensityNormal: string;
  styleDensitySpacious: string;
  // Sources manager
  sourcesSectionTitle: string;
  sourcesSectionSubtitle: string;
  sourcesManagerDesc: string;
  sourcesCheckAllBtn: string;
  sourcesCheckingAll: string;
  sourcesCheckAllDone: string;
  sourcesCheckBtn: string;
  sourcesChecking: string;
  sourcesNotChecked: string;
  sourcesOffline: string;
  sourcesAudioOk: string;
  sourcesAudioUnknown: string;
  sourcesAddTitle: string;
  sourcesAddTypesHint: string;
  sourcesNamePlaceholder: string;
  sourcesUrlPlaceholder: string;
  sourcesTypeLabel: string;
  sourcesTypeStream: string;
  sourcesTypePlaylist: string;
  sourcesTypeJson: string;
  sourcesTestUrlBtn: string;
  sourcesAddBtn: string;
  sourcesInvalidUrl: string;
  sourcesNameRequired: string;
  sourcesAddedToast: string;
  sourcesCustomListTitle: string;
  sourcesBuiltinListTitle: string;
  installerSectionTitle: string;
  installerSectionDesc: string;
  installerCardTitle: string;
  installerCardDesc: string;
  downloadBatBtn: string;
  pwaCardTitle: string;
  pwaCardDesc: string;
  pwaInstallBtn: string;
  pwaHint: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;
  copy: string;
  copied: string;
  specArch: string;
  specFormats: string;
  specInstaller: string;
  specBuildReq: string;
  specInstallerValue: string;

  // Toasts
  toastAppInstalled: string;
  toastCacheMissing: string;
  toastPlayError: string;
  toastAddedToCache: string;
  toastRemovedFromCache: string;
  toastLocalKeptInCache: string;
  toastCacheError: string;
  toastDownloadedToLibrary: string;
  toastDownloadError: string;
  toastCacheClearedKept: string;
  toastCacheClearedAll: string;
  toastSupportedFormats: string;
  toastLyricsLoaded: string;
  toastLyricsSaved: string;
  toastLyricsFoundOnline: string;
  toastLyricsPlainFound: string;
  toastLyricsGenerated: string;
  toastLyricsSynced: string;
  toastLyricsGenError: string;
  toastLiveNoDownload: string;
  toastAddedToPlaylist: string;
  toastPlaylistUpdated: string;
  toastPlaylistCreated: string;
  toastPlaylistDeleted: string;
  toastPresetSaved: string;
  toastTrackDeleted: string;
  toastImportedCount: string;
  toastCachedCount: string;
  toastDropTitle: string;
  toastDropSubtitle: string;
  toastDiskSaved: string;
  toastDiskSaveError: string;

  // Plural / time units
  formatTracks: (count: number) => string;
  formatDurationLong: (totalSec: number) => string;
  providerLabels: Record<OnlineProvider, string>;
}

function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 > 10 && mod100 < 20) return many;
  if (mod10 > 1 && mod10 < 5) return few;
  if (mod10 === 1) return one;
  return many;
}

const ru: TranslationDict = {
  appName: 'Волна',
  appTagline: 'аудиоплеер с поддержкой FLAC и эквалайзером',
  navHome: 'Главная',
  navSearch: 'Поиск',
  navLibrary: 'Медиатека',
  navLiked: 'Мне нравится',
  navEqualizer: 'Эквалайзер',
  navCache: 'Скачанные',
  navSettings: 'Настройки',
  playlists: 'Плейлисты',
  createPlaylist: 'Создать плейлист',
  createFirstPlaylist: 'Создать первый плейлист',
  importFiles: 'Добавить FLAC / MP3',
  addMusic: 'Добавить музыку',
  searchPlaceholder: 'Поиск музыки в интернете и медиатеке...',
  clearSearch: 'Очистить поиск',
  back: 'Назад',
  forward: 'Вперёд',
  minimize: 'Свернуть',
  maximize: 'Развернуть',
  close: 'Закрыть',

  myWave: 'Моя волна',
  myWaveSubtitleInternet:
    'Живой поток из интернета по настроению с эквалайзером, скачиванием в плеер и синхронными текстами.',
  myWaveSubtitleSaved:
    'Поток только из ваших скачанных, кэшированных и локальных треков FLAC, WAV и MP3.',
  waveSourceInternet: 'Из интернета',
  waveSourceSaved: 'Скачанные и сохранённые',
  refreshWave: 'Обновить волну',
  loadingWave: 'Загрузка потока...',
  play: 'Слушать',
  pause: 'Пауза',
  shuffle: 'Перемешать',
  moods: {
    all: 'Всё',
    evening: 'Вечер',
    focus: 'Фокус',
    energy: 'Энергия',
    calm: 'Спокойно',
  },
  featuredDay: 'Подборка дня',
  featuredSubtitle: 'Готово к воспроизведению и кэшированию',
  yourLibrary: 'Ваша медиатека',
  moodPrefix: 'Настроение',
  internetWaveNow: 'Поток из интернета',
  noInternetTracks: 'Не удалось загрузить поток',
  noInternetTracksDesc: 'Проверьте соединение с интернетом или переключите волну на скачанные треки.',
  retry: 'Повторить',

  colTitle: 'Название',
  colAlbum: 'Альбом',
  colFormat: 'Формат',
  colSource: 'Источник',
  colCache: 'Кэш',
  unknownAlbum: 'Без альбома',
  noTracksTitle: 'Треков пока нет',
  noTracksDesc: 'Добавьте файлы FLAC, MP3 или WAV с компьютера либо скачайте из поиска.',
  addToPlaylist: 'Добавить в плейлист',
  newPlaylistOption: '+ Новый плейлист',
  removeFromPlaylist: 'Убрать из плейлиста',
  deleteFromLibrary: 'Удалить из медиатеки',
  saveToCache: 'Сохранить в кэш',
  savedOffline: 'Сохранено в офлайн-кэше',
  downloadToLibrary: 'Скачать в плеер',
  downloaded: 'Скачано',
  saveFileToDisk: 'Сохранить файл на ПК',
  trackActions: 'Действия с треком',
  preview30s: 'Превью 30 с',
  fullTrack: 'Полный трек',
  trackLike: 'Мне нравится',
  trackUnlike: 'Убрать из любимых',
  emptySavedWaveTitle: 'В сохранённой волне нет треков',
  emptySavedWaveDesc: 'Переключите настроение на «Всё», добавьте файлы или скачайте музыку из поиска.',
  addFilesBtn: 'Добавить файлы',

  searchInternetTab: 'В интернете',
  searchLibraryTab: 'В медиатеке',
  sourceAll: 'Все сайты',
  sourceAudius: 'Audius',
  sourceHearthis: 'Hearthis.at',
  sourceJamendo: 'Jamendo',
  sourceFma: 'FMA',
  sourceArchive: 'Archive.org',
  sourceRadio: 'Радио',
  sourceDeezer: 'Deezer',
  sourceItunes: 'iTunes',
  sourceWikimedia: 'Wikimedia',
  sourceRadioparadise: 'Radio Paradise',
  sourceNightride: 'Nightride FM',
  sourceFip: 'FIP Radio',
  sourceKexp: 'KEXP',
  sourceCustom: 'Свои сайты',
  sourceFromLabel: 'Источник',
  sourceKindFull: 'полные треки',
  sourceKindPreview: 'превью 30 с',
  sourceKindLive: 'прямой эфир',
  sourceAuthNote: 'Открытые каталоги без входа. VK, Яндекс Музыка и Spotify закрыты для анонимного поиска без личного токена.',
  liveBadge: 'ЭФИР',
  searchResultsFor: 'Результаты',
  searchLibraryHeading: 'Поиск по медиатеке',
  searchInternetHeading: 'Поиск музыки в интернете',
  foundCount: 'Найдено',
  popularInternetTracks: 'Популярное сейчас',
  searching: 'Ищем треки...',
  nothingFound: 'Ничего не найдено',
  nothingFoundDesc: 'Попробуйте изменить запрос или выберите другой источник.',
  searchError: 'Не удалось связаться с музыкальным каталогом. Попробуйте снова.',
  searchPromptHint: 'Ищите артистов и треки — слушайте сразу и скачивайте прямо в плеер для офлайна.',

  chooseTrackPrompt: 'Выберите трек для воспроизведения',
  openLyrics: 'Открыть текст песни',
  openEqualizer: 'Эквалайзер',
  openQueue: 'Очередь',
  prevTrack: 'Предыдущий трек',
  nextTrack: 'Следующий трек',
  repeatOff: 'Повтор выключен',
  repeatAll: 'Повтор списка',
  repeatOne: 'Повтор трека',
  mute: 'Выключить звук',
  unmute: 'Включить звук',
  volume: 'Громкость',
  seekLabel: 'Позиция воспроизведения',
  eqOnTooltip: 'Эквалайзер (включён)',
  eqOffTooltip: 'Эквалайзер (выключен)',

  queueTitle: 'Очередь',
  nowPlaying: 'Сейчас играет',
  upNext: 'Далее',
  queueEmpty: 'В очереди больше нет треков.',
  removeFromQueue: 'Убрать из очереди',

  likedSubtitle: 'Все композиции, отмеченные сердцем.',
  librarySubtitle: 'Все ваши локальные файлы FLAC, WAV, MP3 и скачанные из интернета треки.',
  edit: 'Изменить',
  delete: 'Удалить',
  confirmDeletePlaylist: 'Удалить плейлист',
  cancel: 'Отмена',
  emptyLikedTitle: 'Список любимых пуст',
  emptyLikedDesc: 'Нажимайте на сердце рядом с понравившимися композициями.',
  emptyPlaylistTitle: 'В плейлисте пока нет треков',
  emptyPlaylistDesc: 'Нажмите «⋯» на любом треке, чтобы добавить его сюда.',
  emptyLibraryTitle: 'Медиатека пуста',
  emptyLibraryDesc: 'Перетащите файлы с компьютера или скачайте музыку из раздела «Поиск».',
  addMusicBtn: 'Добавить музыку',

  newPlaylistModalTitle: 'Новый плейлист',
  editPlaylistModalTitle: 'Редактировать плейлист',
  playlistNameLabel: 'Название',
  playlistNamePlaceholder: 'Например, Дорога ночью',
  playlistDescLabel: 'Описание',
  playlistDescPlaceholder: 'Необязательно',
  playlistColorLabel: 'Оттенок обложки',
  save: 'Сохранить',
  create: 'Создать',

  eqTitle: 'Эквалайзер',
  eqSubtitle: '10-полосный параметрический фильтр с обработкой в реальном времени и защитой от перегрузки.',
  eqEnabled: 'Включён',
  eqDisabled: 'Выключен',
  eqLimiterOn: 'Лимитер вкл',
  eqLimiterOff: 'Лимитер выкл',
  eqReset: 'Сбросить',
  eqPresets: 'Пресеты звучания',
  eqSaveCurrent: 'Сохранить текущий',
  eqPresetPlaceholder: 'Название пресета...',
  eqPreamp: 'Усиление',
  eqHz: 'Гц',
  eqSpectrumHint: 'Включите трек, чтобы увидеть спектр частот',
  eqPresetNames: {
    flat: 'Ровный',
    'bass-boost': 'Бас',
    rock: 'Рок',
    electronic: 'Электроника',
    pop: 'Поп',
    jazz: 'Джаз',
    classical: 'Классика',
    hiphop: 'Хип-хоп',
    vocal: 'Вокал',
    night: 'Ночной режим',
  },

  cacheTitle: 'Скачанные',
  cacheSubtitle: 'Треки сохраняются в локальную папку на диске без ограничений объёма.',
  cacheAllBtn: 'Кэшировать все',
  cacheAllDone: 'Все треки в кэше',
  cachingProgress: 'Сохранение...',
  clearCache: 'Очистить кэш',
  confirmClearCache: 'Подтвердить очистку',
  cacheUsed: 'Занято кэшем',
  cacheSavedTracks: 'Сохранено треков',
  cacheQuota: 'Доступная квота',
  cacheHint: 'Импортированные файлы FLAC/MP3 и скачанные из интернета треки сохраняются в папку на диске без ограничения объёма.',
  availableOffline: 'Скачанные файлы',
  cacheEmptyTitle: 'Скачанных треков пока нет',
  cacheEmptyDesc: 'Скачайте треки в разделе «Поиск» или импортируйте аудиофайлы с диска.',

  noActiveTrack: 'Нет активного трека',
  noActiveTrackDesc: 'Включите любую композицию, чтобы видеть текст в реальном времени.',
  lyricsSyncedHeader: 'Текст в реальном времени',
  lyricsPlainHeader: 'Текст песни',
  lyricsEditorHeader: 'Редактор синхронизированного текста (LRC)',
  editLrc: 'Редактировать LRC',
  addLyrics: 'Добавить текст',
  lrcFileBtn: 'Файл .lrc',
  findLyricsOnline: 'Найти текст',
  searchingLyrics: 'Поиск...',
  createLyricsAi: 'Создать AI',
  generatingLyrics: 'Создание...',
  autoSyncLyrics: 'Синхронизировать',
  lyricsWordSyncMode: 'по словам',
  lyricsLineSyncMode: 'по строкам',
  lyricsOffsetHint: 'Сдвиг тайминга текста относительно музыки (шаг 0.1 с)',
  lyricsHint: 'Нажмите на любую строку, чтобы перемотать трек. Используйте «− / +» для точной подгонки анимации.',
  insertTimestamp: 'Вставить',
  noLyricsTitle: 'Для этого трека пока нет текста',
  noLyricsDesc: 'Попробуйте найти текст автоматически в интернете, загрузите файл .lrc или вставьте текст вручную.',
  loadLrcBtn: 'Загрузить .lrc',
  openEditorBtn: 'Открыть редактор',
  lyricsNotFound: 'Текст для этого трека не найден',

  settingsTitle: 'Настройки',
  settingsSubtitle: 'Язык интерфейса, параметры онлайн-потока и установка приложения на Windows.',
  languageSectionTitle: 'Язык интерфейса',
  languageSectionDesc: 'Переключение языка применяется мгновенно ко всем разделам плеера.',
  onlineSectionTitle: 'Поиск и волна из интернета',
  onlineSectionDesc: 'Выберите предпочитаемый каталог для поиска музыки и автоподбора текстов.',
  defaultSourceLabel: 'Источник треков по умолчанию',
  defaultWaveSourceLabel: 'Источник «Моей волны»',
  autoLyricsLabel: 'Автопоиск текстов (LRCLib)',
  autoLyricsDesc: 'Автоматически искать синхронизированные тексты .lrc при открытии экрана текста.',
  themeSectionTitle: 'Стили и редактор внешнего вида',
  themeSectionDesc: 'Выбирайте готовые стили, настраивайте форму, шрифты, фон, свечение и цвета с живым предпросмотром.',
  themePresetsLabel: 'Готовые стили',
  themeCustomColorsLabel: 'Ручная настройка цветов',
  themePreviewLabel: 'Предпросмотр',
  themeResetBtn: 'Сбросить стиль',
  themeSaveBtn: 'Сохранить стиль',
  themeNamePlaceholder: 'Название стиля...',
  themeExportBtn: 'Экспорт JSON',
  themeImportBtn: 'Импорт JSON',
  themeColorBg: 'Основной фон',
  themeColorSurface: 'Панели и плеер',
  themeColorSurfaceAlt: 'Поля и окна',
  themeColorText: 'Основной текст',
  themeColorTextMuted: 'Вторичный текст',
  themeColorAccent: 'Акцентный цвет',
  themeColorBorder: 'Границы и линии',
  themeColorSuccess: 'Кэш и статус',
  themePresetNames: {
    'volna-studio': 'Волна Студия',
    'spotify-soft': 'Spotify Мягкий',
    'glass-aurora': 'Стекло и сияние',
    'cyber-neon': 'Неон и сетка',
    'vinyl-classic': 'Тёплый винил',
    'minimal-paper': 'Светлая бумага',
    'brutalist-mono': 'Моно-терминал',
  },
  toastThemeSaved: 'Стиль сохранён',
  toastThemeExported: 'Настройки стиля скопированы (JSON)',
  toastThemeImported: 'Стиль применён',
  toastThemeImportError: 'Неверный формат JSON стиля',
  toastThemeReset: 'Стиль сброшен по умолчанию',
  stylePresetsLabel: 'Готовые стили',
  styleSaveBtn: 'Сохранить свой стиль',
  styleTabShape: 'Стиль и форма',
  styleTabColors: 'Цвета',
  styleRadiusLabel: 'Скругление углов',
  styleGlowLabel: 'Свечение',
  styleScaleLabel: 'Масштаб текста',
  styleFontLabel: 'Шрифт интерфейса',
  styleSurfaceLabel: 'Материал панелей',
  styleSurfaceElevated: 'Объёмный',
  styleSurfaceGlass: 'Стекло',
  styleSurfaceBordered: 'Контурный',
  styleSurfaceFlat: 'Плоский',
  styleBgLabel: 'Атмосфера фона',
  styleBgSolid: 'Чистый',
  styleBgGlow: 'Подсветка',
  styleBgAurora: 'Сияние',
  styleBgGrid: 'Сетка',
  styleCoverLabel: 'Форма обложек',
  styleCoverRounded: 'Округлые',
  styleCoverSoft: 'Мягкие',
  styleCoverSharp: 'Острые',
  styleCoverCircle: 'Винил',
  styleDensityLabel: 'Плотность',
  styleDensityCompact: 'Плотно',
  styleDensityNormal: 'Обычно',
  styleDensitySpacious: 'Свободно',
  sourcesSectionTitle: 'Источники сайтов',
  sourcesSectionSubtitle: 'Управление каталогами, добавление своих сайтов, проверка пинга и доступности аудио.',
  sourcesManagerDesc: 'Включайте или отключайте сайты поиска, добавляйте свои потоки/плейлисты/API и проверяйте пинг и воспроизведение аудио прямо в плеере.',
  sourcesCheckAllBtn: 'Проверить все',
  sourcesCheckingAll: 'Проверка...',
  sourcesCheckAllDone: 'Проверка всех источников завершена',
  sourcesCheckBtn: 'Проверить',
  sourcesChecking: 'Проверяем...',
  sourcesNotChecked: 'Не проверялось',
  sourcesOffline: 'Недоступен',
  sourcesAudioOk: 'Аудио: OK',
  sourcesAudioUnknown: 'API / каталог',
  sourcesAddTitle: 'Добавить свой сайт или поток',
  sourcesAddTypesHint: 'Прямой поток, M3U/PLS или JSON API',
  sourcesNamePlaceholder: 'Название (напр. Моё радио)',
  sourcesUrlPlaceholder: 'https://example.com/stream.mp3 или /api?q={q}',
  sourcesTypeLabel: 'Тип источника',
  sourcesTypeStream: 'Аудиопоток',
  sourcesTypePlaylist: 'Плейлист M3U/PLS',
  sourcesTypeJson: 'JSON API',
  sourcesTestUrlBtn: 'Проверить URL',
  sourcesAddBtn: 'Добавить',
  sourcesInvalidUrl: 'Введите корректный адрес http:// или https://',
  sourcesNameRequired: 'Укажите название источника',
  sourcesAddedToast: 'Источник добавлен',
  sourcesCustomListTitle: 'Ваши добавленные сайты',
  sourcesBuiltinListTitle: 'Встроенные сайты',
  installerSectionTitle: 'Установщик для Windows (.exe)',
  installerSectionDesc:
    'Проект готов к сборке в отдельную программу для Windows 10 и 11 с удобным мастером установки (NSIS) и открытием файлов FLAC двойным кликом.',
  installerCardTitle: 'Установщик NSIS (.exe)',
  installerCardDesc:
    'Сборка полноценного Волна-Setup.exe с выбором папки установки, ярлыком на рабочем столе и ассоциациями аудиофайлов.',
  downloadBatBtn: 'Скачать build-windows.bat',
  pwaCardTitle: 'Быстрый запуск как окно',
  pwaCardDesc: 'Установите плеер как отдельное окно через Chrome или Edge без ручной сборки.',
  pwaInstallBtn: 'Установить приложение',
  pwaHint: 'Доступно через иконку установки в адресной строке браузера',
  step1Title: 'Скачайте проект на компьютер с Windows',
  step1Desc: 'В проекте уже есть файлы Electron (electron/main.cjs, preload.cjs) и конфигурация русского установщика NSIS (electron-builder.yml).',
  step2Title: 'Запустите build-windows.bat одним кликом',
  step2Desc: 'Скрипт установит зависимости, соберёт плеер и упакует мастер установки. Либо выполните команду вручную:',
  step3Title: 'Откройте готовый установщик Волна-Setup.exe',
  step3Desc: 'В папке release появится файл установщика (.exe) с выбором пути, деинсталлятором и поддержкой FLAC, MP3, WAV, OGG и M4A.',
  copy: 'Копировать',
  copied: 'Скопировано',
  specArch: 'Архитектура',
  specFormats: 'Форматы',
  specInstaller: 'Установщик',
  specBuildReq: 'Требования',
  specInstallerValue: 'NSIS (RU / EN)',

  toastAppInstalled: 'Приложение установлено',
  toastCacheMissing: 'Файл не найден в кэше. Добавьте его заново.',
  toastPlayError: 'Не удалось воспроизвести трек',
  toastAddedToCache: 'сохранён для офлайн-прослушивания',
  toastRemovedFromCache: 'удалён из кэша',
  toastLocalKeptInCache: 'Локальный файл хранится в кэше, пока он в медиатеке',
  toastCacheError: 'Не удалось сохранить трек в кэш',
  toastDownloadedToLibrary: 'скачан в плеер и доступен офлайн',
  toastDownloadError: 'Не удалось скачать трек',
  toastCacheClearedKept: 'Кэш очищен (импортированные и скачанные файлы сохранены)',
  toastCacheClearedAll: 'Офлайн-кэш полностью очищен',
  toastSupportedFormats: 'Поддерживаются FLAC, WAV, MP3, OGG, M4A и тексты .lrc',
  toastLyricsLoaded: 'Текст загружен',
  toastLyricsSaved: 'Текст песни сохранён',
  toastLyricsFoundOnline: 'Текст найден и синхронизирован',
  toastLyricsPlainFound: 'Текст найден — нажмите «Синхронизировать» для анимации',
  toastLyricsGenerated: 'Синхронизированный текст создан',
  toastLyricsSynced: 'Тайминги для караоке-анимации добавлены',
  toastLyricsGenError: 'Не удалось создать текст',
  toastLiveNoDownload: 'Прямой эфир радио нельзя скачать как файл',
  toastAddedToPlaylist: 'Добавлено в плейлист',
  toastPlaylistUpdated: 'Плейлист обновлён',
  toastPlaylistCreated: 'Плейлист создан',
  toastPlaylistDeleted: 'Плейлист удалён',
  toastPresetSaved: 'Пресет сохранён',
  toastTrackDeleted: 'Трек удалён из медиатеки',
  toastImportedCount: 'Добавлено и кэшировано',
  toastCachedCount: 'Сохранено в кэш',
  toastDropTitle: 'Перетащите файлы сюда',
  toastDropSubtitle: 'FLAC, WAV, MP3, OGG, M4A, OPUS или синхронные тексты .lrc',
  toastDiskSaved: 'Файл сохранён на компьютер',
  toastDiskSaveError: 'Не удалось сохранить файл на диск',

  formatTracks: (count) => `${count} ${pluralRu(count, 'трек', 'трека', 'треков')}`,
  formatDurationLong: (totalSec) => {
    const mins = Math.round(totalSec / 60);
    if (mins < 60) return `${mins} ${pluralRu(mins, 'минута', 'минуты', 'минут')}`;
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hours} ч ${rem} мин` : `${hours} ч`;
  },
  providerLabels: {
    audius: 'Audius',
    hearthis: 'Hearthis.at',
    jamendo: 'Jamendo',
    fma: 'Free Music Archive',
    archive: 'Archive.org',
    radio: 'Radio Browser',
    deezer: 'Deezer',
    itunes: 'iTunes',
    wikimedia: 'Wikimedia Commons',
    radioparadise: 'Radio Paradise',
    nightride: 'Nightride FM',
    fip: 'Radio France FIP',
    kexp: 'KEXP',
  },
};

const en: TranslationDict = {
  appName: 'Volna',
  appTagline: 'FLAC audio player with equalizer',
  navHome: 'Home',
  navSearch: 'Search',
  navLibrary: 'Library',
  navLiked: 'Liked',
  navEqualizer: 'Equalizer',
  navCache: 'Downloads',
  navSettings: 'Settings',
  playlists: 'Playlists',
  createPlaylist: 'Create playlist',
  createFirstPlaylist: 'Create first playlist',
  importFiles: 'Add FLAC / MP3',
  addMusic: 'Add music',
  searchPlaceholder: 'Search music online and in library...',
  clearSearch: 'Clear search',
  back: 'Back',
  forward: 'Forward',
  minimize: 'Minimize',
  maximize: 'Maximize',
  close: 'Close',

  myWave: 'My Wave',
  myWaveSubtitleInternet:
    'Live music stream from the internet tuned to your mood, with equalizer, offline downloads, and synced lyrics.',
  myWaveSubtitleSaved:
    'Plays strictly from your downloaded, cached, and local FLAC, WAV, and MP3 tracks.',
  waveSourceInternet: 'From Internet',
  waveSourceSaved: 'Downloaded & Saved',
  refreshWave: 'Refresh wave',
  loadingWave: 'Loading stream...',
  play: 'Play',
  pause: 'Pause',
  shuffle: 'Shuffle',
  moods: {
    all: 'All',
    evening: 'Evening',
    focus: 'Focus',
    energy: 'Energy',
    calm: 'Calm',
  },
  featuredDay: 'Featured picks',
  featuredSubtitle: 'Ready to play and cache offline',
  yourLibrary: 'Your library',
  moodPrefix: 'Mood',
  internetWaveNow: 'Internet stream',
  noInternetTracks: 'Could not load stream',
  noInternetTracksDesc: 'Check your internet connection or switch the wave to downloaded tracks.',
  retry: 'Retry',

  colTitle: 'Title',
  colAlbum: 'Album',
  colFormat: 'Format',
  colSource: 'Source',
  colCache: 'Cache',
  unknownAlbum: 'Unknown album',
  noTracksTitle: 'No tracks yet',
  noTracksDesc: 'Import FLAC, MP3, or WAV files from your computer or download tracks via Search.',
  addToPlaylist: 'Add to playlist',
  newPlaylistOption: '+ New playlist',
  removeFromPlaylist: 'Remove from playlist',
  deleteFromLibrary: 'Delete from library',
  saveToCache: 'Save to cache',
  savedOffline: 'Saved offline',
  downloadToLibrary: 'Download to player',
  downloaded: 'Downloaded',
  saveFileToDisk: 'Save file to PC',
  trackActions: 'Track actions',
  preview30s: '30s preview',
  fullTrack: 'Full track',
  trackLike: 'Like',
  trackUnlike: 'Unlike',
  emptySavedWaveTitle: 'No saved tracks for this mood',
  emptySavedWaveDesc: 'Switch mood to All, import files, or download music from Search.',
  addFilesBtn: 'Add files',

  searchInternetTab: 'Online',
  searchLibraryTab: 'Library',
  sourceAll: 'All sites',
  sourceAudius: 'Audius',
  sourceHearthis: 'Hearthis.at',
  sourceJamendo: 'Jamendo',
  sourceFma: 'FMA',
  sourceArchive: 'Archive.org',
  sourceRadio: 'Radio',
  sourceDeezer: 'Deezer',
  sourceItunes: 'iTunes',
  sourceWikimedia: 'Wikimedia',
  sourceRadioparadise: 'Radio Paradise',
  sourceNightride: 'Nightride FM',
  sourceFip: 'FIP Radio',
  sourceKexp: 'KEXP',
  sourceCustom: 'Custom sites',
  sourceFromLabel: 'Source',
  sourceKindFull: 'full tracks',
  sourceKindPreview: '30s previews',
  sourceKindLive: 'live stream',
  sourceAuthNote: 'Open catalogs with no login. VK, Yandex Music, and Spotify require personal account tokens.',
  liveBadge: 'LIVE',
  searchResultsFor: 'Results',
  searchLibraryHeading: 'Search your library',
  searchInternetHeading: 'Search music online',
  foundCount: 'Found',
  popularInternetTracks: 'Trending now',
  searching: 'Searching tracks...',
  nothingFound: 'Nothing found',
  nothingFoundDesc: 'Try a different query or switch the music source.',
  searchError: 'Could not reach the online catalog. Please try again.',
  searchPromptHint: 'Search artists and songs — stream immediately and download right into the player.',

  chooseTrackPrompt: 'Choose a track to play',
  openLyrics: 'Open lyrics',
  openEqualizer: 'Equalizer',
  openQueue: 'Queue',
  prevTrack: 'Previous track',
  nextTrack: 'Next track',
  repeatOff: 'Repeat off',
  repeatAll: 'Repeat all',
  repeatOne: 'Repeat one',
  mute: 'Mute',
  unmute: 'Unmute',
  volume: 'Volume',
  seekLabel: 'Playback position',
  eqOnTooltip: 'Equalizer (on)',
  eqOffTooltip: 'Equalizer (off)',

  queueTitle: 'Queue',
  nowPlaying: 'Now playing',
  upNext: 'Up next',
  queueEmpty: 'No more tracks in the queue.',
  removeFromQueue: 'Remove from queue',

  likedSubtitle: 'All tracks you marked with a heart.',
  librarySubtitle: 'All local FLAC, WAV, MP3 files and tracks downloaded from the internet.',
  edit: 'Edit',
  delete: 'Delete',
  confirmDeletePlaylist: 'Delete playlist',
  cancel: 'Cancel',
  emptyLikedTitle: 'No liked tracks yet',
  emptyLikedDesc: 'Click the heart icon next to any song you enjoy.',
  emptyPlaylistTitle: 'This playlist is empty',
  emptyPlaylistDesc: 'Click "⋯" on any track to add it here.',
  emptyLibraryTitle: 'Your library is empty',
  emptyLibraryDesc: 'Drag and drop audio files or download songs from Search.',
  addMusicBtn: 'Add music',

  newPlaylistModalTitle: 'New playlist',
  editPlaylistModalTitle: 'Edit playlist',
  playlistNameLabel: 'Name',
  playlistNamePlaceholder: 'e.g. Late Night Drive',
  playlistDescLabel: 'Description',
  playlistDescPlaceholder: 'Optional',
  playlistColorLabel: 'Cover accent',
  save: 'Save',
  create: 'Create',

  eqTitle: 'Equalizer',
  eqSubtitle: '10-band parametric equalizer with real-time processing and soft clip limiter.',
  eqEnabled: 'Enabled',
  eqDisabled: 'Bypassed',
  eqLimiterOn: 'Limiter on',
  eqLimiterOff: 'Limiter off',
  eqReset: 'Reset',
  eqPresets: 'Sound presets',
  eqSaveCurrent: 'Save current',
  eqPresetPlaceholder: 'Preset name...',
  eqPreamp: 'Preamp',
  eqHz: 'Hz',
  eqSpectrumHint: 'Play a track to view the live spectrum',
  eqPresetNames: {
    flat: 'Flat',
    'bass-boost': 'Deep Bass',
    rock: 'Rock',
    electronic: 'Electronic',
    pop: 'Pop',
    jazz: 'Jazz',
    classical: 'Classical',
    hiphop: 'Hip-Hop',
    vocal: 'Vocal',
    night: 'Night Mode',
  },

  cacheTitle: 'Downloads',
  cacheSubtitle: 'Tracks are saved to a local folder on disk with no size limits.',
  cacheAllBtn: 'Cache all',
  cacheAllDone: 'All tracks cached',
  cachingProgress: 'Saving...',
  clearCache: 'Clear cache',
  confirmClearCache: 'Confirm clear',
  cacheUsed: 'Cache used',
  cacheSavedTracks: 'Saved tracks',
  cacheQuota: 'Available quota',
  cacheHint: 'Imported FLAC/MP3 files and downloaded tracks are saved to a local folder on disk with no size limit.',
  availableOffline: 'Downloaded files',
  cacheEmptyTitle: 'No downloaded tracks yet',
  cacheEmptyDesc: 'Download songs in Search or import audio files from your disk.',

  noActiveTrack: 'No active track',
  noActiveTrackDesc: 'Start any track to see real-time synchronized lyrics.',
  lyricsSyncedHeader: 'Live synced lyrics',
  lyricsPlainHeader: 'Lyrics',
  lyricsEditorHeader: 'Synced lyrics editor (LRC)',
  editLrc: 'Edit LRC',
  addLyrics: 'Add lyrics',
  lrcFileBtn: '.lrc file',
  findLyricsOnline: 'Find lyrics',
  searchingLyrics: 'Searching...',
  createLyricsAi: 'Create with AI',
  generatingLyrics: 'Creating...',
  autoSyncLyrics: 'Auto-sync',
  lyricsWordSyncMode: 'word sync',
  lyricsLineSyncMode: 'line sync',
  lyricsOffsetHint: 'Shift lyric timing relative to playback (0.1 s step)',
  lyricsHint: 'Click any line to jump straight to that moment. Use − / + to fine-tune animation timing.',
  insertTimestamp: 'Insert',
  noLyricsTitle: 'No lyrics for this track yet',
  noLyricsDesc: 'Search lyrics online automatically, upload an .lrc file, or paste text manually.',
  loadLrcBtn: 'Load .lrc',
  openEditorBtn: 'Open editor',
  lyricsNotFound: 'No lyrics found for this track',

  settingsTitle: 'Settings',
  settingsSubtitle: 'Interface language, online streaming preferences, and Windows installer.',
  languageSectionTitle: 'Interface language',
  languageSectionDesc: 'Changing the language updates the entire player immediately.',
  onlineSectionTitle: 'Online search & wave',
  onlineSectionDesc: 'Choose your preferred catalog and automatic synced lyrics lookup.',
  defaultSourceLabel: 'Default track source',
  defaultWaveSourceLabel: 'Default My Wave source',
  autoLyricsLabel: 'Auto-fetch lyrics (LRCLib)',
  autoLyricsDesc: 'Automatically search synced .lrc lyrics when opening the lyrics view.',
  themeSectionTitle: 'Styles & Appearance Studio',
  themeSectionDesc: 'Pick a full preset or customize shape, fonts, surfaces, background glow, and colors with a live preview.',
  themePresetsLabel: 'Style presets',
  themeCustomColorsLabel: 'Custom color palette',
  themePreviewLabel: 'Live preview',
  themeResetBtn: 'Reset style',
  themeSaveBtn: 'Save style',
  themeNamePlaceholder: 'Style name...',
  themeExportBtn: 'Export JSON',
  themeImportBtn: 'Import JSON',
  themeColorBg: 'Background',
  themeColorSurface: 'Panels & player',
  themeColorSurfaceAlt: 'Inputs & modals',
  themeColorText: 'Primary text',
  themeColorTextMuted: 'Muted text',
  themeColorAccent: 'Accent color',
  themeColorBorder: 'Borders & lines',
  themeColorSuccess: 'Cache & status',
  themePresetNames: {
    'volna-studio': 'Volna Studio',
    'spotify-soft': 'Spotify Soft',
    'glass-aurora': 'Glass Aurora',
    'cyber-neon': 'Neon Grid',
    'vinyl-classic': 'Warm Vinyl',
    'minimal-paper': 'Light Paper',
    'brutalist-mono': 'Mono Terminal',
  },
  toastThemeSaved: 'Style saved',
  toastThemeExported: 'Style JSON copied',
  toastThemeImported: 'Style applied',
  toastThemeImportError: 'Invalid style JSON',
  toastThemeReset: 'Style reset to default',
  stylePresetsLabel: 'Style presets',
  styleSaveBtn: 'Save custom style',
  styleTabShape: 'Style & Shape',
  styleTabColors: 'Colors',
  styleRadiusLabel: 'Corner radius',
  styleGlowLabel: 'Glow',
  styleScaleLabel: 'Text scale',
  styleFontLabel: 'Interface font',
  styleSurfaceLabel: 'Panel material',
  styleSurfaceElevated: 'Elevated',
  styleSurfaceGlass: 'Glass',
  styleSurfaceBordered: 'Bordered',
  styleSurfaceFlat: 'Flat',
  styleBgLabel: 'Background atmosphere',
  styleBgSolid: 'Clean',
  styleBgGlow: 'Glow',
  styleBgAurora: 'Aurora',
  styleBgGrid: 'Grid',
  styleCoverLabel: 'Cover shape',
  styleCoverRounded: 'Rounded',
  styleCoverSoft: 'Soft',
  styleCoverSharp: 'Sharp',
  styleCoverCircle: 'Vinyl',
  styleDensityLabel: 'Density',
  styleDensityCompact: 'Compact',
  styleDensityNormal: 'Normal',
  styleDensitySpacious: 'Spacious',
  sourcesSectionTitle: 'Site sources',
  sourcesSectionSubtitle: 'Manage music catalogs, add custom sites, check ping and audio playability.',
  sourcesManagerDesc: 'Toggle search sites, add your own streams/playlists/APIs, and verify latency and playable audio directly.',
  sourcesCheckAllBtn: 'Check all',
  sourcesCheckingAll: 'Checking...',
  sourcesCheckAllDone: 'Finished checking all sources',
  sourcesCheckBtn: 'Check',
  sourcesChecking: 'Checking...',
  sourcesNotChecked: 'Not checked',
  sourcesOffline: 'Unreachable',
  sourcesAudioOk: 'Audio: OK',
  sourcesAudioUnknown: 'API / catalog',
  sourcesAddTitle: 'Add custom site or stream',
  sourcesAddTypesHint: 'Direct stream, M3U/PLS or JSON API',
  sourcesNamePlaceholder: 'Name (e.g. My Radio)',
  sourcesUrlPlaceholder: 'https://example.com/stream.mp3 or /api?q={q}',
  sourcesTypeLabel: 'Source type',
  sourcesTypeStream: 'Audio stream',
  sourcesTypePlaylist: 'M3U/PLS playlist',
  sourcesTypeJson: 'JSON API',
  sourcesTestUrlBtn: 'Test URL',
  sourcesAddBtn: 'Add',
  sourcesInvalidUrl: 'Enter a valid http:// or https:// URL',
  sourcesNameRequired: 'Please enter a source name',
  sourcesAddedToast: 'Source added',
  sourcesCustomListTitle: 'Your custom sources',
  sourcesBuiltinListTitle: 'Built-in sites',
  installerSectionTitle: 'Windows Installer (.exe)',
  installerSectionDesc:
    'Ready to package as a standalone Windows 10/11 desktop app with an NSIS installer and FLAC file associations.',
  installerCardTitle: 'NSIS Installer (.exe)',
  installerCardDesc:
    'Builds Volna-Setup.exe with folder selection, desktop shortcut, Start menu entry, and audio associations.',
  downloadBatBtn: 'Download build-windows.bat',
  pwaCardTitle: 'Install as desktop window',
  pwaCardDesc: 'Pin the player as a standalone app window via Chrome or Edge without building.',
  pwaInstallBtn: 'Install app',
  pwaHint: 'Available via the install icon in your browser address bar',
  step1Title: 'Download the project to a Windows PC',
  step1Desc: 'Includes Electron shell (electron/main.cjs, preload.cjs) and NSIS installer config (electron-builder.yml).',
  step2Title: 'Run build-windows.bat with one click',
  step2Desc: 'The script installs dependencies and builds the installer. Or run manually:',
  step3Title: 'Open the generated installer (.exe)',
  step3Desc: 'Find the installer inside the release folder with full support for FLAC, MP3, WAV, OGG, and M4A.',
  copy: 'Copy',
  copied: 'Copied',
  specArch: 'Architecture',
  specFormats: 'Formats',
  specInstaller: 'Installer',
  specBuildReq: 'Requirements',
  specInstallerValue: 'NSIS (RU / EN)',

  toastAppInstalled: 'App installed',
  toastCacheMissing: 'File missing from cache. Please add it again.',
  toastPlayError: 'Could not play track',
  toastAddedToCache: 'saved for offline listening',
  toastRemovedFromCache: 'removed from cache',
  toastLocalKeptInCache: 'Local files stay cached while in your library',
  toastCacheError: 'Failed to cache track',
  toastDownloadedToLibrary: 'downloaded to player for offline playback',
  toastDownloadError: 'Failed to download track',
  toastCacheClearedKept: 'Cache cleared (local and downloaded files kept)',
  toastCacheClearedAll: 'Offline cache cleared',
  toastSupportedFormats: 'Supported: FLAC, WAV, MP3, OGG, M4A and .lrc lyrics',
  toastLyricsLoaded: 'Lyrics loaded',
  toastLyricsSaved: 'Lyrics saved',
  toastLyricsFoundOnline: 'Synced lyrics found',
  toastLyricsPlainFound: 'Lyrics found — click Auto-sync to animate',
  toastLyricsGenerated: 'Synced lyrics created',
  toastLyricsSynced: 'Karaoke timing added to lyrics',
  toastLyricsGenError: 'Could not generate lyrics',
  toastLiveNoDownload: 'Live radio streams cannot be downloaded as files',
  toastAddedToPlaylist: 'Added to playlist',
  toastPlaylistUpdated: 'Playlist updated',
  toastPlaylistCreated: 'Playlist created',
  toastPlaylistDeleted: 'Playlist deleted',
  toastPresetSaved: 'Preset saved',
  toastTrackDeleted: 'Track removed from library',
  toastImportedCount: 'Added and cached',
  toastCachedCount: 'Saved to cache',
  toastDropTitle: 'Drop audio files here',
  toastDropSubtitle: 'FLAC, WAV, MP3, OGG, M4A, OPUS or synced .lrc lyrics',
  toastDiskSaved: 'File saved to your computer',
  toastDiskSaveError: 'Failed to save file to disk',

  formatTracks: (count) => `${count} ${count === 1 ? 'track' : 'tracks'}`,
  formatDurationLong: (totalSec) => {
    const mins = Math.round(totalSec / 60);
    if (mins < 60) return `${mins} min`;
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hours} hr ${rem} min` : `${hours} hr`;
  },
  providerLabels: {
    audius: 'Audius',
    hearthis: 'Hearthis.at',
    jamendo: 'Jamendo',
    fma: 'Free Music Archive',
    archive: 'Archive.org',
    radio: 'Radio Browser',
    deezer: 'Deezer',
    itunes: 'iTunes',
    wikimedia: 'Wikimedia Commons',
    radioparadise: 'Radio Paradise',
    nightride: 'Nightride FM',
    fip: 'Radio France FIP',
    kexp: 'KEXP',
  },
};

const tr: TranslationDict = {
  appName: 'Volna',
  appTagline: 'FLAC destekli ve ekolayzırlı müzik çalar',
  navHome: 'Ana Sayfa',
  navSearch: 'Ara',
  navLibrary: 'Kitaplık',
  navLiked: 'Beğenilenler',
  navEqualizer: 'Ekolayzır',
  navCache: 'İndirilenler',
  navSettings: 'Ayarlar',
  playlists: 'Çalma Listeleri',
  createPlaylist: 'Liste oluştur',
  createFirstPlaylist: 'İlk çalma listesini oluştur',
  importFiles: 'FLAC / MP3 ekle',
  addMusic: 'Müzik ekle',
  searchPlaceholder: 'İnternette ve kitaplıkta müzik ara...',
  clearSearch: 'Aramayı temizle',
  back: 'Geri',
  forward: 'İleri',
  minimize: 'Küçült',
  maximize: 'Büyüt',
  close: 'Kapat',

  myWave: 'Dalgam',
  myWaveSubtitleInternet:
    'Ruh haline göre internetten canlı müzik akışı, ekolayzır, indirme ve eşzamanlı şarkı sözleri.',
  myWaveSubtitleSaved:
    'Yalnızca indirilen, önbelleğe alınan ve yerel FLAC, WAV ve MP3 parçalarından çalar.',
  waveSourceInternet: 'İnternetten',
  waveSourceSaved: 'İndirilen ve Kayıtlı',
  refreshWave: 'Akışı yenile',
  loadingWave: 'Akış yükleniyor...',
  play: 'Dinle',
  pause: 'Duraklat',
  shuffle: 'Karıştır',
  moods: {
    all: 'Tümü',
    evening: 'Akşam',
    focus: 'Odak',
    energy: 'Enerji',
    calm: 'Sakin',
  },
  featuredDay: 'Günün seçkisi',
  featuredSubtitle: 'Oynatmaya ve önbelleğe almaya hazır',
  yourLibrary: 'Kitaplığın',
  moodPrefix: 'Mod',
  internetWaveNow: 'İnternet akışı',
  noInternetTracks: 'Akış yüklenemedi',
  noInternetTracksDesc: 'İnternet bağlantını kontrol et veya dalgayı kayıtlı parçalara çevir.',
  retry: 'Tekrar dene',

  colTitle: 'Başlık',
  colAlbum: 'Albüm',
  colFormat: 'Biçim',
  colSource: 'Kaynak',
  colCache: 'Önbellek',
  unknownAlbum: 'Bilinmeyen albüm',
  noTracksTitle: 'Henüz parça yok',
  noTracksDesc: 'Bilgisayarından FLAC, MP3 veya WAV ekle ya da Aramadan indir.',
  addToPlaylist: 'Listeye ekle',
  newPlaylistOption: '+ Yeni liste',
  removeFromPlaylist: 'Listeden çıkar',
  deleteFromLibrary: 'Kitaplıktan sil',
  saveToCache: 'Önbelleğe kaydet',
  savedOffline: 'Çevrimdışı kaydedildi',
  downloadToLibrary: 'Oynatıcıya indir',
  downloaded: 'İndirildi',
  saveFileToDisk: 'Dosyayı PC’ye kaydet',
  trackActions: 'Parça işlemleri',
  preview30s: '30 sn önizleme',
  fullTrack: 'Tam parça',
  trackLike: 'Beğen',
  trackUnlike: 'Beğenmekten vazgeç',
  emptySavedWaveTitle: 'Bu modda kayıtlı parça yok',
  emptySavedWaveDesc: 'Modu Tümü yap, dosya ekle veya Aramadan müzik indir.',
  addFilesBtn: 'Dosya ekle',

  searchInternetTab: 'İnternette',
  searchLibraryTab: 'Kitaplıkta',
  sourceAll: 'Tüm siteler',
  sourceAudius: 'Audius',
  sourceHearthis: 'Hearthis.at',
  sourceJamendo: 'Jamendo',
  sourceFma: 'FMA',
  sourceArchive: 'Archive.org',
  sourceRadio: 'Radyo',
  sourceDeezer: 'Deezer',
  sourceItunes: 'iTunes',
  sourceWikimedia: 'Wikimedia',
  sourceRadioparadise: 'Radio Paradise',
  sourceNightride: 'Nightride FM',
  sourceFip: 'FIP Radio',
  sourceKexp: 'KEXP',
  sourceCustom: 'Özel siteler',
  sourceFromLabel: 'Kaynak',
  sourceKindFull: 'tam parçalar',
  sourceKindPreview: '30 sn önizleme',
  sourceKindLive: 'canlı yayın',
  sourceAuthNote: 'Giriş gerektirmeyen açık kataloglar. VK, Yandex Music ve Spotify kişisel hesap belirteci ister.',
  liveBadge: 'CANLI',
  searchResultsFor: 'Sonuçlar',
  searchLibraryHeading: 'Kitaplıkta ara',
  searchInternetHeading: 'İnternette müzik ara',
  foundCount: 'Bulundu',
  popularInternetTracks: 'Şu an popüler',
  searching: 'Parçalar aranıyor...',
  nothingFound: 'Sonuç bulunamadı',
  nothingFoundDesc: 'Farklı bir arama dene veya kaynağı değiştir.',
  searchError: 'Müzik kataloğuna ulaşılamadı. Tekrar dene.',
  searchPromptHint: 'Sanatçı ve şarkı ara — hemen dinle ve çevrimdışı için oynatıcıya indir.',

  chooseTrackPrompt: 'Çalmak için bir parça seç',
  openLyrics: 'Şarkı sözlerini aç',
  openEqualizer: 'Ekolayzır',
  openQueue: 'Sıra',
  prevTrack: 'Önceki parça',
  nextTrack: 'Sonraki parça',
  repeatOff: 'Tekrar kapalı',
  repeatAll: 'Listeyi tekrarla',
  repeatOne: 'Parçayı tekrarla',
  mute: 'Sesi kapat',
  unmute: 'Sesi aç',
  volume: 'Ses düzeyi',
  seekLabel: 'Oynatma konumu',
  eqOnTooltip: 'Ekolayzır (açık)',
  eqOffTooltip: 'Ekolayzır (kapalı)',

  queueTitle: 'Sıra',
  nowPlaying: 'Şimdi çalıyor',
  upNext: 'Sıradakiler',
  queueEmpty: 'Sırada başka parça yok.',
  removeFromQueue: 'Sıradan çıkar',

  likedSubtitle: 'Beğendiğin tüm parçalar.',
  librarySubtitle: 'Yerel FLAC, WAV, MP3 dosyaların ve internetten indirilen tüm parçalar.',
  edit: 'Düzenle',
  delete: 'Sil',
  confirmDeletePlaylist: 'Listeyi sil',
  cancel: 'İptal',
  emptyLikedTitle: 'Beğenilen parça yok',
  emptyLikedDesc: 'Sevdiğin şarkıların yanındaki kalp simgesine tıkla.',
  emptyPlaylistTitle: 'Bu liste henüz boş',
  emptyPlaylistDesc: 'Eklemek için herhangi bir parçadaki "⋯" düğmesine tıkla.',
  emptyLibraryTitle: 'Kitaplık boş',
  emptyLibraryDesc: 'Dosyaları sürükleyip bırak veya Arama bölümünden müzik indir.',
  addMusicBtn: 'Müzik ekle',

  newPlaylistModalTitle: 'Yeni çalma listesi',
  editPlaylistModalTitle: 'Listeyi düzenle',
  playlistNameLabel: 'Ad',
  playlistNamePlaceholder: 'Örn. Gece Yolculuğu',
  playlistDescLabel: 'Açıklama',
  playlistDescPlaceholder: 'İsteğe bağlı',
  playlistColorLabel: 'Kapak rengi',
  save: 'Kaydet',
  create: 'Oluştur',

  eqTitle: 'Ekolayzır',
  eqSubtitle: 'Gerçek zamanlı işleme ve aşırı yük korumalı 10 bant parametrik ekolayzır.',
  eqEnabled: 'Açık',
  eqDisabled: 'Kapalı',
  eqLimiterOn: 'Sınırlayıcı açık',
  eqLimiterOff: 'Sınırlayıcı kapalı',
  eqReset: 'Sıfırla',
  eqPresets: 'Ses ön ayarları',
  eqSaveCurrent: 'Mevcut ayarı kaydet',
  eqPresetPlaceholder: 'Ayar adı...',
  eqPreamp: 'Ön yükseltme',
  eqHz: 'Hz',
  eqSpectrumHint: 'Frekans spektrumunu görmek için bir parça çal',
  eqPresetNames: {
    flat: 'Düz',
    'bass-boost': 'Derin Bas',
    rock: 'Rock',
    electronic: 'Elektronik',
    pop: 'Pop',
    jazz: 'Caz',
    classical: 'Klasik',
    hiphop: 'Hip-Hop',
    vocal: 'Vokal',
    night: 'Gece Modu',
  },

  cacheTitle: 'İndirilenler',
  cacheSubtitle: 'Parçalar herhangi bir boyut sınırı olmadan diskteki yerel klasöre kaydedilir.',
  cacheAllBtn: 'Tümünü önbelleğe al',
  cacheAllDone: 'Tüm parçalar önbellekte',
  cachingProgress: 'Kaydediliyor...',
  clearCache: 'Önbelleği temizle',
  confirmClearCache: 'Temizlemeyi onayla',
  cacheUsed: 'Kullanılan alan',
  cacheSavedTracks: 'Kayıtlı parça',
  cacheQuota: 'Kullanılabilir kota',
  cacheHint: 'Eklenen FLAC/MP3 dosyaları ve indirilen parçalar boyut sınırı olmadan diskteki klasöre kaydedilir.',
  availableOffline: 'İndirilen dosyalar',
  cacheEmptyTitle: 'Henüz indirilen parça yok',
  cacheEmptyDesc: 'Aramadan şarkı indir veya diskten ses dosyaları içe aktar.',

  noActiveTrack: 'Aktif parça yok',
  noActiveTrackDesc: 'Canlı şarkı sözlerini görmek için bir parça başlat.',
  lyricsSyncedHeader: 'Canlı şarkı sözleri',
  lyricsPlainHeader: 'Şarkı sözleri',
  lyricsEditorHeader: 'Senkron söz düzenleyici (LRC)',
  editLrc: 'LRC düzenle',
  addLyrics: 'Söz ekle',
  lrcFileBtn: '.lrc dosyası',
  findLyricsOnline: 'Sözleri bul',
  searchingLyrics: 'Aranıyor...',
  createLyricsAi: 'AI ile oluştur',
  generatingLyrics: 'Oluşturuluyor...',
  autoSyncLyrics: 'Senkronize et',
  lyricsWordSyncMode: 'kelime bazlı',
  lyricsLineSyncMode: 'satır bazlı',
  lyricsOffsetHint: 'Söz zamanlamasını müziğe göre kaydır (0.1 sn)',
  lyricsHint: 'O ana atlamak için herhangi bir satıra tıkla. Animasyon zamanı için − / + kullan.',
  insertTimestamp: 'Ekle',
  noLyricsTitle: 'Bu parça için söz yok',
  noLyricsDesc: 'Sözleri internette otomatik ara, .lrc dosyası yükle veya elle yapıştır.',
  loadLrcBtn: '.lrc yükle',
  openEditorBtn: 'Düzenleyiciyi aç',
  lyricsNotFound: 'Bu parça için söz bulunamadı',

  settingsTitle: 'Ayarlar',
  settingsSubtitle: 'Arayüz dili, çevrimiçi akış tercihleri ve Windows yükleyicisi.',
  languageSectionTitle: 'Arayüz dili',
  languageSectionDesc: 'Dil değişikliği tüm uygulamaya anında uygulanır.',
  onlineSectionTitle: 'Çevrimiçi arama ve dalga',
  onlineSectionDesc: 'Varsayılan müzik kaynağını ve otomatik söz aramayı ayarla.',
  defaultSourceLabel: 'Varsayılan müzik kaynağı',
  defaultWaveSourceLabel: 'Varsayılan Dalga kaynağı',
  autoLyricsLabel: 'Otomatik söz bul (LRCLib)',
  autoLyricsDesc: 'Söz görünümü açıldığında eşzamanlı .lrc sözlerini otomatik ara.',
  themeSectionTitle: 'Stiller ve Görünüm Stüdyosu',
  themeSectionDesc: 'Hazır bir stil seç veya şekil, yazı tipi, yüzey, arka plan parıltısı ve renkleri canlı önizlemeyle özelleştir.',
  themePresetsLabel: 'Hazır stiller',
  themeCustomColorsLabel: 'Özel renk paleti',
  themePreviewLabel: 'Canlı önizleme',
  themeResetBtn: 'Stili sıfırla',
  themeSaveBtn: 'Stili kaydet',
  themeNamePlaceholder: 'Stil adı...',
  themeExportBtn: 'JSON dışa aktar',
  themeImportBtn: 'JSON içe aktar',
  themeColorBg: 'Ana arka plan',
  themeColorSurface: 'Paneller ve oynatıcı',
  themeColorSurfaceAlt: 'Alanlar ve pencereler',
  themeColorText: 'Ana metin',
  themeColorTextMuted: 'İkincil metin',
  themeColorAccent: 'Vurgu rengi',
  themeColorBorder: 'Çizgi ve kenarlar',
  themeColorSuccess: 'Önbellek ve durum',
  themePresetNames: {
    'volna-studio': 'Volna Stüdyo',
    'spotify-soft': 'Spotify Yumuşak',
    'glass-aurora': 'Cam ve Işık',
    'cyber-neon': 'Neon Izgara',
    'vinyl-classic': 'Sıcak Plak',
    'minimal-paper': 'Açık Kağıt',
    'brutalist-mono': 'Mono Terminal',
  },
  toastThemeSaved: 'Stil kaydedildi',
  toastThemeExported: 'Stil JSON kopyalandı',
  toastThemeImported: 'Stil uygulandı',
  toastThemeImportError: 'Geçersiz stil JSON formatı',
  toastThemeReset: 'Stil varsayılana döndürüldü',
  stylePresetsLabel: 'Hazır stiller',
  styleSaveBtn: 'Özel stil kaydet',
  styleTabShape: 'Stil ve şekil',
  styleTabColors: 'Renkler',
  styleRadiusLabel: 'Köşe yuvarlama',
  styleGlowLabel: 'Parıltı',
  styleScaleLabel: 'Metin ölçeği',
  styleFontLabel: 'Arayüz yazı tipi',
  styleSurfaceLabel: 'Panel yüzeyi',
  styleSurfaceElevated: 'Yükseltilmiş',
  styleSurfaceGlass: 'Cam',
  styleSurfaceBordered: 'Çerçeveli',
  styleSurfaceFlat: 'Düz',
  styleBgLabel: 'Arka plan atmosferi',
  styleBgSolid: 'Sade',
  styleBgGlow: 'Parıltı',
  styleBgAurora: 'Aurora',
  styleBgGrid: 'Izgara',
  styleCoverLabel: 'Kapak şekli',
  styleCoverRounded: 'Yuvarlak',
  styleCoverSoft: 'Yumuşak',
  styleCoverSharp: 'Keskin',
  styleCoverCircle: 'Plak',
  styleDensityLabel: 'Yoğunluk',
  styleDensityCompact: 'Sıkı',
  styleDensityNormal: 'Normal',
  styleDensitySpacious: 'Geniş',
  sourcesSectionTitle: 'Site kaynakları',
  sourcesSectionSubtitle: 'Katalogları yönet, kendi sitelerini ekle, ping ve ses oynatma testi yap.',
  sourcesManagerDesc: 'Arama sitelerini açıp kapat, kendi akış/liste/API adreslerini ekle ve ping ile ses erişimini kontrol et.',
  sourcesCheckAllBtn: 'Tümünü kontrol et',
  sourcesCheckingAll: 'Kontrol ediliyor...',
  sourcesCheckAllDone: 'Tüm kaynaklar kontrol edildi',
  sourcesCheckBtn: 'Kontrol et',
  sourcesChecking: 'Test ediliyor...',
  sourcesNotChecked: 'Test edilmedi',
  sourcesOffline: 'Erişilemiyor',
  sourcesAudioOk: 'Ses: OK',
  sourcesAudioUnknown: 'API / katalog',
  sourcesAddTitle: 'Özel site veya akış ekle',
  sourcesAddTypesHint: 'Doğrudan akış, M3U/PLS veya JSON API',
  sourcesNamePlaceholder: 'Ad (örn. Radyom)',
  sourcesUrlPlaceholder: 'https://example.com/stream.mp3 veya /api?q={q}',
  sourcesTypeLabel: 'Kaynak türü',
  sourcesTypeStream: 'Ses akışı',
  sourcesTypePlaylist: 'M3U/PLS listesi',
  sourcesTypeJson: 'JSON API',
  sourcesTestUrlBtn: 'URL test et',
  sourcesAddBtn: 'Ekle',
  sourcesInvalidUrl: 'Geçerli bir http:// veya https:// adresi girin',
  sourcesNameRequired: 'Lütfen bir kaynak adı girin',
  sourcesAddedToast: 'Kaynak eklendi',
  sourcesCustomListTitle: 'Eklediğiniz siteler',
  sourcesBuiltinListTitle: 'Yerleşik siteler',
  installerSectionTitle: 'Windows Yükleyicisi (.exe)',
  installerSectionDesc:
    'NSIS kurulum sihirbazı ve FLAC dosya ilişkilendirmeleriyle Windows 10/11 uygulamasına dönüştürülmeye hazır.',
  installerCardTitle: 'NSIS Yükleyicisi (.exe)',
  installerCardDesc:
    'Klasör seçimi, masaüstü kısayolu ve ses dosyası desteğiyle Volna-Setup.exe oluşturur.',
  downloadBatBtn: 'build-windows.bat indir',
  pwaCardTitle: 'Masaüstü penceresi olarak yükle',
  pwaCardDesc: 'Derleme yapmadan Chrome veya Edge üzerinden ayrı pencere olarak sabitle.',
  pwaInstallBtn: 'Uygulamayı yükle',
  pwaHint: 'Tarayıcı adres çubuğundaki yükleme simgesinden kullanılabilir',
  step1Title: 'Projeyi Windows bilgisayara indir',
  step1Desc: 'Electron kabuğu ve NSIS yükleyici yapılandırması projede hazır bulunur.',
  step2Title: 'build-windows.bat dosyasını çalıştır',
  step2Desc: 'Betik bağımlılıkları yükler ve yükleyiciyi oluşturur. Veya komutu çalıştır:',
  step3Title: 'Hazır yükleyiciyi (.exe) aç',
  step3Desc: 'release klasöründe FLAC, MP3, WAV, OGG ve M4A destekli kurulum dosyası oluşur.',
  copy: 'Kopyala',
  copied: 'Kopyalandı',
  specArch: 'Mimari',
  specFormats: 'Biçimler',
  specInstaller: 'Yükleyici',
  specBuildReq: 'Gereksinimler',
  specInstallerValue: 'NSIS (RU / EN)',

  toastAppInstalled: 'Uygulama yüklendi',
  toastCacheMissing: 'Dosya önbellekte bulunamadı. Yeniden ekleyin.',
  toastPlayError: 'Parça oynatılamadı',
  toastAddedToCache: 'çevrimdışı için kaydedildi',
  toastRemovedFromCache: 'önbellekten silindi',
  toastLocalKeptInCache: 'Yerel dosyalar kitaplıkta olduğu sürece önbellekte kalır',
  toastCacheError: 'Önbelleğe kaydedilemedi',
  toastDownloadedToLibrary: 'oynatıcıya indirildi (çevrimdışı hazır)',
  toastDownloadError: 'Parça indirilemedi',
  toastCacheClearedKept: 'Önbellek temizlendi (yerel ve indirilenler korundu)',
  toastCacheClearedAll: 'Çevrimdışı önbellek temizlendi',
  toastSupportedFormats: 'Desteklenenler: FLAC, WAV, MP3, OGG, M4A ve .lrc',
  toastLyricsLoaded: 'Şarkı sözleri yüklendi',
  toastLyricsSaved: 'Şarkı sözleri kaydedildi',
  toastLyricsFoundOnline: 'Senkron sözler bulundu',
  toastLyricsPlainFound: 'Sözler bulundu — animasyon için Senkronize et’e bas',
  toastLyricsGenerated: 'Senkron sözler oluşturuldu',
  toastLyricsSynced: 'Karaoke zamanlaması eklendi',
  toastLyricsGenError: 'Sözler oluşturulamadı',
  toastLiveNoDownload: 'Canlı radyo yayını dosya olarak indirilemez',
  toastAddedToPlaylist: 'Listeye eklendi',
  toastPlaylistUpdated: 'Liste güncellendi',
  toastPlaylistCreated: 'Liste oluşturuldu',
  toastPlaylistDeleted: 'Liste silindi',
  toastPresetSaved: 'Ön ayar kaydedildi',
  toastTrackDeleted: 'Parça kitaplıktan silindi',
  toastImportedCount: 'Eklendi ve önbelleğe alındı',
  toastCachedCount: 'Önbelleğe kaydedildi',
  toastDropTitle: 'Ses dosyalarını buraya bırak',
  toastDropSubtitle: 'FLAC, WAV, MP3, OGG, M4A, OPUS veya .lrc sözleri',
  toastDiskSaved: 'Dosya bilgisayara kaydedildi',
  toastDiskSaveError: 'Dosya diske kaydedilemedi',

  formatTracks: (count) => `${count} parça`,
  formatDurationLong: (totalSec) => {
    const mins = Math.round(totalSec / 60);
    if (mins < 60) return `${mins} dk`;
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hours} sa ${rem} dk` : `${hours} sa`;
  },
  providerLabels: {
    audius: 'Audius',
    hearthis: 'Hearthis.at',
    jamendo: 'Jamendo',
    fma: 'Free Music Archive',
    archive: 'Archive.org',
    radio: 'Radio Browser',
    deezer: 'Deezer',
    itunes: 'iTunes',
    wikimedia: 'Wikimedia Commons',
    radioparadise: 'Radio Paradise',
    nightride: 'Nightride FM',
    fip: 'Radio France FIP',
    kexp: 'KEXP',
  },
};

const de: TranslationDict = {
  appName: 'Volna',
  appTagline: 'FLAC-Audioplayer mit Equalizer',
  navHome: 'Startseite',
  navSearch: 'Suche',
  navLibrary: 'Mediathek',
  navLiked: 'Gefällt mir',
  navEqualizer: 'Equalizer',
  navCache: 'Downloads',
  navSettings: 'Einstellungen',
  playlists: 'Playlists',
  createPlaylist: 'Playlist erstellen',
  createFirstPlaylist: 'Erste Playlist erstellen',
  importFiles: 'FLAC / MP3 hinzufügen',
  addMusic: 'Musik hinzufügen',
  searchPlaceholder: 'Musik online und in der Mediathek suchen...',
  clearSearch: 'Suche löschen',
  back: 'Zurück',
  forward: 'Vor',
  minimize: 'Minimieren',
  maximize: 'Maximieren',
  close: 'Schließen',

  myWave: 'Meine Welle',
  myWaveSubtitleInternet:
    'Live-Musikstream aus dem Internet passend zur Stimmung mit Equalizer, Downloads und synchronen Texten.',
  myWaveSubtitleSaved:
    'Spielt ausschließlich deine heruntergeladenen, zwischengespeicherten und lokalen FLAC-, WAV- und MP3-Titel.',
  waveSourceInternet: 'Aus dem Internet',
  waveSourceSaved: 'Geladen & Gespeichert',
  refreshWave: 'Welle aktualisieren',
  loadingWave: 'Stream wird geladen...',
  play: 'Abspielen',
  pause: 'Pause',
  shuffle: 'Zufall',
  moods: {
    all: 'Alle',
    evening: 'Abend',
    focus: 'Fokus',
    energy: 'Energie',
    calm: 'Ruhig',
  },
  featuredDay: 'Tipps des Tages',
  featuredSubtitle: 'Bereit zum Abspielen und Speichern',
  yourLibrary: 'Deine Mediathek',
  moodPrefix: 'Stimmung',
  internetWaveNow: 'Internet-Stream',
  noInternetTracks: 'Stream konnte nicht geladen werden',
  noInternetTracksDesc: 'Prüfe deine Internetverbindung oder wechsle zu gespeicherten Titeln.',
  retry: 'Erneut versuchen',

  colTitle: 'Titel',
  colAlbum: 'Album',
  colFormat: 'Format',
  colSource: 'Quelle',
  colCache: 'Cache',
  unknownAlbum: 'Unbekanntes Album',
  noTracksTitle: 'Noch keine Titel',
  noTracksDesc: 'Importiere FLAC, MP3 oder WAV vom PC oder lade Titel über die Suche herunter.',
  addToPlaylist: 'Zur Playlist hinzufügen',
  newPlaylistOption: '+ Neue Playlist',
  removeFromPlaylist: 'Aus Playlist entfernen',
  deleteFromLibrary: 'Aus Mediathek löschen',
  saveToCache: 'Im Cache speichern',
  savedOffline: 'Offline gespeichert',
  downloadToLibrary: 'In Player laden',
  downloaded: 'Geladen',
  saveFileToDisk: 'Datei auf PC speichern',
  trackActions: 'Titeloptionen',
  preview30s: '30 s Vorschau',
  fullTrack: 'Ganzer Titel',
  trackLike: 'Gefällt mir',
  trackUnlike: 'Nicht mehr liken',
  emptySavedWaveTitle: 'Keine gespeicherten Titel für diese Stimmung',
  emptySavedWaveDesc: 'Wähle „Alle“, füge Dateien hinzu oder lade Musik aus der Suche.',
  addFilesBtn: 'Dateien wählen',

  searchInternetTab: 'Online',
  searchLibraryTab: 'Mediathek',
  sourceAll: 'Alle Seiten',
  sourceAudius: 'Audius',
  sourceHearthis: 'Hearthis.at',
  sourceJamendo: 'Jamendo',
  sourceFma: 'FMA',
  sourceArchive: 'Archive.org',
  sourceRadio: 'Radio',
  sourceDeezer: 'Deezer',
  sourceItunes: 'iTunes',
  sourceWikimedia: 'Wikimedia',
  sourceRadioparadise: 'Radio Paradise',
  sourceNightride: 'Nightride FM',
  sourceFip: 'FIP Radio',
  sourceKexp: 'KEXP',
  sourceCustom: 'Eigene Seiten',
  sourceFromLabel: 'Quelle',
  sourceKindFull: 'volle Titel',
  sourceKindPreview: '30 s Vorschau',
  sourceKindLive: 'Live-Stream',
  sourceAuthNote: 'Offene Kataloge ohne Login. VK, Yandex Music und Spotify benötigen persönliche Token.',
  liveBadge: 'LIVE',
  searchResultsFor: 'Ergebnisse',
  searchLibraryHeading: 'Mediathek durchsuchen',
  searchInternetHeading: 'Musik im Internet suchen',
  foundCount: 'Gefunden',
  popularInternetTracks: 'Gerade beliebt',
  searching: 'Titel werden gesucht...',
  nothingFound: 'Nichts gefunden',
  nothingFoundDesc: 'Versuche einen anderen Suchbegriff oder wechsle die Quelle.',
  searchError: 'Musikkatalog nicht erreichbar. Bitte erneut versuchen.',
  searchPromptHint: 'Suche Künstler und Songs — sofort streamen und für offline direkt im Player speichern.',

  chooseTrackPrompt: 'Titel zum Abspielen auswählen',
  openLyrics: 'Liedtext öffnen',
  openEqualizer: 'Equalizer',
  openQueue: 'Warteschlange',
  prevTrack: 'Vorheriger Titel',
  nextTrack: 'Nächster Titel',
  repeatOff: 'Wiederholen aus',
  repeatAll: 'Liste wiederholen',
  repeatOne: 'Titel wiederholen',
  mute: 'Stummschalten',
  unmute: 'Ton einschalten',
  volume: 'Lautstärke',
  seekLabel: 'Wiedergabeposition',
  eqOnTooltip: 'Equalizer (an)',
  eqOffTooltip: 'Equalizer (aus)',

  queueTitle: 'Warteschlange',
  nowPlaying: 'Läuft gerade',
  upNext: 'Als Nächstes',
  queueEmpty: 'Keine weiteren Titel in der Warteschlange.',
  removeFromQueue: 'Aus Warteschlange entfernen',

  likedSubtitle: 'Alle Titel, die du mit einem Herz markiert hast.',
  librarySubtitle: 'Alle lokalen FLAC-, WAV- und MP3-Dateien sowie aus dem Internet geladene Titel.',
  edit: 'Bearbeiten',
  delete: 'Löschen',
  confirmDeletePlaylist: 'Playlist löschen',
  cancel: 'Abbrechen',
  emptyLikedTitle: 'Keine Favoriten vorhanden',
  emptyLikedDesc: 'Klicke auf das Herz neben einem Titel.',
  emptyPlaylistTitle: 'Diese Playlist ist leer',
  emptyPlaylistDesc: 'Klicke auf „⋯“ bei einem Titel, um ihn hinzuzufügen.',
  emptyLibraryTitle: 'Deine Mediathek ist leer',
  emptyLibraryDesc: 'Ziehe Audiodateien hierher oder lade Songs aus der Suche.',
  addMusicBtn: 'Musik hinzufügen',

  newPlaylistModalTitle: 'Neue Playlist',
  editPlaylistModalTitle: 'Playlist bearbeiten',
  playlistNameLabel: 'Name',
  playlistNamePlaceholder: 'z. B. Nachtfahrt',
  playlistDescLabel: 'Beschreibung',
  playlistDescPlaceholder: 'Optional',
  playlistColorLabel: 'Cover-Farbe',
  save: 'Speichern',
  create: 'Erstellen',

  eqTitle: 'Equalizer',
  eqSubtitle: '10-Band parametrischer Equalizer mit Echtzeitverarbeitung und Limiter.',
  eqEnabled: 'Aktiv',
  eqDisabled: 'Aus',
  eqLimiterOn: 'Limiter an',
  eqLimiterOff: 'Limiter aus',
  eqReset: 'Zurücksetzen',
  eqPresets: 'Klang-Presets',
  eqSaveCurrent: 'Aktuelles speichern',
  eqPresetPlaceholder: 'Preset-Name...',
  eqPreamp: 'Vorverst.',
  eqHz: 'Hz',
  eqSpectrumHint: 'Spiele einen Titel ab, um das Spektrum zu sehen',
  eqPresetNames: {
    flat: 'Neutral',
    'bass-boost': 'Tiefer Bass',
    rock: 'Rock',
    electronic: 'Elektronik',
    pop: 'Pop',
    jazz: 'Jazz',
    classical: 'Klassik',
    hiphop: 'Hip-Hop',
    vocal: 'Stimme',
    night: 'Nachtmodus',
  },

  cacheTitle: 'Downloads',
  cacheSubtitle: 'Titel werden ohne Größenlimit in einem lokalen Ordner auf der Festplatte gespeichert.',
  cacheAllBtn: 'Alle cachen',
  cacheAllDone: 'Alle Titel im Cache',
  cachingProgress: 'Speichern...',
  clearCache: 'Cache leeren',
  confirmClearCache: 'Leeren bestätigen',
  cacheUsed: 'Belegter Speicher',
  cacheSavedTracks: 'Gespeicherte Titel',
  cacheQuota: 'Verfügbares Kontingent',
  cacheHint: 'Importierte FLAC/MP3-Dateien und heruntergeladene Titel werden ohne Größenlimit in einem lokalen Ordner gespeichert.',
  availableOffline: 'Heruntergeladene Dateien',
  cacheEmptyTitle: 'Noch keine heruntergeladenen Titel',
  cacheEmptyDesc: 'Lade Titel in der Suche herunter oder importiere Audiodateien von der Festplatte.',

  noActiveTrack: 'Kein aktiver Titel',
  noActiveTrackDesc: 'Starte einen Titel, um synchrone Liedtexte zu sehen.',
  lyricsSyncedHeader: 'Live-Liedtexte',
  lyricsPlainHeader: 'Liedtext',
  lyricsEditorHeader: 'LRC-Editor für synchrone Texte',
  editLrc: 'LRC bearbeiten',
  addLyrics: 'Text hinzufügen',
  lrcFileBtn: '.lrc-Datei',
  findLyricsOnline: 'Text suchen',
  searchingLyrics: 'Suche...',
  createLyricsAi: 'Mit KI erstellen',
  generatingLyrics: 'Erstelle...',
  autoSyncLyrics: 'Synchronisieren',
  lyricsWordSyncMode: 'Wort-Sync',
  lyricsLineSyncMode: 'Zeilen-Sync',
  lyricsOffsetHint: 'Text-Timing zur Musik verschieben (0.1 s)',
  lyricsHint: 'Klicke auf eine Zeile, um direkt dorthin zu springen. Nutze − / + zur Feinjustierung.',
  insertTimestamp: 'Einfügen',
  noLyricsTitle: 'Noch kein Liedtext vorhanden',
  noLyricsDesc: 'Suche automatisch online, lade eine .lrc-Datei hoch oder füge Text manuell ein.',
  loadLrcBtn: '.lrc laden',
  openEditorBtn: 'Editor öffnen',
  lyricsNotFound: 'Kein Liedtext gefunden',

  settingsTitle: 'Einstellungen',
  settingsSubtitle: 'Sprache, Online-Suche und Windows-Installationsprogramm.',
  languageSectionTitle: 'Sprache der Oberfläche',
  languageSectionDesc: 'Der Sprachwechsel gilt sofort für den gesamten Player.',
  onlineSectionTitle: 'Online-Suche & Welle',
  onlineSectionDesc: 'Bevorzugte Musikquelle und automatische Liedtextsuche.',
  defaultSourceLabel: 'Standard-Musikquelle',
  defaultWaveSourceLabel: 'Standard-Wellenquelle',
  autoLyricsLabel: 'Liedtexte automatisch laden (LRCLib)',
  autoLyricsDesc: 'Sucht automatisch synchrone .lrc-Texte beim Öffnen der Textansicht.',
  themeSectionTitle: 'Stile & Design-Studio',
  themeSectionDesc: 'Wähle einen Stil oder passe Form, Schrift, Oberfläche, Hintergrundleuchten und Farben live an.',
  themePresetsLabel: 'Stil-Vorlagen',
  themeCustomColorsLabel: 'Eigene Farbpalette',
  themePreviewLabel: 'Live-Vorschau',
  themeResetBtn: 'Stil zurücksetzen',
  themeSaveBtn: 'Stil speichern',
  themeNamePlaceholder: 'Stil-Name...',
  themeExportBtn: 'JSON exportieren',
  themeImportBtn: 'JSON importieren',
  themeColorBg: 'Hintergrund',
  themeColorSurface: 'Leisten & Player',
  themeColorSurfaceAlt: 'Felder & Fenster',
  themeColorText: 'Haupttext',
  themeColorTextMuted: 'Sekundärtext',
  themeColorAccent: 'Akzentfarbe',
  themeColorBorder: 'Rahmen & Linien',
  themeColorSuccess: 'Cache & Status',
  themePresetNames: {
    'volna-studio': 'Volna Studio',
    'spotify-soft': 'Spotify Soft',
    'glass-aurora': 'Glas & Aurora',
    'cyber-neon': 'Neon-Raster',
    'vinyl-classic': 'Warmes Vinyl',
    'minimal-paper': 'Helles Papier',
    'brutalist-mono': 'Mono-Terminal',
  },
  toastThemeSaved: 'Stil gespeichert',
  toastThemeExported: 'Stil-JSON kopiert',
  toastThemeImported: 'Stil angewendet',
  toastThemeImportError: 'Ungültiges Stil-JSON',
  toastThemeReset: 'Stil zurückgesetzt',
  stylePresetsLabel: 'Stil-Vorlagen',
  styleSaveBtn: 'Eigenen Stil speichern',
  styleTabShape: 'Stil & Form',
  styleTabColors: 'Farben',
  styleRadiusLabel: 'Eckenradius',
  styleGlowLabel: 'Leuchten',
  styleScaleLabel: 'Textgröße',
  styleFontLabel: 'Schriftart',
  styleSurfaceLabel: 'Oberfläche',
  styleSurfaceElevated: 'Erhaben',
  styleSurfaceGlass: 'Glas',
  styleSurfaceBordered: 'Kontur',
  styleSurfaceFlat: 'Flach',
  styleBgLabel: 'Hintergrund',
  styleBgSolid: 'Klar',
  styleBgGlow: 'Licht',
  styleBgAurora: 'Aurora',
  styleBgGrid: 'Raster',
  styleCoverLabel: 'Cover-Form',
  styleCoverRounded: 'Rundlich',
  styleCoverSoft: 'Weich',
  styleCoverSharp: 'Eckig',
  styleCoverCircle: 'Vinyl',
  styleDensityLabel: 'Dichte',
  styleDensityCompact: 'Kompakt',
  styleDensityNormal: 'Normal',
  styleDensitySpacious: 'Luftig',
  sourcesSectionTitle: 'Seiten-Quellen',
  sourcesSectionSubtitle: 'Kataloge verwalten, eigene Seiten hinzufügen, Ping & Audiotest prüfen.',
  sourcesManagerDesc: 'Aktiviere oder deaktiviere Suchseiten, füge eigene Streams/Playlists/APIs hinzu und prüfe Ping sowie Audiowiedergabe.',
  sourcesCheckAllBtn: 'Alle prüfen',
  sourcesCheckingAll: 'Prüfe...',
  sourcesCheckAllDone: 'Alle Quellen geprüft',
  sourcesCheckBtn: 'Prüfen',
  sourcesChecking: 'Prüfe...',
  sourcesNotChecked: 'Nicht geprüft',
  sourcesOffline: 'Nicht erreichbar',
  sourcesAudioOk: 'Audio: OK',
  sourcesAudioUnknown: 'API / Katalog',
  sourcesAddTitle: 'Eigene Seite oder Stream hinzufügen',
  sourcesAddTypesHint: 'Direktstream, M3U/PLS oder JSON-API',
  sourcesNamePlaceholder: 'Name (z. B. Mein Radio)',
  sourcesUrlPlaceholder: 'https://example.com/stream.mp3 oder /api?q={q}',
  sourcesTypeLabel: 'Quelltyp',
  sourcesTypeStream: 'Audiostream',
  sourcesTypePlaylist: 'M3U/PLS-Playlist',
  sourcesTypeJson: 'JSON-API',
  sourcesTestUrlBtn: 'URL testen',
  sourcesAddBtn: 'Hinzufügen',
  sourcesInvalidUrl: 'Bitte gültige http:// oder https:// URL eingeben',
  sourcesNameRequired: 'Bitte einen Namen eingeben',
  sourcesAddedToast: 'Quelle hinzugefügt',
  sourcesCustomListTitle: 'Deine eigenen Quellen',
  sourcesBuiltinListTitle: 'Integrierte Seiten',
  installerSectionTitle: 'Windows-Installer (.exe)',
  installerSectionDesc:
    'Bereit als eigenständiges Windows 10/11-Programm mit NSIS-Installer und FLAC-Dateiverknüpfung.',
  installerCardTitle: 'NSIS-Installer (.exe)',
  installerCardDesc:
    'Erstellt Volna-Setup.exe mit Ordnerauswahl, Desktop-Verknüpfung und Dateiverknüpfungen.',
  downloadBatBtn: 'build-windows.bat herunterladen',
  pwaCardTitle: 'Als Desktop-Fenster installieren',
  pwaCardDesc: 'Ohne Build über Chrome oder Edge als eigenes Fenster anheften.',
  pwaInstallBtn: 'App installieren',
  pwaHint: 'Über das Installationssymbol in der Browser-Adressleiste verfügbar',
  step1Title: 'Projekt auf einen Windows-PC laden',
  step1Desc: 'Enthält Electron-Shell (electron/main.cjs, preload.cjs) und NSIS-Konfiguration.',
  step2Title: 'build-windows.bat per Klick starten',
  step2Desc: 'Das Skript installiert Abhängigkeiten und baut den Installer. Oder manuell:',
  step3Title: 'Fertigen Installer (.exe) öffnen',
  step3Desc: 'Im Ordner release liegt der Installer mit Unterstützung für FLAC, MP3, WAV, OGG und M4A.',
  copy: 'Kopieren',
  copied: 'Kopiert',
  specArch: 'Architektur',
  specFormats: 'Formate',
  specInstaller: 'Installer',
  specBuildReq: 'Voraussetzung',
  specInstallerValue: 'NSIS (RU / EN)',

  toastAppInstalled: 'App installiert',
  toastCacheMissing: 'Datei nicht im Cache gefunden. Bitte erneut hinzufügen.',
  toastPlayError: 'Titel konnte nicht abgespielt werden',
  toastAddedToCache: 'für offline gespeichert',
  toastRemovedFromCache: 'aus dem Cache entfernt',
  toastLocalKeptInCache: 'Lokale Dateien bleiben in der Mediathek im Cache',
  toastCacheError: 'Speichern im Cache fehlgeschlagen',
  toastDownloadedToLibrary: 'heruntergeladen und offline verfügbar',
  toastDownloadError: 'Download fehlgeschlagen',
  toastCacheClearedKept: 'Cache geleert (lokale und geladene Dateien behalten)',
  toastCacheClearedAll: 'Offline-Cache geleert',
  toastSupportedFormats: 'Unterstützt: FLAC, WAV, MP3, OGG, M4A und .lrc',
  toastLyricsLoaded: 'Liedtext geladen',
  toastLyricsSaved: 'Liedtext gespeichert',
  toastLyricsFoundOnline: 'Synchroner Liedtext gefunden',
  toastLyricsPlainFound: 'Text gefunden — klicke auf Synchronisieren für Animation',
  toastLyricsGenerated: 'Synchroner Liedtext erstellt',
  toastLyricsSynced: 'Karaoke-Timing hinzugefügt',
  toastLyricsGenError: 'Text konnte nicht erstellt werden',
  toastLiveNoDownload: 'Live-Radio kann nicht als Datei heruntergeladen werden',
  toastAddedToPlaylist: 'Zur Playlist hinzugefügt',
  toastPlaylistUpdated: 'Playlist aktualisiert',
  toastPlaylistCreated: 'Playlist erstellt',
  toastPlaylistDeleted: 'Playlist gelöscht',
  toastPresetSaved: 'Preset gespeichert',
  toastTrackDeleted: 'Titel entfernt',
  toastImportedCount: 'Hinzugefügt und gespeichert',
  toastCachedCount: 'Im Cache gespeichert',
  toastDropTitle: 'Audiodateien hier ablegen',
  toastDropSubtitle: 'FLAC, WAV, MP3, OGG, M4A, OPUS oder .lrc-Texte',
  toastDiskSaved: 'Datei auf dem PC gespeichert',
  toastDiskSaveError: 'Speichern fehlgeschlagen',

  formatTracks: (count) => `${count} Titel`,
  formatDurationLong: (totalSec) => {
    const mins = Math.round(totalSec / 60);
    if (mins < 60) return `${mins} Min.`;
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hours} Std. ${rem} Min.` : `${hours} Std.`;
  },
  providerLabels: {
    audius: 'Audius',
    hearthis: 'Hearthis.at',
    jamendo: 'Jamendo',
    fma: 'Free Music Archive',
    archive: 'Archive.org',
    radio: 'Radio Browser',
    deezer: 'Deezer',
    itunes: 'iTunes',
    wikimedia: 'Wikimedia Commons',
    radioparadise: 'Radio Paradise',
    nightride: 'Nightride FM',
    fip: 'Radio France FIP',
    kexp: 'KEXP',
  },
};

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = { ru, en, tr, de };
