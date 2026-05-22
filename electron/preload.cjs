const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  log: (level, message, context) => ipcRenderer.invoke('log', level, message, context),
});
