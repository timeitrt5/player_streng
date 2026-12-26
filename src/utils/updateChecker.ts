export const GITHUB_RELEASES_API_URL =
  'https://api.github.com/repos/timeitrt5/player_streng/releases?per_page=10';
export const GITHUB_RELEASES_FALLBACK_URL =
  'https://github.com/timeitrt5/player_streng/releases';

export type UpdateStatus = 'idle' | 'checking' | 'up-to-date' | 'outdated' | 'unknown';

export interface UpdateInfo {
  status: UpdateStatus;
  currentVersion: string;
  latestVersion: string | null;
  releaseUrl: string;
  error?: string;
}

interface GithubReleaseItem {
  tag_name?: unknown;
  html_url?: unknown;
  draft?: unknown;
  prerelease?: unknown;
}

export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^v/i, '');
}

function parseSemver(raw: string): {
  core: [number, number, number];
  prerelease: string;
} | null {
  const cleaned = normalizeVersion(raw);
  const match = cleaned.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;
  return {
    core: [
      parseInt(match[1], 10) || 0,
      parseInt(match[2] ?? '0', 10) || 0,
      parseInt(match[3] ?? '0', 10) || 0,
    ],
    prerelease: match[4] ?? '',
  };
}

/** Returns >0 if a > b, <0 if a < b, 0 if equal. */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;

  for (let i = 0; i < 3; i++) {
    if (pa.core[i] !== pb.core[i]) {
      return pa.core[i] > pb.core[i] ? 1 : -1;
    }
  }

  // Stable release is newer than prerelease of the same core version
  if (!pa.prerelease && pb.prerelease) return 1;
  if (pa.prerelease && !pb.prerelease) return -1;
  if (pa.prerelease === pb.prerelease) return 0;
  return pa.prerelease.localeCompare(pb.prerelease);
}

export function getBundledAppVersion(): string {
  try {
    return normalizeVersion(typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.0');
  } catch {
    return '1.0.0';
  }
}

export async function getCurrentAppVersion(): Promise<string> {
  try {
    if (window.volnaDesktop?.getVersion) {
      const v = await window.volnaDesktop.getVersion();
      if (v) return normalizeVersion(v);
    }
  } catch {
    // fallback to bundled package.json version
  }
  return getBundledAppVersion();
}

export function openExternalUrl(url: string): void {
  if (!/^https?:\/\//i.test(url)) return;
  if (window.volnaDesktop?.openExternal) {
    window.volnaDesktop.openExternal(url);
    return;
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function formatHttpError(status: number, fallback?: string): string {
  if (status === 403) return 'HTTP 403 (лимит запросов)';
  if (status === 404) return 'HTTP 404 (не найдено)';
  if (status === 429) return 'HTTP 429 (слишком много запросов)';
  if (status > 0) return `HTTP ${status}`;
  return fallback?.trim().slice(0, 60) || 'ошибка сети';
}

function pickNewestRelease(rawList: unknown[]): { version: string; url: string } | null {
  let best: { version: string; url: string } | null = null;
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rel = item as GithubReleaseItem;
    if (rel.draft === true) continue;
    const tagRaw = typeof rel.tag_name === 'string' ? rel.tag_name.trim() : '';
    if (!tagRaw || !parseSemver(tagRaw)) continue;
    const version = normalizeVersion(tagRaw);
    const url =
      typeof rel.html_url === 'string' && /^https?:\/\//i.test(rel.html_url)
        ? rel.html_url
        : GITHUB_RELEASES_FALLBACK_URL;
    if (!best || compareSemver(version, best.version) > 0) {
      best = { version, url };
    }
  }
  return best;
}

async function fetchReleasesList(): Promise<
  { ok: true; releases: unknown[] } | { ok: false; error: string }
> {
  // 1. Electron main IPC (bypasses browser CORS/CSP and sets User-Agent)
  if (window.volnaDesktop?.fetchReleases) {
    try {
      const ipcRes = await window.volnaDesktop.fetchReleases();
      if (ipcRes?.ok && Array.isArray(ipcRes.releases)) {
        return { ok: true, releases: ipcRes.releases };
      }
      if (ipcRes && !ipcRes.ok) {
        return { ok: false, error: formatHttpError(ipcRes.status ?? 0, ipcRes.error) };
      }
    } catch {
      // fall through to proxy / direct fetch
    }
  }

  // 2. Server-side proxy route (bypasses browser CORS/CSP in web mode)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const proxyRes = await fetch('/api/updates/releases', {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (proxyRes.ok) {
        const data = (await proxyRes.json()) as { ok?: boolean; releases?: unknown[] };
        if (data?.ok && Array.isArray(data.releases)) {
          return { ok: true, releases: data.releases };
        }
      } else if (proxyRes.status !== 404 && proxyRes.status !== 405) {
        const data = (await proxyRes.json().catch(() => null)) as {
          status?: number;
          error?: string;
        } | null;
        return {
          ok: false,
          error: formatHttpError(data?.status ?? proxyRes.status, data?.error),
        };
      }
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    // static hosting without server.ts proxy — fall through to direct fetch
  }

  // 3. Direct browser fetch fallback
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GITHUB_RELEASES_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: formatHttpError(res.status) };
    }
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) {
      return { ok: false, error: 'некорректный ответ API' };
    }
    return { ok: true, releases: data };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      error: isTimeout
        ? 'тайм-аут'
        : err instanceof Error && err.message
          ? err.message.slice(0, 60)
          : 'ошибка сети',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function checkForAppUpdate(currentVersion: string): Promise<UpdateInfo> {
  const normCurrent = normalizeVersion(currentVersion);
  const fetched = await fetchReleasesList();

  if (!fetched.ok) {
    return {
      status: 'unknown',
      currentVersion: normCurrent,
      latestVersion: null,
      releaseUrl: GITHUB_RELEASES_FALLBACK_URL,
      error: fetched.error,
    };
  }

  const best = pickNewestRelease(fetched.releases);
  if (!best) {
    return {
      status: 'unknown',
      currentVersion: normCurrent,
      latestVersion: null,
      releaseUrl: GITHUB_RELEASES_FALLBACK_URL,
      error: 'нет опубликованных релизов',
    };
  }

  const isOutdated = compareSemver(best.version, normCurrent) > 0;
  return {
    status: isOutdated ? 'outdated' : 'up-to-date',
    currentVersion: normCurrent,
    latestVersion: best.version,
    releaseUrl: best.url,
  };
}
