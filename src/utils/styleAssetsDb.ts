const DB_NAME = 'volna_style_assets_v1';
const DB_VERSION = 1;
const STORE_FONTS = 'fonts';
const STORE_BACKGROUNDS = 'backgrounds';
const CUSTOM_BG_KEY = 'custom_bg';

export interface StoredFontBlob {
  id: string;
  family: string;
  buffer: ArrayBuffer;
}

export interface StoredBgBlob {
  id: string;
  blob: Blob;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openAssetsDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_FONTS)) {
        db.createObjectStore(STORE_FONTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BACKGROUNDS)) {
        db.createObjectStore(STORE_BACKGROUNDS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open style assets DB'));
  });
  return dbPromise;
}

export async function saveFontBlob(id: string, family: string, buffer: ArrayBuffer): Promise<void> {
  const db = await openAssetsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FONTS, 'readwrite');
    tx.objectStore(STORE_FONTS).put({ id, family, buffer } satisfies StoredFontBlob);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save font'));
  });
}

export async function getFontBlob(id: string): Promise<StoredFontBlob | null> {
  const db = await openAssetsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FONTS, 'readonly');
    const req = tx.objectStore(STORE_FONTS).get(id);
    req.onsuccess = () => resolve((req.result as StoredFontBlob | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to read font'));
  });
}

export async function deleteFontBlob(id: string): Promise<void> {
  const db = await openAssetsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FONTS, 'readwrite');
    tx.objectStore(STORE_FONTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete font'));
  });
}

export async function loadFontFaceFromBuffer(family: string, buffer: ArrayBuffer): Promise<void> {
  const face = new FontFace(family, buffer.slice(0));
  const loaded = await face.load();
  document.fonts.add(loaded);
}

export function isAllowedGoogleFontUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'fonts.googleapis.com' &&
      parsed.pathname.startsWith('/css')
    );
  } catch {
    return false;
  }
}

export function extractGoogleFontFamily(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const fam = parsed.searchParams.get('family');
    if (!fam) return null;
    const base = fam.split(':')[0]?.replace(/\+/g, ' ').trim();
    return base || null;
  } catch {
    return null;
  }
}

export function injectGoogleFontStylesheet(id: string, url: string): void {
  if (!isAllowedGoogleFontUrl(url)) return;
  const domId = `volna-gfont-${id}`;
  if (document.getElementById(domId)) return;
  const link = document.createElement('link');
  link.id = domId;
  link.rel = 'stylesheet';
  link.href = url.trim();
  document.head.appendChild(link);
}

export function removeGoogleFontStylesheet(id: string): void {
  const el = document.getElementById(`volna-gfont-${id}`);
  if (el) el.remove();
}

export async function saveCustomBackgroundBlob(blob: Blob): Promise<void> {
  const db = await openAssetsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_BACKGROUNDS, 'readwrite');
    tx.objectStore(STORE_BACKGROUNDS).put({ id: CUSTOM_BG_KEY, blob } satisfies StoredBgBlob);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save background'));
  });
}

export async function getCustomBackgroundBlob(): Promise<Blob | null> {
  const db = await openAssetsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BACKGROUNDS, 'readonly');
    const req = tx.objectStore(STORE_BACKGROUNDS).get(CUSTOM_BG_KEY);
    req.onsuccess = () => {
      const rec = req.result as StoredBgBlob | undefined;
      resolve(rec?.blob ?? null);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to read background'));
  });
}

export async function deleteCustomBackgroundBlob(): Promise<void> {
  const db = await openAssetsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_BACKGROUNDS, 'readwrite');
    tx.objectStore(STORE_BACKGROUNDS).delete(CUSTOM_BG_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete background'));
  });
}

let activeUploadedBgUrl: string | null = null;

export function setActiveUploadedBgCss(objectUrl: string | null): void {
  if (activeUploadedBgUrl && activeUploadedBgUrl !== objectUrl) {
    URL.revokeObjectURL(activeUploadedBgUrl);
  }
  activeUploadedBgUrl = objectUrl;
  const root = document.documentElement;
  if (objectUrl) {
    root.style.setProperty('--v-bg-uploaded', `url("${objectUrl}")`);
  } else {
    root.style.removeProperty('--v-bg-uploaded');
  }
}

export function getActiveUploadedBgObjectUrl(): string | null {
  return activeUploadedBgUrl;
}
