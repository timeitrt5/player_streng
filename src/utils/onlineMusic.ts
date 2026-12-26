import type {
  AudioFormat,
  CustomMusicSource,
  LanguageCode,
  MoodFilter,
  MoodTag,
  OnlineProvider,
  OnlineSourceFilter,
  SourceHealthResult,
  Track,
  WaveFilters,
} from '../types/audio';

const AUDIUS_API = 'https://discoveryprovider.audius.co/v1';
const AUDIUS_APP = 'volna_player';
const HEARTHIS_API = 'https://api-v2.hearthis.at';
const ARCHIVE_API = 'https://archive.org';
const WIKIMEDIA_API = 'https://commons.wikimedia.org/w/api.php';
const RADIO_BROWSER_API = 'https://de1.api.radio-browser.info/json/stations/search';
const DEEZER_API = 'https://api.deezer.com';
const ITUNES_API = 'https://itunes.apple.com/search';
const LRCLIB_GET_API = 'https://lrclib.net/api/get';
const LRCLIB_SEARCH_API = 'https://lrclib.net/api/search';
const LYRICS_OVH_API = 'https://api.lyrics.ovh/v1';

export interface OnlineProviderInfo {
  id: OnlineProvider;
  domain: string;
  siteUrl: string;
  probeUrl: string;
  sampleStreamUrl?: string;
  kind: 'full' | 'preview' | 'live';
}

export const ONLINE_PROVIDER_LIST: OnlineProviderInfo[] = [
  {
    id: 'audius',
    domain: 'audius.co',
    siteUrl: 'https://audius.co',
    probeUrl: `${AUDIUS_API}/tracks/trending?app_name=${AUDIUS_APP}&limit=1`,
    kind: 'full',
  },
  {
    id: 'hearthis',
    domain: 'hearthis.at',
    siteUrl: 'https://hearthis.at',
    probeUrl: `${HEARTHIS_API}/feed/?type=popular&count=1`,
    kind: 'full',
  },
  {
    id: 'jamendo',
    domain: 'jamendo.com',
    siteUrl: 'https://www.jamendo.com',
    probeUrl: `${ARCHIVE_API}/advancedsearch.php?q=mediatype:audio+AND+collection:jamendo-albums&rows=1&output=json`,
    kind: 'full',
  },
  {
    id: 'fma',
    domain: 'freemusicarchive.org',
    siteUrl: 'https://freemusicarchive.org',
    probeUrl: `${ARCHIVE_API}/advancedsearch.php?q=mediatype:audio+AND+collection:freemusicarchive&rows=1&output=json`,
    kind: 'full',
  },
  {
    id: 'archive',
    domain: 'archive.org',
    siteUrl: 'https://archive.org/details/audio_music',
    probeUrl: `${ARCHIVE_API}/advancedsearch.php?q=mediatype:audio+AND+collection:netlabels&rows=1&output=json`,
    sampleStreamUrl: 'https://archive.org/download/Footsteps_457/footsteps.mp3',
    kind: 'full',
  },
  {
    id: 'wikimedia',
    domain: 'commons.wikimedia.org',
    siteUrl: 'https://commons.wikimedia.org',
    probeUrl: `${WIKIMEDIA_API}?action=query&format=json&origin=*&list=search&srnamespace=6&srsearch=filetype:audio+piano&srlimit=1`,
    sampleStreamUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/8f/Chopin_-_Waltz_in_D-flat_Op-64_No-1_%28Minute%29_%28Piano_Performance_by_eld%C3%BCendes%C3%BCarez%29.wav',
    kind: 'full',
  },
  {
    id: 'radioparadise',
    domain: 'radioparadise.com',
    siteUrl: 'https://radioparadise.com',
    probeUrl: 'https://stream.radioparadise.com/aac-320',
    sampleStreamUrl: 'https://stream.radioparadise.com/flac',
    kind: 'live',
  },
  {
    id: 'nightride',
    domain: 'nightride.fm',
    siteUrl: 'https://nightride.fm',
    probeUrl: 'https://stream.nightride.fm/nightride.mp3',
    sampleStreamUrl: 'https://stream.nightride.fm/nightride.mp3',
    kind: 'live',
  },
  {
    id: 'fip',
    domain: 'radiofrance.fr',
    siteUrl: 'https://www.radiofrance.fr/fip',
    probeUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    sampleStreamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    kind: 'live',
  },
  {
    id: 'kexp',
    domain: 'kexp.org',
    siteUrl: 'https://www.kexp.org',
    probeUrl: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3',
    sampleStreamUrl: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3',
    kind: 'live',
  },
  {
    id: 'radio',
    domain: 'radio-browser.info',
    siteUrl: 'https://www.radio-browser.info',
    probeUrl: `${RADIO_BROWSER_API}?tag=music&limit=1&hidebroken=true`,
    sampleStreamUrl: 'https://radiorecord.hostingradio.ru/jackin96.aacp',
    kind: 'live',
  },
  {
    id: 'deezer',
    domain: 'deezer.com',
    siteUrl: 'https://www.deezer.com',
    probeUrl: `${DEEZER_API}/chart/0/tracks?limit=1`,
    kind: 'preview',
  },
  {
    id: 'itunes',
    domain: 'itunes.apple.com',
    siteUrl: 'https://music.apple.com',
    probeUrl: `${ITUNES_API}?term=ambient&media=music&entity=song&limit=1`,
    kind: 'preview',
  },
];

export const ONLINE_PROVIDER_MAP: Record<OnlineProvider, OnlineProviderInfo> = ONLINE_PROVIDER_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<OnlineProvider, OnlineProviderInfo>,
);

const ACCENT_PALETTE = ['#7A6340', '#4D5C66', '#8B6F3E', '#5A5266', '#4B5E54', '#6E5042'];

function pickAccent(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return ACCENT_PALETTE[Math.abs(hash) % ACCENT_PALETTE.length];
}

function moodToQuery(mood: MoodFilter): { genre?: string; query: string } {
  switch (mood) {
    case 'evening':
      return { genre: 'Lo-Fi', query: 'night chill lofi' };
    case 'focus':
      return { genre: 'Ambient', query: 'ambient focus instrumental' };
    case 'energy':
      return { genre: 'Electronic', query: 'electronic house dance' };
    case 'calm':
      return { genre: 'Acoustic', query: 'piano acoustic calm' };
    default:
      return { query: 'chill electronic' };
  }
}

/* ---------- Curated High-Quality Live Streams (Radio Paradise / Nightride / FIP / KEXP) ---------- */

const RADIO_PARADISE_CHANNELS: Track[] = [
  {
    id: 'online-radioparadise-main-flac',
    title: 'Radio Paradise — Main Mix (FLAC)',
    artist: 'Radio Paradise',
    album: 'Lossless Eclectic Rock & Indie',
    duration: 0,
    format: 'FLAC',
    accentColor: '#3B6E8C',
    mood: 'focus',
    source: 'online',
    onlineProvider: 'radioparadise',
    sourceDomain: 'radioparadise.com',
    sourceUrl: 'https://radioparadise.com',
    isLive: true,
    streamUrl: 'https://stream.radioparadise.com/flac',
    addedAt: 0,
  },
  {
    id: 'online-radioparadise-mellow-flac',
    title: 'Radio Paradise — Mellow Mix (FLAC)',
    artist: 'Radio Paradise',
    album: 'Lossless Chill & Acoustic',
    duration: 0,
    format: 'FLAC',
    accentColor: '#4B5E54',
    mood: 'calm',
    source: 'online',
    onlineProvider: 'radioparadise',
    sourceDomain: 'radioparadise.com',
    sourceUrl: 'https://radioparadise.com',
    isLive: true,
    streamUrl: 'https://stream.radioparadise.com/mellow-flac',
    addedAt: 0,
  },
  {
    id: 'online-radioparadise-rock-flac',
    title: 'Radio Paradise — Rock Mix (FLAC)',
    artist: 'Radio Paradise',
    album: 'Lossless Classic & Modern Rock',
    duration: 0,
    format: 'FLAC',
    accentColor: '#7A4235',
    mood: 'energy',
    source: 'online',
    onlineProvider: 'radioparadise',
    sourceDomain: 'radioparadise.com',
    sourceUrl: 'https://radioparadise.com',
    isLive: true,
    streamUrl: 'https://stream.radioparadise.com/rock-flac',
    addedAt: 0,
  },
  {
    id: 'online-radioparadise-global-aac',
    title: 'Radio Paradise — Global Mix (320k)',
    artist: 'Radio Paradise',
    album: 'World & Eclectic',
    duration: 0,
    format: 'AAC',
    bitrateKbps: 320,
    accentColor: '#8B6F3E',
    mood: 'evening',
    source: 'online',
    onlineProvider: 'radioparadise',
    sourceDomain: 'radioparadise.com',
    sourceUrl: 'https://radioparadise.com',
    isLive: true,
    streamUrl: 'https://stream.radioparadise.com/global-320',
    addedAt: 0,
  },
];

const NIGHTRIDE_CHANNELS: Track[] = [
  {
    id: 'online-nightride-main',
    title: 'Nightride FM — Synthwave',
    artist: 'Nightride FM',
    album: 'Synthwave / Outrun',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 320,
    accentColor: '#6D28D9',
    mood: 'evening',
    source: 'online',
    onlineProvider: 'nightride',
    sourceDomain: 'nightride.fm',
    sourceUrl: 'https://nightride.fm',
    isLive: true,
    streamUrl: 'https://stream.nightride.fm/nightride.mp3',
    addedAt: 0,
  },
  {
    id: 'online-nightride-chillsynth',
    title: 'Nightride FM — Chillsynth',
    artist: 'Nightride FM',
    album: 'Chillsynth / Ambient Retro',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 320,
    accentColor: '#0E7490',
    mood: 'focus',
    source: 'online',
    onlineProvider: 'nightride',
    sourceDomain: 'nightride.fm',
    sourceUrl: 'https://nightride.fm',
    isLive: true,
    streamUrl: 'https://stream.nightride.fm/chillsynth.mp3',
    addedAt: 0,
  },
  {
    id: 'online-nightride-datawave',
    title: 'Nightride FM — Datawave',
    artist: 'Nightride FM',
    album: 'Cyberpunk / Electronic',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 320,
    accentColor: '#2563EB',
    mood: 'energy',
    source: 'online',
    onlineProvider: 'nightride',
    sourceDomain: 'nightride.fm',
    sourceUrl: 'https://nightride.fm',
    isLive: true,
    streamUrl: 'https://stream.nightride.fm/datawave.mp3',
    addedAt: 0,
  },
  {
    id: 'online-nightride-ebsm',
    title: 'Nightride FM — EBSM / Darksynth',
    artist: 'Nightride FM',
    album: 'Dark Electronic / Industrial',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 320,
    accentColor: '#991B1B',
    mood: 'energy',
    source: 'online',
    onlineProvider: 'nightride',
    sourceDomain: 'nightride.fm',
    sourceUrl: 'https://nightride.fm',
    isLive: true,
    streamUrl: 'https://stream.nightride.fm/ebsm.mp3',
    addedAt: 0,
  },
];

const FIP_CHANNELS: Track[] = [
  {
    id: 'online-fip-main',
    title: 'FIP — Direct',
    artist: 'Radio France',
    album: 'Eclectic Ad-Free Radio',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 128,
    accentColor: '#BE185D',
    mood: 'focus',
    source: 'online',
    onlineProvider: 'fip',
    sourceDomain: 'radiofrance.fr',
    sourceUrl: 'https://www.radiofrance.fr/fip',
    isLive: true,
    streamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    addedAt: 0,
  },
  {
    id: 'online-fip-rock',
    title: 'FIP — Rock',
    artist: 'Radio France',
    album: 'Rock & Alternative',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 128,
    accentColor: '#9A3412',
    mood: 'energy',
    source: 'online',
    onlineProvider: 'fip',
    sourceDomain: 'radiofrance.fr',
    sourceUrl: 'https://www.radiofrance.fr/fip/radio-rock',
    isLive: true,
    streamUrl: 'https://icecast.radiofrance.fr/fiprock-midfi.mp3',
    addedAt: 0,
  },
  {
    id: 'online-fip-jazz',
    title: 'FIP — Jazz',
    artist: 'Radio France',
    album: 'Jazz & Nu-Jazz',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 128,
    accentColor: '#4D5C66',
    mood: 'evening',
    source: 'online',
    onlineProvider: 'fip',
    sourceDomain: 'radiofrance.fr',
    sourceUrl: 'https://www.radiofrance.fr/fip/radio-jazz',
    isLive: true,
    streamUrl: 'https://icecast.radiofrance.fr/fipjazz-midfi.mp3',
    addedAt: 0,
  },
  {
    id: 'online-fip-electro',
    title: 'FIP — Electro',
    artist: 'Radio France',
    album: 'Electronic & Downtempo',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 128,
    accentColor: '#1D4ED8',
    mood: 'energy',
    source: 'online',
    onlineProvider: 'fip',
    sourceDomain: 'radiofrance.fr',
    sourceUrl: 'https://www.radiofrance.fr/fip/radio-electro',
    isLive: true,
    streamUrl: 'https://icecast.radiofrance.fr/fipelectro-midfi.mp3',
    addedAt: 0,
  },
  {
    id: 'online-fip-groove',
    title: 'FIP — Groove',
    artist: 'Radio France',
    album: 'Soul, Funk & Hip-Hop',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 128,
    accentColor: '#7A6340',
    mood: 'evening',
    source: 'online',
    onlineProvider: 'fip',
    sourceDomain: 'radiofrance.fr',
    sourceUrl: 'https://www.radiofrance.fr/fip/radio-groove',
    isLive: true,
    streamUrl: 'https://icecast.radiofrance.fr/fipgroove-midfi.mp3',
    addedAt: 0,
  },
];

const KEXP_CHANNELS: Track[] = [
  {
    id: 'online-kexp-live',
    title: 'KEXP 90.3 FM Seattle — Live',
    artist: 'KEXP',
    album: 'Indie, Alternative & Live Sessions',
    duration: 0,
    format: 'MP3',
    bitrateKbps: 128,
    accentColor: '#C2410C',
    mood: 'energy',
    source: 'online',
    onlineProvider: 'kexp',
    sourceDomain: 'kexp.org',
    sourceUrl: 'https://www.kexp.org',
    isLive: true,
    streamUrl: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3',
    addedAt: 0,
  },
];

function filterStaticChannels(list: Track[], query: string): Track[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const matched = list.filter((item) =>
    `${item.title} ${item.artist} ${item.album}`.toLowerCase().includes(q),
  );
  return matched;
}

/* ---------- Audius ---------- */

interface AudiusArtwork {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
}

interface AudiusTrack {
  id: string;
  title: string;
  duration: number;
  genre?: string;
  permalink?: string;
  is_streamable?: boolean;
  release_date?: string;
  artwork?: AudiusArtwork;
  user?: {
    name?: string;
    handle?: string;
  };
}

function mapAudiusTrack(item: AudiusTrack, fallbackMood: MoodTag): Track | null {
  if (!item?.id || !item?.title || item.is_streamable === false) return null;
  const cover =
    item.artwork?.['480x480'] || item.artwork?.['1000x1000'] || item.artwork?.['150x150'];
  const year = item.release_date ? parseInt(item.release_date.slice(0, 4), 10) : undefined;
  const permalinkPath = item.permalink
    ? `https://audius.co${item.permalink.startsWith('/') ? item.permalink : `/${item.permalink}`}`
    : 'https://audius.co';
  return {
    id: `online-audius-${item.id}`,
    title: item.title,
    artist: item.user?.name || item.user?.handle || 'Audius Artist',
    album: item.genre || 'Audius',
    year: year && !Number.isNaN(year) ? year : undefined,
    duration: Math.max(1, item.duration || 180),
    format: 'MP3',
    bitrateKbps: 320,
    coverUrl: cover,
    accentColor: pickAccent(item.id),
    mood: fallbackMood,
    source: 'online',
    onlineProvider: 'audius',
    sourceDomain: 'audius.co',
    sourceUrl: permalinkPath,
    isPreview: false,
    streamUrl: `${AUDIUS_API}/tracks/${encodeURIComponent(item.id)}/stream?app_name=${AUDIUS_APP}`,
    addedAt: Date.now(),
  };
}

async function fetchAudiusSearch(query: string, limit = 16, mood: MoodTag = 'focus'): Promise<Track[]> {
  const url = `${AUDIUS_API}/tracks/search?query=${encodeURIComponent(query)}&app_name=${AUDIUS_APP}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Audius HTTP ${res.status}`);
  const json = (await res.json()) as { data?: AudiusTrack[] };
  return (json.data ?? [])
    .filter((t) => t.is_streamable !== false && t.duration > 15 && t.duration < 900)
    .map((t) => mapAudiusTrack(t, mood))
    .filter((t): t is Track => t !== null);
}

async function fetchAudiusTrending(genre?: string, limit = 18, mood: MoodTag = 'energy'): Promise<Track[]> {
  const genreParam = genre ? `&genre=${encodeURIComponent(genre)}` : '';
  const url = `${AUDIUS_API}/tracks/trending?app_name=${AUDIUS_APP}&limit=${limit}${genreParam}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Audius trending HTTP ${res.status}`);
  const json = (await res.json()) as { data?: AudiusTrack[] };
  return (json.data ?? [])
    .filter((t) => t.is_streamable !== false && t.duration > 20 && t.duration < 720)
    .map((t) => mapAudiusTrack(t, mood))
    .filter((t): t is Track => t !== null);
}

/* ---------- Hearthis.at ---------- */

interface HearthisTrack {
  id: string;
  title?: string;
  duration?: string | number;
  genre?: string;
  release_date?: string;
  stream_url?: string;
  artwork_url?: string;
  thumb?: string;
  permalink_url?: string;
  user?: {
    username?: string;
  };
}

function mapHearthisTrack(item: HearthisTrack, fallbackMood: MoodTag): Track | null {
  if (!item?.id || !item?.title || !item?.stream_url) return null;
  const duration = Number(item.duration);
  if (!Number.isFinite(duration) || duration < 15) return null;
  const year = item.release_date ? parseInt(item.release_date.slice(0, 4), 10) : undefined;
  return {
    id: `online-hearthis-${item.id}`,
    title: item.title.trim(),
    artist: item.user?.username?.trim() || 'Hearthis Artist',
    album: item.genre?.trim() || 'Hearthis.at',
    year: year && !Number.isNaN(year) ? year : undefined,
    duration: Math.round(duration),
    format: 'MP3',
    bitrateKbps: 320,
    coverUrl: item.artwork_url || item.thumb || undefined,
    accentColor: pickAccent(`hearthis-${item.id}`),
    mood: fallbackMood,
    source: 'online',
    onlineProvider: 'hearthis',
    sourceDomain: 'hearthis.at',
    sourceUrl: item.permalink_url || 'https://hearthis.at',
    isPreview: false,
    streamUrl: item.stream_url,
    addedAt: Date.now(),
  };
}

function selectHearthisTracks(items: HearthisTrack[], limit: number, mood: MoodTag): Track[] {
  const mapped = items
    .map((item) => mapHearthisTrack(item, mood))
    .filter((t): t is Track => t !== null);
  const shorter = mapped.filter((t) => t.duration <= 1500);
  const longer = mapped.filter((t) => t.duration > 1500);
  return [...shorter, ...longer].slice(0, limit);
}

async function fetchHearthisSearch(query: string, limit = 8, mood: MoodTag = 'focus'): Promise<Track[]> {
  const fetchCount = Math.min(20, Math.max(limit * 2, 12));
  const url = `${HEARTHIS_API}/search/?t=${encodeURIComponent(query)}&count=${fetchCount}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Hearthis HTTP ${res.status}`);
  const data = (await res.json()) as HearthisTrack[];
  if (!Array.isArray(data)) return [];
  return selectHearthisTracks(data, limit, mood);
}

async function fetchHearthisPopular(limit = 12, mood: MoodTag = 'energy'): Promise<Track[]> {
  const url = `${HEARTHIS_API}/feed/?type=popular&page=1&count=${Math.min(20, Math.max(limit * 2, 14))}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Hearthis feed HTTP ${res.status}`);
  const data = (await res.json()) as HearthisTrack[];
  if (!Array.isArray(data)) return [];
  return selectHearthisTracks(data, limit, mood);
}

/* ---------- Internet Archive family (Archive.org / Jamendo / Free Music Archive) ---------- */

interface ArchiveSearchDoc {
  identifier?: string;
  title?: string | string[];
  creator?: string | string[];
  year?: string | number;
  format?: string[];
}

interface ArchiveFileEntry {
  name?: string;
  format?: string;
  title?: string;
  length?: string | number;
  size?: string | number;
}

interface ArchiveMetadata {
  metadata?: {
    title?: string | string[];
    creator?: string | string[];
    year?: string | number;
  };
  files?: ArchiveFileEntry[];
}

function firstString(value: string | string[] | undefined): string {
  if (!value) return '';
  return Array.isArray(value) ? String(value[0] ?? '') : String(value);
}

function parseArchiveDuration(raw: string | number | undefined): number {
  if (raw == null) return 180;
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(1, Math.round(raw));
  const str = String(raw).trim();
  if (str.includes(':')) {
    const parts = str.split(':').map((p) => Number(p));
    if (parts.every((n) => Number.isFinite(n))) {
      return Math.max(1, Math.round(parts.reduce((acc, n) => acc * 60 + n, 0)));
    }
  }
  const num = parseFloat(str);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 180;
}

function detectArchiveFormat(fileName: string): AudioFormat {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.flac')) return 'FLAC';
  if (lower.endsWith('.ogg') || lower.endsWith('.oga')) return 'OGG';
  if (lower.endsWith('.m4a')) return 'M4A';
  if (lower.endsWith('.wav')) return 'WAV';
  return 'MP3';
}

function splitArtistAndAlbum(rawTitle: string): { artist?: string; album?: string } {
  const idx = rawTitle.indexOf(' - ');
  if (idx > 1 && idx < rawTitle.length - 4) {
    return {
      artist: rawTitle.slice(0, idx).trim(),
      album: rawTitle.slice(idx + 3).trim(),
    };
  }
  return {};
}

async function resolveArchiveItem(
  doc: ArchiveSearchDoc,
  provider: 'archive' | 'jamendo' | 'fma',
  fallbackMood: MoodTag,
): Promise<Track | null> {
  const id = doc.identifier;
  if (!id) return null;
  try {
    const res = await fetch(`${ARCHIVE_API}/metadata/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const meta = (await res.json()) as ArchiveMetadata;
    const files = meta.files ?? [];

    const audioFiles = files.filter((f) => {
      if (!f.name) return false;
      const size = Number(f.size) || 0;
      if (size > 0 && size < 40_000) return false;
      if (/\.(flac|mp3|ogg|m4a)$/i.test(f.name)) return true;
      return false;
    });

    if (audioFiles.length === 0) return null;

    const chosen =
      audioFiles.find((f) => /\.flac$/i.test(f.name!)) ??
      audioFiles.find((f) => /\.mp3$/i.test(f.name!)) ??
      audioFiles[0];

    const fileName = chosen.name!;
    const format = detectArchiveFormat(fileName);
    const rawDocTitle = firstString(doc.title) || firstString(meta.metadata?.title) || id;
    const split = splitArtistAndAlbum(rawDocTitle);
    const rawCreator = firstString(doc.creator) || firstString(meta.metadata?.creator);

    const artist =
      rawCreator ||
      split.artist ||
      (provider === 'jamendo'
        ? 'Jamendo Artist'
        : provider === 'fma'
          ? 'FMA Artist'
          : 'Archive Artist');

    const title = chosen.title?.trim() || split.album || rawDocTitle.trim();
    const album =
      split.album ||
      (provider === 'jamendo'
        ? 'Jamendo'
        : provider === 'fma'
          ? 'Free Music Archive'
          : format === 'FLAC'
            ? 'Internet Archive · FLAC'
            : 'Internet Archive');

    const rawYear = doc.year ?? meta.metadata?.year;
    const year = rawYear ? parseInt(String(rawYear).slice(0, 4), 10) : undefined;
    const duration = parseArchiveDuration(chosen.length);
    const encodedPath = fileName.split('/').map(encodeURIComponent).join('/');
    const fileSize = Number(chosen.size) || undefined;

    const domain =
      provider === 'jamendo'
        ? 'jamendo.com'
        : provider === 'fma'
          ? 'freemusicarchive.org'
          : 'archive.org';

    const jamendoNum = provider === 'jamendo' ? id.replace(/^jamendo-0*/i, '') : '';
    const sourceUrl =
      provider === 'jamendo' && /^\d+$/.test(jamendoNum)
        ? `https://www.jamendo.com/album/${jamendoNum}`
        : `${ARCHIVE_API}/details/${encodeURIComponent(id)}`;

    return {
      id: `online-${provider}-${id}`,
      title: title.trim(),
      artist: artist.trim(),
      album,
      year: year && !Number.isNaN(year) ? year : undefined,
      duration,
      format,
      fileSize,
      coverUrl: `${ARCHIVE_API}/services/img/${encodeURIComponent(id)}`,
      accentColor: pickAccent(`${provider}-${id}`),
      mood: fallbackMood,
      source: 'online',
      onlineProvider: provider,
      sourceDomain: domain,
      sourceUrl,
      isPreview: false,
      streamUrl: `${ARCHIVE_API}/download/${encodeURIComponent(id)}/${encodedPath}`,
      addedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

async function fetchArchiveCollection(
  provider: 'archive' | 'jamendo' | 'fma',
  query: string,
  limit = 6,
  mood: MoodTag = 'focus',
): Promise<Track[]> {
  const safeQuery = query.replace(/[()[\]{}"\\]/g, ' ').trim();
  const collectionFilter =
    provider === 'jamendo'
      ? 'collection:jamendo-albums'
      : provider === 'fma'
        ? 'collection:freemusicarchive'
        : '(collection:netlabels OR collection:opensource_audio OR subject:music)';

  const qExpr = safeQuery
    ? `mediatype:audio AND ${collectionFilter} AND (format:Flac OR format:"VBR MP3") AND (${safeQuery})`
    : `mediatype:audio AND ${collectionFilter} AND (format:Flac OR format:"VBR MP3")`;

  const url =
    `${ARCHIVE_API}/advancedsearch.php?q=${encodeURIComponent(qExpr)}` +
    `&fl[]=identifier,title,creator,year,format&rows=${Math.min(14, limit + 4)}&page=1&output=json`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`${provider} HTTP ${res.status}`);
  const json = (await res.json()) as { response?: { docs?: ArchiveSearchDoc[] } };
  const docs = (json.response?.docs ?? []).slice(0, Math.min(10, limit + 2));
  const resolved = await Promise.all(docs.map((doc) => resolveArchiveItem(doc, provider, mood)));
  return resolved.filter((t): t is Track => t !== null).slice(0, limit);
}

/* ---------- Wikimedia Commons Audio (Classical, Piano, Folk) ---------- */

interface WikimediaPage {
  pageid: number;
  title?: string;
  imageinfo?: {
    url?: string;
    size?: number;
    mime?: string;
    descriptionurl?: string;
  }[];
}

async function fetchWikimediaAudio(query: string, limit = 6, mood: MoodTag = 'calm'): Promise<Track[]> {
  const term = query.trim() || 'Beethoven';
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `filetype:audio ${term}`,
    gsrlimit: String(Math.min(12, limit + 3)),
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
  });
  const res = await fetch(`${WIKIMEDIA_API}?${params.toString()}`);
  if (!res.ok) throw new Error(`Wikimedia HTTP ${res.status}`);
  const json = (await res.json()) as { query?: { pages?: Record<string, WikimediaPage> } };
  const pages = Object.values(json.query?.pages ?? {});
  const tracks: Track[] = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info?.url || !info.url.startsWith('https://')) continue;
    const rawName = (p.title || 'Audio').replace(/^File:/i, '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    const mime = (info.mime || '').toLowerCase();
    const format: AudioFormat = mime.includes('flac')
      ? 'FLAC'
      : mime.includes('wav')
        ? 'WAV'
        : mime.includes('mpeg')
          ? 'MP3'
          : 'OGG';
    tracks.push({
      id: `online-wikimedia-${p.pageid}`,
      title: rawName,
      artist: 'Wikimedia Commons',
      album: `Public Domain · ${format}`,
      duration: 180,
      format,
      fileSize: info.size,
      accentColor: pickAccent(`wiki-${p.pageid}`),
      mood,
      source: 'online',
      onlineProvider: 'wikimedia',
      sourceDomain: 'commons.wikimedia.org',
      sourceUrl: info.descriptionurl || 'https://commons.wikimedia.org',
      isPreview: false,
      streamUrl: info.url.split('?')[0],
      addedAt: Date.now(),
    });
    if (tracks.length >= limit) break;
  }
  return tracks;
}

/* ---------- Radio Browser (Live Radio Stations worldwide & RU) ---------- */

interface RadioStation {
  stationuuid: string;
  name?: string;
  url_resolved?: string;
  url?: string;
  homepage?: string;
  favicon?: string;
  tags?: string;
  country?: string;
  codec?: string;
  bitrate?: number;
}

function mapRadioStation(item: RadioStation, fallbackMood: MoodTag): Track | null {
  const rawUrl = (item.url_resolved || item.url || '').trim();
  if (!item.stationuuid || !item.name || !rawUrl.startsWith('https://')) return null;
  const codecUpper = (item.codec || 'MP3').toUpperCase();
  const format: AudioFormat = codecUpper.includes('AAC')
    ? 'AAC'
    : codecUpper.includes('OGG')
      ? 'OGG'
      : 'MP3';
  const tags = (item.tags || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(' · ');

  return {
    id: `online-radio-${item.stationuuid}`,
    title: item.name.trim(),
    artist: item.country || 'Live Radio',
    album: tags || 'Radio Stream',
    duration: 0,
    format,
    bitrateKbps: item.bitrate && item.bitrate > 0 ? item.bitrate : undefined,
    coverUrl: item.favicon && item.favicon.startsWith('https://') ? item.favicon : undefined,
    accentColor: pickAccent(`radio-${item.stationuuid}`),
    mood: fallbackMood,
    source: 'online',
    onlineProvider: 'radio',
    sourceDomain: 'radio-browser.info',
    sourceUrl:
      item.homepage && item.homepage.startsWith('http')
        ? item.homepage
        : 'https://www.radio-browser.info',
    isPreview: false,
    isLive: true,
    streamUrl: rawUrl,
    addedAt: Date.now(),
  };
}

async function fetchRadioSearch(query: string, limit = 10, mood: MoodTag = 'energy'): Promise<Track[]> {
  const q = query.trim();
  const params = new URLSearchParams({
    limit: String(Math.min(30, limit * 2)),
    hidebroken: 'true',
    order: 'votes',
    reverse: 'true',
  });
  if (q) params.set('name', q);
  else params.set('tag', 'music');

  const res = await fetch(`${RADIO_BROWSER_API}?${params.toString()}`);
  if (!res.ok) throw new Error(`Radio HTTP ${res.status}`);
  const list = (await res.json()) as RadioStation[];
  if (q && list.length < 3) {
    const tagParams = new URLSearchParams({
      limit: String(Math.min(20, limit * 2)),
      hidebroken: 'true',
      order: 'votes',
      reverse: 'true',
      tag: q.toLowerCase(),
    });
    const tagRes = await fetch(`${RADIO_BROWSER_API}?${tagParams.toString()}`).catch(() => null);
    if (tagRes?.ok) {
      const more = (await tagRes.json()) as RadioStation[];
      const seen = new Set(list.map((s) => s.stationuuid));
      for (const s of more) {
        if (!seen.has(s.stationuuid)) list.push(s);
      }
    }
  }
  return list
    .map((s) => mapRadioStation(s, mood))
    .filter((t): t is Track => t !== null)
    .slice(0, limit);
}

/* ---------- Deezer (JSONP search + CORS MP3 previews) ---------- */

interface DeezerTrack {
  id: number;
  title?: string;
  title_short?: string;
  duration?: number;
  preview?: string;
  link?: string;
  artist?: { name?: string };
  album?: { title?: string; cover_medium?: string; cover_big?: string };
}

function fetchJsonp<T>(url: string, timeoutMs = 6500): Promise<T> {
  return new Promise((resolve, reject) => {
    const callbackName = `__volna_jsonp_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const script = document.createElement('script');
    let settled = false;

    const win = window as unknown as Record<string, unknown>;
    const cleanup = () => {
      window.clearTimeout(timer);
      script.remove();
      try {
        delete win[callbackName];
      } catch {
        win[callbackName] = undefined;
      }
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('JSONP timeout'));
    }, timeoutMs);

    win[callbackName] = (payload: T) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(payload);
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('JSONP network error'));
    };

    const sep = url.includes('?') ? '&' : '?';
    script.src = `${url}${sep}output=jsonp&callback=${callbackName}`;
    script.async = true;
    document.head.appendChild(script);
  });
}

function mapDeezerTrack(item: DeezerTrack, fallbackMood: MoodTag): Track | null {
  if (!item?.id || !item?.title || !item?.preview) return null;
  return {
    id: `online-deezer-${item.id}`,
    title: item.title_short || item.title,
    artist: item.artist?.name || 'Artist',
    album: item.album?.title || 'Single',
    duration: 30,
    format: 'MP3',
    bitrateKbps: 128,
    coverUrl: item.album?.cover_big || item.album?.cover_medium || undefined,
    accentColor: pickAccent(`deezer-${item.id}`),
    mood: fallbackMood,
    source: 'online',
    onlineProvider: 'deezer',
    sourceDomain: 'deezer.com',
    sourceUrl: item.link || `https://www.deezer.com/track/${item.id}`,
    isPreview: true,
    streamUrl: item.preview,
    addedAt: Date.now(),
  };
}

async function fetchDeezerSearch(query: string, limit = 12, mood: MoodTag = 'focus'): Promise<Track[]> {
  const url = `${DEEZER_API}/search?q=${encodeURIComponent(query)}&limit=${limit}`;
  const json = await fetchJsonp<{ data?: DeezerTrack[] }>(url);
  return (json.data ?? [])
    .map((item) => mapDeezerTrack(item, mood))
    .filter((t): t is Track => t !== null);
}

async function fetchDeezerChart(limit = 16, mood: MoodTag = 'energy'): Promise<Track[]> {
  const url = `${DEEZER_API}/chart/0/tracks?limit=${limit}`;
  const json = await fetchJsonp<{ data?: DeezerTrack[] }>(url);
  return (json.data ?? [])
    .map((item) => mapDeezerTrack(item, mood))
    .filter((t): t is Track => t !== null);
}

/* ---------- iTunes ---------- */

interface ItunesTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  previewUrl?: string;
  trackViewUrl?: string;
  artworkUrl100?: string;
  primaryGenreName?: string;
}

function mapItunesTrack(item: ItunesTrack, fallbackMood: MoodTag): Track | null {
  if (!item?.trackId || !item?.trackName || !item?.previewUrl) return null;
  const hiResCover = item.artworkUrl100
    ? item.artworkUrl100.replace('100x100bb', '600x600bb')
    : undefined;
  const year = item.releaseDate ? parseInt(item.releaseDate.slice(0, 4), 10) : undefined;
  return {
    id: `online-itunes-${item.trackId}`,
    title: item.trackName,
    artist: item.artistName || 'Artist',
    album: item.collectionName || item.primaryGenreName || 'Single',
    year: year && !Number.isNaN(year) ? year : undefined,
    duration: 30,
    format: 'M4A',
    bitrateKbps: 256,
    coverUrl: hiResCover,
    accentColor: pickAccent(String(item.trackId)),
    mood: fallbackMood,
    source: 'online',
    onlineProvider: 'itunes',
    sourceDomain: 'itunes.apple.com',
    sourceUrl: item.trackViewUrl || 'https://music.apple.com',
    isPreview: true,
    streamUrl: item.previewUrl,
    addedAt: Date.now(),
  };
}

async function fetchItunesSearch(query: string, limit = 16, mood: MoodTag = 'focus'): Promise<Track[]> {
  const url = `${ITUNES_API}?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`iTunes HTTP ${res.status}`);
  const json = (await res.json()) as { results?: ItunesTrack[] };
  return (json.results ?? [])
    .map((t) => mapItunesTrack(t, mood))
    .filter((t): t is Track => t !== null);
}

/* ---------- Custom User-Added Sources ---------- */

function getDomainSafe(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

async function fetchCustomSourceTracks(src: CustomMusicSource, query: string): Promise<Track[]> {
  const domain = getDomainSafe(src.url);
  const q = query.trim().toLowerCase();

  if (src.type === 'stream') {
    if (!src.url.startsWith('http://') && !src.url.startsWith('https://')) return [];
    if (q && !`${src.name} ${domain}`.toLowerCase().includes(q)) return [];
    const ext = src.url.toLowerCase();
    const format: AudioFormat = ext.includes('flac')
      ? 'FLAC'
      : ext.includes('aac') || ext.includes('m4a')
        ? 'AAC'
        : ext.includes('ogg')
          ? 'OGG'
          : 'MP3';
    return [
      {
        id: `custom-${src.id}`,
        title: src.name,
        artist: domain,
        album: 'Custom Stream',
        duration: 0,
        format,
        accentColor: pickAccent(src.id),
        mood: 'focus',
        source: 'online',
        sourceDomain: domain,
        sourceUrl: src.url,
        isLive: true,
        streamUrl: src.url,
        addedAt: src.addedAt,
      },
    ];
  }

  if (src.type === 'playlist') {
    const res = await fetch(src.url);
    if (!res.ok) return [];
    const text = await res.text();
    const tracks: Track[] = [];
    const lines = text.split(/\r?\n/);
    let pendingTitle = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith('#EXTINF:')) {
        const comma = line.indexOf(',');
        if (comma >= 0) pendingTitle = line.slice(comma + 1).trim();
        continue;
      }
      if (/^File\d+=/i.test(line)) {
        const stream = line.replace(/^File\d+=/i, '').trim();
        if (stream.startsWith('http')) {
          const title = pendingTitle || `${src.name} #${tracks.length + 1}`;
          pendingTitle = '';
          if (!q || `${title} ${src.name} ${domain}`.toLowerCase().includes(q)) {
            tracks.push({
              id: `custom-${src.id}-${tracks.length}`,
              title,
              artist: src.name,
              album: domain,
              duration: 0,
              format: 'MP3',
              accentColor: pickAccent(`${src.id}-${tracks.length}`),
              mood: 'focus',
              source: 'online',
              sourceDomain: domain,
              sourceUrl: src.url,
              isLive: true,
              streamUrl: stream,
              addedAt: src.addedAt,
            });
          }
        }
        continue;
      }
      if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
        const title = pendingTitle || `${src.name} #${tracks.length + 1}`;
        pendingTitle = '';
        if (!q || `${title} ${src.name} ${domain}`.toLowerCase().includes(q)) {
          tracks.push({
            id: `custom-${src.id}-${tracks.length}`,
            title,
            artist: src.name,
            album: domain,
            duration: 0,
            format: line.toLowerCase().includes('.flac') ? 'FLAC' : 'MP3',
            accentColor: pickAccent(`${src.id}-${tracks.length}`),
            mood: 'focus',
            source: 'online',
            sourceDomain: domain,
            sourceUrl: src.url,
            isLive: true,
            streamUrl: line,
            addedAt: src.addedAt,
          });
        }
      }
      if (tracks.length >= 20) break;
    }
    return tracks;
  }

  // Generic JSON API source (replaces {q} if present, otherwise appends ?q= or reads list directly)
  const targetUrl = src.url.includes('{q}')
    ? src.url.replace('{q}', encodeURIComponent(query.trim()))
    : query.trim()
      ? `${src.url}${src.url.includes('?') ? '&' : '?'}q=${encodeURIComponent(query.trim())}`
      : src.url;
  const res = await fetch(targetUrl);
  if (!res.ok) return [];
  const data = (await res.json()) as unknown;
  const list: Record<string, unknown>[] = Array.isArray(data)
    ? data
    : data && typeof data === 'object'
      ? ((['data', 'tracks', 'results', 'items', 'channels']
          .map((k) => (data as Record<string, unknown>)[k])
          .find(Array.isArray) as Record<string, unknown>[] | undefined) ?? [])
      : [];

  return list
    .map((item, idx): Track | null => {
      const streamUrl = String(
        item.streamUrl || item.stream_url || item.audio || item.url_resolved || item.previewUrl || item.url || '',
      ).trim();
      if (!streamUrl.startsWith('http://') && !streamUrl.startsWith('https://')) return null;
      const title = String(item.title || item.name || item.trackName || `${src.name} #${idx + 1}`).trim();
      const artist = String(item.artist || item.artistName || item.creator || src.name).trim();
      const album = String(item.album || item.genre || domain).trim();
      const coverUrl =
        typeof item.coverUrl === 'string' && item.coverUrl.startsWith('http')
          ? item.coverUrl
          : typeof item.cover === 'string' && item.cover.startsWith('http')
            ? item.cover
            : undefined;
      const dur = Number(item.duration);
      const isLive = !Number.isFinite(dur) || dur <= 0;
      return {
        id: `custom-${src.id}-${String(item.id || idx)}`,
        title,
        artist,
        album,
        duration: isLive ? 0 : Math.round(dur),
        format: streamUrl.toLowerCase().includes('.flac') ? 'FLAC' : 'MP3',
        coverUrl,
        accentColor: pickAccent(`${src.id}-${idx}`),
        mood: 'focus',
        source: 'online',
        sourceDomain: domain,
        sourceUrl: src.url,
        isLive,
        streamUrl,
        addedAt: src.addedAt,
      };
    })
    .filter((t): t is Track => t !== null)
    .slice(0, 20);
}

/* ---------- Source Health Checker (Ping + Playability) ---------- */

export async function checkMusicSourceHealth(
  url: string,
  sampleStreamUrl?: string,
): Promise<SourceHealthResult> {
  // 1. Try our SSRF-safe server-side endpoint (accurate latency, HTTP status, CORS, audio headers)
  try {
    const res = await fetch('/api/sources/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, sampleStreamUrl }),
    });
    if (res.ok) {
      return (await res.json()) as SourceHealthResult;
    }
  } catch {
    // Fall back to direct client check (e.g. standalone Electron build)
  }

  // 2. Client-side direct fetch fallback
  const started = performance.now();
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    const res = await fetch(sampleStreamUrl || url, {
      method: 'GET',
      headers: { Range: 'bytes=0-64' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    const latencyMs = Math.round(performance.now() - started);
    const ct = res.headers.get('content-type') || '';
    const reachable = res.status >= 200 && res.status < 400;
    const audioPlayable = reachable && /audio\/|ogg|mpegurl|mp4/i.test(ct);
    void res.body?.cancel();
    return {
      latencyMs,
      reachable,
      httpStatus: res.status,
      audioPlayable,
      corsOk: true,
      contentType: ct,
      checkedAt: Date.now(),
      error: reachable ? undefined : `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      latencyMs: Math.round(performance.now() - started),
      reachable: false,
      httpStatus: null,
      audioPlayable: false,
      corsOk: false,
      contentType: '',
      checkedAt: Date.now(),
      error: err instanceof Error ? err.message : 'CORS / Network error',
    };
  }
}

/* ---------- Merging & Public Search / Wave API ---------- */

function mergeRoundRobin(groups: Track[][]): Track[] {
  const merged: Track[] = [];
  const maxLen = groups.reduce((max, arr) => Math.max(max, arr.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const group of groups) {
      if (group[i]) merged.push(group[i]);
    }
  }
  return merged;
}

function shuffleList<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface SearchMusicOptions {
  disabledProviders?: OnlineProvider[];
  customSources?: CustomMusicSource[];
  waveFilters?: WaveFilters;
}

const CYRILLIC_RE = /[\u0400-\u04FF]/;

const WAVE_VIBE_QUERIES: Record<string, string> = {
  all: '',
  chill: 'chill relaxing',
  drive: 'drive upbeat',
  dark: 'dark moody',
  nostalgic: 'retro nostalgic',
  atmospheric: 'atmospheric dreamy',
};

const WAVE_GENRE_MATCH: Record<string, string[]> = {
  all: [],
  electronic: ['electronic', 'synth', 'house', 'techno', 'edm', 'электрон', 'ambient', 'trance'],
  rock: ['rock', 'indie', 'alt', 'рок', 'punk', 'metal', 'guitar'],
  pop: ['pop', 'поп', 'synthpop', 'dance'],
  hiphop: ['hip-hop', 'hip hop', 'rap', 'рэп', 'trap', 'beat', 'хип-хоп'],
  lofi: ['lo-fi', 'lofi', 'chillhop', 'beats', 'study'],
  jazz: ['jazz', 'soul', 'funk', 'blues', 'джаз', 'блюз'],
  classical: ['classical', 'piano', 'orchestra', 'classic', 'класс', 'фортепиано'],
  acoustic: ['acoustic', 'folk', 'акуст', 'фолк', 'singer'],
};

const WAVE_VIBE_MATCH: Record<string, string[]> = {
  all: [],
  chill: ['chill', 'calm', 'relax', 'soft', 'lofi', 'ambient', 'спокой'],
  drive: ['drive', 'energy', 'upbeat', 'dance', 'fast', 'power', 'энерг', 'драйв'],
  dark: ['dark', 'night', 'moody', 'noir', 'deep', 'ноч', 'мрач'],
  nostalgic: ['retro', '80s', '90s', 'synthwave', 'vintage', 'ностальг'],
  atmospheric: ['atmospheric', 'dream', 'space', 'cinematic', 'ambient', 'атмосф'],
};

export function isRussianTrack(track: Track): boolean {
  const hay = `${track.title} ${track.artist} ${track.album} ${track.genre ?? ''} ${(track.customTags ?? []).join(' ')} ${track.comment ?? ''}`;
  if (CYRILLIC_RE.test(hay)) return true;
  const lower = hay.toLowerCase();
  if (/\b(?:russian|russk|русск|russia|ru)\b/i.test(lower)) return true;
  if (track.sourceDomain && /\.ru$/i.test(track.sourceDomain)) return true;
  return false;
}

export function matchesWaveFilters(track: Track, mood: MoodFilter, filters?: WaveFilters): boolean {
  if (mood !== 'all' && track.mood !== mood) return false;
  if (!filters) return true;
  if (filters.russianOnly && !isRussianTrack(track)) return false;

  const meta = `${track.title} ${track.artist} ${track.album} ${track.genre ?? ''} ${(track.customTags ?? []).join(' ')} ${track.comment ?? ''}`.toLowerCase();

  if (filters.genre && filters.genre !== 'all') {
    const kws = WAVE_GENRE_MATCH[filters.genre] ?? [filters.genre.toLowerCase()];
    if (!kws.some((kw) => meta.includes(kw))) return false;
  }

  if (filters.vibe && filters.vibe !== 'all') {
    const kws = WAVE_VIBE_MATCH[filters.vibe] ?? [filters.vibe.toLowerCase()];
    if (!kws.some((kw) => meta.includes(kw))) return false;
  }

  return true;
}

function normalizeMatchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\((?:feat|ft|featuring|official|lyric|lyrics|remaster|remastered|remix|mix|edit|audio|video|hd|hq|live|acoustic|version|radio edit|explicit|clean|prod\.?|extended|club|original)[^)]*\)/gi, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\s*[-–—]\s*(?:remaster(?:ed)?|remix|radio edit|live|acoustic|extended mix|original mix|version|explicit|clean|official.*|audio|video).*$/gi, ' ')
    .replace(/\b(?:feat|ft|featuring)\.?\s+[^,&()\[\]-]+/gi, ' ')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function textBigrams(s: string): Set<string> {
  const compact = s.replace(/\s+/g, ' ').trim();
  const out = new Set<string>();
  if (compact.length < 2) {
    if (compact) out.add(compact);
    return out;
  }
  for (let i = 0; i < compact.length - 1; i++) {
    out.add(compact.slice(i, i + 2));
  }
  return out;
}

function diceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const setA = textBigrams(a);
  const setB = textBigrams(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let overlap = 0;
  for (const bg of setA) {
    if (setB.has(bg)) overlap += 1;
  }
  return (2 * overlap) / (setA.size + setB.size);
}

function trackQualityScore(t: Track): number {
  let q = 0;
  if (t.format === 'FLAC') q += 100;
  else if (t.format === 'WAV') q += 85;
  else if (t.format === 'M4A' || t.format === 'OPUS' || t.format === 'OGG') q += 35;
  else if (t.format === 'MP3' || t.format === 'AAC') q += 20;
  if (t.bitrateKbps) q += Math.min(40, t.bitrateKbps / 16);
  if (t.sampleRate && t.sampleRate > 44100) q += 10;
  if (t.bitDepth && t.bitDepth >= 24) q += 10;
  if (!t.isPreview) q += 30;
  if (t.coverUrl) q += 4;
  return q;
}

function rankAndDedupeSearchResults(tracks: Track[], rawQuery: string): Track[] {
  const qNorm = normalizeMatchText(rawQuery);
  const qTokens = qNorm ? qNorm.split(' ').filter(Boolean) : [];

  // Deduplicate by normalized artist + title, keeping highest-quality version
  const deduped = new Map<string, Track>();
  for (const tr of tracks) {
    const key = tr.isLive
      ? `live|${tr.id}`
      : `${normalizeMatchText(tr.artist)}|${normalizeMatchText(tr.title)}`;
    const existing = deduped.get(key);
    if (!existing) {
      deduped.set(key, tr);
    } else if (trackQualityScore(tr) > trackQualityScore(existing)) {
      deduped.set(key, tr);
    }
  }

  const unique = Array.from(deduped.values());
  if (!qNorm) return unique;

  const scored = unique.map((tr) => {
    const tNorm = normalizeMatchText(tr.title);
    const aNorm = normalizeMatchText(tr.artist);
    const combo = `${aNorm} ${tNorm}`.trim();
    const comboRev = `${tNorm} ${aNorm}`.trim();

    let relevance = 0;
    if (tNorm === qNorm || aNorm === qNorm || combo === qNorm || comboRev === qNorm) {
      relevance += 160;
    } else if (tNorm.startsWith(qNorm) || aNorm.startsWith(qNorm)) {
      relevance += 100;
    } else if (tNorm.includes(qNorm) || aNorm.includes(qNorm) || combo.includes(qNorm)) {
      relevance += 75;
    }

    if (qTokens.length > 0) {
      let matched = 0;
      for (const tok of qTokens) {
        if (combo.includes(tok)) {
          matched += 1;
          relevance += tNorm.includes(tok) ? 14 : 10;
        }
      }
      if (matched === qTokens.length) relevance += 35;
      else if (matched > 0) relevance += (matched / qTokens.length) * 18;
    }

    const fuzzy = Math.max(
      diceSimilarity(qNorm, tNorm),
      diceSimilarity(qNorm, aNorm),
      diceSimilarity(qNorm, combo),
      diceSimilarity(qNorm, comboRev),
    );
    if (fuzzy >= 0.45) relevance += fuzzy * 55;

    const total = relevance > 0 ? relevance + trackQualityScore(tr) * 0.28 : 0;
    return { tr, relevance, total };
  });

  const relevant = scored.filter((s) => s.relevance > 0);
  relevant.sort((a, b) => b.total - a.total);
  return relevant.map((s) => s.tr);
}

function unwrapSettledTracks(settled: PromiseSettledResult<Track[]>[]): Track[][] {
  return settled.map((r) => (r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : []));
}

export async function searchOnlineMusic(
  query: string,
  source: OnlineSourceFilter = 'all',
  options?: SearchMusicOptions,
): Promise<Track[]> {
  const disabled = new Set(options?.disabledProviders ?? []);
  const customEnabled = (options?.customSources ?? []).filter((s) => s.enabled);
  const q = query.trim();

  if (source === 'custom') {
    if (customEnabled.length === 0) return [];
    const results = unwrapSettledTracks(
      await Promise.allSettled(customEnabled.map((src) => fetchCustomSourceTracks(src, q))),
    );
    return rankAndDedupeSearchResults(mergeRoundRobin(results), q);
  }

  const canUse = (id: OnlineProvider) =>
    source === id || (source === 'all' && !disabled.has(id));

  if (!q) {
    if (source === 'audius') return fetchAudiusTrending(undefined, 24, 'energy');
    if (source === 'hearthis') return fetchHearthisPopular(18, 'energy');
    if (source === 'jamendo') return fetchArchiveCollection('jamendo', 'music', 10, 'focus');
    if (source === 'fma') return fetchArchiveCollection('fma', '', 10, 'calm');
    if (source === 'archive') return fetchArchiveCollection('archive', 'music', 10, 'focus');
    if (source === 'wikimedia') return fetchWikimediaAudio('Beethoven', 10, 'calm');
    if (source === 'radioparadise') return RADIO_PARADISE_CHANNELS;
    if (source === 'nightride') return NIGHTRIDE_CHANNELS;
    if (source === 'fip') return FIP_CHANNELS;
    if (source === 'kexp') return KEXP_CHANNELS;
    if (source === 'radio') return fetchRadioSearch('record', 18, 'energy');
    if (source === 'deezer') return fetchDeezerChart(24, 'energy');
    if (source === 'itunes') return fetchItunesSearch('popular music', 24, 'focus');

    const tasks: Promise<Track[]>[] = [];
    if (canUse('audius')) tasks.push(fetchAudiusTrending(undefined, 6, 'energy'));
    if (canUse('deezer')) tasks.push(fetchDeezerChart(6, 'energy'));
    if (canUse('jamendo')) tasks.push(fetchArchiveCollection('jamendo', 'electronic', 4, 'focus'));
    if (canUse('hearthis')) tasks.push(fetchHearthisPopular(4, 'energy'));
    if (canUse('radioparadise')) tasks.push(Promise.resolve(RADIO_PARADISE_CHANNELS.slice(0, 2)));
    if (canUse('nightride')) tasks.push(Promise.resolve(NIGHTRIDE_CHANNELS.slice(0, 2)));
    if (canUse('fip')) tasks.push(Promise.resolve(FIP_CHANNELS.slice(0, 2)));
    if (canUse('kexp')) tasks.push(Promise.resolve(KEXP_CHANNELS));
    if (canUse('fma')) tasks.push(fetchArchiveCollection('fma', 'indie', 3, 'calm'));
    if (canUse('archive')) tasks.push(fetchArchiveCollection('archive', 'ambient', 3, 'focus'));
    if (canUse('wikimedia')) tasks.push(fetchWikimediaAudio('piano', 2, 'calm'));
    if (canUse('radio')) tasks.push(fetchRadioSearch('record', 3, 'energy'));
    if (canUse('itunes')) tasks.push(fetchItunesSearch('chill electronic', 5, 'focus'));
    for (const src of customEnabled) {
      tasks.push(fetchCustomSourceTracks(src, ''));
    }
    const results = unwrapSettledTracks(await Promise.allSettled(tasks));
    return rankAndDedupeSearchResults(mergeRoundRobin(results), '');
  }

  const tasks: Promise<Track[]>[] = [];
  if (canUse('audius')) tasks.push(fetchAudiusSearch(q, source === 'audius' ? 24 : 8));
  if (canUse('deezer')) tasks.push(fetchDeezerSearch(q, source === 'deezer' ? 24 : 8));
  if (canUse('jamendo')) tasks.push(fetchArchiveCollection('jamendo', q, source === 'jamendo' ? 12 : 5));
  if (canUse('hearthis')) tasks.push(fetchHearthisSearch(q, source === 'hearthis' ? 18 : 6));
  if (canUse('fma')) tasks.push(fetchArchiveCollection('fma', q, source === 'fma' ? 10 : 4));
  if (canUse('archive')) tasks.push(fetchArchiveCollection('archive', q, source === 'archive' ? 10 : 4));
  if (canUse('wikimedia')) tasks.push(fetchWikimediaAudio(q, source === 'wikimedia' ? 10 : 3));
  if (canUse('radioparadise')) tasks.push(Promise.resolve(filterStaticChannels(RADIO_PARADISE_CHANNELS, q)));
  if (canUse('nightride')) tasks.push(Promise.resolve(filterStaticChannels(NIGHTRIDE_CHANNELS, q)));
  if (canUse('fip')) tasks.push(Promise.resolve(filterStaticChannels(FIP_CHANNELS, q)));
  if (canUse('kexp')) tasks.push(Promise.resolve(filterStaticChannels(KEXP_CHANNELS, q)));
  if (canUse('radio')) tasks.push(fetchRadioSearch(q, source === 'radio' ? 18 : 4));
  if (canUse('itunes')) tasks.push(fetchItunesSearch(q, source === 'itunes' ? 24 : 8));
  if (source === 'all') {
    for (const src of customEnabled) {
      tasks.push(fetchCustomSourceTracks(src, q));
    }
  }

  const results = unwrapSettledTracks(await Promise.allSettled(tasks));
  return rankAndDedupeSearchResults(mergeRoundRobin(results), q);
}

export async function fetchInternetWave(
  mood: MoodFilter,
  source: OnlineSourceFilter = 'audius',
  options?: SearchMusicOptions,
): Promise<Track[]> {
  const tag: MoodTag = mood === 'all' ? 'focus' : mood;
  const spec = moodToQuery(mood);
  const filters = options?.waveFilters;
  const disabled = new Set(options?.disabledProviders ?? []);
  const customEnabled = (options?.customSources ?? []).filter((s) => s.enabled);

  const genreToken = filters?.genre && filters.genre !== 'all' ? filters.genre : '';
  const vibeToken = filters?.vibe && filters.vibe !== 'all' ? (WAVE_VIBE_QUERIES[filters.vibe] ?? filters.vibe) : '';
  const ruToken = filters?.russianOnly ? 'русская музыка' : '';
  const queryParts = [ruToken, genreToken, vibeToken, mood !== 'all' ? spec.query : (!genreToken && !vibeToken && !ruToken ? spec.query : '')].filter(Boolean);
  const waveQuery = queryParts.join(' ').trim() || spec.query;
  const hasActiveFilters = Boolean(genreToken || vibeToken || filters?.russianOnly);

  const finalize = (list: Track[]): Track[] => {
    const deduped = rankAndDedupeSearchResults(list, '');
    if (!filters?.russianOnly) return shuffleList(deduped);
    return shuffleList(deduped.filter(isRussianTrack));
  };

  if (source === 'custom') {
    const results = unwrapSettledTracks(
      await Promise.allSettled(customEnabled.map((src) => fetchCustomSourceTracks(src, hasActiveFilters ? waveQuery : ''))),
    );
    return finalize(mergeRoundRobin(results));
  }
  if (filters?.russianOnly && (source === 'radioparadise' || source === 'nightride' || source === 'fip' || source === 'kexp')) {
    return finalize(await fetchRadioSearch('русское', 16, tag).catch(() => []));
  }
  if (source === 'itunes') return finalize(await fetchItunesSearch(waveQuery, filters?.russianOnly ? 30 : 20, tag));
  if (source === 'deezer') {
    return finalize(
      mood === 'all' && !hasActiveFilters
        ? await fetchDeezerChart(20, tag)
        : await fetchDeezerSearch(waveQuery, filters?.russianOnly ? 30 : 20, tag),
    );
  }
  if (source === 'hearthis') {
    return finalize(
      mood === 'all' && !hasActiveFilters
        ? await fetchHearthisPopular(16, tag)
        : await fetchHearthisSearch(waveQuery, filters?.russianOnly ? 24 : 16, tag),
    );
  }
  if (source === 'jamendo') return finalize(await fetchArchiveCollection('jamendo', waveQuery, 12, tag));
  if (source === 'fma') return finalize(await fetchArchiveCollection('fma', waveQuery, 12, tag));
  if (source === 'archive') return finalize(await fetchArchiveCollection('archive', waveQuery, 12, tag));
  if (source === 'wikimedia') return finalize(await fetchWikimediaAudio(waveQuery, 12, tag));
  if (source === 'radioparadise') return RADIO_PARADISE_CHANNELS;
  if (source === 'nightride') return NIGHTRIDE_CHANNELS;
  if (source === 'fip') return FIP_CHANNELS;
  if (source === 'kexp') return KEXP_CHANNELS;
  if (source === 'radio') {
    return finalize(await fetchRadioSearch(filters?.russianOnly ? 'русское' : (genreToken || spec.query.split(' ')[0]), 16, tag));
  }

  if (source === 'all') {
    const tasks: Promise<Track[]>[] = [];
    if (!disabled.has('audius')) {
      tasks.push(
        mood === 'all' && !hasActiveFilters
          ? fetchAudiusTrending(undefined, 8, tag)
          : fetchAudiusSearch(waveQuery, filters?.russianOnly ? 14 : 8, tag),
      );
    }
    if (!disabled.has('jamendo')) tasks.push(fetchArchiveCollection('jamendo', waveQuery, 5, tag));
    if (!disabled.has('hearthis')) {
      tasks.push(
        mood === 'all' && !hasActiveFilters
          ? fetchHearthisPopular(5, tag)
          : fetchHearthisSearch(waveQuery, filters?.russianOnly ? 10 : 5, tag),
      );
    }
    if (!disabled.has('fma')) tasks.push(fetchArchiveCollection('fma', waveQuery, 4, tag));
    if (!disabled.has('archive')) tasks.push(fetchArchiveCollection('archive', waveQuery, 4, tag));
    if (!disabled.has('deezer')) {
      tasks.push(
        mood === 'all' && !hasActiveFilters
          ? fetchDeezerChart(6, tag)
          : fetchDeezerSearch(waveQuery, filters?.russianOnly ? 14 : 6, tag),
      );
    }
    if (filters?.russianOnly && !disabled.has('itunes')) {
      tasks.push(fetchItunesSearch(waveQuery, 16, tag));
    }
    if (!filters?.russianOnly && !disabled.has('radioparadise')) tasks.push(Promise.resolve(RADIO_PARADISE_CHANNELS.slice(0, 1)));
    if (!filters?.russianOnly && !disabled.has('nightride')) tasks.push(Promise.resolve(NIGHTRIDE_CHANNELS.slice(0, 1)));
    const combined = finalize(mergeRoundRobin(unwrapSettledTracks(await Promise.allSettled(tasks))));
    if (combined.length > 0) return combined;
    return finalize(await fetchItunesSearch(waveQuery, 20, tag).catch(() => []));
  }

  let list: Track[] = [];
  try {
    list =
      mood === 'all' && !hasActiveFilters
        ? await fetchAudiusTrending(undefined, 20, tag)
        : await fetchAudiusSearch(waveQuery, filters?.russianOnly ? 28 : 20, tag);
    if (filters?.russianOnly && list.filter(isRussianTrack).length < 4) {
      const extraRu = await Promise.allSettled([
        fetchDeezerSearch(waveQuery, 20, tag),
        fetchItunesSearch(waveQuery, 20, tag),
      ]);
      list = [...list, ...mergeRoundRobin(unwrapSettledTracks(extraRu))];
    } else if (!hasActiveFilters && list.length < 6) {
      const extra = await fetchAudiusTrending(spec.genre, 16, tag).catch(() => []);
      const seen = new Set(list.map((t) => t.id));
      for (const t of extra) {
        if (!seen.has(t.id)) list.push(t);
      }
    }
  } catch {
    list = await fetchItunesSearch(waveQuery, 20, tag).catch(() => []);
  }

  return finalize(list);
}

export async function downloadTrackAudioBlob(track: Track): Promise<Blob> {
  if (!track.streamUrl) throw new Error('Track has no stream URL');
  const res = await fetch(track.streamUrl);
  if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
  return await res.blob();
}

/* ---------- Lyrics search (LRCLib word-sync + search + Lyrics.ovh) ---------- */

function cleanSongTitle(title: string): string {
  return title
    .replace(/\((?:feat|ft|featuring|official|lyric|lyrics|remaster|remastered|remix|mix|edit|audio|video|hd|hq|live|acoustic|version|radio edit|explicit|clean|prod\.?|extended|club|original)[^)]*\)/gi, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\s*[-–—]\s*(?:remaster(?:ed)?|remix|radio edit|live|acoustic|extended mix|original mix|version|explicit|clean|official.*|audio|video).*$/gi, ' ')
    .replace(/\b(?:feat|ft|featuring)\.?\s+[^,&()\[\]-]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanArtistName(artist: string): string {
  return artist
    .replace(/\((?:feat|ft|featuring|prod\.?)[^)]*\)/gi, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*(?:feat\.?|ft\.?|featuring|x|×|&|,|\/)\s+.*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface OnlineLyricsResult {
  lrc: string;
  synced: boolean;
  wordSynced?: boolean;
  source: 'lrclib' | 'lyrics.ovh';
}

interface LrclibRecord {
  artistName?: string;
  trackName?: string;
  duration?: number;
  hasWordSync?: boolean;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
  lyricsfile?: string | null;
}

function toTimestampTag(seconds: number, open: '[' | '<', close: ']' | '>'): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const mins = Math.floor(totalMs / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${open}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}${close}`;
}

function unquoteYaml(raw: string): string {
  const t = raw.trim();
  if (t.length >= 2 && t.startsWith("'") && t.endsWith("'")) {
    return t.slice(1, -1).replace(/''/g, "'");
  }
  if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) {
    return t.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return t;
}

function parseLrclibLyricsFileToEnhancedLrc(yaml?: string | null): string | null {
  if (!yaml || !yaml.includes('start_ms:') || !yaml.includes('words:')) return null;

  interface ParsedWord {
    text: string;
    startMs: number;
  }
  interface ParsedLine {
    text: string;
    startMs: number;
    endMs?: number;
    words: ParsedWord[];
  }

  const lines: ParsedLine[] = [];
  let inLines = false;
  let inWords = false;
  let currentLine: ParsedLine | null = null;
  let currentWord: ParsedWord | null = null;

  const commitWord = () => {
    if (currentWord && currentLine && currentWord.text.trim().length > 0) {
      currentLine.words.push(currentWord);
    }
    currentWord = null;
  };
  const commitLine = () => {
    commitWord();
    if (currentLine && currentLine.text.trim().length > 0 && currentLine.startMs >= 0) {
      lines.push(currentLine);
    }
    currentLine = null;
  };

  for (const rawLine of yaml.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!inLines) {
      if (trimmed === 'lines:') inLines = true;
      continue;
    }

    if (/^-\s+text:/.test(rawLine)) {
      commitLine();
      inWords = false;
      currentLine = {
        text: unquoteYaml(rawLine.replace(/^-\s+text:/, '')),
        startMs: -1,
        words: [],
      };
      continue;
    }

    if (!currentLine) continue;

    if (inWords && /^\s+-\s+text:/.test(rawLine)) {
      commitWord();
      currentWord = {
        text: unquoteYaml(rawLine.replace(/^\s+-\s+text:/, '')),
        startMs: -1,
      };
      continue;
    }

    if (inWords && currentWord && /^\s+start_ms:\s*\d+/.test(rawLine)) {
      const m = rawLine.match(/start_ms:\s*(\d+)/);
      if (m) currentWord.startMs = parseInt(m[1], 10);
      continue;
    }

    if (/^\s+words:\s*$/.test(rawLine)) {
      inWords = true;
      continue;
    }

    if (/^\s{2}start_ms:\s*\d+/.test(rawLine)) {
      inWords = false;
      const m = rawLine.match(/start_ms:\s*(\d+)/);
      if (m) currentLine.startMs = parseInt(m[1], 10);
      continue;
    }

    if (/^\s{2}end_ms:\s*\d+/.test(rawLine)) {
      inWords = false;
      const m = rawLine.match(/end_ms:\s*(\d+)/);
      if (m) currentLine.endMs = parseInt(m[1], 10);
      continue;
    }
  }
  commitLine();

  const enhanced = lines
    .filter((l) => l.words.length > 0 && l.words.every((w) => w.startMs >= 0))
    .map((l) => {
      const startSec = l.startMs / 1000;
      const linePrefix = toTimestampTag(startSec, '[', ']');
      const wordBody = l.words
        .map((w, i) => {
          const cleanToken = w.text.trim();
          const sep = i < l.words.length - 1 ? ' ' : '';
          return `${toTimestampTag(w.startMs / 1000, '<', '>')}${cleanToken}${sep}`;
        })
        .join('');
      const lastStartMs = l.words[l.words.length - 1].startMs;
      const endMs = l.endMs && l.endMs > lastStartMs ? l.endMs : lastStartMs + 600;
      return `${linePrefix}${wordBody}${toTimestampTag(endMs / 1000, '<', '>')}`;
    });

  return enhanced.length >= 3 ? enhanced.join('\n') : null;
}

function recordToLyricsResult(item: LrclibRecord): OnlineLyricsResult | null {
  if (item.hasWordSync && item.lyricsfile) {
    const wordLrc = parseLrclibLyricsFileToEnhancedLrc(item.lyricsfile);
    if (wordLrc) {
      return { lrc: wordLrc, synced: true, wordSynced: true, source: 'lrclib' };
    }
  }
  if (item.syncedLyrics?.trim()) {
    return { lrc: item.syncedLyrics.trim(), synced: true, wordSynced: false, source: 'lrclib' };
  }
  if (item.plainLyrics?.trim()) {
    return { lrc: item.plainLyrics.trim(), synced: false, wordSynced: false, source: 'lrclib' };
  }
  return null;
}

function tokenOverlapRatio(target: string, candidate: string): number {
  const tTokens = target.split(' ').filter(Boolean);
  const cTokens = new Set(candidate.split(' ').filter(Boolean));
  if (tTokens.length === 0 || cTokens.size === 0) return 0;
  let hits = 0;
  for (const tok of tTokens) {
    if (cTokens.has(tok)) hits += 1;
  }
  return hits / tTokens.length;
}

function similarityScore(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  return Math.max(diceSimilarity(a, b), tokenOverlapRatio(a, b) * 0.92);
}

function matchesTrackStrict(
  candidateArtist: string | undefined,
  candidateTitle: string | undefined,
  candidateDuration: number | undefined,
  targetArtistNorm: string,
  targetTitleNorm: string,
  targetDuration?: number,
): { ok: boolean; matchScore: number } {
  if (!targetArtistNorm || !targetTitleNorm) return { ok: false, matchScore: 0 };
  const cArtist = normalizeMatchText(candidateArtist ?? '');
  const cTitle = normalizeMatchText(candidateTitle ?? '');
  if (!cArtist || !cTitle) return { ok: false, matchScore: 0 };

  const titleSim = similarityScore(targetTitleNorm, cTitle);
  const artistSim = similarityScore(targetArtistNorm, cArtist);

  if (titleSim < 0.72 || artistSim < 0.65) {
    return { ok: false, matchScore: 0 };
  }

  let durBonus = 0;
  if (targetDuration && targetDuration > 10 && candidateDuration && candidateDuration > 0) {
    const diff = Math.abs(candidateDuration - targetDuration);
    if (diff > 5) return { ok: false, matchScore: 0 };
    durBonus = Math.max(0, 30 - diff * 5);
  }

  return { ok: true, matchScore: titleSim * 60 + artistSim * 40 + durBonus };
}

function pickBestLrclibRecord(
  list: LrclibRecord[],
  targetArtistNorm: string,
  targetTitleNorm: string,
  targetDuration?: number,
): LrclibRecord | null {
  if (list.length === 0) return null;
  const scored: { item: LrclibRecord; score: number }[] = [];
  for (const item of list) {
    const match = matchesTrackStrict(
      item.artistName,
      item.trackName,
      item.duration,
      targetArtistNorm,
      targetTitleNorm,
      targetDuration,
    );
    if (!match.ok) continue;
    let score = match.matchScore;
    if (item.hasWordSync && item.lyricsfile) score += 120;
    else if (item.syncedLyrics?.trim()) score += 80;
    else if (item.plainLyrics?.trim()) score += 15;
    else continue;
    scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.item ?? null;
}

export async function fetchLyricsOnlineMulti(
  artist: string,
  title: string,
  targetDuration?: number,
): Promise<OnlineLyricsResult | null> {
  const cleanedTitle = cleanSongTitle(title);
  const cleanedArtist = cleanArtistName(artist);
  const targetTitleNorm = normalizeMatchText(cleanedTitle || title);
  const targetArtistNorm = normalizeMatchText(cleanedArtist || artist);

  if (!targetArtistNorm || !targetTitleNorm) return null;

  let bestFallbackPlain: OnlineLyricsResult | null = null;

  if (cleanedArtist && cleanedTitle) {
    try {
      const exactRes = await fetch(
        `${LRCLIB_GET_API}?artist_name=${encodeURIComponent(cleanedArtist)}&track_name=${encodeURIComponent(cleanedTitle)}`,
      );
      if (exactRes.ok) {
        const item = (await exactRes.json()) as LrclibRecord;
        const match = matchesTrackStrict(
          item.artistName ?? cleanedArtist,
          item.trackName ?? cleanedTitle,
          item.duration,
          targetArtistNorm,
          targetTitleNorm,
          targetDuration,
        );
        if (match.ok) {
          const parsed = recordToLyricsResult(item);
          if (parsed?.synced) return parsed;
          if (parsed && !bestFallbackPlain) bestFallbackPlain = parsed;
        }
      }
    } catch {
      // fall through
    }
  }

  const q = `${cleanedArtist} ${cleanedTitle}`.trim();
  if (q) {
    try {
      const res = await fetch(`${LRCLIB_SEARCH_API}?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const list = (await res.json()) as LrclibRecord[];
        const best = pickBestLrclibRecord(list, targetArtistNorm, targetTitleNorm, targetDuration);
        if (best) {
          const parsed = recordToLyricsResult(best);
          if (parsed?.synced) return parsed;
          if (parsed && !bestFallbackPlain) bestFallbackPlain = parsed;
        }
      }
    } catch {
      // fall through
    }
  }

  if (bestFallbackPlain) return bestFallbackPlain;

  // Fallback to Lyrics.ovh only when normalized artist & title are cleanly formed
  if (cleanedArtist && cleanedTitle && targetArtistNorm.length >= 2 && targetTitleNorm.length >= 2) {
    try {
      const res = await fetch(
        `${LYRICS_OVH_API}/${encodeURIComponent(cleanedArtist)}/${encodeURIComponent(cleanedTitle)}`,
      );
      if (res.ok) {
        const data = (await res.json()) as { lyrics?: string };
        const text = data.lyrics?.trim() ?? '';
        if (text.length >= 40) {
          return { lrc: text, synced: false, wordSynced: false, source: 'lyrics.ovh' };
        }
      }
    } catch {
      // not found
    }
  }

  return null;
}

export async function fetchSyncedLyricsOnline(artist: string, title: string): Promise<string | null> {
  const result = await fetchLyricsOnlineMulti(artist, title);
  return result?.lrc ?? null;
}

export function autoSyncPlainLyrics(plainText: string, durationSec: number): string {
  const lines = plainText
    .split(/\r?\n/)
    .map((l) => l.replace(/^\[\d{1,2}:\d{2}(?:[.,]\d{1,3})?\]\s*/, '').trim())
    .filter(Boolean);
  if (lines.length === 0) return '';
  const safeDuration = Math.max(20, durationSec > 0 ? durationSec : lines.length * 4);
  const intro = Math.min(6, safeDuration * 0.06);
  const outro = Math.min(8, safeDuration * 0.08);
  const span = Math.max(10, safeDuration - intro - outro);
  const step = span / lines.length;
  return lines.map((line, i) => `${toTimestampTag(intro + i * step, '[', ']')}${line}`).join('\n');
}

export interface GenerateLyricsPayload {
  mode: 'create' | 'sync';
  title: string;
  artist: string;
  album?: string;
  mood?: string;
  duration: number;
  language: LanguageCode;
  plainLyrics?: string;
}

export async function generateLyricsAi(payload: GenerateLyricsPayload): Promise<string> {
  const res = await fetch('/api/lyrics/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { lrc?: string; error?: string };
  if (!res.ok || !data.lrc) {
    throw new Error(data.error || `Lyrics AI HTTP ${res.status}`);
  }
  return data.lrc;
}

export function triggerDiskDownload(blob: Blob, track: Track): void {
  const ext =
    track.format === 'M4A'
      ? 'm4a'
      : track.format === 'FLAC'
        ? 'flac'
        : track.format === 'OGG'
          ? 'ogg'
          : track.format === 'WAV'
            ? 'wav'
            : 'mp3';
  const safeName = `${track.artist} - ${track.title}`.replace(/[<>:"/\\|?*]/g, '_').slice(0, 120);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
