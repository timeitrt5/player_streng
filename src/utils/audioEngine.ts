import { EQ_FREQUENCIES } from '../data/eqPresets';
import type { EqSettings } from '../types/audio';

export class VolnaAudioEngine {
  private audio: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private preamp: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private currentObjectUrl: string | null = null;
  private eqSettings: EqSettings;

  constructor(initialEq: EqSettings) {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.crossOrigin = 'anonymous';
    this.eqSettings = initialEq;
  }

  get element(): HTMLAudioElement {
    return this.audio;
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
    this.source = this.ctx.createMediaElementSource(this.audio);
    this.preamp = this.ctx.createGain();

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

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -1.5;
    this.compressor.knee.value = 6;
    this.compressor.ratio.value = 12;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.12;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;

    let node: AudioNode = this.source;
    node.connect(this.preamp);
    node = this.preamp;
    for (const f of this.filters) {
      node.connect(f);
      node = f;
    }
    node.connect(this.compressor);
    this.compressor.connect(this.analyser);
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

    if (this.compressor) {
      this.compressor.ratio.setTargetAtTime(settings.limiter ? 12 : 1, now, 0.03);
    }
  }

  async loadBlob(blob: Blob, autoPlay: boolean): Promise<void> {
    this.ensureGraph();
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
    }
    this.currentObjectUrl = URL.createObjectURL(blob);
    this.audio.src = this.currentObjectUrl;
    this.audio.load();
    if (autoPlay) {
      await this.play();
    }
  }

  async loadUrl(url: string, autoPlay: boolean): Promise<void> {
    this.ensureGraph();
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.audio.src = url;
    this.audio.load();
    if (autoPlay) {
      await this.play();
    }
  }

  async play(): Promise<void> {
    this.ensureGraph();
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume();
    }
    await this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  seek(timeSec: number): void {
    if (!Number.isFinite(timeSec)) return;
    const max = Number.isFinite(this.audio.duration) ? this.audio.duration : timeSec;
    this.audio.currentTime = Math.max(0, Math.min(max, timeSec));
  }

  setVolume(volume: number): void {
    this.audio.volume = Math.max(0, Math.min(1, volume));
  }

  setMuted(muted: boolean): void {
    this.audio.muted = muted;
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  dispose(): void {
    this.audio.pause();
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
    }
    if (this.ctx) {
      void this.ctx.close();
    }
  }
}
