const { app, BrowserWindow, ipcMain, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const SUPPORTED_EXT = new Set(['.flac', '.mp3', '.wav', '.ogg', '.m4a', '.aac', '.opus', '.lrc']);

let mainWindow = null;
let pendingFiles = [];

function extractAudioArgs(argv) {
  return argv.filter((arg) => {
    if (!arg || arg.startsWith('-')) return false;
    const ext = path.extname(arg).toLowerCase();
    return SUPPORTED_EXT.has(ext) && fs.existsSync(arg);
  });
}

function sendFilesToRenderer(filePaths) {
  if (!mainWindow || mainWindow.isDestroyed() || filePaths.length === 0) return;
  const payload = [];
  for (const filePath of filePaths) {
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

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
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
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    const files = extractAudioArgs(argv.slice(1));
    if (files.length > 0) sendFilesToRenderer(files);
  });

  app.whenReady().then(() => {
    ipcMain.on('volna:minimize', () => mainWindow?.minimize());
    ipcMain.on('volna:maximize', () => {
      if (!mainWindow) return;
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    });
    ipcMain.on('volna:close', () => mainWindow?.close());

    createWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
