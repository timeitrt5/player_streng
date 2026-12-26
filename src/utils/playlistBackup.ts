import type { Playlist, Track } from '../types/audio';

export interface ImportedPlaylistEntry {
  id?: string;
  title?: string;
  artist?: string;
  album?: string;
  duration?: number;
  urlOrPath?: string;
}

export interface ParsedPlaylistImport {
  name: string;
  description: string;
  coverColor?: string;
  entries: ImportedPlaylistEntry[];
}

function safeFileName(name: string): string {
  return (
    name
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80) || 'playlist'
  );
}

function downloadText(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportPlaylistM3u(playlist: Playlist, tracks: Track[]): void {
  const lines: string[] = ['#EXTM3U', `#PLAYLIST:${playlist.name}`];
  for (const tr of tracks) {
    const dur = Number.isFinite(tr.duration) && tr.duration > 0 ? Math.round(tr.duration) : -1;
    const label = `${tr.artist} - ${tr.title}`.replace(/\r?\n/g, ' ').trim();
    lines.push(`#EXTINF:${dur},${label}`);
    if (tr.streamUrl) {
      lines.push(tr.streamUrl);
    } else {
      const ext = (tr.format || 'mp3').toLowerCase();
      lines.push(`${safeFileName(`${tr.artist} - ${tr.title}`)}.${ext}`);
    }
  }
  // UTF-8 BOM ensures Cyrillic names/paths open cleanly on Windows players
  downloadText('\uFEFF' + lines.join('\n') + '\n', `${safeFileName(playlist.name)}.m3u`, 'audio/x-mpegurl;charset=utf-8');
}

export function exportPlaylistJson(playlist: Playlist, tracks: Track[]): void {
  const payload = {
    version: 1,
    name: playlist.name,
    description: playlist.description,
    coverColor: playlist.coverColor,
    exportedAt: new Date().toISOString(),
    tracks: tracks.map((tr) => ({
      id: tr.id,
      title: tr.title,
      artist: tr.artist,
      album: tr.album,
      duration: tr.duration,
      format: tr.format,
      streamUrl: tr.streamUrl,
    })),
  };
  downloadText(
    JSON.stringify(payload, null, 2),
    `${safeFileName(playlist.name)}.json`,
    'application/json;charset=utf-8',
  );
}

export function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function extractBaseName(pathOrUrl: string): string {
  let clean = pathOrUrl.trim().replace(/^file:\/\/+/i, '');
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // Keep raw string if not percent-encoded
  }
  const parts = clean.split(/[\\/]/);
  return parts[parts.length - 1] || clean;
}

export async function parsePlaylistFile(file: File): Promise<ParsedPlaylistImport> {
  const raw = (await file.text()).replace(/^\uFEFF/, '').trim();
  const baseName = file.name.replace(/\.(m3u8?|json)$/i, '').trim() || 'Импортированный плейлист';

  if (file.name.toLowerCase().endsWith('.json') || raw.startsWith('{') || raw.startsWith('[')) {
    const parsed = JSON.parse(raw) as
      | {
          name?: unknown;
          description?: unknown;
          coverColor?: unknown;
          tracks?: unknown;
        }
      | unknown[];
    const arr = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.tracks)
        ? parsed.tracks
        : [];
    const entries: ImportedPlaylistEntry[] = arr
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : undefined,
        title: typeof item.title === 'string' ? item.title : undefined,
        artist: typeof item.artist === 'string' ? item.artist : undefined,
        album: typeof item.album === 'string' ? item.album : undefined,
        duration: typeof item.duration === 'number' ? item.duration : undefined,
        urlOrPath:
          typeof item.streamUrl === 'string'
            ? item.streamUrl
            : typeof item.path === 'string'
              ? item.path
              : undefined,
      }));
    return {
      name:
        !Array.isArray(parsed) && typeof parsed?.name === 'string' && parsed.name.trim()
          ? parsed.name.trim()
          : baseName,
      description:
        !Array.isArray(parsed) && typeof parsed?.description === 'string'
          ? parsed.description
          : '',
      coverColor:
        !Array.isArray(parsed) && typeof parsed?.coverColor === 'string'
          ? parsed.coverColor
          : undefined,
      entries,
    };
  }

  // Parse .m3u / .m3u8 (UTF-8 / Cyrillic friendly)
  let name = baseName;
  const entries: ImportedPlaylistEntry[] = [];
  let pendingMeta: { title?: string; artist?: string; duration?: number } | null = null;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#PLAYLIST:')) {
      const candidate = line.slice('#PLAYLIST:'.length).trim();
      if (candidate) name = candidate;
      continue;
    }
    if (line.startsWith('#EXTINF:')) {
      const rest = line.slice('#EXTINF:'.length);
      const commaIdx = rest.indexOf(',');
      const durPart = commaIdx >= 0 ? rest.slice(0, commaIdx) : rest;
      const label = commaIdx >= 0 ? rest.slice(commaIdx + 1).trim() : '';
      const duration = parseFloat(durPart);
      const sep = label.indexOf(' - ');
      pendingMeta = {
        duration: Number.isFinite(duration) && duration > 0 ? duration : undefined,
        artist: sep > 0 ? label.slice(0, sep).trim() : undefined,
        title: sep > 0 ? label.slice(sep + 3).trim() : label || undefined,
      };
      continue;
    }
    if (line.startsWith('#')) continue;

    entries.push({
      title: pendingMeta?.title,
      artist: pendingMeta?.artist,
      duration: pendingMeta?.duration,
      urlOrPath: line,
    });
    pendingMeta = null;
  }

  return { name, description: '', entries };
}

export function matchPlaylistEntries(
  entries: ImportedPlaylistEntry[],
  libraryTracks: Track[],
): { trackIds: string[]; skipped: number } {
  const byId = new Map<string, Track>();
  const byUrl = new Map<string, Track>();
  const byArtistTitle = new Map<string, Track>();
  const byTitle = new Map<string, Track>();

  for (const tr of libraryTracks) {
    byId.set(tr.id, tr);
    if (tr.streamUrl) byUrl.set(tr.streamUrl.trim(), tr);
    const at = normalizeKey(`${tr.artist} ${tr.title}`);
    if (at) byArtistTitle.set(at, tr);
    const ti = normalizeKey(tr.title);
    if (ti) byTitle.set(ti, tr);
  }

  const seenIds = new Set<string>();
  const trackIds: string[] = [];
  let skipped = 0;

  for (const entry of entries) {
    let matched: Track | undefined;
    if (entry.id) matched = byId.get(entry.id);
    if (!matched && entry.urlOrPath) matched = byUrl.get(entry.urlOrPath.trim());
    if (!matched && entry.artist && entry.title) {
      matched = byArtistTitle.get(normalizeKey(`${entry.artist} ${entry.title}`));
    }
    if (!matched && entry.urlOrPath) {
      const base = normalizeKey(extractBaseName(entry.urlOrPath));
      if (base) {
        matched = byArtistTitle.get(base) ?? byTitle.get(base);
      }
    }
    if (!matched && entry.title) {
      matched = byTitle.get(normalizeKey(entry.title));
    }

    if (matched) {
      if (!seenIds.has(matched.id)) {
        seenIds.add(matched.id);
        trackIds.push(matched.id);
      }
    } else {
      skipped++;
    }
  }

  return { trackIds, skipped };
}
