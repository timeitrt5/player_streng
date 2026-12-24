import type { CacheStats } from '../types/audio';

const DB_NAME = 'volna_audio_cache_v1';
const DB_VERSION = 1;
const STORE_AUDIO = 'audio_blobs';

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

    let quotaBytes = 512 * 1024 * 1024;
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (est.quota) quotaBytes = Math.min(est.quota, 4 * 1024 * 1024 * 1024);
    }

    const totalBytes = records.reduce((sum, r) => sum + (r.size || r.blob?.size || 0), 0);
    return {
      count: records.length,
      totalBytes,
      quotaBytes,
      cachedIds: records.map((r) => r.id),
    };
  } catch {
    return { count: 0, totalBytes: 0, quotaBytes: 512 * 1024 * 1024, cachedIds: [] };
  }
}
