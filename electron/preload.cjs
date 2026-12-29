const { contextBridge, ipcRenderer } = require('electron');

const urlParams = new URLSearchParams(window.location.search);
const isDesktopOverlay = urlParams.get('role') === 'overlay';

contextBridge.exposeInMainWorld('woollyElectron', {
  platform: process.platform,
  isDesktopOverlay,
  setIgnoreMouseEvents: (ignore) => {
    ipcRenderer.send('woolly:set-ignore-mouse', Boolean(ignore));
  },
  saveState: (json) => {
    ipcRenderer.send('woolly:save-state', json);
  },
  loadStateSync: () => {
    return ipcRenderer.sendSync('woolly:load-state-sync');
  },
  syncDesktopEnvironment: (payload) => {
    ipcRenderer.send('woolly:sync-env', payload);
  },
  openFloatingWindow: (kind, tab) => {
    ipcRenderer.send('woolly:open-window', { kind, tab });
  },
  quitApp: () => {
    ipcRenderer.send('woolly:quit');
  },
  onNativeCommand: (callback) => {
    const handler = (_event, cmd) => callback(cmd);
    ipcRenderer.on('woolly:command', handler);
    return () => ipcRenderer.removeListener('woolly:command', handler);
  },
});
