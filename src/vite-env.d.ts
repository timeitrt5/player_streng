/// <reference types="vite/client" />

interface VolnaDesktopBridge {
  isElectron: boolean;
  platform: string;
  openExternal?: (url: string) => void;
  minimize?: () => void;
  maximize?: () => void;
  close?: () => void;
  onOpenFiles?: (callback: (files: { name: string; buffer: ArrayBuffer }[]) => void) => () => void;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    volnaDesktop?: VolnaDesktopBridge;
  }
}

export type { BeforeInstallPromptEvent };
