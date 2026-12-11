// Test harness: opens dist/ in headless Chromium (served from memory at https://deck.test/, three.js from node_modules).
// CHROME=/path/to/chrome uses that browser instead of Playwright's own download.
// Usage: const t = await open({ width, height, hash, before }); await t.settle(); await t.shot('name') → test/out/name.png
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/').replace(/\/?$/, '/');
mkdirSync(root + 'test/out', { recursive: true });
// check(ok, what): prints "error: what" and fails the run when ok is false (the runner looks for "error:").
export function check(ok, what) { if (!ok) { console.log('error: ' + what); process.exitCode = 1; } return ok; }
// The console lines worth reporting (software WebGL warns about ReadPixels and GPU stalls; that is noise).
export const errorsOf = (t) => t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors';
export async function open({ width = 1440, height = 900, dpr = 1, dark = false, hash = '', mobile = false, reduce = false, file = 'index.html', dist = 'dist/', before = null, url = null } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, colorScheme: dark ? 'dark' : 'light', hasTouch: mobile, isMobile: mobile, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '')));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => {
    const rel = new URL(r.request().url()).pathname.replace('/npm/three@0.160.0/', '');
    try { r.fulfill({ contentType: 'application/javascript', body: readFileSync(root + 'node_modules/three/' + rel) }); } catch (e) { r.fulfill({ status: 404, body: 'nope' }); }
  });
  const types = { html: 'text/html', js: 'application/javascript', json: 'application/json', glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', png: 'image/png' };
  // Asset blobs (dist/_blob/<id>) have no extension: their type is the one recorded in assets/index.json.
  let blobTypes = null;
  const blobType = (id) => {
    if (!blobTypes) { try { blobTypes = JSON.parse(readFileSync(root + 'assets/index.json', 'utf8')); } catch (e) { blobTypes = {}; } }
    return (blobTypes[id] || {}).type || 'application/octet-stream';
  };
  await page.route('https://deck.test/**', (r) => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html';
    const contentType = rel.startsWith('_blob/') ? blobType(rel.slice(6)) : types[rel.split('.').pop()] || 'application/octet-stream';
    try { r.fulfill({ contentType, body: readFileSync(root + dist + rel) }); } catch (e) { r.fulfill({ status: 404, body: 'not found' }); }
  });
  if (before) await before(page);
  await page.goto(url || 'https://deck.test/' + file + hash);   // url: open something else, e.g. an exported file:// page
  try { await page.waitForFunction(() => window.deck && window.deck.state, null, { timeout: 15000 }); } catch (e) { console.log('LOAD FAIL', logs.join('\n'), await page.evaluate(() => document.getElementById('fail').textContent)); throw e; }
  const state = () => page.evaluate(() => window.deck.state());
  const settle = async (ms = 400) => { await page.waitForFunction(() => !window.deck.state().flying, null, { timeout: 60000 }); await page.waitForTimeout(ms); };
  const shot = (name) => page.screenshot({ path: root + 'test/out/' + name + '.png' });
  return { browser, page, logs, state, settle, shot };
}
