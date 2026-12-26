import type { CacheStats, Track } from '../types/audio';
import {
  clearAudioCache,
  deleteAudioBlob,
  getAudioBlob,
  getCacheStats,
  putAudioBlob,
} from './cacheDb';

function extFromTrack(track?: Pick<Track, 'format'>): string {
  const raw = (track?.format || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (['flac', 'mp3', 'wav', 'ogg', 'm4a', 'aac', 'opus'].includes(raw)) return raw;
  return 'mp3';
}

function fileHintFromTrack(id: string, track?: Pick<Track, 'artist' | 'title'>): string {
  if (!track) return id;
  return `${track.artist || ''} - ${track.title || id}`.trim() || id;
}

export async function saveDownloadedTrack(
  id: string,
  blob: Blob,
  track?: Pick<Track, 'artist' | 'title' | 'format'>,
): Promise<number> {
  const ext = extFromTrack(track);
  const filename = fileHintFromTrack(id, track);

  if (window.volnaDesktop?.saveDownload) {
    const buffer = await blob.arrayBuffer();
    const res = await window.volnaDesktop.saveDownload({
      id,
      ext,
      filename,
      mime: blob.type || `audio/${ext}`,
      buffer,
    });
    return res.size;
  }

  try {
    const params = new URLSearchParams({ ext, name: filename });
    const res = await fetch(`/api/downloads/${encodeURIComponent(id)}?${params.toString()}`, {
      method: 'PUT',
      headers: { 'Content-Type': blob.type || `audio/${ext}` },
      body: blob,
    });
    if (res.ok) {
      const json = (await res.json()) as { size?: number };
      return typeof json.size === 'number' ? json.size : blob.size;
    }
  } catch {
    // Fallback to IndexedDB when running offline/static
  }

  return putAudioBlob(id, blob);
}

export async function readDownloadedTrackBlob(id: string): Promise<Blob | null> {
  if (window.volnaDesktop?.readDownload) {
    try {
      const rec = await window.volnaDesktop.readDownload(id);
      if (rec?.buffer) {
        return new Blob([rec.buffer], { type: rec.mime || 'audio/mpeg' });
      }
    } catch {
      // fall through
    }
  }

  try {
    const res = await fetch(`/api/downloads/${encodeURIComponent(id)}`);
    if (res.ok) {
      return await res.blob();
    }
  } catch {
    // fall through
  }

  return getAudioBlob(id);
}

export function getDownloadedTrackUrl(id: string): string | null {
  if (window.volnaDesktop?.readDownload) return null;
  return `/api/downloads/${encodeURIComponent(id)}`;
}

export async function deleteDownloadedTrack(id: string): Promise<void> {
  if (window.volnaDesktop?.deleteDownload) {
    try {
      await window.volnaDesktop.deleteDownload(id);
    } catch {
      // ignore
    }
  } else {
    try {
      await fetch(`/api/downloads/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
  }
  await deleteAudioBlob(id);
}

export async function clearDownloadedTracks(keepIds: Set<string> = new Set()): Promise<void> {
  const keepArr = Array.from(keepIds);
  if (window.volnaDesktop?.clearDownloads) {
    try {
      await window.volnaDesktop.clearDownloads(keepArr);
    } catch {
      // ignore
    }
  } else {
    try {
      await fetch('/api/downloads/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keepIds: keepArr }),
      });
    } catch {
      // ignore
    }
  }
  await clearAudioCache(keepIds);
}

export async function getDownloadsStats(): Promise<CacheStats> {
  if (window.volnaDesktop?.listDownloads) {
    try {
      const disk = await window.volnaDesktop.listDownloads();
      return {
        count: disk.count,
        totalBytes: disk.totalBytes,
        cachedIds: disk.cachedIds,
        folderPath: disk.dir,
      };
    } catch {
      // fall through
    }
  }

  try {
    const res = await fetch('/api/downloads');
    if (res.ok) {
      const disk = (await res.json()) as {
        dir?: string;
        count: number;
        totalBytes: number;
        cachedIds: string[];
      };
      const idb = await getCacheStats();
      const mergedIds = Array.from(new Set([...disk.cachedIds, ...idb.cachedIds]));
      return {
        count: mergedIds.length,
        totalBytes: disk.totalBytes + idb.totalBytes,
        cachedIds: mergedIds,
        folderPath: disk.dir,
      };
    }
  } catch {
    // fall through
  }

  return getCacheStats();
}

export async function openDownloadsFolder(): Promise<{ opened: boolean; dir?: string }> {
  if (window.volnaDesktop?.openDownloadsFolder) {
    try {
      return await window.volnaDesktop.openDownloadsFolder();
    } catch {
      return { opened: false };
    }
  }

  try {
    const res = await fetch('/api/downloads/open-folder', { method: 'POST' });
    if (res.ok) {
      return (await res.json()) as { opened: boolean; dir?: string };
    }
  } catch {
    // ignore
  }
  return { opened: false };
}
