// The page as a claude.ai artifact: a fake window.claude with a db (one document store) and an asset store served
// at /_blob/<id>. Uploads a model file, checks the deck autosaves to the db, then reloads and checks both come back.
import { fileURLToPath } from 'node:url';
import { open, check, errorsOf } from './lib.mjs';
const store = new Map(), blobs = new Map();
async function withRuntime(o) {
  const t = await open(Object.assign({ width: 1440, height: 900, reduce: true, before: async (page) => {
    await page.exposeFunction('__dbGet', (p) => store.get(p) ?? null);
    await page.exposeFunction('__dbSet', (p, v) => { store.set(p, v); return true; });
    await page.exposeFunction('__blobPut', (id, text) => { blobs.set(id, text); return true; });
    await page.route('https://deck.test/_blob/**', (r) => { const id = r.request().url().split('/').pop(); const b = blobs.get(id); r.fulfill(b ? { contentType: 'application/json', body: b } : { status: 404, body: '' }); });
    await page.addInitScript(() => {
      const db = { doc: (p) => ({ get: async () => { const v = await window.__dbGet(p); return { exists: v != null, data: () => (v == null ? undefined : JSON.parse(v)) }; }, set: async (d) => { await window.__dbSet(p, JSON.stringify(d)); } }) };
      let n = 0;
      const assets = { upload: async (blob) => { const id = 'a'.repeat(28) + String(++n).padStart(4, '0'); await window.__blobPut(id, await blob.text()); return { id, url: '/_blob/' + id, sizeBytes: blob.size, contentType: 'application/json' }; }, list: async () => ({ assets: [] }) };
      const user = { canEdit: async () => true };
      window.claude = { use: (name) => new Promise((res) => setTimeout(() => res({ db, assets, user, downloads: null }[name] || null), 50)) };
    });
  } }, o));
  return t;
}
let t = await withRuntime();
await t.page.waitForTimeout(1500);
await t.page.click('#btnEdit');
await t.page.waitForSelector('#ed .ed-left .item');
await t.page.click('#ed .tab >> text=Scenes'); await t.page.click('#ed .ed-left .item >> text=Shares'); await t.settle(1200);
const [chooser] = await Promise.all([t.page.waitForEvent('filechooser'), t.page.click('#ed .ed-right >> text=+ Model file')]);
await chooser.setFiles(fileURLToPath(new URL('./fixtures/cube.obj', import.meta.url)));   // .pathname is /C:/… on Windows
await t.page.waitForFunction(() => (window.deck.deck.scenes.find((s) => s.id === 'split').objects || []).some((o) => o.type === 'model'), null, { timeout: 120000 });
const obj = await t.page.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'split').objects.find((o) => o.type === 'model'));
console.log('added', JSON.stringify(obj), 'asset bytes', [...blobs.values()].map((b) => b.length));
check(blobs.size === 1, 'the model file was not uploaded to the asset store');
await t.page.waitForTimeout(2500);
console.log('status', await t.page.textContent('#ed .ed-status'), '| stored deck', store.has('deck/main'));
check(store.has('deck/main'), 'the deck was not saved to the db');
await t.shot('rt-added');
console.log(errorsOf(t));
await t.browser.close();
// reload: the saved deck and the uploaded model come back
t = await withRuntime({ hash: '#stop-10' });
await t.page.waitForFunction(() => window.deck && window.deck.state().loaded.includes('split'), null, { timeout: 60000 });
await t.settle(2500);
const node = await t.page.evaluate(() => { const k = window.deck.deck.scenes.find((s) => s.id === 'split').objects.findIndex((o) => o.type === 'model'), n = k >= 0 && window.deck.nodeOf('split', k); return n ? n.userData.mover.children[0].userData.model || 'no model info' : 'no node'; });
const count = await t.page.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'split').objects.filter((o) => o.type === 'model').length);
console.log('after reload: model', JSON.stringify(node), 'objects', count);
check(count === 1 && node !== 'no node', 'after reload the uploaded model is missing');
await t.shot('rt-reloaded');
console.log(errorsOf(t));
await t.browser.close();
