import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Edit3,
  FileUp,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { LyricLine, LyricWord, Track } from '../types/audio';
import { formatLrcTimestamp, formatTrackQuality, parseLrc } from '../utils/format';
import { CoverArt } from './CoverArt';

interface LyricsViewProps {
  t: TranslationDict;
  track: Track | null;
  currentTime: number;
  isPlaying: boolean;
  searchingOnline: boolean;
  generatingAi: boolean;
  lyricsNotFound?: boolean;
  getPlaybackTime?: () => number;
  getFrequencyData?: (target: Uint8Array<ArrayBuffer>) => boolean;
  onSeek: (time: number) => void;
  onUpdateLyrics: (trackId: string, lrcText: string) => void;
  onFetchOnlineLyrics: (track: Track) => void;
  onGenerateLyrics: (track: Track, mode: 'create' | 'sync') => void;
  onClose: () => void;
}

interface ComputedLineTiming {
  words: LyricWord[];
  start: number;
  end: number;
  isExactWordSync: boolean;
}

function estimateWordWeight(token: string): { speak: number; pauseAfter: number } {
  const clean = token.replace(/[^\p{L}\p{N}]/gu, '');
  const len = Math.max(1, clean.length);
  // Vowel count approximates syllables across Cyrillic/Latin languages
  const vowels = (clean.match(/[аеёиоуыэюяaeiouyäöüğıİ]/gi) ?? []).length;
  const speak = Math.max(0.8, vowels * 0.72 + len * 0.14);
  let pauseAfter = 0;
  if (/[,;:]$/.test(token)) pauseAfter = 0.55;
  else if (/[.!?…]$/.test(token)) pauseAfter = 0.85;
  else if (/[—–-]$/.test(token)) pauseAfter = 0.45;
  return { speak, pauseAfter };
}

function computeLineTimings(lines: LyricLine[], trackDuration: number): ComputedLineTiming[] {
  return lines.map((line, idx) => {
    const start = line.time;
    const nextStart =
      idx + 1 < lines.length
        ? lines[idx + 1].time
        : trackDuration > start
          ? trackDuration
          : start + 4.5;

    // 1. Exact millisecond word-by-word timestamps (from LRCLib lyricsfile or Enhanced LRC)
    if (line.words && line.words.length > 0) {
      const exactEnd = Math.max(
        start + 0.2,
        line.endTime ?? line.words[line.words.length - 1].endTime,
      );
      return {
        words: line.words,
        start: line.words[0].time,
        end: exactEnd,
        isExactWordSync: true,
      };
    }

    // 2. Smart vocal pacing for line-level LRC (never drags across dead instrumental gaps)
    const tokens = line.text.split(/\s+/).filter(Boolean);
    const gap = Math.max(0.4, nextStart - start);

    if (tokens.length === 0) {
      return { words: [], start, end: start + Math.min(gap, 3), isExactWordSync: false };
    }

    const weights = tokens.map(estimateWordWeight);
    const totalSpeakWeight = weights.reduce((acc, w) => acc + w.speak, 0);
    const totalPauseWeight = weights.reduce((acc, w) => acc + w.pauseAfter, 0);
    const totalWeight = totalSpeakWeight + totalPauseWeight || 1;

    // Natural sung line estimate (~0.33s per weighted unit, clamped sensibly)
    const estimatedVocalSec = Math.max(1.15, Math.min(6.4, totalWeight * 0.34));
    // If gap is close to estimated length, flow smoothly to just before next line.
    // If gap is a long instrumental break, finish singing naturally instead of crawling.
    const vocalDuration =
      gap <= estimatedVocalSec * 1.35 ? gap * 0.96 : Math.min(gap, estimatedVocalSec);

    let cursor = start;
    const words: LyricWord[] = tokens.map((token, i) => {
      const w = weights[i];
      const speakDur = (w.speak / totalWeight) * vocalDuration;
      const pauseDur = (w.pauseAfter / totalWeight) * vocalDuration;
      const wordStart = cursor;
      const wordEnd = Math.max(wordStart + 0.06, wordStart + speakDur);
      cursor = wordEnd + pauseDur;
      return { text: token, time: wordStart, endTime: wordEnd };
    });

    return {
      words,
      start,
      end: start + vocalDuration,
      isExactWordSync: false,
    };
  });
}

function findActiveLineIndex(lines: LyricLine[], tNow: number): number {
  if (lines.length === 0) return -1;
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= tNow) {
      idx = i;
    } else {
      break;
    }
  }
  return idx;
}

export function LyricsView({
  t,
  track,
  currentTime,
  isPlaying,
  searchingOnline,
  generatingAi,
  lyricsNotFound = false,
  getPlaybackTime,
  getFrequencyData,
  onSeek,
  onUpdateLyrics,
  onFetchOnlineLyrics,
  onGenerateLyrics,
  onClose,
}: LyricsViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [syncOffset, setSyncOffset] = useState(0);
  const [activeIndex, setActiveIndex] = useState(-1);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const energySmoothRef = useRef(0);
  const activeIndexRef = useRef(-1);

  const lines = useMemo(() => parseLrc(track?.lrcText), [track?.lrcText]);
  const lineTimings = useMemo(
    () => computeLineTimings(lines, track?.duration ?? 0),
    [lines, track?.duration],
  );
  const hasAnyWordSync = useMemo(
    () => lineTimings.some((lt) => lt.isExactWordSync),
    [lineTimings],
  );

  const plainLines = useMemo(() => {
    if (!track?.lrcText || lines.length > 0) return [];
    return track.lrcText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }, [track?.lrcText, lines.length]);

  useEffect(() => {
    setEditing(false);
    setDraft(track?.lrcText ?? '');
  }, [track?.id, track?.lrcText]);

  useEffect(() => {
    setSyncOffset(0);
  }, [track?.id]);

  // Apply exact per-word karaoke fill directly to DOM nodes (zero React re-render lag)
  const applyFrameStyles = (tNow: number, idx: number) => {
    if (idx < 0 || idx >= lineTimings.length) return;
    const timing = lineTimings[idx];
    const lineSpan = Math.max(0.15, timing.end - timing.start);
    const linePct = Math.max(0, Math.min(1, (tNow - timing.start) / lineSpan));

    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${(linePct * 100).toFixed(2)}%`;
    }

    const words = timing.words;
    for (let i = 0; i < words.length; i++) {
      const el = wordRefs.current[i];
      if (!el) continue;
      const w = words[i];
      const dur = Math.max(0.05, w.endTime - w.time);
      const fill = Math.max(0, Math.min(1, (tNow - w.time) / dur));
      const lift = fill > 0 && fill < 1 ? Math.sin(fill * Math.PI) : 0;

      el.style.setProperty('--w-fill', fill.toFixed(4));
      el.style.setProperty('--w-lift', lift.toFixed(3));
      if (fill >= 0.995) {
        el.classList.add('lyric-word-done');
      } else {
        el.classList.remove('lyric-word-done');
      }
    }
  };

  // Sync immediately on seek / pause / track / offset change
  useEffect(() => {
    const tNow = currentTime + syncOffset;
    const nextIdx = findActiveLineIndex(lines, tNow);
    activeIndexRef.current = nextIdx;
    setActiveIndex(nextIdx);
    requestAnimationFrame(() => applyFrameStyles(tNow, nextIdx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTime, syncOffset, lines, lineTimings]);

  // High-precision 60fps loop reading live audio.currentTime directly (no React re-render per frame!)
  useEffect(() => {
    if (!isPlaying) {
      if (rootRef.current) {
        rootRef.current.style.setProperty('--lyric-energy', '0');
      }
      return;
    }

    let rafId = 0;
    let hidden = typeof document !== 'undefined' && document.hidden;
    const tick = () => {
      if (hidden) return;
      const rawTime = getPlaybackTime ? getPlaybackTime() : currentTime;
      const tNow = rawTime + syncOffset;

      const idx = findActiveLineIndex(lines, tNow);
      if (idx !== activeIndexRef.current) {
        activeIndexRef.current = idx;
        setActiveIndex(idx);
      } else {
        applyFrameStyles(tNow, idx);
      }

      if (getFrequencyData && rootRef.current) {
        if (!freqBufRef.current) {
          freqBufRef.current = new Uint8Array(new ArrayBuffer(64));
        }
        const buf = freqBufRef.current;
        if (getFrequencyData(buf)) {
          let sum = 0;
          const bins = Math.min(12, buf.length);
          for (let i = 0; i < bins; i++) sum += buf[i];
          const raw = Math.min(1, sum / (bins * 210));
          energySmoothRef.current = energySmoothRef.current * 0.76 + raw * 0.24;
          rootRef.current.style.setProperty('--lyric-energy', energySmoothRef.current.toFixed(3));
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      hidden = document.hidden;
      cancelAnimationFrame(rafId);
      if (!hidden) rafId = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', onVisibility);
    if (!hidden) rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, syncOffset, lines, lineTimings, getPlaybackTime, getFrequencyData]);

  // Apply styles right after activeIndex mounts its word <span> refs
  useEffect(() => {
    const rawTime = getPlaybackTime ? getPlaybackTime() : currentTime;
    applyFrameStyles(rawTime + syncOffset, activeIndex);
    if (!editing && activeIndex >= 0) {
      activeLineRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, editing]);

  const handleOpenEditor = () => {
    setDraft(track?.lrcText ?? '');
    setEditing(true);
  };

  const handleSave = () => {
    if (!track) return;
    onUpdateLyrics(track.id, draft);
    setEditing(false);
  };

  const handleInsertTimestamp = () => {
    const rawTime = getPlaybackTime ? getPlaybackTime() : currentTime;
    const stamp = formatLrcTimestamp(rawTime + syncOffset);
    const el = textareaRef.current;
    if (!el) {
      setDraft((prev) => `${prev}${prev.endsWith('\n') || !prev ? '' : '\n'}${stamp}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = draft.slice(0, start) + stamp + draft.slice(end);
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + stamp.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleImportLrcFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !track) return;
    const text = await file.text();
    onUpdateLyrics(track.id, text);
    setDraft(text);
    setEditing(false);
    e.target.value = '';
  };

  const busy = searchingOnline || generatingAi;

  if (!track) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-6 text-center">
        <p className="text-[18px] font-semibold text-[var(--v-text)]">{t.noActiveTrack}</p>
        <p className="mt-1.5 text-[14px] text-[var(--v-text-muted)]">{t.noActiveTrackDesc}</p>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className="relative min-h-full w-full transition-colors"
      style={{
        backgroundImage: `radial-gradient(ellipse 80% 60% at 22% 20%, ${track.accentColor}40, transparent 70%), radial-gradient(ellipse 55% 45% at 75% 48%, color-mix(in srgb, var(--v-accent) 12%, transparent), transparent 72%)`,
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".lrc,.txt"
        onChange={handleImportLrcFile}
        className="hidden"
      />

      <div className="max-w-[1180px] mx-auto px-3.5 sm:px-6 lg:px-10 py-5 sm:py-8 grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-7 lg:gap-14 items-start">
        {/* Left: Artwork + Actions */}
        <div className="lg:sticky lg:top-8 flex flex-col">
          <div className={`w-full max-w-[300px] rounded-xl ${isPlaying ? 'lyric-cover-aura' : ''}`}>
            <CoverArt
              src={track.coverUrl}
              alt={track.title}
              accentColor={track.accentColor}
              className="w-full aspect-square rounded-xl border border-[var(--v-border)]"
              iconClassName="w-16 h-16"
            />
          </div>

          <h1 className="mt-5 text-[24px] font-bold tracking-tight text-[var(--v-text)] leading-snug text-balance">
            {track.title}
          </h1>
          <p className="mt-1 text-[16px] text-[var(--v-text-muted)]">{track.artist}</p>
          <p className="mt-2 text-[12.5px] text-[var(--v-text-muted)] flex items-center gap-2 flex-wrap">
            <span>{track.album}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[11.5px]">
              {formatTrackQuality(track)}
            </span>
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onFetchOnlineLyrics(track)}
              className="h-9 px-3.5 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] disabled:opacity-50 text-[var(--v-accent-ink)] text-[13px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {searchingOnline ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              <span>{searchingOnline ? t.searchingLyrics : t.findLyricsOnline}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onGenerateLyrics(track, 'create')}
              className="h-9 px-3.5 rounded-lg bg-[var(--v-active)] v-hover-active disabled:opacity-50 text-[var(--v-text)] text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {generatingAi ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--v-accent)]" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[var(--v-accent)]" />
              )}
              <span>{generatingAi ? t.generatingLyrics : t.createLyricsAi}</span>
            </button>

            {plainLines.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onGenerateLyrics(track, 'sync')}
                className="h-9 px-3.5 rounded-lg border border-[var(--v-accent)]/60 hover:bg-[var(--v-accent)]/15 disabled:opacity-50 text-[var(--v-accent)] text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{t.autoSyncLyrics}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenEditor}
              className="h-9 px-3.5 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{track.lrcText ? t.editLrc : t.addLyrics}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>{t.lrcFileBtn}</span>
            </button>
          </div>

          <p className="mt-4 text-[12px] text-[var(--v-text-muted)] leading-relaxed">{t.lyricsHint}</p>
        </div>

        {/* Right: Synced Animated Karaoke Lyrics or Editor */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-[var(--v-border)]">
            <div className="flex items-center gap-2.5 flex-wrap">
              {isPlaying && lines.length > 0 && (
                <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
                  <span
                    className="lyric-eq-bar w-[2.5px] h-full rounded-full bg-[var(--v-accent)]"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="lyric-eq-bar w-[2.5px] h-full rounded-full bg-[var(--v-accent)]"
                    style={{ animationDelay: '180ms' }}
                  />
                  <span
                    className="lyric-eq-bar w-[2.5px] h-full rounded-full bg-[var(--v-accent)]"
                    style={{ animationDelay: '340ms' }}
                  />
                </span>
              )}
              <span className="text-[13px] font-semibold text-[var(--v-text-muted)]">
                {editing
                  ? t.lyricsEditorHeader
                  : lines.length > 0
                    ? t.lyricsSyncedHeader
                    : t.lyricsPlainHeader}
              </span>
              {!editing && lines.length > 0 && (
                <span className="text-[11.5px] font-mono text-[var(--v-accent)]/85">
                  · {hasAnyWordSync ? t.lyricsWordSyncMode : t.lyricsLineSyncMode}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!editing && lines.length > 0 && (
                <div
                  className="inline-flex items-center gap-1 text-[11.5px] font-mono tabular-nums text-[var(--v-text-muted)] mr-1"
                  title={t.lyricsOffsetHint}
                >
                  <button
                    type="button"
                    onClick={() => setSyncOffset((v) => Math.round((v - 0.1) * 10) / 10)}
                    aria-label="-0.1s"
                    className="w-6 h-6 rounded hover:bg-[var(--v-hover)] hover:text-[var(--v-text)] flex items-center justify-center"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="min-w-[42px] text-center">
                    {syncOffset > 0 ? `+${syncOffset.toFixed(1)}` : syncOffset.toFixed(1)}s
                  </span>
                  <button
                    type="button"
                    onClick={() => setSyncOffset((v) => Math.round((v + 0.1) * 10) / 10)}
                    aria-label="+0.1s"
                    className="w-6 h-6 rounded hover:bg-[var(--v-hover)] hover:text-[var(--v-text)] flex items-center justify-center"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  {syncOffset !== 0 && (
                    <button
                      type="button"
                      onClick={() => setSyncOffset(0)}
                      aria-label={t.eqReset}
                      className="w-6 h-6 rounded hover:bg-[var(--v-hover)] hover:text-[var(--v-accent)] flex items-center justify-center"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-active)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {editing ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleInsertTimestamp}
                  className="h-9 px-3.5 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] v-hover-active text-[var(--v-accent)] text-[12.5px] font-mono tabular-nums flex items-center gap-2 transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {t.insertTimestamp} {formatLrcTimestamp(currentTime + syncOffset)}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="h-9 px-3.5 rounded-lg text-[13px] text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="h-9 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13px] font-semibold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t.save}</span>
                  </button>
                </div>
              </div>
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={16}
                placeholder={`[00:00.50]First line\n[00:04.20]Second line`}
                className="w-full rounded-xl bg-[var(--v-bg)] border border-[var(--v-border)] p-4 text-[14px] font-mono leading-relaxed text-[var(--v-text)] placeholder:text-[var(--v-text-muted)] resize-y"
              />
            </div>
          ) : lines.length > 0 ? (
            <div className="flex flex-col gap-5 py-6 pb-36">
              {lines.map((line, idx) => {
                const isActive = idx === activeIndex;
                const isPast = activeIndex >= 0 && idx < activeIndex;
                const distance = activeIndex >= 0 ? Math.abs(idx - activeIndex) : 0;
                const timing = lineTimings[idx];

                const inactiveOpacity =
                  distance === 0
                    ? 0.55
                    : distance === 1
                      ? 0.62
                      : distance === 2
                        ? 0.42
                        : 0.28;

                if (isActive) {
                  wordRefs.current.length = timing.words.length;
                }

                return (
                  <button
                    key={`${line.time}-${idx}`}
                    ref={isActive ? activeLineRef : null}
                    type="button"
                    onClick={() => onSeek(Math.max(0, line.time - syncOffset))}
                    style={!isActive ? { opacity: isPast ? inactiveOpacity * 0.72 : inactiveOpacity } : undefined}
                    className={`group text-left origin-left transition-opacity duration-200 ease-out ${
                      isActive
                        ? 'lyric-active-line text-[28px] sm:text-[34px] font-bold leading-snug py-1'
                        : 'text-[var(--v-text)] hover:!opacity-95 text-[21px] sm:text-[24px] font-semibold leading-snug'
                    }`}
                  >
                    {isActive && timing.words.length > 0 ? (
                      <>
                        <span className="inline-flex flex-wrap items-baseline">
                          {timing.words.map((word, wIdx) => (
                            <span
                              key={wIdx}
                              ref={(el) => {
                                wordRefs.current[wIdx] = el;
                              }}
                              className="lyric-word"
                            >
                              {word.text}
                            </span>
                          ))}
                        </span>

                        <div className="mt-2 flex items-center gap-3 max-w-[440px]">
                          <div className="flex-1 h-[2.5px] rounded-full bg-[var(--v-track-bg)] overflow-hidden">
                            <div
                              ref={progressBarRef}
                              className="h-full rounded-full bg-[var(--v-accent)]"
                              style={{ width: '0%' }}
                            />
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-[var(--v-accent)] font-normal shrink-0">
                            {formatLrcTimestamp(line.time).slice(1, 6)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <span>{line.text}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : plainLines.length > 0 ? (
            <div className="flex flex-col gap-3 py-2 text-[20px] text-[var(--v-text)]/85 leading-relaxed pb-20">
              {plainLines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          ) : (
            <div className="py-16 px-6 rounded-xl border border-dashed border-[var(--v-border)] bg-[var(--v-surface)]/70 text-center">
              <p className="text-[16px] font-semibold text-[var(--v-text)]">
                {lyricsNotFound ? 'Текст не найден' : t.noLyricsTitle}
              </p>
              <p className="mt-1.5 text-[14px] text-[var(--v-text-muted)] max-w-md mx-auto">
                {lyricsNotFound
                  ? 'Точное совпадение по исполнителю, названию и длительности (±5 с) не найдено. Попробуйте повторить поиск, загрузить файл .lrc или ввести текст вручную.'
                  : t.noLyricsDesc}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onFetchOnlineLyrics(track)}
                  className="h-10 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] disabled:opacity-50 text-[var(--v-accent-ink)] text-[13.5px] font-semibold inline-flex items-center gap-2"
                >
                  {searchingOnline ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>{searchingOnline ? t.searchingLyrics : t.findLyricsOnline}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onGenerateLyrics(track, 'create')}
                  className="h-10 px-4 rounded-lg bg-[var(--v-active)] hover:bg-[var(--v-track-bg)] disabled:opacity-50 text-[var(--v-text)] text-[13.5px] font-medium inline-flex items-center gap-2"
                >
                  {generatingAi ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--v-accent)]" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[var(--v-accent)]" />
                  )}
                  <span>{generatingAi ? t.generatingLyrics : t.createLyricsAi}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 px-4 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13.5px] font-medium"
                >
                  {t.loadLrcBtn}
                </button>
                <button
                  type="button"
                  onClick={handleOpenEditor}
                  className="h-10 px-4 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[var(--v-text)] text-[13.5px] font-medium"
                >
                  {t.openEditorBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
