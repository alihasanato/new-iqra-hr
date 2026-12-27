// Electron preload script
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
  getVersion: () => ipcRenderer.invoke('app-get-version'),
  setupGetConfig: () => ipcRenderer.invoke('setup-get-config'),
  setupSaveConfig: (values) => ipcRenderer.invoke('setup-save-config', values),
  onSetupStartupError: (callback) => {
    const listener = (_event, message) => callback(message);
    ipcRenderer.on('setup-startup-error', listener);
    return () => ipcRenderer.removeListener('setup-startup-error', listener);
  },
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  printToPDF: (options) => ipcRenderer.invoke('print-to-pdf', options),
  getUpdateStatus: () => ipcRenderer.invoke('app-update-get-status'),
  checkForUpdates: () => ipcRenderer.invoke('app-update-check'),
  downloadUpdate: () => ipcRenderer.invoke('app-update-download'),
  installUpdate: () => ipcRenderer.invoke('app-update-install'),
  onUpdateStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on('app-update-status', listener);
    return () => ipcRenderer.removeListener('app-update-status', listener);
  },
});
