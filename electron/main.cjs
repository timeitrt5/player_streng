const { app, BrowserWindow, globalShortcut, ipcMain, Menu, nativeImage, shell, Tray } = require('electron');
const fs = require('fs');
const path = require('path');

const SUPPORTED_EXT = new Set(['.flac', '.mp3', '.wav', '.ogg', '.m4a', '.aac', '.opus', '.lrc']);
const AUDIO_EXT_ALLOW = new Set(['.flac', '.mp3', '.wav', '.ogg', '.m4a', '.aac', '.opus', '.bin']);
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,120}$/;

function getDownloadsDir() {
  let base;
  try {
    base = path.join(app.getPath('music'), 'Волна');
  } catch {
    base = path.join(app.getPath('userData'), 'downloads');
  }
  const resolved = path.resolve(base);
  fs.mkdirSync(resolved, { recursive: true });
  return resolved;
}

function getPrefsPath() {
  return path.join(app.getPath('userData'), 'desktop-prefs.json');
}

function readDesktopPrefs() {
  try {
    const raw = JSON.parse(fs.readFileSync(getPrefsPath(), 'utf8'));
    return {
      minimizeToTray: typeof raw?.minimizeToTray === 'boolean' ? raw.minimizeToTray : true,
    };
  } catch {
    return { minimizeToTray: true };
  }
}

function writeDesktopPrefs(prefs) {
  try {
    fs.writeFileSync(getPrefsPath(), JSON.stringify(prefs, null, 2), 'utf8');
  } catch {
    // Ignore write failure
  }
}

function resolveSafeFile(dir, fileName) {
  const safeBase = path.basename(String(fileName || ''));
  if (!safeBase || safeBase === '.' || safeBase === '..') return null;
  const target = path.resolve(dir, safeBase);
  if (!target.startsWith(dir + path.sep)) return null;
  return target;
}

function sanitizeFileBase(name) {
  return String(name || 'track')
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100) || 'track';
}

function readManifest(dir) {
  const mp = resolveSafeFile(dir, 'manifest.json');
  if (!mp || !fs.existsSync(mp)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(mp, 'utf8'));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function writeManifest(dir, manifest) {
  const mp = resolveSafeFile(dir, 'manifest.json');
  if (!mp) return;
  fs.writeFileSync(mp, JSON.stringify(manifest, null, 2), 'utf8');
}

function createTrayIcon() {
  const size = 32;
  const buf = Buffer.alloc(size * size * 4, 0);
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const setPx = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    // BGRA byte order used by Electron nativeImage on little-endian platforms
    buf[i] = b;
    buf[i + 1] = g;
    buf[i + 2] = r;
    buf[i + 3] = a;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= 14.5) {
        setPx(x, y, 245, 166, 35, 255);
      }
    }
  }
  const bars = [
    [9, 13, 19],
    [13, 9, 23],
    [17, 11, 21],
    [21, 14, 18],
  ];
  for (const [bx, y0, y1] of bars) {
    for (let y = y0; y <= y1; y++) {
      for (let dx = 0; dx < 2; dx++) {
        setPx(bx + dx, y, 16, 17, 20, 255);
      }
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}

let mainWindow = null;
let tray = null;
let isQuitting = false;
let desktopPrefs = { minimizeToTray: true };
let pendingFiles = [];

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function sendMediaAction(action) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('volna:media-action', action);
}

function updateTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    { label: 'Воспроизвести/Пауза', click: () => sendMediaAction('playpause') },
    { label: 'След.', click: () => sendMediaAction('next') },
    { label: 'Пред.', click: () => sendMediaAction('prev') },
    { type: 'separator' },
    {
      label: 'Сворачивать в трей при закрытии',
      type: 'checkbox',
      checked: desktopPrefs.minimizeToTray,
      click: (item) => {
        desktopPrefs.minimizeToTray = Boolean(item.checked);
        writeDesktopPrefs(desktopPrefs);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('volna:minimize-to-tray-changed', desktopPrefs.minimizeToTray);
        }
      },
    },
    { label: 'Показать', click: () => showMainWindow() },
    { type: 'separator' },
    {
      label: 'Выход',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function createTray() {
  if (tray) return;
  tray = new Tray(createTrayIcon());
  tray.setToolTip('Волна');
  updateTrayMenu();
  tray.on('click', () => showMainWindow());
  tray.on('double-click', () => showMainWindow());
}

function registerMediaShortcuts() {
  const shortcuts = [
    ['MediaPlayPause', 'playpause'],
    ['MediaNextTrack', 'next'],
    ['MediaPreviousTrack', 'prev'],
  ];
  for (const [accelerator, action] of shortcuts) {
    try {
      globalShortcut.register(accelerator, () => sendMediaAction(action));
    } catch {
      // Ignore if OS or another app owns the accelerator
    }
  }
}

function collectAudioPaths(rawPaths, maxFiles = 2000, maxDepth = 8) {
  const results = [];
  const seen = new Set();

  const walk = (inputPath, depth) => {
    if (results.length >= maxFiles || depth > maxDepth) return;
    if (typeof inputPath !== 'string' || !inputPath) return;
    const resolved = path.resolve(inputPath);
    if (seen.has(resolved)) return;
    seen.add(resolved);

    let stat;
    try {
      stat = fs.lstatSync(resolved);
    } catch {
      return;
    }
    if (stat.isSymbolicLink()) return;

    if (stat.isDirectory()) {
      let entries;
      try {
        entries = fs.readdirSync(resolved);
      } catch {
        return;
      }
      entries.sort();
      for (const entry of entries) {
        if (results.length >= maxFiles) break;
        walk(path.join(resolved, entry), depth + 1);
      }
    } else if (stat.isFile()) {
      const ext = path.extname(resolved).toLowerCase();
      if (SUPPORTED_EXT.has(ext)) {
        results.push(resolved);
      }
    }
  };

  for (const p of Array.isArray(rawPaths) ? rawPaths.slice(0, 500) : []) {
    walk(p, 0);
  }
  return results;
}

function extractAudioArgs(argv) {
  return collectAudioPaths(argv.filter((arg) => arg && !arg.startsWith('-')));
}

function sendFilesToRenderer(filePaths) {
  if (!mainWindow || mainWindow.isDestroyed() || filePaths.length === 0) return;
  const CHUNK_SIZE = 8;
  for (let i = 0; i < filePaths.length; i += CHUNK_SIZE) {
    const slice = filePaths.slice(i, i + CHUNK_SIZE);
    const payload = [];
    for (const filePath of slice) {
      try {
        const buf = fs.readFileSync(filePath);
        payload.push({
          name: path.basename(filePath),
          buffer: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
        });
      } catch {
        // Skip unreadable file
      }
    }
    if (payload.length > 0) {
      mainWindow.webContents.send('volna:open-files', payload);
    }
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 820,
    minWidth: 960,
    minHeight: 620,
    frame: false,
    backgroundColor: '#0C0D0F',
    title: 'Волна',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.webContents.on('did-finish-load', () => {
    if (pendingFiles.length > 0) {
      sendFilesToRenderer(pendingFiles);
      pendingFiles = [];
    }
  });

  // Prevent browser navigation when files or links are dropped onto the window
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isDevReload = devUrl && url.startsWith(devUrl);
    if (!isDevReload) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && desktopPrefs.minimizeToTray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  pendingFiles = extractAudioArgs(process.argv.slice(1));

  app.on('second-instance', (_event, argv) => {
    showMainWindow();
    const files = extractAudioArgs(argv.slice(1));
    if (files.length > 0) sendFilesToRenderer(files);
  });

  app.whenReady().then(() => {
    desktopPrefs = readDesktopPrefs();

    ipcMain.on('volna:minimize', () => mainWindow?.minimize());
    ipcMain.on('volna:maximize', () => {
      if (!mainWindow) return;
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    });
    ipcMain.on('volna:close', () => {
      if (!mainWindow) return;
      if (desktopPrefs.minimizeToTray) {
        mainWindow.hide();
      } else {
        isQuitting = true;
        mainWindow.close();
      }
    });

    ipcMain.handle('volna:get-version', () => app.getVersion());
    ipcMain.handle('volna:fetch-releases', async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(
          'https://api.github.com/repos/timeitrt5/player_streng/releases?per_page=10',
          {
            headers: {
              Accept: 'application/vnd.github+json',
              'User-Agent': 'Soundwave-Player',
            },
            signal: controller.signal,
          },
        );
        if (!res.ok) {
          return { ok: false, status: res.status, error: `HTTP ${res.status}` };
        }
        const releases = await res.json();
        return { ok: true, releases: Array.isArray(releases) ? releases : [] };
      } catch (err) {
        const msg = err && err.name === 'AbortError'
          ? 'тайм-аут'
          : err && typeof err.message === 'string'
            ? err.message
            : 'ошибка сети';
        return { ok: false, status: 0, error: msg };
      } finally {
        clearTimeout(timer);
      }
    });
    ipcMain.on('volna:open-external', (_event, url) => {
      if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
        shell.openExternal(url);
      }
    });

    ipcMain.handle('volna:get-minimize-to-tray', () => desktopPrefs.minimizeToTray);
    ipcMain.handle('volna:set-minimize-to-tray', (_event, value) => {
      desktopPrefs.minimizeToTray = Boolean(value);
      writeDesktopPrefs(desktopPrefs);
      updateTrayMenu();
      return desktopPrefs.minimizeToTray;
    });

    ipcMain.handle('volna:import-paths', (_event, rawPaths) => {
      const files = collectAudioPaths(rawPaths);
      if (files.length > 0) {
        sendFilesToRenderer(files);
      }
      return { count: files.length };
    });

    ipcMain.handle('volna:downloads-dir', () => getDownloadsDir());
    ipcMain.handle('volna:open-downloads-folder', async () => {
      const dir = getDownloadsDir();
      const err = await shell.openPath(dir);
      return { opened: !err, dir, error: err || undefined };
    });

    ipcMain.handle('volna:list-downloads', () => {
      const dir = getDownloadsDir();
      const manifest = readManifest(dir);
      const cachedIds = [];
      let totalBytes = 0;
      let dirty = false;
      for (const [id, entry] of Object.entries(manifest)) {
        if (!SAFE_ID_RE.test(id) || !entry || typeof entry.fileName !== 'string') continue;
        const fp = resolveSafeFile(dir, entry.fileName);
        if (fp && fs.existsSync(fp)) {
          const stat = fs.statSync(fp);
          totalBytes += stat.size;
          cachedIds.push(id);
        } else {
          delete manifest[id];
          dirty = true;
        }
      }
      if (dirty) writeManifest(dir, manifest);
      return { dir, count: cachedIds.length, totalBytes, cachedIds };
    });

    ipcMain.handle('volna:save-download', (_event, payload) => {
      const id = String(payload?.id || '');
      if (!SAFE_ID_RE.test(id)) throw new Error('Invalid track id');
      const rawExt = String(payload?.ext || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '');
      const ext = AUDIO_EXT_ALLOW.has('.' + rawExt) ? '.' + rawExt : '.bin';
      const dir = getDownloadsDir();
      const manifest = readManifest(dir);
      if (manifest[id]?.fileName) {
        const prev = resolveSafeFile(dir, manifest[id].fileName);
        if (prev && fs.existsSync(prev)) {
          try { fs.unlinkSync(prev); } catch {}
        }
      }
      const fileName = `${sanitizeFileBase(payload?.filename)}-${id.slice(-8)}${ext}`;
      const target = resolveSafeFile(dir, fileName);
      if (!target) throw new Error('Invalid file path');
      const buf = Buffer.from(payload.buffer);
      fs.writeFileSync(target, buf);
      manifest[id] = { fileName, size: buf.length, mime: String(payload?.mime || ''), savedAt: Date.now() };
      writeManifest(dir, manifest);
      return { fileName, size: buf.length, dir };
    });

    ipcMain.handle('volna:read-download', (_event, idRaw) => {
      const id = String(idRaw || '');
      if (!SAFE_ID_RE.test(id)) return null;
      const dir = getDownloadsDir();
      const manifest = readManifest(dir);
      const entry = manifest[id];
      if (!entry?.fileName) return null;
      const target = resolveSafeFile(dir, entry.fileName);
      if (!target || !fs.existsSync(target)) return null;
      const buf = fs.readFileSync(target);
      return {
        mime: entry.mime || 'audio/mpeg',
        buffer: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
      };
    });

    ipcMain.handle('volna:delete-download', (_event, idRaw) => {
      const id = String(idRaw || '');
      if (!SAFE_ID_RE.test(id)) return false;
      const dir = getDownloadsDir();
      const manifest = readManifest(dir);
      const entry = manifest[id];
      if (entry?.fileName) {
        const target = resolveSafeFile(dir, entry.fileName);
        if (target && fs.existsSync(target)) {
          try { fs.unlinkSync(target); } catch {}
        }
      }
      delete manifest[id];
      writeManifest(dir, manifest);
      return true;
    });

    ipcMain.handle('volna:clear-downloads', (_event, keepIdsRaw) => {
      const keep = new Set(Array.isArray(keepIdsRaw) ? keepIdsRaw.map(String) : []);
      const dir = getDownloadsDir();
      const manifest = readManifest(dir);
      for (const [id, entry] of Object.entries(manifest)) {
        if (keep.has(id)) continue;
        if (entry?.fileName) {
          const target = resolveSafeFile(dir, entry.fileName);
          if (target && fs.existsSync(target)) {
            try { fs.unlinkSync(target); } catch {}
          }
        }
        delete manifest[id];
      }
      writeManifest(dir, manifest);
      return true;
    });

    createWindow();
    createTray();
    registerMediaShortcuts();
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (tray) {
      tray.destroy();
      tray = null;
    }
  });

  app.on('activate', () => {
    showMainWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && !desktopPrefs.minimizeToTray) app.quit();
  });
}
