const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  ipcMain,
  screen,
  nativeImage,
  powerMonitor,
  protocol,
  net,
} = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { execFileSync, spawn } = require('child_process');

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

const isDev = process.argv.includes('--dev');
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let overlayWin = null;
let shopWin = null;
let settingsWin = null;
let starsWin = null;
let tray = null;
let bottomWatcherProc = null;

let originalWallpaperPath = null;
let lastAppliedMeadowKey = '';
let isPaused = false;
let currentStateCache = null;

function getDataDir() {
  const dir = path.join(app.getPath('userData'), 'SheepFarm');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getSaveFilePath() {
  return path.join(getDataDir(), 'farm_state.json');
}

function getWallpaperBackupFile() {
  return path.join(getDataDir(), 'original_wallpaper.txt');
}

function getHelperExePath() {
  const binDir = path.join(__dirname, '.bin');
  fs.mkdirSync(binDir, { recursive: true });
  const exePath = path.join(binDir, 'Win32DesktopHelper.exe');
  const csPath = path.join(__dirname, 'win32Desktop.cs');

  if (process.platform === 'win32') {
    const needCompile =
      !fs.existsSync(exePath) ||
      fs.statSync(csPath).mtimeMs > fs.statSync(exePath).mtimeMs;
    if (needCompile) {
      const csc = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';
      if (fs.existsSync(csc)) {
        try {
          execFileSync(
            csc,
            [
              '/nologo',
              '/target:exe',
              '/optimize+',
              '/r:System.Drawing.dll',
              `/out:${exePath}`,
              csPath,
            ],
            { windowsHide: true }
          );
        } catch (err) {
          console.error('Failed to compile Win32DesktopHelper:', err.message);
        }
      }
    }
  }
  return exePath;
}

function backupUserWallpaperOnce() {
  if (process.platform !== 'win32') return;
  const helper = getHelperExePath();
  if (!fs.existsSync(helper)) return;
  const backupFile = getWallpaperBackupFile();

  try {
    const current = execFileSync(helper, ['get-wallpaper'], {
      encoding: 'utf8',
      windowsHide: true,
    }).trim();

    const meadowPrefix = path.join(getDataDir(), 'meadow_');
    if (current && !current.startsWith(meadowPrefix)) {
      originalWallpaperPath = current;
      fs.writeFileSync(backupFile, current, 'utf8');
    } else if (fs.existsSync(backupFile)) {
      originalWallpaperPath = fs.readFileSync(backupFile, 'utf8').trim();
    }
  } catch {
    if (fs.existsSync(backupFile)) {
      originalWallpaperPath = fs.readFileSync(backupFile, 'utf8').trim();
    }
  }
}

function applyMeadowWallpaper(season, isNight) {
  if (process.platform !== 'win32') return;
  const key = `${season}_${isNight ? 'night' : 'day'}`;
  if (key === lastAppliedMeadowKey) return;
  lastAppliedMeadowKey = key;

  const helper = getHelperExePath();
  if (!fs.existsSync(helper)) return;

  const outBmp = path.join(getDataDir(), `meadow_${key}.bmp`);
  spawn(helper, ['render-set-meadow', season, isNight ? '1' : '0', outBmp], {
    windowsHide: true,
    stdio: 'ignore',
  });
}

function restoreUserWallpaper() {
  if (process.platform !== 'win32') return;
  const helper = getHelperExePath();
  if (!fs.existsSync(helper)) return;

  let target = originalWallpaperPath;
  const backupFile = getWallpaperBackupFile();
  if (!target && fs.existsSync(backupFile)) {
    target = fs.readFileSync(backupFile, 'utf8').trim();
  }
  if (target && fs.existsSync(target)) {
    try {
      execFileSync(helper, ['set-wallpaper', target], { windowsHide: true });
      lastAppliedMeadowKey = '';
    } catch {
      // ignore
    }
  }
}

function getAppUrl(queryString = '') {
  if (isDev) {
    return `http://localhost:5173/${queryString}`;
  }
  return `woolly://app/index.html${queryString}`;
}

function attachWin32BottomPin(win) {
  if (process.platform !== 'win32' || !win) return;
  const helper = getHelperExePath();
  if (!fs.existsSync(helper)) return;

  const buf = win.getNativeWindowHandle();
  const hwndBig =
    buf.length >= 8 ? buf.readBigInt64LE(0) : BigInt(buf.readInt32LE(0));

  if (bottomWatcherProc) {
    try {
      bottomWatcherProc.kill();
    } catch {}
  }

  bottomWatcherProc = spawn(
    helper,
    ['watch-bottom', hwndBig.toString(), String(process.pid)],
    {
      windowsHide: true,
      stdio: 'ignore',
    }
  );
}

function createTrayIconImage() {
  const iconPng = path.join(__dirname, '..', 'public', 'brand', 'favicon-32.png');
  if (fs.existsSync(iconPng)) {
    return nativeImage.createFromPath(iconPng);
  }
  const applePng = path.join(__dirname, '..', 'public', 'brand', 'apple-touch-icon.png');
  if (fs.existsSync(applePng)) {
    return nativeImage.createFromPath(applePng).resize({ width: 20, height: 20 });
  }
  return nativeImage.createEmpty();
}

function createDesktopOverlay() {
  const primary = screen.getPrimaryDisplay();
  const { x, y, width, height } = primary.bounds;

  overlayWin = new BrowserWindow({
    x,
    y,
    width,
    height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  // Start click-through enabled with mousemove forwarding
  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.loadURL(getAppUrl('?role=overlay'));

  overlayWin.once('ready-to-show', () => {
    attachWin32BottomPin(overlayWin);
  });

  overlayWin.webContents.on('did-finish-load', () => {
    attachWin32BottomPin(overlayWin);
  });

  screen.on('display-metrics-changed', () => {
    if (!overlayWin || overlayWin.isDestroyed()) return;
    const b = screen.getPrimaryDisplay().bounds;
    overlayWin.setBounds(b);
  });
}

function openOrFocusPanel(kind, tab = 'farm') {
  if (kind === 'shop') {
    if (shopWin && !shopWin.isDestroyed()) {
      shopWin.webContents.send('woolly:command', { type: 'OPEN_SHOP', payload: tab });
      shopWin.show();
      shopWin.focus();
      return;
    }
    shopWin = new BrowserWindow({
      width: 710,
      height: 580,
      minWidth: 560,
      minHeight: 460,
      title: 'WoollyDesk',
      icon: createTrayIconImage(),
      autoHideMenuBar: true,
      backgroundColor: '#FBF8F1',
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    shopWin.setMenuBarVisibility(false);
    shopWin.loadURL(getAppUrl(`?panel=shop&tab=${encodeURIComponent(tab)}`));
    shopWin.on('closed', () => {
      shopWin = null;
    });
  } else if (kind === 'settings') {
    if (settingsWin && !settingsWin.isDestroyed()) {
      settingsWin.show();
      settingsWin.focus();
      return;
    }
    settingsWin = new BrowserWindow({
      width: 510,
      height: 670,
      minWidth: 440,
      minHeight: 500,
      title: 'WoollyDesk — Settings',
      icon: createTrayIconImage(),
      autoHideMenuBar: true,
      backgroundColor: '#C7CAC3',
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    settingsWin.setMenuBarVisibility(false);
    settingsWin.loadURL(getAppUrl('?panel=settings'));
    settingsWin.on('closed', () => {
      settingsWin = null;
    });
  }
}

function syncStarsTopWindow(settings) {
  const shouldShowOver =
    settings && settings.hangingStarsEnabled && settings.starsHangLayer === 'over' && !isPaused;

  if (shouldShowOver) {
    if (!starsWin || starsWin.isDestroyed()) {
      const b = screen.getPrimaryDisplay().bounds;
      starsWin = new BrowserWindow({
        x: b.x,
        y: b.y,
        width: b.width,
        height: 165,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        focusable: false,
        resizable: false,
        hasShadow: false,
        webPreferences: {
          preload: path.join(__dirname, 'preload.cjs'),
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      starsWin.setIgnoreMouseEvents(true, { forward: true });
      starsWin.loadURL(getAppUrl('?panel=stars'));
    }
  } else if (starsWin && !starsWin.isDestroyed()) {
    starsWin.close();
    starsWin = null;
  }
}

function rebuildTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: isPaused ? '▶ Resume WoollyDesk' : '⏸ Pause Farm (0% CPU)',
      click: () => {
        if (overlayWin && !overlayWin.isDestroyed()) {
          overlayWin.webContents.send('woolly:command', { type: 'TOGGLE_PAUSE' });
        }
      },
    },
    { type: 'separator' },
    { label: '🐑 Farm & Flock', click: () => openOrFocusPanel('shop', 'farm') },
    { label: '🏡 Shop & Village', click: () => openOrFocusPanel('shop', 'buildings') },
    { label: '🧶 Trade Wool', click: () => openOrFocusPanel('shop', 'trade') },
    { label: '🪵 Build Fences & Paths', click: () => openOrFocusPanel('shop', 'landscape') },
    { label: '🎄 Holiday Decor', click: () => openOrFocusPanel('shop', 'holiday') },
    { type: 'separator' },
    {
      label: 'Weather',
      submenu: [
        { label: 'Automatic (Real Weather)', click: () => sendSettingPatch({ weatherOverride: 'auto' }) },
        { label: 'Sunny', click: () => sendSettingPatch({ weatherOverride: 'sunny' }) },
        { label: 'Rain', click: () => sendSettingPatch({ weatherOverride: 'rain' }) },
        { label: 'Storm', click: () => sendSettingPatch({ weatherOverride: 'storm' }) },
        { label: 'Snow', click: () => sendSettingPatch({ weatherOverride: 'snow' }) },
      ],
    },
    {
      label: 'Season',
      submenu: [
        { label: 'Automatic (Calendar)', click: () => sendSettingPatch({ seasonOverride: 'auto' }) },
        { label: 'Spring', click: () => sendSettingPatch({ seasonOverride: 'spring' }) },
        { label: 'Summer', click: () => sendSettingPatch({ seasonOverride: 'summer' }) },
        { label: 'Autumn', click: () => sendSettingPatch({ seasonOverride: 'autumn' }) },
        { label: 'Winter', click: () => sendSettingPatch({ seasonOverride: 'winter' }) },
      ],
    },
    {
      label: 'Time of Day',
      submenu: [
        { label: 'Follow My Clock', click: () => sendSettingPatch({ timeOfDayOverride: 'clock' }) },
        { label: 'Always Day', click: () => sendSettingPatch({ timeOfDayOverride: 'day' }) },
        { label: 'Dusk', click: () => sendSettingPatch({ timeOfDayOverride: 'dusk' }) },
        { label: 'Always Night', click: () => sendSettingPatch({ timeOfDayOverride: 'night' }) },
      ],
    },
    { type: 'separator' },
    { label: "📖 Farmer's Guide", click: () => openOrFocusPanel('shop', 'guide') },
    { label: '⚙️ Settings…', click: () => openOrFocusPanel('settings') },
    { type: 'separator' },
    {
      label: 'Quit WoollyDesk',
      click: () => {
        cleanShutdown();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function sendSettingPatch(patch) {
  for (const w of [overlayWin, shopWin, settingsWin]) {
    if (w && !w.isDestroyed()) {
      w.webContents.send('woolly:command', { type: 'UPDATE_SETTINGS', payload: patch });
    }
  }
}

function broadcastStateToWindows(stateObj, senderWebContents) {
  for (const w of [overlayWin, shopWin, settingsWin, starsWin]) {
    if (w && !w.isDestroyed() && w.webContents !== senderWebContents) {
      w.webContents.send('woolly:command', { type: 'STATE_SYNC', payload: stateObj });
    }
  }
}

function cleanShutdown() {
  if (bottomWatcherProc) {
    try {
      bottomWatcherProc.kill();
    } catch {}
    bottomWatcherProc = null;
  }
  restoreUserWallpaper();
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.destroy();
  }
  app.exit(0);
}

// ── IPC Handlers ──
ipcMain.on('woolly:set-ignore-mouse', (event, ignore) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win && !win.isDestroyed()) {
    if (ignore) {
      win.setIgnoreMouseEvents(true, { forward: true });
    } else {
      win.setIgnoreMouseEvents(false);
    }
  }
});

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

ipcMain.on('woolly:save-state', (event, json) => {
  try {
    fs.writeFileSync(getSaveFilePath(), json, 'utf8');
    currentStateCache = JSON.parse(json);
    broadcastStateToWindows(currentStateCache, event.sender);
  } catch {}
});

ipcMain.on('woolly:sync-env', (_event, payload) => {
  if (!payload) return;
  const prevPaused = isPaused;
  isPaused = Boolean(payload.paused);
  if (prevPaused !== isPaused) {
    rebuildTrayMenu();
  }

  if (isPaused) {
    if (overlayWin && !overlayWin.isDestroyed()) overlayWin.hide();
    restoreUserWallpaper();
  } else {
    if (overlayWin && !overlayWin.isDestroyed() && !overlayWin.isVisible()) {
      overlayWin.showInactive();
      attachWin32BottomPin(overlayWin);
    }
    applyMeadowWallpaper(payload.season || 'summer', Boolean(payload.isNight));
  }
  syncStarsTopWindow(payload.settings);
});

ipcMain.on('woolly:open-window', (_event, { kind, tab }) => {
  openOrFocusPanel(kind, tab);
});

ipcMain.on('woolly:quit', () => {
  cleanShutdown();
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

  backupUserWallpaperOnce();
  createDesktopOverlay();

  tray = new Tray(createTrayIconImage());
  tray.setToolTip('WoollyDesk — Sheep Farm on Your Desktop');
  rebuildTrayMenu();
  tray.on('click', () => openOrFocusPanel('shop', 'farm'));

  // Zero-CPU pause during Windows sleep / lock screen
  powerMonitor.on('suspend', () => {
    if (!isPaused && overlayWin && !overlayWin.isDestroyed()) {
      overlayWin.hide();
    }
  });
  powerMonitor.on('resume', () => {
    if (!isPaused && overlayWin && !overlayWin.isDestroyed()) {
      overlayWin.showInactive();
      attachWin32BottomPin(overlayWin);
    }
  });
  powerMonitor.on('lock-screen', () => {
    if (!isPaused && overlayWin && !overlayWin.isDestroyed()) {
      overlayWin.hide();
    }
  });
  powerMonitor.on('unlock-screen', () => {
    if (!isPaused && overlayWin && !overlayWin.isDestroyed()) {
      overlayWin.showInactive();
      attachWin32BottomPin(overlayWin);
    }
  });
});

app.on('before-quit', () => {
  restoreUserWallpaper();
});

process.on('SIGINT', cleanShutdown);
process.on('SIGTERM', cleanShutdown);
