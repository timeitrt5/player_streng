import { ID3Writer, type ImageType, type SynchronizedLyricsTimestampFormat, type SynchronizedLyricsType } from 'browser-id3-writer';
import type { Track, TrackMetadataRecord } from '../types/audio';
import { parseLrc } from './format';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_COVER_FILE_BYTES = 15 * 1024 * 1024; // 15 MB input guard
const TARGET_COVER_SIZE = 600;
const MAX_COMPRESSED_BYTES = 220 * 1024; // ~220 KB max in IndexedDB

export interface CoverCropOptions {
  zoom: number; // 1..3
  panX: number; // -1..1 (relative offset inside available pan range)
  panY: number; // -1..1
  size?: number;
  quality?: number;
}

export interface CroppedCoverResult {
  dataUrl: string;
  byteSize: number;
  width: number;
  height: number;
  mimeType: string;
}

export interface ExportTaggedResult {
  blob: Blob;
  filename: string;
  tagged: boolean;
  warning?: string;
}

export function captureOriginalSnapshot(track: Track): Partial<Track> {
  return {
    title: track.title,
    artist: track.artist,
    album: track.album,
    albumArtist: track.albumArtist,
    year: track.year,
    genre: track.genre,
    trackNumber: track.trackNumber,
    discNumber: track.discNumber,
    rating: track.rating,
    comment: track.comment,
    mood: track.mood,
    customTags: track.customTags ? [...track.customTags] : undefined,
    lrcText: track.lrcText,
    gainPercent: track.gainPercent ?? 100,
    trimStartSec: track.trimStartSec ?? 0,
    trimEndSec: track.trimEndSec,
    dynamicAccent: track.dynamicAccent ?? false,
    accentColor: track.accentColor,
    coverUrl: track.coverUrl,
  };
}

export function applyMetadataRecord(
  track: Track,
  record?: TrackMetadataRecord,
): Track {
  if (!record?.edited) return track;
  const e = record.edited;
  const nextCover = e.coverResetToNone
    ? undefined
    : e.coverDataUrl !== undefined
      ? e.coverDataUrl
      : track.coverUrl;

  return {
    ...track,
    title: e.title ?? track.title,
    artist: e.artist ?? track.artist,
    album: e.album ?? track.album,
    albumArtist: e.albumArtist !== undefined ? e.albumArtist : track.albumArtist,
    year: e.year !== undefined ? e.year : track.year,
    genre: e.genre !== undefined ? e.genre : track.genre,
    trackNumber: e.trackNumber !== undefined ? e.trackNumber : track.trackNumber,
    discNumber: e.discNumber !== undefined ? e.discNumber : track.discNumber,
    rating: e.rating !== undefined ? e.rating : track.rating,
    comment: e.comment !== undefined ? e.comment : track.comment,
    mood: e.mood ?? track.mood,
    customTags: e.customTags !== undefined ? e.customTags : track.customTags,
    lrcText: e.lrcText !== undefined ? e.lrcText : track.lrcText,
    gainPercent: e.gainPercent !== undefined ? e.gainPercent : track.gainPercent,
    trimStartSec: e.trimStartSec !== undefined ? e.trimStartSec : track.trimStartSec,
    trimEndSec: e.trimEndSec !== undefined ? e.trimEndSec : track.trimEndSec,
    dynamicAccent: e.dynamicAccent !== undefined ? e.dynamicAccent : track.dynamicAccent,
    accentColor: e.accentColor ?? track.accentColor,
    coverUrl: nextCover,
    hasCustomMetadata: true,
  };
}

export function isValidCoverUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateCoverFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    return 'Поддерживаются только изображения JPG, PNG или WebP.';
  }
  if (file.size > MAX_COVER_FILE_BYTES) {
    return 'Файл слишком большой (максимум 15 МБ).';
  }
  return null;
}

export function loadImageElement(src: string, crossOrigin = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin && !src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Не удалось загрузить изображение.'));
    img.src = src;
  });
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Ошибка чтения файла.'));
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла.'));
    reader.readAsDataURL(file);
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return dataUrl.length;
  const base64 = dataUrl.slice(comma + 1);
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Crops any image to a centered 1:1 square using zoom & pan,
 * then compresses to JPEG/WebP so IndexedDB stays fast and compact.
 */
export function cropAndCompressCover(
  img: HTMLImageElement,
  options: CoverCropOptions,
): CroppedCoverResult {
  const size = options.size ?? TARGET_COVER_SIZE;
  const zoom = Math.max(1, Math.min(3, options.zoom || 1));
  const panX = Math.max(-1, Math.min(1, options.panX || 0));
  const panY = Math.max(-1, Math.min(1, options.panY || 0));

  const srcW = img.naturalWidth || img.width || size;
  const srcH = img.naturalHeight || img.height || size;
  const baseSide = Math.min(srcW, srcH);
  const cropSide = baseSide / zoom;

  const maxOffsetX = Math.max(0, srcW - cropSide);
  const maxOffsetY = Math.max(0, srcH - cropSide);
  const sx = (maxOffsetX / 2) + panX * (maxOffsetX / 2);
  const sy = (maxOffsetY / 2) + panY * (maxOffsetY / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D недоступен.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#0C0D0F';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);

  // Use JPEG for maximum ID3 APIC compatibility across Windows/Android/iOS players
  const mimeType = 'image/jpeg';
  let quality = options.quality ?? 0.86;
  let dataUrl = canvas.toDataURL(mimeType, quality);
  let byteSize = estimateDataUrlBytes(dataUrl);

  while (byteSize > MAX_COMPRESSED_BYTES && quality > 0.46) {
    quality = Math.max(0.42, quality - 0.1);
    dataUrl = canvas.toDataURL(mimeType, quality);
    byteSize = estimateDataUrlBytes(dataUrl);
  }

  // Last resort downscale if image is extraordinarily detailed
  if (byteSize > MAX_COMPRESSED_BYTES && size > 420) {
    return cropAndCompressCover(img, {
      ...options,
      size: 420,
      quality: 0.78,
    });
  }

  return {
    dataUrl,
    byteSize,
    width: size,
    height: size,
    mimeType,
  };
}

/**
 * Extracts a pleasant, saturated dominant accent color from an image
 * for optional dynamic player tinting.
 */
export function extractDominantColorFromImage(img: HTMLImageElement): string {
  try {
    const sampleSize = 24;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '#7A6340';
    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let weightSum = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 180) continue;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lum = (max + min) / 2;
      const sat = max === 0 ? 0 : (max - min) / max;

      // Skip near-black, near-white, and dull grey pixels
      if (lum < 32 || lum > 228) continue;
      const weight = 0.25 + sat * 2.2;
      rSum += r * weight;
      gSum += g * weight;
      bSum += b * weight;
      weightSum += weight;
    }

    if (weightSum < 1) return '#7A6340';
    const r = Math.min(235, Math.max(48, Math.round(rSum / weightSum)));
    const g = Math.min(235, Math.max(48, Math.round(gSum / weightSum)));
    const b = Math.min(235, Math.max(48, Math.round(bSum / weightSum)));

    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return '#7A6340';
  }
}

export function sanitizeFilenamePart(value: string): string {
  return value
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  } catch {
    return null;
  }
}

async function resolveCoverArrayBuffer(coverUrl?: string): Promise<ArrayBuffer | null> {
  if (!coverUrl) return null;
  if (coverUrl.startsWith('data:image/')) {
    return dataUrlToArrayBuffer(coverUrl);
  }
  if (!isValidCoverUrl(coverUrl)) return null;
  try {
    const res = await fetch(coverUrl, { mode: 'cors' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!ALLOWED_IMAGE_MIMES.has(blob.type) && !blob.type.startsWith('image/')) {
      return null;
    }
    // Re-encode via canvas to JPEG so ID3 APIC is always standard & compact
    const tmpUrl = URL.createObjectURL(blob);
    try {
      const img = await loadImageElement(tmpUrl, false);
      const cropped = cropAndCompressCover(img, { zoom: 1, panX: 0, panY: 0 });
      return dataUrlToArrayBuffer(cropped.dataUrl);
    } finally {
      URL.revokeObjectURL(tmpUrl);
    }
  } catch {
    return null;
  }
}

export function getMediaMimeFromCoverUrl(coverUrl?: string): string | undefined {
  if (!coverUrl) return undefined;
  if (coverUrl.startsWith('data:image/png')) return 'image/png';
  if (coverUrl.startsWith('data:image/webp')) return 'image/webp';
  if (coverUrl.startsWith('data:image/jpeg') || coverUrl.startsWith('data:image/jpg')) {
    return 'image/jpeg';
  }
  return undefined;
}

/**
 * Exports a track audio blob with embedded ID3v2.3 tags & cover art for MP3.
 * For non-MP3 formats (FLAC, WAV, OGG, M4A), safely falls back to the original
 * blob and returns a clear user-facing warning message.
 */
export async function exportTrackWithTags(
  audioBlob: Blob,
  track: Track,
): Promise<ExportTaggedResult> {
  const safeArtist = sanitizeFilenamePart(track.artist || 'Unknown Artist');
  const safeTitle = sanitizeFilenamePart(track.title || 'Track');
  const ext = (track.format || 'MP3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
  const filename = `${safeArtist} - ${safeTitle}.${ext}`;

  const isMp3 =
    track.format === 'MP3' ||
    audioBlob.type === 'audio/mpeg' ||
    audioBlob.type === 'audio/mp3';

  if (!isMp3) {
    return {
      blob: audioBlob,
      filename,
      tagged: false,
      warning: `Вшивание ID3-тегов в браузере поддерживается только для MP3. Файл ${track.format} скачан без перезаписи заголовков — все изменения сохранены внутри плеера.`,
    };
  }

  try {
    const buffer = await audioBlob.arrayBuffer();
    const writer = new ID3Writer(buffer);

    if (track.title?.trim()) writer.setFrame('TIT2', track.title.trim());
    if (track.artist?.trim()) {
      const artists = track.artist
        .split(/\s*[,;/]\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      writer.setFrame('TPE1', artists.length > 0 ? artists : [track.artist.trim()]);
    }
    if (track.album?.trim()) writer.setFrame('TALB', track.album.trim());
    if (track.albumArtist?.trim()) writer.setFrame('TPE2', track.albumArtist.trim());
    if (track.year && Number.isFinite(track.year) && track.year > 1800 && track.year < 2200) {
      writer.setFrame('TYER', Math.round(track.year));
    }
    if (track.genre?.trim()) {
      const genres = track.genre
        .split(/\s*[,;/]\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (genres.length > 0) writer.setFrame('TCON', genres);
    }
    if (track.trackNumber?.trim()) writer.setFrame('TRCK', track.trackNumber.trim());
    if (track.discNumber?.trim()) writer.setFrame('TPOS', track.discNumber.trim());
    if (track.comment?.trim()) {
      writer.setFrame('COMM', {
        description: '',
        text: track.comment.trim(),
        language: 'rus',
      });
    }
    if (track.rating && track.rating > 0) {
      writer.setFrame('TXXX', {
        description: 'RATING',
        value: String(Math.round(track.rating)),
      });
    }
    if (track.mood) {
      writer.setFrame('TXXX', {
        description: 'MOOD',
        value: track.mood,
      });
    }
    if (track.customTags && track.customTags.length > 0) {
      writer.setFrame('TXXX', {
        description: 'TAGS',
        value: track.customTags.join(', '),
      });
    }
    if (track.gainPercent && track.gainPercent !== 100) {
      writer.setFrame('TXXX', {
        description: 'VOLNA_GAIN_PCT',
        value: String(Math.round(track.gainPercent)),
      });
    }
    if (track.trimStartSec && track.trimStartSec > 0) {
      writer.setFrame('TXXX', {
        description: 'VOLNA_TRIM_START',
        value: String(track.trimStartSec),
      });
    }
    if (track.trimEndSec && track.trimEndSec > 0) {
      writer.setFrame('TXXX', {
        description: 'VOLNA_TRIM_END',
        value: String(track.trimEndSec),
      });
    }

    if (track.lrcText?.trim()) {
      const parsed = parseLrc(track.lrcText);
      const plain = parsed.length > 0
        ? parsed.map((l) => l.text).join('\n')
        : track.lrcText.trim();
      writer.setFrame('USLT', {
        description: '',
        language: 'rus',
        lyrics: plain,
      });
      if (parsed.length > 0) {
        writer.setFrame('SYLT', {
          type: 1 as SynchronizedLyricsType, // Lyrics
          timestampFormat: 2 as SynchronizedLyricsTimestampFormat, // Milliseconds
          language: 'rus',
          description: '',
          text: parsed.map((line) => [line.text, Math.max(0, Math.round(line.time * 1000))] as const),
        });
      }
    }

    const coverBuffer = await resolveCoverArrayBuffer(track.coverUrl);
    if (coverBuffer) {
      writer.setFrame('APIC', {
        type: 3 as ImageType, // Cover (front)
        data: coverBuffer,
        description: 'Cover',
      });
    }

    writer.addTag();
    const outBlob = writer.getBlob();
    return {
      blob: outBlob,
      filename,
      tagged: true,
    };
  } catch (err) {
    console.warn('ID3 export fallback:', err);
    return {
      blob: audioBlob,
      filename,
      tagged: false,
      warning: 'Не удалось вшить ID3-теги в этот MP3-файл — скачана исходная копия.',
    };
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
