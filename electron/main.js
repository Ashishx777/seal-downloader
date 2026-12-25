const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, screen, shell } = require('electron');
const { execFile, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const APP_NAME = 'Seal Downloader';
const toolsDir = app.isPackaged
  ? path.join(process.resourcesPath, 'bin')
  : path.join(__dirname, '..', 'desktop-bin');

let mainWindow = null;
let serverApp = null;
let downloadsDir = null;

const MINI = { width: 360, height: 200 };
let windowState = { bounds: null, onTop: false };
let mini = false;
const stateFile = () => path.join(app.getPath('userData'), 'window.json');

function loadWindowState() {
  try {
    windowState = { ...windowState, ...JSON.parse(fs.readFileSync(stateFile(), 'utf8')) };
  } catch {} // first start
  const b = windowState.bounds;
  if (!b) return;
  // Ignore a position on a monitor that is no longer connected
  const area = screen.getDisplayMatching(b).workArea;
  const visible = b.x < area.x + area.width - 60 && b.x + b.width > area.x + 60
    && b.y >= area.y - 10 && b.y < area.y + area.height - 60;
  if (!visible) windowState.bounds = null;
}

function saveWindowState() {
  if (!mini) windowState.bounds = mainWindow.getNormalBounds();
  try {
    fs.writeFileSync(stateFile(), JSON.stringify(windowState));
  } catch {} // not worth interrupting the user
}

// Mini mode: a small window that floats above other apps, for pasting links
function setMini(on) {
  if (on === mini) return;
  if (on) {
    windowState.bounds = mainWindow.getNormalBounds();
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    const { x, y, width } = windowState.bounds;
    mainWindow.setBounds({ x: x + width - MINI.width, y, ...MINI });
  } else {
    mainWindow.setBounds(windowState.bounds);
  }
  mini = on;
  mainWindow.setAlwaysOnTop(mini || windowState.onTop);
}
const viewState = () => ({ mini, onTop: windowState.onTop });

function startServer() {
  downloadsDir = process.env.SEAL_DOWNLOADS_DIR || path.join(app.getPath('downloads'), 'Seal');
  fs.mkdirSync(downloadsDir, { recursive: true });

  const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  process.env[pathKey] = toolsDir + path.delimiter + (process.env[pathKey] || '');
  process.env.NODE_ENV = 'production';
  process.env.SEAL_DESKTOP = '1';
  process.env.SEAL_DOWNLOADS_DIR = downloadsDir;
  process.env.SEAL_DATA_DIR = process.env.SEAL_DATA_DIR || path.join(app.getPath('userData'), 'library');
  process.env.HOST = '127.0.0.1'; // this PC only
  process.env.PORT = '0'; // any free port

  serverApp = require('../server/index.js');
  serverApp.set('removeFile', (file) => shell.trashItem(file));
  const server = serverApp.get('server');
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    if (server.listening) resolve(server.address().port);
    else server.once('listening', () => resolve(server.address().port));
  });
}

function activeDownloads() {
  return serverApp ? serverApp.get('activeDownloads') : new Set();
}

function runYtDlp(arg) {
  return new Promise((resolve) => {
    execFile(path.join(toolsDir, 'yt-dlp.exe'), [arg], { windowsHide: true }, (err, stdout, stderr) => {
      resolve({ ok: !err, text: (err ? stderr || err.message : stdout).trim() });
    });
  });
}

// The menu is not visible in the window, but provides the keyboard shortcuts
function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: '&File',
      submenu: [
        { label: 'Open downloads folder', accelerator: 'Ctrl+O', click: () => shell.openPath(downloadsDir) },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    { role: 'editMenu' },
    {
      label: '&View',
      submenu: [{ role: 'reload' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }]
    }
  ]));
}

function createWindow(origin) {
  mainWindow = new BrowserWindow({
    width: 480,
    height: Math.min(880, screen.getPrimaryDisplay().workAreaSize.height),
    ...windowState.bounds,
    minWidth: 280,
    minHeight: 160,
    alwaysOnTop: windowState.onTop,
    title: APP_NAME,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#13140d' : '#fdfcf0',
    // The page draws its own title bar and Windows adds the window buttons on top
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: '#808080', height: 36 },
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });

  mainWindow.on('page-title-updated', (event) => event.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== origin) event.preventDefault();
  });
  mainWindow.webContents.on('context-menu', (_event, params) => {
    if (params.isEditable) Menu.buildFromTemplate([{ role: 'cut' }, { role: 'copy' }, { role: 'paste' }]).popup();
    else if (params.selectionText.trim()) Menu.buildFromTemplate([{ role: 'copy' }]).popup();
  });
  mainWindow.on('close', (event) => {
    saveWindowState();
    if (activeDownloads().size === 0) return;
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'question',
      title: APP_NAME,
      message: 'A download is still running. Quit anyway?',
      buttons: ['Keep downloading', 'Quit'],
      defaultId: 0,
      cancelId: 0
    });
    if (choice === 0) event.preventDefault();
  });
  mainWindow.loadURL(origin);
}

const downloadedFile = (name) => path.join(downloadsDir, path.basename(String(name)));

ipcMain.handle('show-file', (_event, name) => shell.showItemInFolder(downloadedFile(name)));
ipcMain.handle('open-file', (_event, name) => {
  // Only media files, never something runnable that ended up in the folder
  const file = downloadedFile(name);
  if (/\.(mp4|mkv|webm|mov|avi|flv|3gp|mp3|m4a|aac|wav|flac|ogg|opus)$/i.test(file)) return shell.openPath(file);
});
ipcMain.handle('open-folder', () => shell.openPath(downloadsDir));
ipcMain.handle('open-link', (_event, url) => {
  if (/^https?:\/\//i.test(url)) return shell.openExternal(url);
});
ipcMain.handle('get-view', viewState);
ipcMain.handle('set-mini', (_event, on) => {
  setMini(Boolean(on));
  return viewState();
});
ipcMain.handle('set-on-top', (_event, on) => {
  windowState.onTop = Boolean(on);
  mainWindow.setAlwaysOnTop(mini || windowState.onTop);
  return viewState();
});
ipcMain.handle('get-info', async () => ({
  version: app.getVersion(),
  downloadsDir,
  ytDlp: (await runYtDlp('--version')).text
}));
ipcMain.handle('update-yt-dlp', () => runYtDlp('-U'));
ipcMain.handle('set-title-bar', (_event, symbolColor) => {
  mainWindow.setTitleBarOverlay({ color: '#00000000', symbolColor: String(symbolColor), height: 36 });
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => {
    for (const child of activeDownloads()) {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
      try {
        fs.rmSync(child.tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      } catch {} // Windows clears its temp folder eventually
    }
  });
  app.whenReady()
    .then(startServer)
    .then((port) => {
      buildMenu();
      loadWindowState();
      createWindow(`http://127.0.0.1:${port}`);
    })
    .catch((err) => {
      dialog.showErrorBox(APP_NAME, `The app could not start.\n\n${err.stack || err}`);
      app.exit(1);
    });
}
