import { Play, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { Track } from '../types/audio';
import { formatTime } from '../utils/format';
import { CoverArt } from './CoverArt';

interface QueuePanelProps {
  t: TranslationDict;
  queue: Track[];
  currentTrack: Track | null;
  onSelectTrack: (track: Track) => void;
  onRemoveFromQueue: (index: number) => void;
  onClose: () => void;
}

export function QueuePanel({
  t,
  queue,
  currentTrack,
  onSelectTrack,
  onRemoveFromQueue,
  onClose,
}: QueuePanelProps) {
  const currentIdx = currentTrack ? queue.findIndex((tr) => tr.id === currentTrack.id) : -1;
  const upcoming = currentIdx >= 0 ? queue.slice(currentIdx + 1) : queue;

  return (
    <>
      <div
        className="lg:hidden fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed lg:static inset-y-0 right-0 z-40 lg:z-auto w-[300px] max-w-[86vw] shrink-0 bg-[var(--v-surface)] border-l border-[var(--v-border)] shadow-2xl lg:shadow-none flex flex-col min-h-0 select-none">
        <div className="h-14 px-4 border-b border-[var(--v-border)] flex items-center justify-between shrink-0">
        <span className="text-[14.5px] font-semibold text-[var(--v-text)]">{t.queueTitle}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 min-h-0">
        {currentTrack && (
          <div className="mb-6">
            <p className="text-[12px] font-medium text-[var(--v-text-muted)] mb-2">{t.nowPlaying}</p>
            <div className="flex items-center gap-3 p-2 rounded-lg bg-[var(--v-hover)]">
              <CoverArt
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                accentColor={currentTrack.accentColor}
                className="w-10 h-10 rounded"
                iconClassName="w-4 h-4"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-[var(--v-accent)] truncate">
                  {currentTrack.title}
                </p>
                <p className="text-[12px] text-[var(--v-text-muted)] truncate">{currentTrack.artist}</p>
              </div>
              <span className="text-[11.5px] font-mono tabular-nums text-[var(--v-text-muted)]">
                {formatTime(currentTrack.duration)}
              </span>
            </div>
          </div>
        )}

        <div>
          <p className="text-[12px] font-medium text-[var(--v-text-muted)] mb-2">
            {t.upNext} · <span className="font-mono tabular-nums">{upcoming.length}</span>
          </p>
          {upcoming.length === 0 ? (
            <p className="text-[13px] text-[var(--v-text-muted)] py-4">{t.queueEmpty}</p>
          ) : (
            <div className="flex flex-col gap-0.5">
              {upcoming.map((track, offset) => {
                const realIdx = currentIdx >= 0 ? currentIdx + 1 + offset : offset;
                return (
                  <div
                    key={`${track.id}-${realIdx}`}
                    className="group flex items-center gap-2.5 p-1.5 rounded-lg v-hover-surface transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrack(track)}
                      className="relative shrink-0"
                      aria-label={`${t.play} ${track.title}`}
                    >
                      <CoverArt
                        src={track.coverUrl}
                        alt={track.title}
                        accentColor={track.accentColor}
                        className="w-9 h-9 rounded"
                        iconClassName="w-3.5 h-3.5"
                      />
                      <span className="absolute inset-0 bg-black/55 rounded hidden group-hover:flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 text-white ml-0.5" fill="currentColor" />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTrack(track)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-[13px] font-medium text-[var(--v-text)] truncate">
                        {track.title}
                      </p>
                      <p className="text-[11.5px] text-[var(--v-text-muted)] truncate">{track.artist}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromQueue(realIdx)}
                      aria-label={t.removeFromQueue}
                      className="w-6 h-6 rounded flex items-center justify-center text-[var(--v-text-muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--v-text)]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </div>
      </aside>
    </>
  );
}
