/**
 * Renders rich, musical stereo 16-bit WAV audio blobs for the built-in demo tracks
 * using OfflineAudioContext so playback, the 10-band EQ, spectrum visualizer, and
 * IndexedDB offline caching all operate on real audio streams immediately.
 */

const SAMPLE_RATE = 32000;
const DURATION_SEC = 36;

interface SynthRecipe {
  bpm: number;
  chords: number[][]; // MIDI note numbers per bar
  bass: number[]; // MIDI root per bar
  arpPattern: number[];
  padCutoff: number;
  hasKick: boolean;
  hasHat: boolean;
  padWave: OscillatorType;
}

const RECIPES: Record<string, SynthRecipe> = {
  'rain-window': {
    bpm: 78,
    chords: [
      [53, 57, 60, 64], // Fmaj7
      [52, 55, 59, 62], // Em7
      [50, 53, 57, 60], // Dm7
      [48, 52, 55, 59], // Cmaj7
    ],
    bass: [41, 40, 38, 36],
    arpPattern: [0, 2, 1, 3, 2, 3, 1, 2],
    padCutoff: 1150,
    hasKick: true,
    hasHat: true,
    padWave: 'triangle',
  },
  'tape-echo': {
    bpm: 88,
    chords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [55, 59, 62, 67], // G6
      [52, 55, 59, 64], // Em7
    ],
    bass: [45, 41, 43, 40],
    arpPattern: [0, 1, 2, 3, 2, 1, 3, 0],
    padCutoff: 1350,
    hasKick: true,
    hasHat: true,
    padWave: 'sine',
  },
  'midnight-tram': {
    bpm: 82,
    chords: [
      [50, 53, 57, 62], // Dm
      [46, 50, 53, 58], // Bbmaj7
      [48, 52, 55, 60], // C
      [45, 48, 52, 57], // Am
    ],
    bass: [38, 34, 36, 33],
    arpPattern: [3, 2, 1, 0, 1, 2, 3, 2],
    padCutoff: 1050,
    hasKick: true,
    hasHat: false,
    padWave: 'triangle',
  },
  'solar-drift': {
    bpm: 112,
    chords: [
      [48, 55, 60, 64], // C
      [55, 59, 62, 67], // G
      [57, 60, 64, 69], // Am
      [53, 57, 60, 65], // F
    ],
    bass: [36, 43, 45, 41],
    arpPattern: [0, 2, 3, 1, 2, 3, 1, 2],
    padCutoff: 2100,
    hasKick: true,
    hasHat: true,
    padWave: 'sawtooth',
  },
  'winter-pine': {
    bpm: 66,
    chords: [
      [52, 55, 59, 64], // Em
      [48, 52, 55, 62], // Cadd9
      [55, 59, 62, 66], // Gmaj7
      [50, 54, 57, 62], // D
    ],
    bass: [40, 36, 43, 38],
    arpPattern: [0, 1, 2, 3, 1, 2, 0, 3],
    padCutoff: 880,
    hasKick: false,
    hasHat: false,
    padWave: 'sine',
  },
  'analog-horizon': {
    bpm: 100,
    chords: [
      [55, 58, 62, 65], // Gm7
      [51, 55, 58, 62], // Ebmaj7
      [53, 57, 60, 65], // F
      [50, 53, 57, 60], // Dm7
    ],
    bass: [43, 39, 41, 38],
    arpPattern: [0, 2, 1, 3, 0, 3, 2, 1],
    padCutoff: 1650,
    hasKick: true,
    hasHat: true,
    padWave: 'triangle',
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

const memoryBlobCache = new Map<string, Blob>();

export async function renderDemoTrackBlob(demoKey: string): Promise<Blob> {
  const existing = memoryBlobCache.get(demoKey);
  if (existing) return existing;

  const recipe = RECIPES[demoKey] ?? RECIPES['rain-window'];
  const ctx = new OfflineAudioContext(2, SAMPLE_RATE * DURATION_SEC, SAMPLE_RATE);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(0.72, 1.2);
  master.gain.setValueAtTime(0.72, DURATION_SEC - 2.4);
  master.gain.linearRampToValueAtTime(0.0001, DURATION_SEC);
  master.connect(ctx.destination);

  // Subtle stereo delay bus for spaciousness
  const delayL = ctx.createDelay(1.0);
  const delayR = ctx.createDelay(1.0);
  const beatSec = 60 / recipe.bpm;
  delayL.delayTime.value = beatSec * 0.75;
  delayR.delayTime.value = beatSec * 0.5;
  const delayFeedback = ctx.createGain();
  delayFeedback.gain.value = 0.28;
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 2400;
  const delayWet = ctx.createGain();
  delayWet.gain.value = 0.26;
  const merger = ctx.createChannelMerger(2);

  delayFilter.connect(delayL);
  delayFilter.connect(delayR);
  delayL.connect(delayFeedback);
  delayFeedback.connect(delayFilter);
  delayL.connect(merger, 0, 0);
  delayR.connect(merger, 0, 1);
  merger.connect(delayWet);
  delayWet.connect(master);

  // Shared noise buffer for soft hi-hats
  const noiseLen = Math.floor(SAMPLE_RATE * 0.08);
  const noiseBuf = ctx.createBuffer(1, noiseLen, SAMPLE_RATE);
  const noiseData = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) {
    noiseData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (SAMPLE_RATE * 0.018));
  }

  const barSec = beatSec * 4;
  const totalBars = Math.ceil(DURATION_SEC / barSec);

  for (let bar = 0; bar < totalBars; bar++) {
    const start = bar * barSec;
    if (start >= DURATION_SEC) break;
    const chord = recipe.chords[bar % recipe.chords.length];
    const bassMidi = recipe.bass[bar % recipe.bass.length];

    // 1. Warm filtered chord pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(recipe.padCutoff * 0.7, start);
    padFilter.frequency.linearRampToValueAtTime(recipe.padCutoff * 1.15, start + barSec * 0.5);
    padFilter.frequency.linearRampToValueAtTime(recipe.padCutoff * 0.75, start + barSec);

    const padGain = ctx.createGain();
    const padLevel = recipe.padWave === 'sawtooth' ? 0.055 : 0.095;
    padGain.gain.setValueAtTime(0.0001, start);
    padGain.gain.linearRampToValueAtTime(padLevel, start + 0.45);
    padGain.gain.setValueAtTime(padLevel * 0.85, Math.min(DURATION_SEC, start + barSec - 0.5));
    padGain.gain.linearRampToValueAtTime(0.0001, Math.min(DURATION_SEC, start + barSec));

    padFilter.connect(padGain);
    padGain.connect(master);
    padGain.connect(delayFilter);

    chord.forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      osc.type = recipe.padWave;
      osc.frequency.value = midiToFreq(midi);
      osc.detune.value = (idx % 2 === 0 ? -1 : 1) * 5;
      osc.connect(padFilter);
      osc.start(start);
      osc.stop(Math.min(DURATION_SEC, start + barSec + 0.05));
    });

    // 2. Deep sub-bass + harmonic warmth
    const bassOsc = ctx.createOscillator();
    bassOsc.type = 'sine';
    bassOsc.frequency.value = midiToFreq(bassMidi);
    const bassSub = ctx.createOscillator();
    bassSub.type = 'triangle';
    bassSub.frequency.value = midiToFreq(bassMidi);

    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.value = 320;

    const bassGain = ctx.createGain();
    bassGain.gain.setValueAtTime(0.0001, start);
    bassGain.gain.linearRampToValueAtTime(0.28, start + 0.08);
    bassGain.gain.exponentialRampToValueAtTime(0.14, Math.min(DURATION_SEC, start + barSec - 0.1));
    bassGain.gain.linearRampToValueAtTime(0.0001, Math.min(DURATION_SEC, start + barSec));

    bassOsc.connect(bassFilter);
    bassSub.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(master);
    bassOsc.start(start);
    bassSub.start(start);
    bassOsc.stop(Math.min(DURATION_SEC, start + barSec + 0.04));
    bassSub.stop(Math.min(DURATION_SEC, start + barSec + 0.04));

    // 3. Delicate melodic pluck arpeggio (8th notes)
    const eighth = beatSec / 2;
    for (let step = 0; step < 8; step++) {
      const t = start + step * eighth;
      if (t >= DURATION_SEC - 0.1) break;
      const noteIdx = recipe.arpPattern[step % recipe.arpPattern.length];
      const octaveBoost = step % 4 === 3 ? 12 : 12;
      const midi = chord[noteIdx % chord.length] + (bar % 2 === 1 && step === 6 ? 12 : octaveBoost);

      const pluck = ctx.createOscillator();
      pluck.type = 'triangle';
      pluck.frequency.value = midiToFreq(midi);

      const pluckGain = ctx.createGain();
      const vel = step % 2 === 0 ? 0.11 : 0.075;
      pluckGain.gain.setValueAtTime(0.0001, t);
      pluckGain.gain.linearRampToValueAtTime(vel, t + 0.015);
      pluckGain.gain.exponentialRampToValueAtTime(0.0008, Math.min(DURATION_SEC, t + eighth * 1.4));

      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.sin((step + bar) * 0.9) * 0.45;

      pluck.connect(pluckGain);
      pluckGain.connect(pan);
      pan.connect(master);
      pan.connect(delayFilter);

      pluck.start(t);
      pluck.stop(Math.min(DURATION_SEC, t + eighth * 1.5));
    }

    // 4. Soft rhythmic kick & hi-hat
    if (recipe.hasKick) {
      const kickBeats = recipe.bpm >= 100 ? [0, 1, 2, 3] : [0, 2.5];
      for (const b of kickBeats) {
        const t = start + b * beatSec;
        if (t >= DURATION_SEC - 0.1) break;
        const kick = ctx.createOscillator();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(118, t);
        kick.frequency.exponentialRampToValueAtTime(42, t + 0.11);

        const kGain = ctx.createGain();
        kGain.gain.setValueAtTime(0.32, t);
        kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

        kick.connect(kGain);
        kGain.connect(master);
        kick.start(t);
        kick.stop(t + 0.24);
      }
    }

    if (recipe.hasHat) {
      for (let step = 0; step < 8; step++) {
        const t = start + step * eighth;
        if (t >= DURATION_SEC - 0.08) break;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = step % 2 === 1 ? 6800 : 8400;
        const hGain = ctx.createGain();
        hGain.gain.value = step % 2 === 1 ? 0.065 : 0.032;
        src.connect(hp);
        hp.connect(hGain);
        hGain.connect(master);
        src.start(t);
      }
    }
  }

  const rendered = await ctx.startRendering();
  const blob = encodeWav(rendered);
  memoryBlobCache.set(demoKey, blob);
  return blob;
}
