// GMT World Clock — Windows/Linux shell (Electron). By GM0OTB.
const { app, BrowserWindow, Menu, ipcMain, shell, net } = require('electron');
const path = require('path');

if (!app.requestSingleInstanceLock()) app.quit();

// Fetch feeds from the main process (no browser CORS limits), https only.
ipcMain.handle('gwc-fetch', async (_e, url) => {
  if (!/^https:\/\//.test(url)) return null;
  try {
    const r = await net.fetch(url, { headers: { 'User-Agent': 'GMTWorldClock/1.0 (Windows)' }, cache: 'no-store' });
    if (!r.ok) return null;
    return await r.text();
  } catch (e) { return null; }
});

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1520, height: 900, minWidth: 980, minHeight: 640,
    backgroundColor: '#07101c', title: 'GMT World Clock — by GM0OTB',
    icon: path.join(__dirname, 'web', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: false, nodeIntegration: false, sandbox: false }
  });
  win.loadFile(path.join(__dirname, 'web', 'index.html'));
  // open any external link in the default browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) e.preventDefault(); });
  win.on('page-title-updated', e => e.preventDefault());
}

const menu = Menu.buildFromTemplate([
  { label: 'File', submenu: [{ role: 'quit', label: 'Exit' }] },
  { label: 'View', submenu: [
    { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => win && win.webContents.reloadIgnoringCache() },
    { role: 'togglefullscreen', accelerator: 'F11' },
    { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' } ] },
  { label: 'Help', submenu: [{ label: 'About GMT World Clock', click: () => require('electron').dialog.showMessageBox(win, {
      type: 'info', title: 'About', message: 'GMT World Clock 1.0', detail: 'By GM0OTB\n\nData: NOAA SWPC, hamqsl.com (N0NBH), DX Summit / HamQTH.\nBand plan summarised from the RSGB 2026 Band Plans.\nImagery: NASA Blue Marble & Black Marble.' }) }] }
]);

app.whenReady().then(() => { Menu.setApplicationMenu(menu); createWindow(); });
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
