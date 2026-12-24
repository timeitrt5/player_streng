import 'dotenv/config';
import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function formatStamp(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const whole = Math.floor(rem);
  const cs = Math.floor((rem - whole) * 100);
  return `[${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(cs).padStart(2, '0')}]`;
}

function normalizeLrc(raw: string): string {
  const cleaned = raw
    .replace(/^```(?:lrc|text)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const lines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && /^\[\d{1,2}:\d{2}(?:[.,]\d{1,3})?\]/.test(line));
  return lines.join('\n');
}

function distributePlainTextToLrc(plainText: string, durationSec: number): string {
  const lines = plainText
    .split('\n')
    .map((l) => l.replace(/^\[\d{1,2}:\d{2}(?:[.,]\d{1,3})?\]\s*/, '').trim())
    .filter(Boolean);
  if (lines.length === 0) return '';
  const usableDuration = Math.max(20, Math.min(3600, durationSec));
  const intro = Math.min(6, usableDuration * 0.06);
  const outro = Math.min(8, usableDuration * 0.08);
  const span = Math.max(10, usableDuration - intro - outro);
  const step = span / lines.length;
  return lines.map((line, i) => `${formatStamp(intro + i * step)}${line}`).join('\n');
}

const LANGUAGE_NAMES: Record<string, string> = {
  ru: 'Russian',
  en: 'English',
  tr: 'Turkish',
  de: 'German',
};

app.post('/api/lyrics/generate', async (req, res) => {
  try {
    const mode = req.body?.mode === 'sync' ? 'sync' : 'create';
    const title = cleanString(req.body?.title, 160);
    const artist = cleanString(req.body?.artist, 120);
    const album = cleanString(req.body?.album, 120);
    const mood = cleanString(req.body?.mood, 40) || 'focus';
    const plainLyrics = cleanString(req.body?.plainLyrics, 12000);
    const rawLang = cleanString(req.body?.language, 8);
    const langName = LANGUAGE_NAMES[rawLang] || 'Russian';
    const rawDuration = Number(req.body?.duration);
    const duration = Number.isFinite(rawDuration)
      ? Math.max(20, Math.min(900, Math.round(rawDuration)))
      : 180;

    if (!title && mode === 'create') {
      res.status(400).json({ error: 'Track title is required.' });
      return;
    }

    if (mode === 'sync' && !plainLyrics) {
      res.status(400).json({ error: 'Plain lyrics text is required for sync.' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'Lyrics generator is not configured on this server (missing GEMINI_API_KEY).',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const lineTarget = duration <= 45 ? '6 to 10' : duration <= 120 ? '14 to 22' : '22 to 36';
    const lastStampSec = Math.max(10, duration - Math.min(8, Math.round(duration * 0.08)));

    const prompt =
      mode === 'sync'
        ? [
            `Assign realistic musical LRC timestamps to the exact lyrics below for a song lasting ${duration} seconds.`,
            `Track: "${title || 'Song'}" by ${artist || 'Artist'}.`,
            `Rules:`,
            `- Keep every single lyric line word-for-word identical (do not rewrite or translate).`,
            `- Output ONLY valid LRC lines in the format [MM:SS.xx]Line text.`,
            `- Start around [00:04.00] to [00:10.00] (earlier if duration <= 45s) and pace verses/choruses naturally up to ${formatStamp(lastStampSec)}.`,
            `- No markdown fences, no commentary, no headers.`,
            ``,
            plainLyrics,
          ].join('\n')
        : [
            `Write original, poetic, singable song lyrics inspired by this track and output them directly as timed LRC lyrics.`,
            `Track title: "${title}"`,
            `Artist: "${artist || 'Unknown Artist'}"`,
            album ? `Album/Genre: "${album}"` : '',
            `Mood: "${mood}"`,
            `Track duration: ${duration} seconds.`,
            `Preferred language: Write in ${langName} if the title is ambiguous or Cyrillic/local; otherwise match the natural language of the song title.`,
            `Rules:`,
            `- Output ${lineTarget} lines with realistic musical pacing (intro, verse, chorus, bridge, outro).`,
            `- Use ONLY valid LRC format: [MM:SS.xx]Lyric line.`,
            `- End the final line before ${formatStamp(lastStampSec)}.`,
            `- Do NOT include section labels like [Verse] or [Chorus], markdown code fences, or any commentary.`,
          ]
            .filter(Boolean)
            .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a precision songwriter and LRC time-coding assistant. Return strictly clean LRC lines formatted as [MM:SS.xx]text with zero extra text.',
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const rawText = interaction.output_text?.trim() || '';
    let lrc = normalizeLrc(rawText);

    if (!lrc && mode === 'sync') {
      lrc = distributePlainTextToLrc(plainLyrics, duration);
    } else if (!lrc && rawText) {
      lrc = distributePlainTextToLrc(rawText, duration);
    }

    if (!lrc) {
      res.status(502).json({ error: 'Model returned empty lyrics.' });
      return;
    }

    res.json({ lrc, mode, generated: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lyrics generation failed.';
    if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)) {
      res.status(403).json({ error: 'API key rejected. Check Settings > Secrets.', code: 'API_KEY_ERROR' });
      return;
    }
    if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
      res.status(429).json({ error: 'Rate limit reached. Please try again shortly.', code: 'RATE_LIMIT' });
      return;
    }
    res.status(502).json({ error: 'Failed to generate lyrics. Please try again.' });
  }
});

function isPrivateIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateIp(normalized.slice(7));
  }
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map((n) => parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) return true;
    if (normalized.startsWith('ff')) return true;
    return false;
  }
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP/HTTPS URLs are allowed.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Local or private hosts are blocked.');
  }
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error('Private IP addresses are blocked.');
    }
    return parsed;
  }
  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0 || records.some((r) => isPrivateIp(r.address))) {
    throw new Error('Host resolves to a restricted address.');
  }
  return parsed;
}

async function safeProbeFetch(
  rawUrl: string,
  method: 'GET' | 'HEAD',
  headers: Record<string, string>,
  timeoutMs = 5500,
): Promise<{ res: Response; finalUrl: string; latencyMs: number }> {
  let current = rawUrl;
  const started = Date.now();
  for (let hop = 0; hop < 4; hop++) {
    const safeUrl = await assertSafeExternalUrl(current);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(safeUrl.toString(), {
        method,
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const loc = res.headers.get('location');
        void res.body?.cancel();
        if (!loc) return { res, finalUrl: safeUrl.toString(), latencyMs: Date.now() - started };
        current = new URL(loc, safeUrl).toString();
        continue;
      }
      return { res, finalUrl: safeUrl.toString(), latencyMs: Date.now() - started };
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }
  throw new Error('Too many redirects.');
}

function isAudioContentType(ct: string): boolean {
  const lower = ct.toLowerCase();
  return (
    lower.startsWith('audio/') ||
    lower.includes('application/ogg') ||
    lower.includes('mpegurl') ||
    lower.includes('x-scpls') ||
    lower.includes('video/mp4')
  );
}

app.post('/api/sources/check', async (req, res) => {
  const rawUrl = cleanString(req.body?.url, 600);
  const rawSample = cleanString(req.body?.sampleStreamUrl, 600);
  const rawOrigin = cleanString(req.headers.origin, 200) || 'https://volna.local';

  if (!rawUrl) {
    res.status(400).json({ error: 'URL is required.' });
    return;
  }

  let siteLatency: number | null = null;
  let httpStatus: number | null = null;
  let contentType = '';
  let corsOk: boolean | null = null;
  let reachable = false;
  let audioPlayable = false;
  let errorMsg: string | undefined;

  try {
    await assertSafeExternalUrl(rawUrl);
    const { res: siteRes, latencyMs } = await safeProbeFetch(rawUrl, 'GET', {
      Origin: rawOrigin,
      Range: 'bytes=0-64',
      Accept: '*/*',
    });
    siteLatency = latencyMs;
    httpStatus = siteRes.status;
    contentType = siteRes.headers.get('content-type') || '';
    const acao = siteRes.headers.get('access-control-allow-origin');
    corsOk = Boolean(acao && (acao === '*' || acao === rawOrigin));
    reachable = siteRes.status >= 200 && siteRes.status < 400;
    audioPlayable = reachable && isAudioContentType(contentType);
    void siteRes.body?.cancel();
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : 'Connection failed';
    res.json({
      latencyMs: siteLatency,
      reachable: false,
      httpStatus,
      audioPlayable: false,
      corsOk,
      contentType,
      checkedAt: Date.now(),
      error: errorMsg,
    });
    return;
  }

  // Optional secondary stream probe to confirm actual audio playback works
  if (rawSample && !audioPlayable) {
    try {
      const { res: audioRes } = await safeProbeFetch(rawSample, 'GET', {
        Origin: rawOrigin,
        Range: 'bytes=0-64',
        Accept: 'audio/*,*/*;q=0.8',
      });
      const audioCt = audioRes.headers.get('content-type') || '';
      const audioAcao = audioRes.headers.get('access-control-allow-origin');
      if (audioRes.status >= 200 && audioRes.status < 400 && isAudioContentType(audioCt)) {
        audioPlayable = true;
        contentType = audioCt;
      }
      if (audioAcao && (audioAcao === '*' || audioAcao === rawOrigin)) {
        corsOk = true;
      }
      void audioRes.body?.cancel();
    } catch {
      // keep site reachability result
    }
  }

  res.json({
    latencyMs: siteLatency,
    reachable,
    httpStatus,
    audioPlayable,
    corsOk,
    contentType,
    checkedAt: Date.now(),
    error: reachable ? undefined : `HTTP ${httpStatus ?? 0}`,
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Volna server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
