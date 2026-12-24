const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('volnaDesktop', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.send('volna:minimize'),
  maximize: () => ipcRenderer.send('volna:maximize'),
  close: () => ipcRenderer.send('volna:close'),
  onOpenFiles: (callback) => {
    const listener = (_event, files) => callback(files);
    ipcRenderer.on('volna:open-files', listener);
    return () => ipcRenderer.removeListener('volna:open-files', listener);
  },
});
