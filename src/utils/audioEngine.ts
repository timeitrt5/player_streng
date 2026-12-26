import { EQ_FREQUENCIES } from '../data/eqPresets';
import type { EqSettings } from '../types/audio';

export interface AudioEngineEvents {
  onPlay?: () => void;
  onPause?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onLoadedMetadata?: (duration: number) => void;
  onEnded?: () => void;
}

export class VolnaAudioEngine {
  private decks: [HTMLAudioElement, HTMLAudioElement];
  private deckObjectUrls: [string | null, string | null] = [null, null];
  private deckGains: [GainNode | null, GainNode | null] = [null, null];
  private activeDeck: 0 | 1 = 0;
  private preloadedKey: string | null = null;
  private fadeTimer: number | null = null;

  private ctx: AudioContext | null = null;
  private sources: [MediaElementAudioSourceNode | null, MediaElementAudioSourceNode | null] = [null, null];
  private preamp: GainNode | null = null;
  private trackGain: GainNode | null = null;
  private trackGainPercent = 100;
  private filters: BiquadFilterNode[] = [];
  private normalizer: DynamicsCompressorNode | null = null;
  private normalizerMakeup: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sleepFadeGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private eqSettings: EqSettings;
  private events: AudioEngineEvents = {};

  constructor(initialEq: EqSettings) {
    const createDeck = (idx: 0 | 1) => {
      const el = new Audio();
      el.preload = 'metadata';
      el.crossOrigin = 'anonymous';
      el.addEventListener('play', () => {
        if (this.activeDeck === idx) this.events.onPlay?.();
      });
      el.addEventListener('pause', () => {
        if (this.activeDeck === idx) this.events.onPause?.();
      });
      el.addEventListener('timeupdate', () => {
        if (this.activeDeck === idx) this.events.onTimeUpdate?.(el.currentTime, el.duration);
      });
      el.addEventListener('loadedmetadata', () => {
        if (this.activeDeck === idx) this.events.onLoadedMetadata?.(el.duration);
      });
      el.addEventListener('ended', () => {
        if (this.activeDeck === idx) this.events.onEnded?.();
      });
      return el;
    };

    this.decks = [createDeck(0), createDeck(1)];
    this.eqSettings = initialEq;
  }

  setEvents(events: AudioEngineEvents): void {
    this.events = events;
  }

  get element(): HTMLAudioElement {
    return this.decks[this.activeDeck];
  }

  getPreloadedKey(): string | null {
    return this.preloadedKey;
  }

  private get standbyDeck(): 0 | 1 {
    return this.activeDeck === 0 ? 1 : 0;
  }

  private revokeDeckUrl(idx: 0 | 1): void {
    const url = this.deckObjectUrls[idx];
    if (url) {
      URL.revokeObjectURL(url);
      this.deckObjectUrls[idx] = null;
    }
  }

  private cancelFade(): void {
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    const now = this.ctx?.currentTime ?? 0;
    const activeGain = this.deckGains[this.activeDeck];
    const standbyGain = this.deckGains[this.standbyDeck];
    if (this.ctx && activeGain && standbyGain) {
      activeGain.gain.cancelScheduledValues(now);
      activeGain.gain.setValueAtTime(1, now);
      standbyGain.gain.cancelScheduledValues(now);
      standbyGain.gain.setValueAtTime(0, now);
    }
  }

  private ensureGraph(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    const mixer = this.ctx.createGain();
    mixer.gain.value = 1;

    this.sources = [
      this.ctx.createMediaElementSource(this.decks[0]),
      this.ctx.createMediaElementSource(this.decks[1]),
    ];
    this.deckGains = [this.ctx.createGain(), this.ctx.createGain()];
    this.deckGains[this.activeDeck]!.gain.value = 1;
    this.deckGains[this.standbyDeck]!.gain.value = 0;

    this.sources[0]!.connect(this.deckGains[0]!);
    this.sources[1]!.connect(this.deckGains[1]!);
    this.deckGains[0]!.connect(mixer);
    this.deckGains[1]!.connect(mixer);

    this.preamp = this.ctx.createGain();
    this.trackGain = this.ctx.createGain();
    this.trackGain.gain.value = this.trackGainPercent / 100;

    this.filters = EQ_FREQUENCIES.map((freq, idx) => {
      const filter = this.ctx!.createBiquadFilter();
      if (idx === 0) filter.type = 'lowshelf';
      else if (idx === EQ_FREQUENCIES.length - 1) filter.type = 'highshelf';
      else filter.type = 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = 1.41;
      filter.gain.value = 0;
      return filter;
    });

    // Loudness leveling compressor + makeup gain for matching radio streams and FLAC
    this.normalizer = this.ctx.createDynamicsCompressor();
    this.normalizer.threshold.value = -22;
    this.normalizer.knee.value = 18;
    this.normalizer.ratio.value = 1;
    this.normalizer.attack.value = 0.01;
    this.normalizer.release.value = 0.25;

    this.normalizerMakeup = this.ctx.createGain();
    this.normalizerMakeup.gain.value = 1;

    // Final peak limiter
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -1.5;
    this.compressor.knee.value = 6;
    this.compressor.ratio.value = 12;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.12;

    this.sleepFadeGain = this.ctx.createGain();
    this.sleepFadeGain.gain.value = 1;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;

    let node: AudioNode = mixer;
    node.connect(this.preamp);
    node = this.preamp;
    node.connect(this.trackGain);
    node = this.trackGain;
    for (const f of this.filters) {
      node.connect(f);
      node = f;
    }
    node.connect(this.normalizer);
    this.normalizer.connect(this.normalizerMakeup);
    this.normalizerMakeup.connect(this.compressor);
    this.compressor.connect(this.sleepFadeGain);
    this.sleepFadeGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    this.applyEq(this.eqSettings);
  }

  applyEq(settings: EqSettings): void {
    this.eqSettings = settings;
    if (!this.ctx || !this.preamp || this.filters.length === 0) return;

    const now = this.ctx.currentTime;
    const preampLinear = settings.enabled ? Math.pow(10, settings.preamp / 20) : 1;
    this.preamp.gain.setTargetAtTime(preampLinear, now, 0.02);

    this.filters.forEach((filter, idx) => {
      const gainDb = settings.enabled ? (settings.gains[idx] ?? 0) : 0;
      filter.gain.setTargetAtTime(gainDb, now, 0.02);
    });

    if (this.normalizer && this.normalizerMakeup) {
      const on = Boolean(settings.normalize);
      this.normalizer.threshold.setTargetAtTime(on ? -22 : 0, now, 0.03);
      this.normalizer.ratio.setTargetAtTime(on ? 6 : 1, now, 0.03);
      this.normalizerMakeup.gain.setTargetAtTime(on ? 1.55 : 1, now, 0.03);
    }

    if (this.compressor) {
      this.compressor.ratio.setTargetAtTime(settings.limiter ? 12 : 1, now, 0.03);
    }
  }

  setTrackGain(percent: number): void {
    const safe = Number.isFinite(percent) ? Math.max(10, Math.min(250, percent)) : 100;
    this.trackGainPercent = safe;
    if (this.ctx && this.trackGain) {
      this.trackGain.gain.setTargetAtTime(safe / 100, this.ctx.currentTime, 0.025);
    }
  }

  private setDeckSource(idx: 0 | 1, src: { blob?: Blob; url?: string }, preload: 'metadata' | 'auto'): void {
    const el = this.decks[idx];
    this.revokeDeckUrl(idx);
    el.preload = preload;
    if (src.blob) {
      const objUrl = URL.createObjectURL(src.blob);
      this.deckObjectUrls[idx] = objUrl;
      el.src = objUrl;
    } else if (src.url) {
      el.src = src.url;
    }
    el.load();
  }

  async loadBlob(blob: Blob, autoPlay: boolean): Promise<void> {
    this.ensureGraph();
    this.cancelFade();
    this.decks[this.standbyDeck].pause();
    this.preloadedKey = null;
    this.setDeckSource(this.activeDeck, { blob }, 'metadata');
    if (autoPlay) {
      await this.play();
    }
  }

  async loadUrl(url: string, autoPlay: boolean): Promise<void> {
    this.ensureGraph();
    this.cancelFade();
    this.decks[this.standbyDeck].pause();
    this.preloadedKey = null;
    this.setDeckSource(this.activeDeck, { url }, 'metadata');
    if (autoPlay) {
      await this.play();
    }
  }

  preloadNextBlob(key: string, blob: Blob): void {
    if (this.preloadedKey === key) return;
    this.ensureGraph();
    if (this.fadeTimer !== null) return;
    const standby = this.standbyDeck;
    this.decks[standby].pause();
    this.setDeckSource(standby, { blob }, 'auto');
    if (this.ctx && this.deckGains[standby]) {
      this.deckGains[standby]!.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    this.preloadedKey = key;
  }

  preloadNextUrl(key: string, url: string): void {
    if (this.preloadedKey === key) return;
    this.ensureGraph();
    if (this.fadeTimer !== null) return;
    const standby = this.standbyDeck;
    this.decks[standby].pause();
    this.setDeckSource(standby, { url }, 'auto');
    if (this.ctx && this.deckGains[standby]) {
      this.deckGains[standby]!.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    this.preloadedKey = key;
  }

  async promotePreloaded(key: string, autoPlay: boolean): Promise<boolean> {
    if (this.preloadedKey !== key) return false;
    this.ensureGraph();
    this.cancelFade();
    const prevIdx = this.activeDeck;
    const nextIdx = this.standbyDeck;
    this.activeDeck = nextIdx;
    this.preloadedKey = null;

    this.decks[prevIdx].pause();
    this.revokeDeckUrl(prevIdx);

    if (this.ctx && this.deckGains[nextIdx] && this.deckGains[prevIdx]) {
      const now = this.ctx.currentTime;
      this.deckGains[nextIdx]!.gain.setValueAtTime(1, now);
      this.deckGains[prevIdx]!.gain.setValueAtTime(0, now);
    }

    const nextEl = this.decks[nextIdx];
    nextEl.currentTime = 0;
    if (Number.isFinite(nextEl.duration) && nextEl.duration > 0) {
      this.events.onLoadedMetadata?.(nextEl.duration);
    }
    if (autoPlay) {
      await this.play();
    }
    return true;
  }

  async crossfadeTo(
    src: { key?: string; blob?: Blob; url?: string },
    durationSec: number,
    startAtSec = 0,
  ): Promise<void> {
    const fadeSec = Math.max(0.2, Math.min(10, durationSec));
    this.ensureGraph();
    this.cancelFade();

    const prevIdx = this.activeDeck;
    const nextIdx = this.standbyDeck;
    const prevEl = this.decks[prevIdx];
    const nextEl = this.decks[nextIdx];

    if (!src.key || this.preloadedKey !== src.key) {
      this.setDeckSource(nextIdx, src, 'auto');
    }
    this.preloadedKey = null;

    if (startAtSec > 0) {
      nextEl.currentTime = startAtSec;
    }

    if (this.ctx && this.deckGains[nextIdx] && this.deckGains[prevIdx]) {
      const now = this.ctx.currentTime;
      this.deckGains[prevIdx]!.gain.setValueAtTime(1, now);
      this.deckGains[nextIdx]!.gain.setValueAtTime(0, now);
    }

    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume();
    }
    await nextEl.play();

    // Switch active deck immediately so UI/seek/controls track the incoming song
    this.activeDeck = nextIdx;
    this.events.onPlay?.();
    if (Number.isFinite(nextEl.duration) && nextEl.duration > 0) {
      this.events.onLoadedMetadata?.(nextEl.duration);
    }

    if (this.ctx && this.deckGains[nextIdx] && this.deckGains[prevIdx]) {
      const now = this.ctx.currentTime;
      const steps = 32;
      const fadeOutCurve = new Float32Array(steps);
      const fadeInCurve = new Float32Array(steps);
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        fadeOutCurve[i] = Math.cos(t * Math.PI * 0.5);
        fadeInCurve[i] = Math.sin(t * Math.PI * 0.5);
      }
      this.deckGains[prevIdx]!.gain.cancelScheduledValues(now);
      this.deckGains[nextIdx]!.gain.cancelScheduledValues(now);
      this.deckGains[prevIdx]!.gain.setValueCurveAtTime(fadeOutCurve, now, fadeSec);
      this.deckGains[nextIdx]!.gain.setValueCurveAtTime(fadeInCurve, now, fadeSec);
    }

    this.fadeTimer = window.setTimeout(() => {
      prevEl.pause();
      this.revokeDeckUrl(prevIdx);
      if (this.ctx && this.deckGains[prevIdx] && this.deckGains[nextIdx]) {
        const now = this.ctx.currentTime;
        this.deckGains[prevIdx]!.gain.setValueAtTime(0, now);
        this.deckGains[nextIdx]!.gain.setValueAtTime(1, now);
      }
      this.fadeTimer = null;
    }, Math.ceil(fadeSec * 1000) + 60);
  }

  async play(): Promise<void> {
    this.ensureGraph();
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume();
    }
    await this.element.play();
  }

  pause(): void {
    this.decks[0].pause();
    this.decks[1].pause();
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
      if (this.ctx && this.deckGains[this.activeDeck] && this.deckGains[this.standbyDeck]) {
        const now = this.ctx.currentTime;
        this.deckGains[this.activeDeck]!.gain.setValueAtTime(1, now);
        this.deckGains[this.standbyDeck]!.gain.setValueAtTime(0, now);
      }
    }
  }

  seek(timeSec: number): void {
    if (!Number.isFinite(timeSec)) return;
    const el = this.element;
    const max = Number.isFinite(el.duration) ? el.duration : timeSec;
    el.currentTime = Math.max(0, Math.min(max, timeSec));
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.decks[0].volume = clamped;
    this.decks[1].volume = clamped;
  }

  setMuted(muted: boolean): void {
    this.decks[0].muted = muted;
    this.decks[1].muted = muted;
  }

  setSleepFade(multiplier: number): void {
    const safe = Math.max(0, Math.min(1, multiplier));
    if (this.ctx && this.sleepFadeGain) {
      this.sleepFadeGain.gain.setTargetAtTime(safe, this.ctx.currentTime, 0.04);
    }
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  dispose(): void {
    this.cancelFade();
    this.decks[0].pause();
    this.decks[1].pause();
    this.revokeDeckUrl(0);
    this.revokeDeckUrl(1);
    if (this.ctx) {
      void this.ctx.close();
    }
  }
}
