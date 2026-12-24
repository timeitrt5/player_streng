import type { AudioFormat, LyricLine, Track } from '../types/audio';

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatLrcTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const hundredths = Math.floor((safe % 1) * 100);
  return `[${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${hundredths
    .toString()
    .padStart(2, '0')}]`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

export function formatTrackQuality(track: Track): string {
  const parts: string[] = [track.format];
  if (track.bitDepth && track.sampleRate) {
    const khz = Number((track.sampleRate / 1000).toFixed(1));
    parts.push(`${track.bitDepth} бит / ${khz} кГц`);
  } else if (track.bitrateKbps) {
    parts.push(`${track.bitrateKbps} кбит/с`);
  }
  return parts.join(' · ');
}

export function formatShortQuality(track: Track): string {
  if (track.format === 'FLAC' || track.format === 'WAV') {
    if (track.bitDepth && track.sampleRate) {
      return `${track.format} · ${track.bitDepth}/${Math.round(track.sampleRate / 1000)}`;
    }
    return `${track.format} · Lossless`;
  }
  return track.bitrateKbps ? `${track.format} · ${track.bitrateKbps}` : track.format;
}

export function detectAudioFormat(fileName: string, mimeType = ''): AudioFormat {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'flac' || mimeType.includes('flac')) return 'FLAC';
  if (ext === 'mp3' || mimeType.includes('mpeg')) return 'MP3';
  if (ext === 'wav' || mimeType.includes('wav')) return 'WAV';
  if (ext === 'ogg' || mimeType.includes('ogg')) return 'OGG';
  if (ext === 'm4a' || mimeType.includes('mp4')) return 'M4A';
  if (ext === 'opus' || mimeType.includes('opus')) return 'OPUS';
  if (ext === 'aac' || mimeType.includes('aac')) return 'AAC';
  return 'AUDIO';
}

export function pluralizeRu(count: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 > 10 && mod100 < 20) return many;
  if (mod10 > 1 && mod10 < 5) return few;
  if (mod10 === 1) return one;
  return many;
}

export function formatTracksCount(count: number): string {
  return `${count} ${pluralizeRu(count, 'трек', 'трека', 'треков')}`;
}

export function formatTotalDuration(tracks: Track[]): string {
  const totalSec = tracks.reduce((sum, t) => sum + (t.duration || 0), 0);
  const mins = Math.round(totalSec / 60);
  if (mins < 60) {
    return `${mins} ${pluralizeRu(mins, 'минута', 'минуты', 'минут')}`;
  }
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours} ч ${rem} мин` : `${hours} ч`;
}

const LRC_TIME_REGEX = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const WORD_TIME_REGEX = /<(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?>/g;

function parseTimeParts(minsStr: string, secsStr: string, fracRaw?: string): number {
  const mins = parseInt(minsStr, 10);
  const secs = parseInt(secsStr, 10);
  const f = fracRaw ?? '0';
  const frac =
    f.length === 3
      ? parseInt(f, 10) / 1000
      : f.length === 2
        ? parseInt(f, 10) / 100
        : parseInt(f, 10) / 10;
  return mins * 60 + secs + frac;
}

function parseEnhancedWords(body: string, lineStart: number): { words?: LyricLine['words']; endTime?: number; cleanText: string } {
  const matches = [...body.matchAll(WORD_TIME_REGEX)];
  if (matches.length === 0) {
    return { cleanText: body.trim() };
  }

  const words: NonNullable<LyricLine['words']> = [];
  let explicitEnd: number | undefined;

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const start = parseTimeParts(m[1], m[2], m[3]);
    const textStart = (m.index ?? 0) + m[0].length;
    const textEnd = i + 1 < matches.length ? (matches[i + 1].index ?? body.length) : body.length;
    const token = body.slice(textStart, textEnd).trim();

    if (!token) {
      // Trailing timestamp marks exact end of the previous word / line
      if (i === matches.length - 1) {
        explicitEnd = start;
      }
      continue;
    }

    const nextStamp =
      i + 1 < matches.length
        ? parseTimeParts(matches[i + 1][1], matches[i + 1][2], matches[i + 1][3])
        : start + Math.max(0.28, Math.min(1.4, token.length * 0.085));

    words.push({
      text: token,
      time: start,
      endTime: Math.max(start + 0.06, nextStamp),
    });
  }

  const cleanText = body.replace(WORD_TIME_REGEX, '').replace(/\s+/g, ' ').trim();
  if (words.length === 0) {
    return { cleanText, endTime: explicitEnd };
  }

  if (words[0].time < lineStart - 0.5) {
    return { cleanText };
  }

  const lineEnd = explicitEnd ?? words[words.length - 1].endTime;
  return { words, endTime: Math.max(lineStart + 0.2, lineEnd), cleanText };
}

export function parseLrc(lrcText?: string): LyricLine[] {
  if (!lrcText || !lrcText.trim()) return [];
  const lines: LyricLine[] = [];
  const rawLines = lrcText.split(/\r?\n/);

  for (const raw of rawLines) {
    const matches = [...raw.matchAll(LRC_TIME_REGEX)];
    if (matches.length === 0) continue;
    const body = raw.replace(LRC_TIME_REGEX, '').trim();
    if (!body) continue;

    for (const match of matches) {
      const time = parseTimeParts(match[1], match[2], match[3]);
      const parsed = parseEnhancedWords(body, time);
      if (!parsed.cleanText) continue;
      lines.push({
        time,
        endTime: parsed.endTime,
        text: parsed.cleanText,
        words: parsed.words,
      });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

export function isSupportedAudioFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const allowed = ['flac', 'mp3', 'wav', 'ogg', 'm4a', 'aac', 'opus', 'webm'];
  return allowed.includes(ext) || file.type.startsWith('audio/');
}

export function isLrcFile(file: File): boolean {
  return file.name.toLowerCase().endsWith('.lrc');
}
