const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sealDesktop', {
  showFile: (name) => ipcRenderer.invoke('show-file', name),
  openFile: (name) => ipcRenderer.invoke('open-file', name),
  openFolder: () => ipcRenderer.invoke('open-folder'),
  openLink: (url) => ipcRenderer.invoke('open-link', url),
  getView: () => ipcRenderer.invoke('get-view'),
  setMini: (on) => ipcRenderer.invoke('set-mini', on),
  setOnTop: (on) => ipcRenderer.invoke('set-on-top', on),
  getInfo: () => ipcRenderer.invoke('get-info'),
  updateYtDlp: () => ipcRenderer.invoke('update-yt-dlp'),
  setTitleBar: (symbolColor) => ipcRenderer.invoke('set-title-bar', symbolColor)
});
