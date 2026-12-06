// Waypoint desktop app (Electron): `npm start`, or double-click Waypoint.bat / Waypoint.command the first time.
//
// Starts the local editor server (tools/serve.mjs: builds src/ into dist/, saves the deck to decks/main.json and
// uploads to assets/, all inside this folder) and shows the editor in a window of its own. Closing the window quits.
// On Windows it also keeps a "Waypoint" shortcut in the Start menu (and puts one on the desktop the first time),
// so after the first start you open it like any other app and can pin it to the taskbar.
import { app, BrowserWindow, Menu, shell, screen } from 'electron';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ICON = join(ROOT, 'app', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
const ID = 'Waypoint.Editor';

app.setName('Waypoint');
if (process.platform === 'win32') app.setAppUserModelId(ID);
if (!app.requestSingleInstanceLock()) app.quit();          // a second start just brings the open window forward

let win = null, url = '';
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

// Window size and place, remembered between starts.
const BOUNDS = join(app.getPath('userData'), 'window.json');
function savedBounds() {
  try {
    const b = JSON.parse(readFileSync(BOUNDS, 'utf8'));
    const on = screen.getAllDisplays().some((d) => { const a = d.workArea; return b.x < a.x + a.width && b.x + b.width > a.x && b.y < a.y + a.height && b.y + b.height > a.y; });
    return on ? b : { width: b.width, height: b.height };
  } catch (err) { return { width: 1440, height: 900 }; }
}

function shortcuts() {
  if (process.platform !== 'win32') return;
  const link = { target: process.execPath, args: '"' + ROOT + '"', cwd: ROOT, icon: ICON, iconIndex: 0, appUserModelId: ID, description: 'Waypoint 3D presentation editor' };
  try { shell.writeShortcutLink(join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Waypoint.lnk'), link); } catch (err) { console.error('Start menu shortcut:', err); }
  const first = join(app.getPath('userData'), 'desktop-shortcut-made');   // only once, so deleting it sticks
  if (!existsSync(first)) {
    try { shell.writeShortcutLink(join(app.getPath('desktop'), 'Waypoint.lnk'), link); mkdirSync(dirname(first), { recursive: true }); writeFileSync(first, new Date().toISOString()); } catch (err) { console.error('Desktop shortcut:', err); }
  }
}

function menu() {
  // Mac needs a menu for copy, paste and quit to work; Windows and Linux get none (the editor has its own).
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { role: 'appMenu' }, { role: 'editMenu' },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
      { role: 'windowMenu' },
    ]));
  } else Menu.setApplicationMenu(null);
}

function open() {
  win = new BrowserWindow({
    ...savedBounds(), minWidth: 900, minHeight: 560, title: 'Waypoint', icon: ICON, show: false, backgroundColor: '#f4f5f7',
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());
  win.on('page-title-updated', (e) => e.preventDefault());   // keep "Waypoint" as the window title
  // Links to other sites open in the normal browser, not inside Waypoint.
  win.webContents.setWindowOpenHandler(({ url: to }) => { if (/^https?:/.test(to)) shell.openExternal(to); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, to) => { if (!to.startsWith(url.replace(/#.*$/, ''))) { e.preventDefault(); if (/^https?:/.test(to)) shell.openExternal(to); } });
  // F12 or Ctrl+Shift+I: developer tools. Ctrl+R / F5: reload.
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown') return;
    const mod = k.control || k.meta;
    if (k.key === 'F12' || (mod && k.shift && k.key.toLowerCase() === 'i')) { win.webContents.toggleDevTools(); e.preventDefault(); }
    else if (k.key === 'F5' || (mod && !k.shift && k.key.toLowerCase() === 'r')) { win.webContents.reload(); e.preventDefault(); }
  });
  win.on('close', () => { try { mkdirSync(dirname(BOUNDS), { recursive: true }); writeFileSync(BOUNDS, JSON.stringify(win.getNormalBounds())); } catch (err) { /* not important */ } });
  win.on('closed', () => { win = null; });
  win.loadURL(url);
}

process.env.WAYPOINT_APP = '1';
app.whenReady().then(async () => {
  menu();
  if (process.platform === 'darwin' && app.dock) app.dock.setIcon(join(ROOT, 'app', 'icon.png'));
  const { listen } = await import('../tools/serve.mjs');
  let port;
  try { port = await listen(5173); }                           // the usual port, so settings kept by the page carry over
  catch (err) { port = await listen(0); }                      // taken (say, `npm run dev` is running): any free port
  url = 'http://localhost:' + port + '/#edit';
  open();
  shortcuts();
});
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (!win && url) open(); });
