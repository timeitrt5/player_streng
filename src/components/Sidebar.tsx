import { memo } from 'react';
import {
  FolderPlus,
  HardDriveDownload,
  Heart,
  Home,
  Library,
  ListMusic,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { Playlist, ViewId } from '../types/audio';

interface SidebarProps {
  t: TranslationDict;
  activeView: ViewId;
  activePlaylistId: string | null;
  playlists: Playlist[];
  likedCount: number;
  cachedCount: number;
  onNavigate: (view: ViewId, playlistId?: string) => void;
  onCreatePlaylist: () => void;
  onImportPlaylist?: () => void;
  onImportFiles: () => void;
  isElectron: boolean;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar = memo(function Sidebar({
  t,
  activeView,
  activePlaylistId,
  playlists,
  likedCount,
  cachedCount,
  onNavigate,
  onCreatePlaylist,
  onImportPlaylist,
  onImportFiles,
  isElectron,
  collapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: {
    id: ViewId;
    label: string;
    icon: typeof Home;
    meta?: string;
  }[] = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'search', label: t.navSearch, icon: Search },
    { id: 'library', label: t.navLibrary, icon: Library },
    {
      id: 'liked',
      label: t.navLiked,
      icon: Heart,
      meta: likedCount > 0 ? String(likedCount) : undefined,
    },
    { id: 'equalizer', label: t.navEqualizer, icon: SlidersHorizontal },
    {
      id: 'cache',
      label: t.navCache,
      icon: HardDriveDownload,
      meta: cachedCount > 0 ? String(cachedCount) : undefined,
    },
  ];

  const handleNav = (view: ViewId, playlistId?: string) => {
    onNavigate(view, playlistId);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="w-[248px] max-w-[82vw] h-full flex flex-col bg-[var(--v-surface)] border-r border-[var(--v-border)] select-none">
      {/* Brand header — single wordmark */}
      <div
        className={`h-14 px-4 sm:px-5 flex items-center justify-between shrink-0 ${isElectron ? 'electron-drag' : ''}`}
      >
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 electron-no-drag group"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="var(--v-accent)" />
            <path
              d="M5.5 13.5V10.5M9 16V8M12.5 17.5V6.5M16 14.5V9.5M19 13V11"
              stroke="var(--v-accent-ink)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span className="text-[19px] font-bold tracking-tight text-[var(--v-text)]">{t.appName}</span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Закрыть меню"
          className="md:hidden w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] electron-no-drag"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="px-3 py-2 flex flex-col gap-0.5" aria-label={t.navHome}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`h-10 px-3 rounded-lg flex items-center justify-between text-[14px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--v-active)] text-[var(--v-text)]'
                  : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] v-hover-surface'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[var(--v-accent)]' : 'text-current'
                  }`}
                  strokeWidth={1.85}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.meta && (
                <span className="text-[12px] font-mono tabular-nums text-[var(--v-text-muted)]">
                  {item.meta}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mx-5 my-3 h-px bg-[var(--v-hover)]" />

      {/* Playlists section */}
      <div className="px-5 mb-2 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[var(--v-text-muted)]">{t.playlists}</span>
        <div className="flex items-center gap-0.5">
          {onImportPlaylist && (
            <button
              type="button"
              onClick={onImportPlaylist}
              title="Импорт плейлиста (.m3u / .json)"
              aria-label="Импорт плейлиста"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onCreatePlaylist}
            title={t.createPlaylist}
            aria-label={t.createPlaylist}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3 flex flex-col gap-0.5 min-h-0">
        {playlists.length === 0 ? (
          <button
            type="button"
            onClick={onCreatePlaylist}
            className="px-3 py-2.5 text-left text-[13px] text-[var(--v-text-muted)] hover:text-[var(--v-text)] rounded-lg v-hover-surface transition-colors"
          >
            {t.createFirstPlaylist}
          </button>
        ) : (
          playlists.map((pl) => {
            const isActive = activeView === 'playlist' && activePlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => handleNav('playlist', pl.id)}
                className={`h-9 px-3 rounded-lg flex items-center justify-between gap-2 text-[13.5px] transition-colors text-left ${
                  isActive
                    ? 'bg-[var(--v-active)] text-[var(--v-text)] font-medium'
                    : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] v-hover-surface'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ListMusic className="w-4 h-4 shrink-0 text-[var(--v-text-muted)]" strokeWidth={1.75} />
                  <span className="truncate">{pl.name}</span>
                </span>
                <span className="text-[11.5px] font-mono tabular-nums text-[var(--v-text-muted)] shrink-0">
                  {pl.trackIds.length}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Bottom utility actions: Import & Settings */}
      <div className="p-3 border-t border-[var(--v-border)] flex flex-col gap-1 shrink-0">
        <button
          type="button"
          onClick={onImportFiles}
          className="h-9 px-3 rounded-lg flex items-center gap-2.5 text-[13.5px] font-medium text-[var(--v-text)] hover:text-[var(--v-text)] v-hover-surface transition-colors whitespace-nowrap"
        >
          <FolderPlus className="w-4 h-4 text-[var(--v-text-muted)] shrink-0" />
          <span className="truncate">{t.importFiles}</span>
        </button>

        <button
          type="button"
          onClick={() => handleNav('settings')}
          className={`h-9 px-3 rounded-lg flex items-center gap-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
            activeView === 'settings'
              ? 'bg-[var(--v-active)] text-[var(--v-accent)]'
              : 'text-[var(--v-text-muted)] hover:text-[var(--v-text)] v-hover-surface'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.navSettings}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        aria-hidden={collapsed}
        className={`hidden md:block shrink-0 overflow-hidden transition-[width] duration-250 ease-out ${
          collapsed ? 'w-0 pointer-events-none' : 'w-[248px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile / narrow overlay drawer */}
      <div
        className={`md:hidden fixed inset-0 z-40 transition-opacity duration-200 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
          onClick={onCloseMobile}
        />
        <aside
          className={`relative z-50 h-full w-fit max-w-[82vw] shadow-2xl transition-transform duration-250 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {sidebarContent}
        </aside>
      </div>
    </>
  );
});
