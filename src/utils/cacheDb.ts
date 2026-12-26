import type { CacheStats, TrackMetadataRecord } from '../types/audio';

const DB_NAME = 'volna_audio_cache_v1';
const DB_VERSION = 2;
const STORE_AUDIO = 'audio_blobs';
const STORE_METADATA = 'track_metadata';

interface StoredAudioRecord {
  id: string;
  blob: Blob;
  size: number;
  cachedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_METADATA)) {
        db.createObjectStore(STORE_METADATA, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putAudioBlob(id: string, blob: Blob): Promise<number> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    const record: StoredAudioRecord = {
      id,
      blob,
      size: blob.size,
      cachedAt: Date.now(),
    };
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(blob.size);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAudioBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const store = tx.objectStore(STORE_AUDIO);
      const req = store.get(id);
      req.onsuccess = () => {
        db.close();
        const rec = req.result as StoredAudioRecord | undefined;
        resolve(rec?.blob ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    tx.objectStore(STORE_AUDIO).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function clearAudioCache(keepIds: Set<string> = new Set()): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    const req = store.getAllKeys();
    req.onsuccess = () => {
      const keys = req.result as string[];
      for (const key of keys) {
        if (!keepIds.has(key)) {
          store.delete(key);
        }
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getCacheStats(): Promise<CacheStats> {
  try {
    const db = await openDb();
    const records = await new Promise<StoredAudioRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredAudioRecord[]) ?? []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });

    const totalBytes = records.reduce((sum, r) => sum + (r.size || r.blob?.size || 0), 0);
    return {
      count: records.length,
      totalBytes,
      cachedIds: records.map((r) => r.id),
    };
  } catch {
    return { count: 0, totalBytes: 0, cachedIds: [] };
  }
}

export async function getTrackMetadata(id: string): Promise<TrackMetadataRecord | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_METADATA, 'readonly');
      const req = tx.objectStore(STORE_METADATA).get(id);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as TrackMetadataRecord | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function getAllTrackMetadata(): Promise<Record<string, TrackMetadataRecord>> {
  try {
    const db = await openDb();
    const rows = await new Promise<TrackMetadataRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_METADATA, 'readonly');
      const req = tx.objectStore(STORE_METADATA).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as TrackMetadataRecord[]) ?? []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
    const map: Record<string, TrackMetadataRecord> = {};
    for (const row of rows) {
      if (row?.id) map[row.id] = row;
    }
    return map;
  } catch {
    return {};
  }
}

export async function putTrackMetadata(record: TrackMetadataRecord): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_METADATA, 'readwrite');
    tx.objectStore(STORE_METADATA).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function putTrackMetadataBatch(records: TrackMetadataRecord[]): Promise<void> {
  if (records.length === 0) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_METADATA, 'readwrite');
    const store = tx.objectStore(STORE_METADATA);
    for (const rec of records) {
      store.put(rec);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function deleteTrackMetadata(id: string): Promise<void> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_METADATA, 'readwrite');
      tx.objectStore(STORE_METADATA).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore missing store / offline edge cases
  }
}
