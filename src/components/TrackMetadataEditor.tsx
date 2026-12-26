import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Check,
  Download,
  FileUp,
  Heart,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Music2,
  RotateCcw,
  Save,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type {
  MoodTag,
  Playlist,
  Track,
  TrackMetadataOverride,
  TrackMetadataRecord,
} from '../types/audio';
import { formatBytes, formatShortQuality, formatTime, parseLrc } from '../utils/format';
import {
  cropAndCompressCover,
  extractDominantColorFromImage,
  fileToDataUrl,
  isValidCoverUrl,
  loadImageElement,
  validateCoverFile,
} from '../utils/metadataEditor';
import { CoverArt } from './CoverArt';

type EditorTab = 'tags' | 'cover' | 'lyrics' | 'audio';

export interface BatchMetadataPatch {
  applyArtist?: boolean;
  artist?: string;
  applyAlbum?: boolean;
  album?: string;
  applyAlbumArtist?: boolean;
  albumArtist?: string;
  applyYear?: boolean;
  year?: number;
  applyGenre?: boolean;
  genre?: string;
  applyMood?: boolean;
  mood?: MoodTag;
  applyRating?: boolean;
  rating?: number;
  applyComment?: boolean;
  comment?: string;
  applyCustomTags?: boolean;
  customTags?: string[];
  applyGain?: boolean;
  gainPercent?: number;
  applyCover?: boolean;
  coverDataUrl?: string;
  accentColor?: string;
  dynamicAccent?: boolean;
}

interface TrackMetadataEditorProps {
  open: boolean;
  tracks: Track[];
  metadataMap: Record<string, TrackMetadataRecord>;
  playlists: Playlist[];
  likedIds: Set<string>;
  currentTrackId: string | null;
  currentTime: number;
  onClose: () => void;
  onSaveSingle: (
    track: Track,
    override: TrackMetadataOverride,
    options: { isLiked: boolean; playlistIds: string[] },
  ) => Promise<void>;
  onSaveBatch: (tracks: Track[], patch: BatchMetadataPatch) => Promise<void>;
  onResetToOriginal: (track: Track) => Promise<void>;
  onExportTagged: (track: Track, previewOverride?: TrackMetadataOverride) => Promise<{
    tagged: boolean;
    warning?: string;
    error?: string;
  }>;
}

const MOOD_OPTIONS: { id: MoodTag; label: string }[] = [
  { id: 'evening', label: 'Вечер' },
  { id: 'focus', label: 'Фокус' },
  { id: 'energy', label: 'Энергия' },
  { id: 'calm', label: 'Спокойно' },
];

export function TrackMetadataEditor({
  open,
  tracks,
  metadataMap,
  playlists,
  likedIds,
  currentTrackId,
  currentTime,
  onClose,
  onSaveSingle,
  onSaveBatch,
  onResetToOriginal,
  onExportTagged,
}: TrackMetadataEditorProps) {
  const isBatch = tracks.length > 1;
  const primaryTrack = tracks[0] ?? null;
  const existingRecord = primaryTrack ? metadataMap[primaryTrack.id] : undefined;

  const [tab, setTab] = useState<EditorTab>('tags');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Single-track editable fields
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [albumArtist, setAlbumArtist] = useState('');
  const [yearStr, setYearStr] = useState('');
  const [genre, setGenre] = useState('');
  const [trackNumber, setTrackNumber] = useState('');
  const [discNumber, setDiscNumber] = useState('');
  const [mood, setMood] = useState<MoodTag>('focus');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [lrcText, setLrcText] = useState('');
  const [gainPercent, setGainPercent] = useState(100);
  const [trimStartSec, setTrimStartSec] = useState(0);
  const [trimEndSec, setTrimEndSec] = useState(0);
  const [dynamicAccent, setDynamicAccent] = useState(false);
  const [accentColor, setAccentColor] = useState('#7A6340');
  const [isLiked, setIsLiked] = useState(false);
  const [selectedPlaylistIds, setSelectedPlaylistIds] = useState<string[]>([]);

  // Cover crop state (shared by single and batch)
  const [coverSourceUrl, setCoverSourceUrl] = useState<string | null>(null);
  const [coverImageEl, setCoverImageEl] = useState<HTMLImageElement | null>(null);
  const [coverZoom, setCoverZoom] = useState(1);
  const [coverPanX, setCoverPanX] = useState(0);
  const [coverPanY, setCoverPanY] = useState(0);
  const [coverPreviewDataUrl, setCoverPreviewDataUrl] = useState<string | undefined>(undefined);
  const [coverCompressedBytes, setCoverCompressedBytes] = useState<number>(0);
  const [coverDimensions, setCoverDimensions] = useState<{ w: number; h: number } | null>(null);
  const [coverDirty, setCoverDirty] = useState(false);
  const [coverResetToNone, setCoverResetToNone] = useState(false);
  const [coverUrlInput, setCoverUrlInput] = useState('');
  const [coverLoading, setCoverLoading] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isDraggingCover, setIsDraggingCover] = useState(false);

  // Batch field toggles
  const [batchEnabled, setBatchEnabled] = useState<Record<string, boolean>>({});

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const lrcFileInputRef = useRef<HTMLInputElement | null>(null);
  const dragPanRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
  }>({ active: false, startX: 0, startY: 0, originPanX: 0, originPanY: 0 });

  // Reset form when modal opens or target track changes
  useEffect(() => {
    if (!open || !primaryTrack) return;
    setTab('tags');
    setStatusMessage(null);
    setConfirmReset(false);
    setCoverError(null);
    setCoverUrlInput('');
    setCoverZoom(1);
    setCoverPanX(0);
    setCoverPanY(0);
    setCoverDirty(false);
    setCoverResetToNone(false);
    setCoverImageEl(null);
    setCoverSourceUrl(null);
    setCoverCompressedBytes(0);
    setCoverDimensions(null);
    setTagInput('');

    if (isBatch) {
      setBatchEnabled({});
      setArtist('');
      setAlbum('');
      setAlbumArtist('');
      setYearStr('');
      setGenre('');
      setMood('focus');
      setRating(0);
      setComment('');
      setCustomTags([]);
      setGainPercent(100);
      setDynamicAccent(false);
      setAccentColor('#7A6340');
      setCoverPreviewDataUrl(undefined);
      return;
    }

    setTitle(primaryTrack.title || '');
    setArtist(primaryTrack.artist || '');
    setAlbum(primaryTrack.album || '');
    setAlbumArtist(primaryTrack.albumArtist || '');
    setYearStr(primaryTrack.year ? String(primaryTrack.year) : '');
    setGenre(primaryTrack.genre || '');
    setTrackNumber(primaryTrack.trackNumber || '');
    setDiscNumber(primaryTrack.discNumber || '');
    setMood(primaryTrack.mood || 'focus');
    setRating(primaryTrack.rating ?? 0);
    setComment(primaryTrack.comment || '');
    setCustomTags(primaryTrack.customTags ? [...primaryTrack.customTags] : []);
    setLrcText(primaryTrack.lrcText || '');
    setGainPercent(primaryTrack.gainPercent ?? 100);
    setTrimStartSec(primaryTrack.trimStartSec ?? 0);
    setTrimEndSec(primaryTrack.trimEndSec ?? 0);
    setDynamicAccent(Boolean(primaryTrack.dynamicAccent));
    setAccentColor(primaryTrack.accentColor || '#7A6340');
    setCoverPreviewDataUrl(primaryTrack.coverUrl);
    setIsLiked(likedIds.has(primaryTrack.id));
    setSelectedPlaylistIds(
      playlists.filter((p) => p.trackIds.includes(primaryTrack.id)).map((p) => p.id),
    );
  }, [open, primaryTrack?.id, isBatch]); // eslint-disable-line react-hooks/exhaustive-deps

  // Recompute cropped cover preview whenever source image / zoom / pan changes
  useEffect(() => {
    if (!coverImageEl) return;
    try {
      const result = cropAndCompressCover(coverImageEl, {
        zoom: coverZoom,
        panX: coverPanX,
        panY: coverPanY,
      });
      setCoverPreviewDataUrl(result.dataUrl);
      setCoverCompressedBytes(result.byteSize);
      setCoverDimensions({ w: result.width, h: result.height });
      setCoverDirty(true);
      setCoverResetToNone(false);
      if (dynamicAccent) {
        setAccentColor(extractDominantColorFromImage(coverImageEl));
      }
    } catch {
      setCoverError('Не удалось обработать изображение (возможно, ограничение CORS сайта).');
    }
  }, [coverImageEl, coverZoom, coverPanX, coverPanY, dynamicAccent]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const loadCoverFromFile = useCallback(async (file: File) => {
    setCoverError(null);
    const validationError = validateCoverFile(file);
    if (validationError) {
      setCoverError(validationError);
      setStatusMessage({ type: 'error', text: validationError });
      return;
    }
    setCoverLoading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const img = await loadImageElement(dataUrl, false);
      setCoverSourceUrl(dataUrl);
      setCoverZoom(1);
      setCoverPanX(0);
      setCoverPanY(0);
      setCoverImageEl(img);
      const extracted = extractDominantColorFromImage(img);
      if (dynamicAccent) setAccentColor(extracted);
      setStatusMessage({ type: 'success', text: 'Обложка загружена и сжата в 1:1.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка загрузки обложки.';
      setCoverError(msg);
      setStatusMessage({ type: 'error', text: msg });
    } finally {
      setCoverLoading(false);
    }
  }, [dynamicAccent]);

  const handleLoadCoverUrl = useCallback(async () => {
    const trimmed = coverUrlInput.trim();
    if (!trimmed) return;
    setCoverError(null);
    if (!isValidCoverUrl(trimmed)) {
      const msg = 'Укажите корректный URL изображения (https://, http:// или data:image/...).';
      setCoverError(msg);
      return;
    }
    setCoverLoading(true);
    try {
      const img = await loadImageElement(trimmed, true);
      // Verify canvas is not tainted before accepting
      cropAndCompressCover(img, { zoom: 1, panX: 0, panY: 0, size: 64 });
      setCoverSourceUrl(trimmed);
      setCoverZoom(1);
      setCoverPanX(0);
      setCoverPanY(0);
      setCoverImageEl(img);
      if (dynamicAccent) {
        setAccentColor(extractDominantColorFromImage(img));
      }
      setStatusMessage({ type: 'success', text: 'Обложка загружена по URL.' });
    } catch {
      const msg =
        'Не удалось загрузить обложку по URL (сайт может запрещать CORS). Скачайте картинку и загрузите файлом.';
      setCoverError(msg);
    } finally {
      setCoverLoading(false);
    }
  }, [coverUrlInput, dynamicAccent]);

  const handleResetCover = useCallback(() => {
    setCoverImageEl(null);
    setCoverSourceUrl(null);
    setCoverZoom(1);
    setCoverPanX(0);
    setCoverPanY(0);
    setCoverCompressedBytes(0);
    setCoverDimensions(null);
    setCoverError(null);
    if (isBatch) {
      setCoverPreviewDataUrl(undefined);
      setCoverDirty(false);
      return;
    }
    const origCover = existingRecord?.original?.coverUrl;
    if (existingRecord && origCover !== undefined) {
      setCoverPreviewDataUrl(origCover);
      setCoverResetToNone(!origCover);
      setCoverDirty(true);
    } else if (existingRecord && origCover === undefined) {
      setCoverPreviewDataUrl(undefined);
      setCoverResetToNone(true);
      setCoverDirty(true);
    } else {
      setCoverPreviewDataUrl(undefined);
      setCoverResetToNone(true);
      setCoverDirty(true);
    }
  }, [existingRecord, isBatch]);

  const handleToggleDynamicAccent = useCallback(
    async (checked: boolean) => {
      setDynamicAccent(checked);
      if (!checked) return;
      try {
        if (coverImageEl) {
          setAccentColor(extractDominantColorFromImage(coverImageEl));
          return;
        }
        if (coverPreviewDataUrl && isValidCoverUrl(coverPreviewDataUrl)) {
          const img = await loadImageElement(coverPreviewDataUrl, true);
          setAccentColor(extractDominantColorFromImage(img));
        }
      } catch {
        // Keep current accent if CORS blocks pixel sampling
      }
    },
    [coverImageEl, coverPreviewDataUrl],
  );

  const handleCropPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!coverImageEl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragPanRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: coverPanX,
      originPanY: coverPanY,
    };
  };

  const handleCropPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragPanRef.current.active) return;
    const dx = e.clientX - dragPanRef.current.startX;
    const dy = e.clientY - dragPanRef.current.startY;
    const sensitivity = 1 / 120;
    setCoverPanX(Math.max(-1, Math.min(1, dragPanRef.current.originPanX - dx * sensitivity)));
    setCoverPanY(Math.max(-1, Math.min(1, dragPanRef.current.originPanY - dy * sensitivity)));
  };

  const handleCropPointerUp = () => {
    dragPanRef.current.active = false;
  };

  const addCustomTag = (raw: string) => {
    const tokens = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;
    setCustomTags((prev) => {
      const next = [...prev];
      for (const tok of tokens) {
        if (!next.some((existing) => existing.toLowerCase() === tok.toLowerCase()) && next.length < 20) {
          next.push(tok);
        }
      }
      return next;
    });
    setTagInput('');
  };

  const parsedLrcCount = useMemo(() => parseLrc(lrcText).length, [lrcText]);
  const trackDuration = primaryTrack?.duration ?? 0;
  const effectiveTrimEnd = trimEndSec > trimStartSec ? trimEndSec : trackDuration;
  const effectiveDuration = Math.max(0, effectiveTrimEnd - trimStartSec);
  const gainDb = gainPercent > 0 ? 20 * Math.log10(gainPercent / 100) : -20;

  const buildSingleOverride = (): TrackMetadataOverride => {
    const parsedYear = Number(yearStr.trim());
    const year =
      yearStr.trim() && Number.isFinite(parsedYear) && parsedYear >= 1800 && parsedYear <= 2200
        ? Math.round(parsedYear)
        : undefined;

    const cleanStart = Math.max(0, Math.min(trackDuration || 99999, Number(trimStartSec) || 0));
    const cleanEnd =
      trimEndSec > cleanStart + 0.5 && (trackDuration <= 0 || trimEndSec < trackDuration - 0.1)
        ? trimEndSec
        : undefined;

    const override: TrackMetadataOverride = {
      title: title.trim() || primaryTrack?.title || 'Без названия',
      artist: artist.trim() || primaryTrack?.artist || 'Неизвестный исполнитель',
      album: album.trim(),
      albumArtist: albumArtist.trim() || undefined,
      year,
      genre: genre.trim() || undefined,
      trackNumber: trackNumber.trim() || undefined,
      discNumber: discNumber.trim() || undefined,
      rating: rating > 0 ? rating : undefined,
      comment: comment.trim() || undefined,
      mood,
      customTags: customTags.length > 0 ? customTags : undefined,
      lrcText: lrcText.trim() || undefined,
      gainPercent: Math.max(20, Math.min(200, Math.round(gainPercent))),
      trimStartSec: cleanStart > 0 ? Math.round(cleanStart * 10) / 10 : undefined,
      trimEndSec: cleanEnd !== undefined ? Math.round(cleanEnd * 10) / 10 : undefined,
      dynamicAccent,
      accentColor,
      updatedAt: Date.now(),
    };

    if (coverResetToNone) {
      override.coverDataUrl = undefined;
      override.coverResetToNone = true;
    } else if (coverDirty && coverPreviewDataUrl) {
      override.coverDataUrl = coverPreviewDataUrl;
      override.coverResetToNone = false;
    } else if (existingRecord?.edited?.coverDataUrl) {
      override.coverDataUrl = existingRecord.edited.coverDataUrl;
    }

    return override;
  };

  const handleSave = async () => {
    if (!primaryTrack) return;
    setIsSaving(true);
    setStatusMessage(null);
    try {
      if (isBatch) {
        const parsedYear = Number(yearStr.trim());
        const patch: BatchMetadataPatch = {
          applyArtist: Boolean(batchEnabled.artist),
          artist: artist.trim(),
          applyAlbum: Boolean(batchEnabled.album),
          album: album.trim(),
          applyAlbumArtist: Boolean(batchEnabled.albumArtist),
          albumArtist: albumArtist.trim() || undefined,
          applyYear: Boolean(batchEnabled.year),
          year:
            yearStr.trim() && Number.isFinite(parsedYear) && parsedYear >= 1800 && parsedYear <= 2200
              ? Math.round(parsedYear)
              : undefined,
          applyGenre: Boolean(batchEnabled.genre),
          genre: genre.trim() || undefined,
          applyMood: Boolean(batchEnabled.mood),
          mood,
          applyRating: Boolean(batchEnabled.rating),
          rating: rating > 0 ? rating : undefined,
          applyComment: Boolean(batchEnabled.comment),
          comment: comment.trim() || undefined,
          applyCustomTags: Boolean(batchEnabled.customTags),
          customTags: customTags.length > 0 ? customTags : undefined,
          applyGain: Boolean(batchEnabled.gain),
          gainPercent: Math.max(20, Math.min(200, Math.round(gainPercent))),
          applyCover: Boolean(batchEnabled.cover && coverPreviewDataUrl),
          coverDataUrl: coverPreviewDataUrl,
          dynamicAccent,
          accentColor,
        };
        const anyEnabled = Object.values(patch).some((v, idx) => {
          const key = Object.keys(patch)[idx];
          return key.startsWith('apply') && v === true;
        });
        if (!anyEnabled) {
          setStatusMessage({ type: 'warning', text: 'Отметьте хотя бы одно поле для изменения.' });
          setIsSaving(false);
          return;
        }
        await onSaveBatch(tracks, patch);
        setStatusMessage({
          type: 'success',
          text: `Сохранено для ${tracks.length} треков в IndexedDB.`,
        });
      } else {
        await onSaveSingle(primaryTrack, buildSingleOverride(), {
          isLiked,
          playlistIds: selectedPlaylistIds,
        });
        setStatusMessage({
          type: 'success',
          text: 'Сохранено в IndexedDB — плеер и Media Session обновлены.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ошибка сохранения метаданных.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async () => {
    if (!primaryTrack || isBatch) return;
    setIsExporting(true);
    setStatusMessage(null);
    try {
      const result = await onExportTagged(primaryTrack, buildSingleOverride());
      if (result.error) {
        setStatusMessage({ type: 'error', text: result.error });
      } else if (result.warning) {
        setStatusMessage({ type: 'warning', text: result.warning });
      } else if (result.tagged) {
        setStatusMessage({ type: 'success', text: 'Файл MP3 скачан с новыми ID3-тегами и обложкой!' });
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Не удалось экспортировать файл.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleResetAll = async () => {
    if (!primaryTrack || isBatch) return;
    setIsSaving(true);
    try {
      await onResetToOriginal(primaryTrack);
      setConfirmReset(false);
      setStatusMessage({ type: 'success', text: 'Изменения сброшены к оригиналу.' });
    } catch {
      setStatusMessage({ type: 'error', text: 'Не удалось сбросить изменения.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCoverDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingCover(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void loadCoverFromFile(file);
  };

  const handleLrcImport = async (file: File) => {
    try {
      const text = await file.text();
      setLrcText(text);
      setStatusMessage({ type: 'success', text: `Текст загружен из «${file.name}».` });
    } catch {
      setStatusMessage({ type: 'error', text: 'Не удалось прочитать файл текста.' });
    }
  };

  if (!open || !primaryTrack) return null;

  const toggleBatchField = (key: string) => {
    setBatchEnabled((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasSavedOriginal = Boolean(existingRecord);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isBatch ? 'Пакетное редактирование метаданных' : 'Редактор метаданных трека'}
        className="w-full max-w-[860px] max-h-[90vh] flex flex-col rounded-2xl bg-[var(--v-surface)]/92 backdrop-blur-xl border border-[var(--v-border)] shadow-2xl overflow-hidden"
        style={
          dynamicAccent && !isBatch
            ? {
                backgroundImage: `radial-gradient(ellipse 75% 40% at 15% 0%, ${accentColor}26, transparent 70%)`,
              }
            : undefined
        }
      >
        {/* Header with live miniature preview */}
        <div className="px-5 py-4 border-b border-[var(--v-border)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            {isBatch ? (
              <div className="w-12 h-12 rounded-xl bg-[var(--v-accent)]/15 border border-[var(--v-accent)]/35 flex items-center justify-center shrink-0 text-[var(--v-accent)]">
                <Layers className="w-6 h-6" />
              </div>
            ) : (
              <CoverArt
                src={coverPreviewDataUrl}
                alt={title || primaryTrack.title}
                accentColor={accentColor}
                className="w-12 h-12 rounded-lg shadow-lg border border-[var(--v-border)]"
                iconClassName="w-5 h-5"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[17px] font-bold text-[var(--v-text)] truncate">
                  {isBatch
                    ? `Пакетное редактирование · ${tracks.length} треков`
                    : title || primaryTrack.title}
                </h2>
                {!isBatch && hasSavedOriginal && (
                  <span className="text-[11px] font-mono text-[var(--v-accent)]">
                    · изменён
                  </span>
                )}
              </div>
              <p className="text-[12.5px] text-[var(--v-text-muted)] truncate">
                {isBatch
                  ? 'Отметьте поля, которые хотите обновить у всех выбранных треков.'
                  : `${artist || primaryTrack.artist} · ${album || primaryTrack.album || 'Без альбома'} · ${formatShortQuality(primaryTrack)}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть редактор"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Batch selected tracks strip */}
        {isBatch && (
          <div className="px-5 py-2.5 border-b border-[var(--v-border)] bg-[var(--v-surface-alt)]/55 flex items-center gap-2 overflow-x-auto shrink-0">
            {tracks.slice(0, 12).map((tr) => (
              <div
                key={tr.id}
                className="inline-flex items-center gap-2 pr-2.5 py-1 pl-1 rounded-lg bg-[var(--v-surface)] border border-[var(--v-border)] shrink-0 max-w-[190px]"
              >
                <CoverArt
                  src={tr.coverUrl}
                  alt={tr.title}
                  accentColor={tr.accentColor}
                  className="w-6 h-6 rounded"
                  iconClassName="w-3 h-3"
                />
                <span className="text-[11.5px] text-[var(--v-text)] truncate">{tr.title}</span>
              </div>
            ))}
            {tracks.length > 12 && (
              <span className="text-[12px] text-[var(--v-text-muted)] shrink-0 px-1">
                +{tracks.length - 12} ещё
              </span>
            )}
          </div>
        )}

        {/* Single-track Tabs */}
        {!isBatch && (
          <div className="px-5 pt-3 border-b border-[var(--v-border)] flex items-center gap-1 overflow-x-auto shrink-0">
            {(
              [
                { id: 'tags', label: 'Основные теги', icon: Tag },
                { id: 'cover', label: 'Обложка', icon: ImageIcon },
                { id: 'lyrics', label: 'Текст (LRC)', icon: Music2 },
                { id: 'audio', label: 'Звук и обрезка', icon: SlidersHorizontal },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3.5 py-2.5 text-[13px] font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'border-[var(--v-accent)] text-[var(--v-text)]'
                      : 'border-transparent text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Status Banner */}
        {statusMessage && (
          <div
            role="status"
            className={`mx-5 mt-3 px-3.5 py-2 rounded-lg text-[12.5px] border shrink-0 flex items-center justify-between gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-[var(--v-success)]/12 border-[var(--v-success)]/35 text-[var(--v-success)]'
                : statusMessage.type === 'warning'
                  ? 'bg-[var(--v-accent)]/12 border-[var(--v-accent)]/40 text-[var(--v-accent)]'
                  : 'bg-[#DC2626]/14 border-[#DC2626]/40 text-[#F87171]'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="opacity-70 hover:opacity-100"
              aria-label="Скрыть сообщение"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 min-h-0">
          {/* SINGLE: TAGS TAB */}
          {!isBatch && tab === 'tags' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Название трека</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Название"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Исполнитель</span>
                  <input
                    type="text"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    placeholder="Исполнитель"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Альбом</span>
                  <input
                    type="text"
                    value={album}
                    onChange={(e) => setAlbum(e.target.value)}
                    placeholder="Название альбома"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Исполнитель альбома</span>
                  <input
                    type="text"
                    value={albumArtist}
                    onChange={(e) => setAlbumArtist(e.target.value)}
                    placeholder="Обычно совпадает с исполнителем"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Год</span>
                  <input
                    type="number"
                    min={1800}
                    max={2200}
                    value={yearStr}
                    onChange={(e) => setYearStr(e.target.value)}
                    placeholder="2025"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] font-mono tabular-nums text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Жанр</span>
                  <input
                    type="text"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="Electronic"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Трек №</span>
                  <input
                    type="text"
                    value={trackNumber}
                    onChange={(e) => setTrackNumber(e.target.value)}
                    placeholder="1/12"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] font-mono tabular-nums text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Диск №</span>
                  <input
                    type="text"
                    value={discNumber}
                    onChange={(e) => setDiscNumber(e.target.value)}
                    placeholder="1/1"
                    className="mt-1.5 w-full h-10 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13.5px] font-mono tabular-nums text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                </label>
              </div>

              {/* Mood + Rating */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Настроение</span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {MOOD_OPTIONS.map((m) => {
                      const active = mood === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMood(m.id)}
                          className={`h-9 px-3 rounded-lg border text-[12.5px] font-medium transition-colors ${
                            active
                              ? 'bg-[var(--v-accent)]/18 border-[var(--v-accent)] text-[var(--v-text)]'
                              : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Рейтинг</span>
                  <div className="mt-1.5 flex items-center gap-1 h-9">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating((prev) => (prev === star ? 0 : star))}
                        aria-label={`Оценка ${star} из 5`}
                        className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-[var(--v-hover)] transition-colors"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating ? 'text-[var(--v-accent)]' : 'text-[var(--v-text-muted)]/45'
                          }`}
                          fill={star <= rating ? 'currentColor' : 'none'}
                        />
                      </button>
                    ))}
                    {rating > 0 && (
                      <span className="ml-2 text-[12px] font-mono text-[var(--v-text-muted)]">
                        {rating}/5
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Custom tags */}
              <div>
                <span className="text-[12px] font-medium text-[var(--v-text-muted)]">
                  Пользовательские теги
                </span>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addCustomTag(tagInput);
                      }
                    }}
                    placeholder="Введите тег и нажмите Enter (например: ночь, лоу-фай, авто)"
                    className="flex-1 h-9 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)] focus:border-[var(--v-accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => addCustomTag(tagInput)}
                    className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] bg-[var(--v-surface-alt)] hover:bg-[var(--v-hover)] text-[12.5px] font-medium text-[var(--v-text)]"
                  >
                    Добавить
                  </button>
                </div>
                {customTags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {customTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--v-active)] text-[12px] text-[var(--v-text)]"
                      >
                        <span>#{tag}</span>
                        <button
                          type="button"
                          onClick={() => setCustomTags((prev) => prev.filter((item) => item !== tag))}
                          aria-label={`Удалить тег ${tag}`}
                          className="text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Comment */}
              <label className="block">
                <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Комментарий</span>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Заметки о треке, источнике, качестве записи..."
                  className="mt-1.5 w-full px-3 py-2 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)] focus:border-[var(--v-accent)] resize-y"
                />
              </label>

              {/* Favorites & Playlists */}
              <div className="pt-2 border-t border-[var(--v-border)] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-[13.5px] font-medium text-[var(--v-text)]">
                    <Heart
                      className={`w-4 h-4 ${isLiked ? 'text-[var(--v-accent)]' : 'text-[var(--v-text-muted)]'}`}
                      fill={isLiked ? 'currentColor' : 'none'}
                    />
                    <span>Закрепить в избранном</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isLiked}
                    onClick={() => setIsLiked((prev) => !prev)}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                      isLiked ? 'bg-[var(--v-accent)]' : 'bg-[var(--v-active)]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        isLiked ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {playlists.length > 0 && (
                  <div>
                    <span className="text-[12px] font-medium text-[var(--v-text-muted)]">Плейлисты</span>
                    <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {playlists.map((pl) => {
                        const checked = selectedPlaylistIds.includes(pl.id);
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() =>
                              setSelectedPlaylistIds((prev) =>
                                prev.includes(pl.id)
                                  ? prev.filter((id) => id !== pl.id)
                                  : [...prev, pl.id],
                              )
                            }
                            className={`h-9 px-3 rounded-lg border flex items-center justify-between text-[13px] transition-colors ${
                              checked
                                ? 'bg-[var(--v-accent)]/12 border-[var(--v-accent)]/60 text-[var(--v-text)]'
                                : 'bg-[var(--v-surface-alt)] border-[var(--v-border)] text-[var(--v-text-muted)] hover:text-[var(--v-text)]'
                            }`}
                          >
                            <span className="truncate">{pl.name}</span>
                            {checked && <Check className="w-3.5 h-3.5 text-[var(--v-accent)] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SINGLE: COVER TAB */}
          {!isBatch && tab === 'cover' && (
            <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6">
              {/* Square 1:1 Interactive Crop Preview */}
              <div className="space-y-3">
                <div
                  onPointerDown={handleCropPointerDown}
                  onPointerMove={handleCropPointerMove}
                  onPointerUp={handleCropPointerUp}
                  onPointerCancel={handleCropPointerUp}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingCover(true);
                  }}
                  onDragLeave={() => setIsDraggingCover(false)}
                  onDrop={handleCoverDrop}
                  className={`relative w-full aspect-square rounded-xl overflow-hidden border-2 transition-colors select-none ${
                    isDraggingCover
                      ? 'border-[var(--v-accent)] bg-[var(--v-accent)]/10'
                      : 'border-[var(--v-border)] bg-[var(--v-surface-alt)]'
                  } ${coverImageEl ? 'cursor-grab active:cursor-grabbing' : ''}`}
                >
                  {coverPreviewDataUrl ? (
                    <img
                      src={coverPreviewDataUrl}
                      alt="Предпросмотр обложки"
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[var(--v-text-muted)] p-4 text-center">
                      <ImageIcon className="w-10 h-10 mb-2 opacity-60" />
                      <span className="text-[12.5px]">Перетащите JPG, PNG или WebP</span>
                    </div>
                  )}
                  {coverLoading && (
                    <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 text-white animate-spin" />
                    </div>
                  )}
                </div>

                {coverDimensions && (
                  <p className="text-[11.5px] font-mono tabular-nums text-[var(--v-text-muted)] text-center">
                    {coverDimensions.w}×{coverDimensions.h} · {formatBytes(coverCompressedBytes)} (JPEG)
                  </p>
                )}

                {coverImageEl && (
                  <div className="space-y-2 p-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)]">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--v-text-muted)]">Масштаб (1:1 обрезка)</span>
                      <span className="font-mono text-[var(--v-text)]">{coverZoom.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={coverZoom}
                      onChange={(e) => setCoverZoom(Number(e.target.value))}
                      className="w-full volna-range"
                    />
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[var(--v-text-muted)]">
                        Перетаскивайте кадр мышью
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCoverZoom(1);
                          setCoverPanX(0);
                          setCoverPanY(0);
                        }}
                        className="text-[11.5px] text-[var(--v-accent)] hover:underline"
                      >
                        Центр
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Cover controls */}
              <div className="space-y-4">
                <input
                  ref={coverFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void loadCoverFromFile(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingCover(true);
                  }}
                  onDragLeave={() => setIsDraggingCover(false)}
                  onDrop={handleCoverDrop}
                  className={`p-5 rounded-xl border border-dashed text-center transition-colors ${
                    isDraggingCover
                      ? 'border-[var(--v-accent)] bg-[var(--v-accent)]/10'
                      : 'border-[var(--v-border)] bg-[var(--v-surface-alt)]/55'
                  }`}
                >
                  <Upload className="w-6 h-6 text-[var(--v-accent)] mx-auto mb-2" />
                  <p className="text-[13.5px] font-medium text-[var(--v-text)]">
                    Перетащите изображение сюда или выберите файл
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--v-text-muted)]">
                    JPG, PNG, WebP · автообрезка 1:1 и сжатие до ~220 КБ
                  </p>
                  <button
                    type="button"
                    onClick={() => coverFileInputRef.current?.click()}
                    className="mt-3 h-9 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] text-[var(--v-accent-ink)] text-[13px] font-semibold"
                  >
                    Загрузить изображение
                  </button>
                </div>

                <div>
                  <span className="text-[12px] font-medium text-[var(--v-text-muted)] flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Вставить обложку по URL</span>
                  </span>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="url"
                      value={coverUrlInput}
                      onChange={(e) => setCoverUrlInput(e.target.value)}
                      placeholder="https://example.com/cover.jpg"
                      className="flex-1 h-9 px-3 rounded-lg bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)] focus:border-[var(--v-accent)]"
                    />
                    <button
                      type="button"
                      disabled={coverLoading || !coverUrlInput.trim()}
                      onClick={() => void handleLoadCoverUrl()}
                      className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] bg-[var(--v-surface-alt)] hover:bg-[var(--v-hover)] disabled:opacity-45 text-[12.5px] font-medium text-[var(--v-text)] whitespace-nowrap"
                    >
                      Загрузить
                    </button>
                  </div>
                </div>

                {coverError && (
                  <p className="text-[12px] text-[#F87171]">{coverError}</p>
                )}

                {/* Dynamic Accent toggle */}
                <div className="p-3.5 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg border border-[var(--v-border)] shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: accentColor }}
                    >
                      <Sparkles className="w-4 h-4 text-white drop-shadow" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[var(--v-text)]">
                        Подкраска плеера под обложку
                      </p>
                      <p className="text-[11.5px] text-[var(--v-text-muted)]">
                        Динамический цвет в мини-плеере и экране текста
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={dynamicAccent}
                    onClick={() => void handleToggleDynamicAccent(!dynamicAccent)}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      dynamicAccent ? 'bg-[var(--v-accent)]' : 'bg-[var(--v-active)]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        dynamicAccent ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleResetCover}
                    className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[12.5px] font-medium text-[var(--v-text)] inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Сбросить к исходной</span>
                  </button>
                  {coverPreviewDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoverImageEl(null);
                        setCoverSourceUrl(null);
                        setCoverPreviewDataUrl(undefined);
                        setCoverCompressedBytes(0);
                        setCoverDimensions(null);
                        setCoverResetToNone(true);
                        setCoverDirty(true);
                      }}
                      className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[12.5px] font-medium text-[#F87171] inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Убрать обложку</span>
                    </button>
                  )}
                </div>
                {coverSourceUrl && coverSourceUrl.startsWith('http') && (
                  <p className="text-[11px] text-[var(--v-text-muted)] truncate">
                    Источник: {coverSourceUrl}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SINGLE: LYRICS TAB */}
          {!isBatch && tab === 'lyrics' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12.5px] text-[var(--v-text-muted)]">
                  Обычный текст или синхронизированный LRC (таймкоды{' '}
                  <span className="font-mono">[00:12.34]</span>). Обнаружено строк с таймкодом:{' '}
                  <span className="font-mono text-[var(--v-text)]">{parsedLrcCount}</span>
                </p>
                <div className="flex items-center gap-2">
                  <input
                    ref={lrcFileInputRef}
                    type="file"
                    accept=".lrc,.txt,text/plain"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleLrcImport(file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => lrcFileInputRef.current?.click()}
                    className="h-8 px-3 rounded-lg border border-[var(--v-border)] bg-[var(--v-surface-alt)] hover:bg-[var(--v-hover)] text-[12px] font-medium text-[var(--v-text)] inline-flex items-center gap-1.5"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>Импорт .lrc / .txt</span>
                  </button>
                  {lrcText && (
                    <button
                      type="button"
                      onClick={() => setLrcText('')}
                      className="h-8 px-3 rounded-lg text-[12px] text-[var(--v-text-muted)] hover:text-[#F87171]"
                    >
                      Очистить
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={13}
                value={lrcText}
                onChange={(e) => setLrcText(e.target.value)}
                placeholder={`[00:00.00] Интро\n[00:12.50] Первая строчка песни...\n[00:16.80] Вторая строчка...`}
                className="w-full px-3.5 py-3 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] text-[13px] font-mono leading-relaxed text-[var(--v-text)] focus:border-[var(--v-accent)] resize-y"
              />
            </div>
          )}

          {/* SINGLE: AUDIO & TRIM TAB */}
          {!isBatch && tab === 'audio' && (
            <div className="space-y-6">
              {/* Individual Volume / ReplayGain */}
              <div className="p-4 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="w-4 h-4 text-[var(--v-accent)]" />
                    <div>
                      <p className="text-[14px] font-semibold text-[var(--v-text)]">
                        Индивидуальная громкость (ReplayGain)
                      </p>
                      <p className="text-[12px] text-[var(--v-text-muted)]">
                        Применяется мгновенно при воспроизведении без перезаписи файла
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[16px] font-bold font-mono tabular-nums text-[var(--v-text)]">
                      {gainPercent}%
                    </span>
                    <p className="text-[11px] font-mono tabular-nums text-[var(--v-text-muted)]">
                      {gainDb >= 0 ? '+' : ''}
                      {gainDb.toFixed(1)} дБ
                    </p>
                  </div>
                </div>
                <input
                  type="range"
                  min={20}
                  max={200}
                  step={5}
                  value={gainPercent}
                  onChange={(e) => setGainPercent(Number(e.target.value))}
                  className="w-full volna-range"
                />
                <div className="flex items-center justify-between text-[11.5px] font-mono text-[var(--v-text-muted)]">
                  <span>20%</span>
                  <button
                    type="button"
                    onClick={() => setGainPercent(100)}
                    className="text-[var(--v-accent)] hover:underline"
                  >
                    Сбросить (100% / 0 дБ)
                  </button>
                  <span>200%</span>
                </div>
              </div>

              {/* Non-destructive Trim */}
              <div className="p-4 rounded-xl bg-[var(--v-surface-alt)] border border-[var(--v-border)] space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <Scissors className="w-4 h-4 text-[var(--v-accent)]" />
                    <div>
                      <p className="text-[14px] font-semibold text-[var(--v-text)]">
                        Обрезка начала и конца (без перезаписи аудио)
                      </p>
                      <p className="text-[12px] text-[var(--v-text-muted)]">
                        Помогает пропустить долгую тишину или вступление
                      </p>
                    </div>
                  </div>
                  {trackDuration > 0 && (
                    <span className="text-[12.5px] font-mono tabular-nums text-[var(--v-accent)] shrink-0">
                      {formatTime(effectiveDuration)} / {formatTime(trackDuration)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--v-text-muted)]">Начало (сек)</span>
                      <span className="font-mono text-[var(--v-text)]">{formatTime(trimStartSec)}</span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, trackDuration - 1)}
                      step={0.5}
                      value={trimStartSec}
                      onChange={(e) => setTrimStartSec(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full h-9 px-3 rounded-lg bg-[var(--v-surface)] border border-[var(--v-border)] text-[13px] font-mono tabular-nums text-[var(--v-text)]"
                    />
                    {primaryTrack.id === currentTrackId && (
                      <button
                        type="button"
                        onClick={() => setTrimStartSec(Math.round(currentTime * 10) / 10)}
                        className="text-[11.5px] text-[var(--v-accent)] hover:underline"
                      >
                        Взять текущую позицию ({formatTime(currentTime)})
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--v-text-muted)]">Конец (0 = до конца)</span>
                      <span className="font-mono text-[var(--v-text)]">
                        {trimEndSec > 0 ? formatTime(trimEndSec) : formatTime(trackDuration)}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={trackDuration > 0 ? trackDuration : undefined}
                      step={0.5}
                      value={trimEndSec}
                      onChange={(e) => setTrimEndSec(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full h-9 px-3 rounded-lg bg-[var(--v-surface)] border border-[var(--v-border)] text-[13px] font-mono tabular-nums text-[var(--v-text)]"
                    />
                    <div className="flex items-center gap-3">
                      {primaryTrack.id === currentTrackId && (
                        <button
                          type="button"
                          onClick={() => setTrimEndSec(Math.round(currentTime * 10) / 10)}
                          className="text-[11.5px] text-[var(--v-accent)] hover:underline"
                        >
                          Взять текущую ({formatTime(currentTime)})
                        </button>
                      )}
                      {trimEndSec > 0 && (
                        <button
                          type="button"
                          onClick={() => setTrimEndSec(0)}
                          className="text-[11.5px] text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
                        >
                          До конца трека
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* BATCH EDIT MODE */}
          {isBatch && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    { key: 'artist', label: 'Исполнитель', val: artist, set: setArtist, ph: 'Новый исполнитель' },
                    { key: 'album', label: 'Альбом', val: album, set: setAlbum, ph: 'Новый альбом' },
                    {
                      key: 'albumArtist',
                      label: 'Исполнитель альбома',
                      val: albumArtist,
                      set: setAlbumArtist,
                      ph: 'Исполнитель альбома',
                    },
                    { key: 'genre', label: 'Жанр', val: genre, set: setGenre, ph: 'Electronic, Lo-Fi...' },
                  ] as const
                ).map((field) => (
                  <div
                    key={field.key}
                    className={`p-3 rounded-xl border transition-colors ${
                      batchEnabled[field.key]
                        ? 'bg-[var(--v-surface-alt)] border-[var(--v-accent)]/60'
                        : 'bg-[var(--v-surface-alt)]/45 border-[var(--v-border)]'
                    }`}
                  >
                    <label className="flex items-center gap-2 text-[12px] font-medium text-[var(--v-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(batchEnabled[field.key])}
                        onChange={() => toggleBatchField(field.key)}
                        className="accent-[var(--v-accent)]"
                      />
                      <span>{field.label}</span>
                    </label>
                    <input
                      type="text"
                      disabled={!batchEnabled[field.key]}
                      value={field.val}
                      onChange={(e) => field.set(e.target.value)}
                      placeholder={field.ph}
                      className="mt-2 w-full h-9 px-3 rounded-lg bg-[var(--v-surface)] border border-[var(--v-border)] text-[13px] text-[var(--v-text)] disabled:opacity-45"
                    />
                  </div>
                ))}

                {/* Year */}
                <div
                  className={`p-3 rounded-xl border transition-colors ${
                    batchEnabled.year
                      ? 'bg-[var(--v-surface-alt)] border-[var(--v-accent)]/60'
                      : 'bg-[var(--v-surface-alt)]/45 border-[var(--v-border)]'
                  }`}
                >
                  <label className="flex items-center gap-2 text-[12px] font-medium text-[var(--v-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(batchEnabled.year)}
                      onChange={() => toggleBatchField('year')}
                      className="accent-[var(--v-accent)]"
                    />
                    <span>Год выпуска</span>
                  </label>
                  <input
                    type="number"
                    min={1800}
                    max={2200}
                    disabled={!batchEnabled.year}
                    value={yearStr}
                    onChange={(e) => setYearStr(e.target.value)}
                    placeholder="2025"
                    className="mt-2 w-full h-9 px-3 rounded-lg bg-[var(--v-surface)] border border-[var(--v-border)] text-[13px] font-mono tabular-nums text-[var(--v-text)] disabled:opacity-45"
                  />
                </div>

                {/* Mood */}
                <div
                  className={`p-3 rounded-xl border transition-colors ${
                    batchEnabled.mood
                      ? 'bg-[var(--v-surface-alt)] border-[var(--v-accent)]/60'
                      : 'bg-[var(--v-surface-alt)]/45 border-[var(--v-border)]'
                  }`}
                >
                  <label className="flex items-center gap-2 text-[12px] font-medium text-[var(--v-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(batchEnabled.mood)}
                      onChange={() => toggleBatchField('mood')}
                      className="accent-[var(--v-accent)]"
                    />
                    <span>Настроение</span>
                  </label>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {MOOD_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!batchEnabled.mood}
                        onClick={() => setMood(m.id)}
                        className={`h-8 px-2.5 rounded-md border text-[12px] disabled:opacity-45 ${
                          mood === m.id
                            ? 'bg-[var(--v-accent)]/18 border-[var(--v-accent)] text-[var(--v-text)]'
                            : 'bg-[var(--v-surface)] border-[var(--v-border)] text-[var(--v-text-muted)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Batch Cover */}
              <div
                className={`p-4 rounded-xl border transition-colors ${
                  batchEnabled.cover
                    ? 'bg-[var(--v-surface-alt)] border-[var(--v-accent)]/60'
                    : 'bg-[var(--v-surface-alt)]/45 border-[var(--v-border)]'
                }`}
              >
                <label className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--v-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(batchEnabled.cover)}
                    onChange={() => toggleBatchField('cover')}
                    className="accent-[var(--v-accent)]"
                  />
                  <span>Заменить обложку для всех выбранных треков</span>
                </label>

                {batchEnabled.cover && (
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <input
                      ref={coverFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void loadCoverFromFile(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <div className="w-20 h-20 rounded-lg overflow-hidden border border-[var(--v-border)] bg-[var(--v-surface)] shrink-0 flex items-center justify-center">
                      {coverPreviewDataUrl ? (
                        <img src={coverPreviewDataUrl} alt="Общая обложка" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-[var(--v-text-muted)]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-[200px] space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => coverFileInputRef.current?.click()}
                          className="h-9 px-3.5 rounded-lg bg-[var(--v-accent)] text-[var(--v-accent-ink)] text-[12.5px] font-semibold"
                        >
                          Выбрать изображение
                        </button>
                        {coverCompressedBytes > 0 && (
                          <span className="self-center text-[11.5px] font-mono text-[var(--v-text-muted)]">
                            {formatBytes(coverCompressedBytes)}
                          </span>
                        )}
                      </div>
                      <label className="inline-flex items-center gap-2 text-[12px] text-[var(--v-text-muted)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dynamicAccent}
                          onChange={(e) => void handleToggleDynamicAccent(e.target.checked)}
                          className="accent-[var(--v-accent)]"
                        />
                        <span>Подкрашивать плеер под цвета новой обложки</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Batch Gain */}
              <div
                className={`p-3.5 rounded-xl border transition-colors ${
                  batchEnabled.gain
                    ? 'bg-[var(--v-surface-alt)] border-[var(--v-accent)]/60'
                    : 'bg-[var(--v-surface-alt)]/45 border-[var(--v-border)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--v-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(batchEnabled.gain)}
                      onChange={() => toggleBatchField('gain')}
                      className="accent-[var(--v-accent)]"
                    />
                    <span>Индивидуальная громкость (%)</span>
                  </label>
                  <span className="font-mono text-[13px] text-[var(--v-text)]">{gainPercent}%</span>
                </div>
                <input
                  type="range"
                  disabled={!batchEnabled.gain}
                  min={20}
                  max={200}
                  step={5}
                  value={gainPercent}
                  onChange={(e) => setGainPercent(Number(e.target.value))}
                  className="mt-2 w-full volna-range disabled:opacity-45"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--v-border)] bg-[var(--v-surface-alt)]/60 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {!isBatch && hasSavedOriginal && (
              !confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  disabled={isSaving}
                  className="h-9 px-3 rounded-lg border border-[var(--v-border)] hover:bg-[var(--v-hover)] text-[12.5px] font-medium text-[var(--v-text-muted)] hover:text-[var(--v-text)] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Сбросить изменения к оригиналу</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleResetAll()}
                    disabled={isSaving}
                    className="h-9 px-3 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-white text-[12.5px] font-semibold"
                  >
                    Подтвердить сброс
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-9 px-2.5 text-[12.5px] text-[var(--v-text-muted)] hover:text-[var(--v-text)]"
                  >
                    Отмена
                  </button>
                </div>
              )
            )}

            {!isBatch && (
              <button
                type="button"
                onClick={() => void handleExport()}
                disabled={isExporting || isSaving}
                className="h-9 px-3.5 rounded-lg border border-[var(--v-border)] bg-[var(--v-surface)] hover:bg-[var(--v-hover)] disabled:opacity-45 text-[12.5px] font-medium text-[var(--v-text)] inline-flex items-center gap-1.5"
              >
                {isExporting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-[var(--v-accent)]" />
                )}
                <span>Скачать файл с новыми тегами</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg text-[13px] font-medium text-[var(--v-text-muted)] hover:text-[var(--v-text)] hover:bg-[var(--v-hover)]"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving}
              className="h-9 px-4 rounded-lg bg-[var(--v-accent)] hover:bg-[var(--v-accent-hover)] disabled:opacity-50 text-[var(--v-accent-ink)] text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Сохранить</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
