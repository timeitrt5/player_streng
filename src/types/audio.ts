export type AudioFormat = 'FLAC' | 'MP3' | 'WAV' | 'OGG' | 'M4A' | 'OPUS' | 'AAC' | 'AUDIO';

export type MoodTag = 'focus' | 'evening' | 'energy' | 'calm';

export type MoodFilter = 'all' | MoodTag;

export type LanguageCode = 'ru' | 'en' | 'tr' | 'de';

export type WaveSource = 'internet' | 'saved';

export interface WaveFilters {
  genre: string;
  vibe: string;
  russianOnly: boolean;
}

export type OnlineProvider =
  | 'audius'
  | 'hearthis'
  | 'jamendo'
  | 'fma'
  | 'archive'
  | 'wikimedia'
  | 'radioparadise'
  | 'nightride'
  | 'fip'
  | 'kexp'
  | 'radio'
  | 'deezer'
  | 'itunes';

export type CustomSourceType = 'stream' | 'json' | 'playlist';

export interface CustomMusicSource {
  id: string;
  name: string;
  url: string;
  type: CustomSourceType;
  enabled: boolean;
  addedAt: number;
}

export interface SourceHealthResult {
  latencyMs: number | null;
  reachable: boolean;
  httpStatus: number | null;
  audioPlayable: boolean;
  corsOk: boolean | null;
  contentType: string;
  checkedAt: number;
  error?: string;
}

export type SearchScope = 'online' | 'library';

export type OnlineSourceFilter = 'all' | 'custom' | OnlineProvider;

export interface LyricWord {
  text: string;
  time: number; // start seconds
  endTime: number; // end seconds
}

export interface LyricLine {
  time: number; // seconds
  endTime?: number; // optional exact line end seconds
  text: string;
  words?: LyricWord[]; // exact word-level timings when available
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  year?: number;
  duration: number; // seconds
  format: AudioFormat;
  sampleRate?: number; // Hz, e.g. 44100, 48000, 96000
  bitDepth?: number; // bits, e.g. 16, 24
  bitrateKbps?: number;
  channels?: number;
  fileSize?: number; // bytes
  coverUrl?: string;
  accentColor: string; // hex for subtle ambient glow in lyrics view
  mood: MoodTag;
  source: 'demo' | 'local' | 'online';
  demoKey?: string;
  streamUrl?: string;
  onlineProvider?: OnlineProvider;
  sourceDomain?: string;
  sourceUrl?: string;
  isPreview?: boolean;
  isLive?: boolean;
  lrcText?: string; // stored raw LRC format
  albumArtist?: string;
  genre?: string;
  trackNumber?: string; // e.g. "1" or "1/12"
  discNumber?: string; // e.g. "1" or "1/2"
  rating?: number; // 0..5
  comment?: string;
  customTags?: string[];
  gainPercent?: number; // individual ReplayGain / amp (20..200%, default 100)
  trimStartSec?: number; // non-destructive start offset in seconds
  trimEndSec?: number; // non-destructive end offset in seconds (0 or undefined = end)
  dynamicAccent?: boolean; // tint player accents from cover colors
  hasCustomMetadata?: boolean;
  addedAt: number;
}

export interface TrackMetadataOverride {
  title?: string;
  artist?: string;
  album?: string;
  albumArtist?: string;
  year?: number;
  genre?: string;
  trackNumber?: string;
  discNumber?: string;
  rating?: number;
  comment?: string;
  mood?: MoodTag;
  customTags?: string[];
  lrcText?: string;
  gainPercent?: number;
  trimStartSec?: number;
  trimEndSec?: number;
  dynamicAccent?: boolean;
  accentColor?: string;
  coverDataUrl?: string; // compressed image stored in IndexedDB
  coverResetToNone?: boolean;
  updatedAt: number;
}

export interface TrackMetadataRecord {
  id: string;
  original: Partial<Track>;
  edited: TrackMetadataOverride;
  updatedAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  coverColor: string;
  createdAt: number;
}

export interface EqPreset {
  id: string;
  name: string;
  gains: number[]; // 10 bands: -12 to +12 dB
  preamp: number; // -12 to +12 dB
  isCustom?: boolean;
}

export interface EqSettings {
  enabled: boolean;
  preamp: number;
  gains: number[]; // length 10
  limiter: boolean;
  normalize?: boolean;
  crossfadeSec?: number;
  activePresetId: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type ViewId =
  | 'home'
  | 'search'
  | 'library'
  | 'liked'
  | 'equalizer'
  | 'cache'
  | 'lyrics'
  | 'settings'
  | 'playlist';

export interface CacheStats {
  count: number;
  totalBytes: number;
  cachedIds: string[];
  folderPath?: string;
}
