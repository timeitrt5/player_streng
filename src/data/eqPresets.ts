import type { EqPreset, EqSettings } from '../types/audio';

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_LABELS = ['32', '64', '125', '250', '500', '1 к', '2 к', '4 к', '8 к', '16 к'] as const;

export const BUILTIN_EQ_PRESETS: EqPreset[] = [
  {
    id: 'flat',
    name: 'Ровный',
    gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    preamp: 0,
  },
  {
    id: 'bass-boost',
    name: 'Бас',
    gains: [5.5, 5, 3.5, 1.5, 0, 0, 0.5, 1, 1.5, 1],
    preamp: -1.5,
  },
  {
    id: 'rock',
    name: 'Рок',
    gains: [4.5, 3.5, 2, -1, -2.5, -1, 1.5, 3.5, 4.5, 4],
    preamp: -1,
  },
  {
    id: 'electronic',
    name: 'Электроника',
    gains: [5, 4, 1.5, -1.5, -2, 0.5, 2, 3.5, 4.5, 5],
    preamp: -1.5,
  },
  {
    id: 'pop',
    name: 'Поп',
    gains: [-1, 1.5, 3.5, 4, 2.5, 0, -1, -1, 1, 2],
    preamp: -0.5,
  },
  {
    id: 'jazz',
    name: 'Джаз',
    gains: [2.5, 2, 0.5, 1.5, -1.5, -1.5, 0, 1.5, 2.5, 3],
    preamp: 0,
  },
  {
    id: 'classical',
    name: 'Классика',
    gains: [0, 0, 0, 0, 0, -0.5, -1.5, -1.5, -1, 2.5],
    preamp: 0,
  },
  {
    id: 'hiphop',
    name: 'Хип-хоп',
    gains: [5, 4.5, 1.5, 2, -1.5, -1, 1, -0.5, 1.5, 2.5],
    preamp: -1.5,
  },
  {
    id: 'vocal',
    name: 'Вокал',
    gains: [-2.5, -2, -1, 1, 3.5, 4.5, 3.5, 1.5, 0, -1.5],
    preamp: -0.5,
  },
  {
    id: 'night',
    name: 'Ночной режим',
    gains: [-3.5, -2, 1, 2.5, 2.5, 2, 1, -0.5, -2, -3],
    preamp: -1,
  },
];

export const DEFAULT_EQ_SETTINGS: EqSettings = {
  enabled: true,
  preamp: 0,
  gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  limiter: true,
  normalize: false,
  crossfadeSec: 0,
  activePresetId: 'flat',
};
