import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { Playlist } from '../types/audio';

const COVER_COLORS = ['#7A6340', '#8B6F3E', '#4D5C66', '#66524A', '#4B5E54', '#585266'];

interface PlaylistModalProps {
  t: TranslationDict;
  open: boolean;
  editingPlaylist?: Playlist | null;
  onClose: () => void;
  onSubmit: (name: string, description: string, coverColor: string) => void;
}

export function PlaylistModal({ t, open, editingPlaylist, onClose, onSubmit }: PlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverColor, setCoverColor] = useState(COVER_COLORS[0]);

  useEffect(() => {
    if (!open) return;
    if (editingPlaylist) {
      setName(editingPlaylist.name);
      setDescription(editingPlaylist.description);
      setCoverColor(editingPlaylist.coverColor || COVER_COLORS[0]);
    } else {
      setName('');
      setDescription('');
      setCoverColor(COVER_COLORS[Math.floor(Math.random() * COVER_COLORS.length)]);
    }
  }, [open, editingPlaylist]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSubmit(trimmed, description.trim(), coverColor);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[18px] font-bold text-[var(--v-text)]">
            {editingPlaylist ? t.editPlaylistModalTitle : t.newPlaylistModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="pl-name" className="block text-[13px] font-medium text-[var(--v-text-muted)] mb-1.5">
              {t.playlistNameLabel}
            </label>
            <input
              id="pl-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.playlistNamePlaceholder}
              maxLength={60}
              required
              autoFocus
              className="w-full h-10 px-3.5 rounded-lg bg-[var(--v-bg)] border border-[var(--v-border)] text-[14px] text-[var(--v-text)] placeholder:text-[var(--v-text-muted)]"
            />
          </div>

          <div>
            <label htmlFor="pl-desc" className="block text-[13px] font-medium text-[var(--v-text-muted)] mb-1.5">
              {t.playlistDescLabel}
            </label>
            <textarea
              id="pl-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.playlistDescPlaceholder}
              rows={3}
              maxLength={200}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--v-bg)] border border-[var(--v-border)] text-[14px] text-[var(--v-text)] placeholder:text-[var(--v-text-muted)] resize-none"
            />
          </div>

          <div>
            <span className="block text-[13px] font-medium text-[var(--v-text-muted)] mb-2">
              {t.playlistColorLabel}
            </span>
            <div className="flex items-center gap-2.5">
              {COVER_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setCoverColor(color)}
                  aria-label={color}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    coverColor === color
                      ? 'ring-2 ring-[var(--v-accent)] ring-offset-2 ring-offset-[var(--v-surface-alt)] scale-105'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg text-[13.5px] font-medium text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13.5px] font-semibold transition-colors"
            >
              {editingPlaylist ? t.save : t.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
