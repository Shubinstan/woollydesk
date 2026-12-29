const { app, BrowserWindow, ipcMain, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const isDev = process.argv.includes('--dev');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'woolly',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let mainWin = null;

function getDataDir() {
  const dir = path.join(app.getPath('userData'), 'SheepFarm');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getSaveFilePath() {
  return path.join(getDataDir(), 'farm_state.json');
}

function getAppUrl() {
  if (isDev) return 'http://localhost:5173/';
  return 'woolly://app/index.html';
}

// Standalone MacBook M1 Simulator Window on Windows (never alters user's Windows wallpaper or desktop!)
function createSimulatorWindow() {
  mainWin = new BrowserWindow({
    width: 1360,
    height: 850,
    minWidth: 960,
    minHeight: 620,
    title: 'WoollyDesk — MacBook M1 Preview',
    autoHideMenuBar: true,
    backgroundColor: '#D3D4A9',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWin.setMenuBarVisibility(false);
  mainWin.loadURL(getAppUrl());
}

ipcMain.on('woolly:set-ignore-mouse', () => {});
ipcMain.on('woolly:sync-env', () => {});
ipcMain.on('woolly:open-window', () => {});
ipcMain.on('woolly:quit', () => app.quit());

ipcMain.on('woolly:load-state-sync', (event) => {
  try {
    const file = getSaveFilePath();
    if (fs.existsSync(file)) {
      event.returnValue = fs.readFileSync(file, 'utf8');
      return;
    }
  } catch {}
  event.returnValue = null;
});

ipcMain.on('woolly:save-state', (_event, json) => {
  try {
    fs.writeFileSync(getSaveFilePath(), json, 'utf8');
  } catch {}
});

app.whenReady().then(() => {
  if (!isDev) {
    const distRoot = path.join(__dirname, '..', 'dist');
    protocol.handle('woolly', (request) => {
      const u = new URL(request.url);
      let rel = decodeURIComponent(u.pathname || '/index.html');
      if (rel === '/' || rel === '') rel = '/index.html';
      const safePath = path.normalize(path.join(distRoot, rel));
      if (!safePath.startsWith(distRoot)) {
        return new Response('Forbidden', { status: 403 });
      }
      return net.fetch(pathToFileURL(safePath).toString());
    });
  }
  createSimulatorWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});
