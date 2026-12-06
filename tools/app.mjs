// Waypoint in a browser app window: `npm run browser-app`. (The desktop app is app/main.mjs, run by `npm start`;
// this is the fallback when Electron can't be used.)
//
// Starts the local editor server (tools/serve.mjs: saves to decks/main.json and assets/) and opens the
// editor in its own window, using Chrome, Edge, Chromium or Brave in app mode (no tabs or address bar).
// Closing that window stops Waypoint. With none of those browsers it opens the default browser instead,
// and Waypoint runs until you close the terminal window. No dependencies beyond Node.
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, platform } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';

process.env.WAYPOINT_APP = '1';
const PORT = +(process.env.PORT || 5173);
const URL_ = 'http://localhost:' + PORT + '/#edit';

function findBrowser() {
  const os = platform(), env = process.env;
  const list = os === 'darwin' ? [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    join(homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
  ] : os === 'win32' ? [
    [env['ProgramFiles(x86)'], 'Microsoft\\Edge\\Application\\msedge.exe'],
    [env.ProgramFiles, 'Microsoft\\Edge\\Application\\msedge.exe'],
    [env.ProgramFiles, 'Google\\Chrome\\Application\\chrome.exe'],
    [env['ProgramFiles(x86)'], 'Google\\Chrome\\Application\\chrome.exe'],
    [env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe'],
    [env.ProgramFiles, 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'],
  ].filter((p) => p[0]).map((p) => join(p[0], p[1])) : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']
    .map((n) => { const r = spawnSync('which', [n], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : ''; });
  if (env.WAYPOINT_BROWSER) list.unshift(env.WAYPOINT_BROWSER);
  return list.find((p) => p && existsSync(p)) || null;
}

function openDefault(url) {
  const os = platform();
  const [cmd, args] = os === 'darwin' ? ['open', [url]] : os === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
}

let alreadyRunning = false;
try {
  const { listen } = await import('./serve.mjs');
  await listen(PORT);
} catch (err) {
  if (err && err.code === 'EADDRINUSE') { alreadyRunning = true; console.log('Waypoint is already running; opening another window.'); }
  else { console.error(err); process.exit(1); }
}

const browser = findBrowser();
if (browser) {
  // Its own browser profile, so the window is separate from your normal browsing and closing it ends Waypoint.
  const profile = join(homedir(), '.waypoint', 'window');
  mkdirSync(profile, { recursive: true });
  const win = spawn(browser, ['--app=' + URL_, '--user-data-dir=' + profile, '--window-size=1440,900', '--no-first-run', '--no-default-browser-check'], { stdio: 'ignore' });
  console.log('Waypoint is open. Close its window to stop it.');
  win.on('exit', () => { console.log('Window closed; Waypoint stopped.'); process.exit(0); });
  win.on('error', () => { openDefault(URL_); console.log('Opened ' + URL_ + ' in your browser. Close this window to stop Waypoint.'); });
} else {
  openDefault(URL_);
  console.log('Opened ' + URL_ + ' in your browser. Close this window to stop Waypoint.');
  if (alreadyRunning) process.exit(0);
}
