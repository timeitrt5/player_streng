const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('volnaDesktop', {
  isElectron: true,
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('volna:get-version'),
  fetchReleases: () => ipcRenderer.invoke('volna:fetch-releases'),
  openExternal: (url) => ipcRenderer.send('volna:open-external', String(url)),
  minimize: () => ipcRenderer.send('volna:minimize'),
  maximize: () => ipcRenderer.send('volna:maximize'),
  close: () => ipcRenderer.send('volna:close'),
  onOpenFiles: (callback) => {
    const listener = (_event, files) => callback(files);
    ipcRenderer.on('volna:open-files', listener);
    return () => ipcRenderer.removeListener('volna:open-files', listener);
  },
  onMediaAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('volna:media-action', listener);
    return () => ipcRenderer.removeListener('volna:media-action', listener);
  },
  getMinimizeToTray: () => ipcRenderer.invoke('volna:get-minimize-to-tray'),
  setMinimizeToTray: (value) => ipcRenderer.invoke('volna:set-minimize-to-tray', Boolean(value)),
  onMinimizeToTrayChanged: (callback) => {
    const listener = (_event, value) => callback(Boolean(value));
    ipcRenderer.on('volna:minimize-to-tray-changed', listener);
    return () => ipcRenderer.removeListener('volna:minimize-to-tray-changed', listener);
  },
  getPathForFile: (file) => {
    try {
      if (webUtils && typeof webUtils.getPathForFile === 'function') {
        return webUtils.getPathForFile(file) || '';
      }
    } catch {
      // ignore
    }
    return typeof file?.path === 'string' ? file.path : '';
  },
  importPaths: (paths) => ipcRenderer.invoke('volna:import-paths', paths),
  getDownloadsDir: () => ipcRenderer.invoke('volna:downloads-dir'),
  openDownloadsFolder: () => ipcRenderer.invoke('volna:open-downloads-folder'),
  listDownloads: () => ipcRenderer.invoke('volna:list-downloads'),
  saveDownload: (payload) => ipcRenderer.invoke('volna:save-download', payload),
  readDownload: (id) => ipcRenderer.invoke('volna:read-download', id),
  deleteDownload: (id) => ipcRenderer.invoke('volna:delete-download', id),
  clearDownloads: (keepIds) => ipcRenderer.invoke('volna:clear-downloads', keepIds),
});
