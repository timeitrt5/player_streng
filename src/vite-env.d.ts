/// <reference types="vite/client" />

interface VolnaDesktopBridge {
  isElectron: boolean;
  platform: string;
  getVersion?: () => Promise<string>;
  fetchReleases?: () => Promise<{
    ok: boolean;
    releases?: unknown[];
    status?: number;
    error?: string;
  }>;
  openExternal?: (url: string) => void;
  minimize?: () => void;
  maximize?: () => void;
  close?: () => void;
  onOpenFiles?: (callback: (files: { name: string; buffer: ArrayBuffer }[]) => void) => () => void;
  onMediaAction?: (callback: (action: 'playpause' | 'next' | 'prev') => void) => () => void;
  getMinimizeToTray?: () => Promise<boolean>;
  setMinimizeToTray?: (value: boolean) => Promise<boolean>;
  onMinimizeToTrayChanged?: (callback: (value: boolean) => void) => () => void;
  getPathForFile?: (file: File) => string;
  importPaths?: (paths: string[]) => Promise<{ count: number }>;
  getDownloadsDir?: () => Promise<string>;
  openDownloadsFolder?: () => Promise<{ opened: boolean; dir: string; error?: string }>;
  listDownloads?: () => Promise<{ dir: string; count: number; totalBytes: number; cachedIds: string[] }>;
  saveDownload?: (payload: {
    id: string;
    ext: string;
    filename?: string;
    mime?: string;
    buffer: ArrayBuffer;
  }) => Promise<{ fileName: string; size: number; dir: string }>;
  readDownload?: (id: string) => Promise<{ mime: string; buffer: ArrayBuffer } | null>;
  deleteDownload?: (id: string) => Promise<boolean>;
  clearDownloads?: (keepIds: string[]) => Promise<boolean>;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  const __APP_VERSION__: string;
  interface Window {
    volnaDesktop?: VolnaDesktopBridge;
  }
}

export type { BeforeInstallPromptEvent };
