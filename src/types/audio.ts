export type AudioFormat = 'FLAC' | 'MP3' | 'WAV' | 'OGG' | 'M4A' | 'OPUS' | 'AAC' | 'AUDIO';

export type MoodTag = 'focus' | 'evening' | 'energy' | 'calm';

export type MoodFilter = 'all' | MoodTag;

export type LanguageCode = 'ru' | 'en' | 'tr' | 'de';

export type WaveSource = 'internet' | 'saved';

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
  addedAt: number;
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
  quotaBytes: number;
  cachedIds: string[];
}
