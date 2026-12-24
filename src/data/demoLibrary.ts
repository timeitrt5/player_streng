import coverNorthern from '../assets/images/cover_northern_lights_1798139135783.jpg';
import coverVelvet from '../assets/images/cover_velvet_echo_1798139134351.jpg';
import coverTram from '../assets/images/cover_midnight_tram_1798139136105.jpg';
import coverSolar from '../assets/images/cover_solar_drift_1798139136593.jpg';
import coverPine from '../assets/images/cover_winter_pine_1798139137694.jpg';
import coverHorizon from '../assets/images/cover_analog_horizon_1798139136785.jpg';
import type { Playlist, Track } from '../types/audio';

const NOW = 1766500000000;

export const DEMO_TRACKS: Track[] = [
  {
    id: 'demo-rain-window',
    title: 'Дождь на стекле',
    artist: 'Северный Свет',
    album: 'Окна в сумерках',
    year: 2025,
    duration: 36,
    format: 'WAV',
    sampleRate: 32000,
    bitDepth: 16,
    channels: 2,
    coverUrl: coverNorthern,
    accentColor: '#7A6340',
    mood: 'evening',
    source: 'demo',
    demoKey: 'rain-window',
    addedAt: NOW - 600000,
    lrcText: `[00:00.50]Капли рисуют на тёмном стекле
[00:04.20]Тонкие линии спящих огней
[00:08.00]Город стихает в вечернем тепле
[00:11.80]Становясь с каждой минутой нежней
[00:16.00]Где-то вдали зажигается свет
[00:19.80]Эхо шагов растворяется в дымке
[00:23.60]Время оставит прозрачный ответ
[00:27.40]В тёплой мелодии старой пластинки
[00:31.50]Просто послушай, как дышит окно`,
  },
  {
    id: 'demo-tape-echo',
    title: 'Бархатная лента',
    artist: 'Монохром',
    album: 'Аналоговый архив',
    year: 2024,
    duration: 36,
    format: 'WAV',
    sampleRate: 32000,
    bitDepth: 16,
    channels: 2,
    coverUrl: coverVelvet,
    accentColor: '#8B6F3E',
    mood: 'focus',
    source: 'demo',
    demoKey: 'tape-echo',
    addedAt: NOW - 500000,
    lrcText: `[00:00.60]Крутится медленно тёплый бобин
[00:04.50]Звук просыпается из тишины
[00:08.40]В комнате сумрак, и я здесь один
[00:12.20]Слушаю плавный прибой глубины
[00:16.20]Каждый аккорд — как забытый привет
[00:20.00]Из километровой магнитной реки
[00:24.00]Лишнего шума давно больше нет
[00:27.80]Только ритмичные сердца толчки
[00:31.80]Лента уносит тревоги в рассвет`,
  },
  {
    id: 'demo-midnight-tram',
    title: 'Последний трамвай',
    artist: 'Тихий Проспект',
    album: 'Маршрут № 7',
    year: 2025,
    duration: 36,
    format: 'WAV',
    sampleRate: 32000,
    bitDepth: 16,
    channels: 2,
    coverUrl: coverTram,
    accentColor: '#916B36',
    mood: 'evening',
    source: 'demo',
    demoKey: 'midnight-tram',
    addedAt: NOW - 400000,
    lrcText: `[00:00.50]Рельсы блестят под янтарным лучом
[00:04.40]Мокрый булыжник хранит полумрак
[00:08.20]Мы не спешим говорить ни о чём
[00:12.10]Всё происходит само, просто так
[00:16.00]В белом тумане плывут фонари
[00:19.90]Звон отдалённый зовёт за собой
[00:23.70]Город уснул до прозрачной зари
[00:27.60]Чтобы проснуться совсем молодой
[00:31.60]Рельсы ведут нас спокойно домой`,
  },
  {
    id: 'demo-solar-drift',
    title: 'Солнечный дрейф',
    artist: 'Кинетика',
    album: 'Геометрия дня',
    year: 2026,
    duration: 36,
    format: 'WAV',
    sampleRate: 32000,
    bitDepth: 16,
    channels: 2,
    coverUrl: coverSolar,
    accentColor: '#9E783A',
    mood: 'energy',
    source: 'demo',
    demoKey: 'solar-drift',
    addedAt: NOW - 300000,
    lrcText: `[00:00.40]Свет скользит по аркам из бетона
[00:04.00]Выше ритм и чище горизонт
[00:07.80]Миллион оттенков полутона
[00:11.60]Поднимают музыку в полёт
[00:15.50]Шаг за шагом — ловим ускоренье
[00:19.20]Тёплый ветер бьётся в проводах
[00:23.00]Это долгожданное движенье
[00:26.80]Отразилось золотом в глазах
[00:31.00]День звучит на полных скоростях`,
  },
  {
    id: 'demo-winter-pine',
    title: 'Зеркало озера',
    artist: 'Карельский Мотив',
    album: 'Северный рассвет',
    year: 2025,
    duration: 36,
    format: 'WAV',
    sampleRate: 32000,
    bitDepth: 16,
    channels: 2,
    coverUrl: coverPine,
    accentColor: '#4D5C66',
    mood: 'calm',
    source: 'demo',
    demoKey: 'winter-pine',
    addedAt: NOW - 200000,
    lrcText: `[00:00.80]Спит вода, как тёмное стекло
[00:04.90]Сосны отражаются внизу
[00:09.00]Утро тихо к берегу пришло
[00:13.20]Растворяя тонкую росу
[00:17.40]В лёгкой дымке тают берега
[00:21.50]Слышно, как качается волна
[00:25.60]Эта пауза так дорога
[00:29.80]В ней покой и чистая весна`,
  },
  {
    id: 'demo-analog-horizon',
    title: 'Янтарный круг',
    artist: 'Кинетика',
    album: 'Резонанс',
    year: 2026,
    duration: 36,
    format: 'WAV',
    sampleRate: 32000,
    bitDepth: 16,
    channels: 2,
    coverUrl: coverHorizon,
    accentColor: '#A67C2E',
    mood: 'focus',
    source: 'demo',
    demoKey: 'analog-horizon',
    addedAt: NOW - 100000,
    lrcText: `[00:00.50]Сквозь матовое ребристое стекло
[00:04.30]Ложится мягкий золотой сигнал
[00:08.10]Дыханье баса ровно и тепло
[00:12.00]Соединяет зал и тихий шквал
[00:15.80]Полосы частот встают в порядок
[00:19.60]В каждом такте собранный баланс
[00:23.40]Чистый звук прозрачен и так гладок
[00:27.20]В этот долгий вдохновенный транс
[00:31.20]Снова повторяется резонанс`,
  },
];

export const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-evening-wave',
    name: 'Вечерний эфир',
    description: 'Спокойная подборка для дождя, дороги домой и позднего чая.',
    trackIds: ['demo-rain-window', 'demo-midnight-tram', 'demo-winter-pine'],
    coverColor: '#7A6340',
    createdAt: NOW - 86400000,
  },
  {
    id: 'pl-deep-focus',
    name: 'Глубокий фокус',
    description: 'Ровный ритм, тёплый бас и чистая атмосфера для работы.',
    trackIds: ['demo-tape-echo', 'demo-analog-horizon', 'demo-solar-drift'],
    coverColor: '#8B6F3E',
    createdAt: NOW - 43200000,
  },
];

export const DEMO_TRACK_MAP = new Map(DEMO_TRACKS.map((t) => [t.id, t]));
