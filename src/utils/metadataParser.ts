export interface ParsedAudioMeta {
  title?: string;
  artist?: string;
  album?: string;
  year?: number;
  sampleRate?: number;
  bitDepth?: number;
  channels?: number;
  duration?: number;
  coverDataUrl?: string;
  lyrics?: string;
}

function readUint24BE(view: DataView, offset: number): number {
  return (view.getUint8(offset) << 16) | (view.getUint8(offset + 1) << 8) | view.getUint8(offset + 2);
}

function readSyncSafeInt(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mime || 'image/jpeg'};base64,${btoa(binary)}`;
}

function decodeText(bytes: Uint8Array, encoding = 3): string {
  try {
    if (encoding === 0) return new TextDecoder('iso-8859-1').decode(bytes);
    if (encoding === 1) return new TextDecoder('utf-16').decode(bytes);
    if (encoding === 2) return new TextDecoder('utf-16be').decode(bytes);
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

function parseFlac(buffer: ArrayBuffer): ParsedAudioMeta {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const meta: ParsedAudioMeta = {};
  if (bytes.length < 42) return meta;

  // Verify "fLaC" magic header
  if (bytes[0] !== 0x66 || bytes[1] !== 0x4c || bytes[2] !== 0x61 || bytes[3] !== 0x43) {
    return meta;
  }

  let offset = 4;
  while (offset + 4 <= bytes.length) {
    const header = view.getUint8(offset);
    const isLast = (header & 0x80) !== 0;
    const blockType = header & 0x7f;
    const blockLen = readUint24BE(view, offset + 1);
    offset += 4;
    if (offset + blockLen > bytes.length) break;

    if (blockType === 0 && blockLen >= 34) {
      // STREAMINFO
      const b10 = view.getUint8(offset + 10);
      const b11 = view.getUint8(offset + 11);
      const b12 = view.getUint8(offset + 12);
      const b13 = view.getUint8(offset + 13);
      const sampleRate = (b10 << 12) | (b11 << 4) | (b12 >> 4);
      const channels = ((b12 >> 1) & 0x07) + 1;
      const bitDepth = (((b12 & 0x01) << 4) | (b13 >> 4)) + 1;
      const totalSamplesHigh = b13 & 0x0f;
      const totalSamplesLow = view.getUint32(offset + 14, false);
      const totalSamples = totalSamplesHigh * 0x100000000 + totalSamplesLow;

      meta.sampleRate = sampleRate || undefined;
      meta.channels = channels || undefined;
      meta.bitDepth = bitDepth || undefined;
      if (sampleRate > 0 && totalSamples > 0) {
        meta.duration = totalSamples / sampleRate;
      }
    } else if (blockType === 4 && blockLen >= 8) {
      // VORBIS_COMMENT (little-endian lengths)
      let pos = offset;
      const vendorLen = view.getUint32(pos, true);
      pos += 4 + vendorLen;
      if (pos + 4 <= offset + blockLen) {
        const count = view.getUint32(pos, true);
        pos += 4;
        for (let i = 0; i < count && pos + 4 <= offset + blockLen; i++) {
          const len = view.getUint32(pos, true);
          pos += 4;
          if (pos + len > offset + blockLen) break;
          const entry = new TextDecoder('utf-8').decode(bytes.subarray(pos, pos + len));
          pos += len;
          const eq = entry.indexOf('=');
          if (eq === -1) continue;
          const key = entry.slice(0, eq).toUpperCase();
          const val = entry.slice(eq + 1).trim();
          if (!val) continue;
          if (key === 'TITLE' && !meta.title) meta.title = val;
          else if ((key === 'ARTIST' || key === 'ALBUMARTIST') && !meta.artist) meta.artist = val;
          else if (key === 'ALBUM' && !meta.album) meta.album = val;
          else if ((key === 'DATE' || key === 'YEAR') && !meta.year) {
            const parsed = parseInt(val.slice(0, 4), 10);
            if (!Number.isNaN(parsed)) meta.year = parsed;
          } else if ((key === 'LYRICS' || key === 'UNSYNCEDLYRICS') && !meta.lyrics) {
            meta.lyrics = val;
          }
        }
      }
    } else if (blockType === 6 && !meta.coverDataUrl && blockLen > 32) {
      // PICTURE
      try {
        let pos = offset + 4; // skip picture type
        const mimeLen = view.getUint32(pos, false);
        pos += 4;
        const mime = new TextDecoder('ascii').decode(bytes.subarray(pos, pos + mimeLen));
        pos += mimeLen;
        const descLen = view.getUint32(pos, false);
        pos += 4 + descLen + 16; // skip width, height, depth, colors
        if (pos + 4 <= offset + blockLen) {
          const dataLen = view.getUint32(pos, false);
          pos += 4;
          if (dataLen > 0 && dataLen < 6_000_000 && pos + dataLen <= offset + blockLen) {
            meta.coverDataUrl = bytesToDataUrl(bytes.subarray(pos, pos + dataLen), mime);
          }
        }
      } catch {
        // Ignore malformed cover blocks
      }
    }

    offset += blockLen;
    if (isLast) break;
  }

  return meta;
}

function parseId3v2(buffer: ArrayBuffer): ParsedAudioMeta {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const meta: ParsedAudioMeta = {};
  if (bytes.length < 10) return meta;
  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return meta;

  const version = bytes[3];
  if (version !== 3 && version !== 4) return meta;
  const tagSize = readSyncSafeInt(view, 6);
  const end = Math.min(bytes.length, 10 + tagSize);
  let offset = 10;

  // Skip extended header if present
  if ((bytes[5] & 0x40) !== 0 && offset + 4 <= end) {
    const extSize = version === 4 ? readSyncSafeInt(view, offset) : view.getUint32(offset, false);
    offset += extSize;
  }

  while (offset + 10 <= end) {
    const frameId = new TextDecoder('ascii').decode(bytes.subarray(offset, offset + 4));
    if (!/^[A-Z0-9]{4}$/.test(frameId)) break;
    const frameSize =
      version === 4 ? readSyncSafeInt(view, offset + 4) : view.getUint32(offset + 4, false);
    offset += 10;
    if (frameSize <= 0 || offset + frameSize > end) break;

    const frameBytes = bytes.subarray(offset, offset + frameSize);
    if (frameId === 'TIT2' || frameId === 'TPE1' || frameId === 'TALB' || frameId === 'TYER' || frameId === 'TDRC') {
      const enc = frameBytes[0];
      const text = decodeText(frameBytes.subarray(1), enc).replace(/\0/g, '').trim();
      if (frameId === 'TIT2' && text) meta.title = text;
      if (frameId === 'TPE1' && text) meta.artist = text;
      if (frameId === 'TALB' && text) meta.album = text;
      if ((frameId === 'TYER' || frameId === 'TDRC') && text && !meta.year) {
        const parsed = parseInt(text.slice(0, 4), 10);
        if (!Number.isNaN(parsed)) meta.year = parsed;
      }
    } else if (frameId === 'APIC' && !meta.coverDataUrl && frameSize > 16) {
      const enc = frameBytes[0];
      let p = 1;
      while (p < frameBytes.length && frameBytes[p] !== 0) p++;
      const mime = new TextDecoder('ascii').decode(frameBytes.subarray(1, p)) || 'image/jpeg';
      p += 2; // null byte + picture type
      if (enc === 1 || enc === 2) {
        while (p + 1 < frameBytes.length && !(frameBytes[p] === 0 && frameBytes[p + 1] === 0)) p += 2;
        p += 2;
      } else {
        while (p < frameBytes.length && frameBytes[p] !== 0) p++;
        p += 1;
      }
      if (p < frameBytes.length && frameBytes.length - p < 6_000_000) {
        meta.coverDataUrl = bytesToDataUrl(frameBytes.subarray(p), mime);
      }
    }

    offset += frameSize;
  }

  return meta;
}

function parseWav(buffer: ArrayBuffer): ParsedAudioMeta {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 44) return {};
  const riff = new TextDecoder('ascii').decode(bytes.subarray(0, 4));
  const wave = new TextDecoder('ascii').decode(bytes.subarray(8, 12));
  if (riff !== 'RIFF' || wave !== 'WAVE') return {};
  return {
    channels: view.getUint16(22, true),
    sampleRate: view.getUint32(24, true),
    bitDepth: view.getUint16(34, true),
  };
}

export function parseFileNameFallback(fileName: string): { title: string; artist: string } {
  const base = fileName.replace(/\.[^/.]+$/, '').replace(/^\d{1,3}[\s._-]+/, '').trim();
  const sep = base.indexOf(' - ');
  if (sep > 0) {
    return {
      artist: base.slice(0, sep).trim() || 'Неизвестный исполнитель',
      title: base.slice(sep + 3).trim() || base,
    };
  }
  return {
    title: base || 'Без названия',
    artist: 'Неизвестный исполнитель',
  };
}

export async function extractAudioMetadata(file: File): Promise<ParsedAudioMeta> {
  // Read first 4 MB to cover FLAC STREAMINFO/VORBIS_COMMENT/PICTURE or ID3v2 headers
  const slice = file.slice(0, Math.min(file.size, 4 * 1024 * 1024));
  const buffer = await slice.arrayBuffer();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  let meta: ParsedAudioMeta = {};
  if (ext === 'flac' || file.type.includes('flac')) {
    meta = parseFlac(buffer);
  } else if (ext === 'wav' || file.type.includes('wav')) {
    meta = parseWav(buffer);
  } else {
    meta = parseId3v2(buffer);
  }

  return meta;
}
