// File → Export presentation: the editor sends the deck on screen to the local server, which writes one HTML file to
// exports/. Uses its own deck name, and removes the files it made, so a real export in exports/ is never touched.
// Starts the real local server (tools/serve.mjs) on a free port; the editor page comes from the test harness, dressed as
// the desktop app's page (which is where the menu item must show).
import { existsSync, statSync, rmSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { open, check, errorsOf } from './lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/');
process.env.WAYPOINT_APP = '1';   // load the server without it taking port 5173 (the app may be running)
const { listen } = await import('../tools/serve.mjs');
const port = await listen(0);
const NAME = 'export-ui-check-' + process.pid, file = root + 'exports/' + NAME + '.html';
const demo = JSON.parse(readFileSync(root + 'decks/demo.json', 'utf8'));
const post = (deck) => fetch('http://127.0.0.1:' + port + '/__local/export', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(deck) });

try {
  // ---- the server
  {
    const res = await post({ ...demo, name: NAME });
    const r = await res.json().catch(() => ({}));
    console.log('server answered', res.status, JSON.stringify(r));
    check(res.ok, 'POST /__local/export failed: ' + res.status + ' ' + JSON.stringify(r));
    check(existsSync(file), 'the export was not written to exports/' + NAME + '.html');
    check(existsSync(file) && statSync(file).size > 100 * 1024, 'the exported file is too small to be a presentation');
    check(typeof r.mb === 'number' && typeof r.path === 'string' && r.path.replace(/\\/g, '/').endsWith('exports/' + NAME + '.html'), 'the answer should name the file and its size: ' + JSON.stringify(r));
    rmSync(file, { force: true });
    const bad = await post({ ...demo, name: NAME, scenes: [{ id: 'x', label: 'X', radius: 2, objects: [{ id: 'm', type: 'model', name: 'Gone', src: '/_blob/' + '0'.repeat(32), position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }] }] });
    const b = await bad.json().catch(() => ({}));
    check(bad.status === 400 && /Missing file/.test(b.error || ''), 'a deck with a missing file should get a 400 naming it, got ' + bad.status + ' ' + JSON.stringify(b));
    check(!existsSync(file), 'a failed export still wrote a file');
  }

  // ---- the editor's menu
  // The page looks like the desktop app's: the local server's window.claude stand-in (local: true), with editing allowed
  // but no saving service, so this check can never write decks/main.json.
  const t = await open({ hash: '#edit', before: async (page) => {
    await page.addInitScript(() => { window.claude = { local: true, use: (n) => Promise.resolve(n === 'user' ? { canEdit: () => Promise.resolve(true) } : null) }; });
    await page.route('**/__local/export', async (r) => r.fulfill({ response: await r.fetch({ url: 'http://127.0.0.1:' + port + '/__local/export' }) }));
  } });
  const P = t.page;
  await P.click('#btnEdit').catch(() => {});
  await P.waitForSelector('#ed .ed-left .item', { timeout: 20000 });
  await P.evaluate((n) => { window.deck.deck.name = n; }, NAME);
  await P.click('#ed button:has-text("File ▾")');
  const item = P.locator('#ed .menu button', { hasText: 'Export presentation' });
  check(await item.count() === 1, 'the File menu has no "Export presentation" item');
  if (await item.count()) {
    await item.click();
    await P.waitForFunction((n) => (document.getElementById('toast').textContent || '').includes(n + '.html'), NAME, { timeout: 60000 }).catch(() => {});
    const toast = await P.evaluate(() => document.getElementById('toast').textContent);
    console.log('toast:', toast);
    check(toast.includes(NAME + '.html') && /MB/.test(toast), 'the toast should name the file and its size: ' + toast);
    check(existsSync(file) && statSync(file).size > 100 * 1024, 'File → Export presentation wrote no file');
    await t.shot('exportui');
  }
  console.log(errorsOf(t));
  await t.browser.close();
} finally {
  rmSync(file, { force: true });
}
process.exit(process.exitCode || 0);   // the server's file watchers would keep node running
