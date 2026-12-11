// The Android app's page (dist-android/, from `node build.mjs android`) in a desktop browser: on-device storage is faked
// (window.WAYPOINT_FAKE_FS, kept here in Node so it survives reloads) and api.github.com is a small in-memory git.
// Checks: it opens straight into the editor; setting up GitHub sync fetches the computer's deck and its model file;
// a model uploaded on the tablet shows and is sent to GitHub in one commit; and when both sides changed the deck it asks.
import { open, check, errorsOf } from './lib.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

/* ---------- a tiny GitHub ---------- */
const blobs = new Map(), trees = new Map(), commits = new Map(), refs = { main: '' };
const sha = (s) => createHash('sha1').update(s).digest('hex');
const putBlob = (buf) => { const k = sha(Buffer.concat([Buffer.from('blob '), buf])); blobs.set(k, buf); return k; };
const putTree = (files) => { const k = sha('tree ' + JSON.stringify(Object.entries(files).sort())); trees.set(k, files); return k; };
const putCommit = (tree, parents, message) => { const k = sha('commit ' + tree + parents.join() + message + Math.random()); commits.set(k, { tree, parents, message }); return k; };
const filesAt = (ref) => trees.get(commits.get(refs[ref]).tree);
const fileText = (path) => blobs.get(filesAt('main')[path]).toString('utf8');
function commitFiles(changes, message) {                 // what a push from the computer would do
  const files = Object.assign({}, filesAt('main'));
  for (const [p, v] of Object.entries(changes)) files[p] = putBlob(Buffer.isBuffer(v) ? v : Buffer.from(v));
  refs.main = putCommit(putTree(files), [refs.main], message);
}
const demo = JSON.parse(readFileSync(new URL('../decks/demo.json', import.meta.url)));
const fromComputer = Object.assign({}, demo, { title: 'Made on the computer' });
const cube = readFileSync(new URL('./fixtures/cube.obj', import.meta.url));
const cubeId = 'c'.repeat(32);
refs.main = putCommit(putTree({ 'README.md': putBlob(Buffer.from('# Waypoint\n')) }), [], 'start');
commitFiles({ 'decks/main.json': JSON.stringify(fromComputer, null, 2) + '\n', ['assets/' + cubeId]: cube, 'assets/index.json': JSON.stringify({ [cubeId]: { type: 'text/plain', size: cube.length } }, null, 2) }, 'from the computer');
let calls = 0;
async function github(route) {
  const req = route.request(), url = new URL(req.url()), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS' };
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  calls++;
  const json = (status, body) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
  if (req.headers().authorization !== 'Bearer good-token') return json(401, { message: 'Bad credentials' });
  const m = url.pathname.match(/^\/repos\/me\/Waypoint\/git\/(.+)$/);
  if (!m) return json(404, { message: 'Not Found' });
  const [kind, ...rest] = m[1].split('/'), id = rest.join('/'), body = req.postData() ? JSON.parse(req.postData()) : null;
  if (kind === 'ref' && req.method() === 'GET') return refs[id.replace('heads/', '')] ? json(200, { object: { sha: refs[id.replace('heads/', '')] } }) : json(404, {});
  if (kind === 'commits' && req.method() === 'GET') return json(200, { sha: id, tree: { sha: commits.get(id).tree } });
  if (kind === 'trees' && req.method() === 'GET') return json(200, { sha: id, tree: Object.entries(trees.get(id)).map(([path, s]) => ({ path, type: 'blob', sha: s })), truncated: false });
  if (kind === 'blobs' && req.method() === 'GET') return json(200, { sha: id, encoding: 'base64', content: blobs.get(id).toString('base64').replace(/(.{60})/g, '$1\n') });
  if (kind === 'blobs' && req.method() === 'POST') return json(201, { sha: putBlob(Buffer.from(body.content, body.encoding === 'base64' ? 'base64' : 'utf8')) });
  if (kind === 'trees' && req.method() === 'POST') { const files = Object.assign({}, trees.get(body.base_tree)); for (const e of body.tree) files[e.path] = e.sha; return json(201, { sha: putTree(files) }); }
  if (kind === 'commits' && req.method() === 'POST') return json(201, { sha: putCommit(body.tree, body.parents, body.message) });
  if (kind === 'refs' && req.method() === 'PATCH') {
    const name = id.replace('heads/', '');
    if (!body.force && !commits.get(body.sha).parents.includes(refs[name])) return json(422, { message: 'Update is not a fast forward' });
    refs[name] = body.sha; return json(200, { object: { sha: body.sha } });
  }
  return json(404, { message: 'Not Found' });
}

/* ---------- the tablet's storage ---------- */
const disk = new Map();
async function tablet(o) {
  return open(Object.assign({ width: 1138, height: 712, dist: 'dist-android/', reduce: true, before: async (page) => {
    await page.exposeFunction('__fs', (op, path, data, enc) => {
      if (op === 'read') { if (!disk.has(path)) throw new Error('File does not exist'); return disk.get(path).toString(enc === 'utf8' ? 'utf8' : 'base64'); }
      const buf = Buffer.from(data, enc === 'utf8' ? 'utf8' : 'base64');
      disk.set(path, op === 'append' && disk.has(path) ? Buffer.concat([disk.get(path), buf]) : buf);
      return true;
    });
    await page.route('https://api.github.com/**', github);
    await page.route('https://deck.test/_blob/*', (r) => { const id = r.request().url().split('/').pop(), b = disk.get('waypoint/assets/' + id); r.fulfill(b ? { body: b } : { status: 404, body: '' }); });
    await page.addInitScript(() => {
      window.WAYPOINT_FAKE_FS = {
        readFile: async (o) => ({ data: await window.__fs('read', o.path, null, o.encoding) }),
        writeFile: async (o) => { await window.__fs('write', o.path, o.data, o.encoding); return {}; },
        appendFile: async (o) => { await window.__fs('append', o.path, o.data, o.encoding); return {}; },
      };
    });
  } }, o));
}
const P = (t) => t.page;
const fileMenu = async (t) => { await P(t).click('#ed .ed-top >> text=File'); await P(t).waitForTimeout(250); };
const reloadAfter = async (t, fn) => { const nav = P(t).waitForNavigation({ timeout: 20000 }); await fn(); await nav; await P(t).waitForFunction(() => window.deck && document.querySelector('#ed .ed-left .item'), null, { timeout: 20000 }); await t.settle(800); };

// 1. A fresh tablet: the example deck, straight into the editor, sync not set up.
let t = await tablet();
await P(t).waitForSelector('#ed .ed-left .item', { timeout: 20000 });
check(await P(t).evaluate(() => location.hash === '#edit' && window.deck.editing), 'the app did not open in the editor');
await fileMenu(t);
check(await P(t).isVisible('#ed .menu >> text=Set up GitHub sync…'), 'File menu has no “Set up GitHub sync…”');
check(!(await P(t).isVisible('#ed .menu >> text=Export presentation')), 'the tablet’s File menu offers “Export presentation”, which only the computer can make');
await t.shot('android-menu');

// 2. Set it up: a wrong token is refused, the right one fetches the computer's deck and model.
await P(t).click('#ed .menu >> text=Set up GitHub sync…'); await P(t).waitForTimeout(300);
await t.shot('android-settings');
const fill = async (token) => {
  const inputs = P(t).locator('#ed .ed-modal input');
  await inputs.nth(0).fill('https://github.com/me/Waypoint'); await inputs.nth(2).fill(token);
};
await fill('wrong'); await P(t).click('#ed .ed-modal >> text=Go ahead'); await P(t).waitForTimeout(800);
check(await P(t).isVisible('#ed .ed-modal'), 'a refused token closed the settings');
console.log('toast after wrong token:', await P(t).textContent('#toast'));
await fill('good-token');
await reloadAfter(t, () => P(t).click('#ed .ed-modal >> text=Go ahead'));
const got = await P(t).evaluate(() => window.deck.deck.title);
console.log('deck title after first sync:', got);
check(got === 'Made on the computer', 'setting up sync did not bring the computer’s deck');
check(disk.has('waypoint/assets/' + cubeId) && disk.get('waypoint/assets/' + cubeId).equals(cube), 'the model file from GitHub was not saved on the tablet');
await t.browser.close();

// 3. Upload a model on the tablet: it shows, and Sync sends deck + model + index in one commit.
t = await tablet();
await P(t).waitForSelector('#ed .ed-left .item', { timeout: 20000 }); await P(t).waitForTimeout(2500);
await P(t).click('#ed .tab >> text=Scenes'); await P(t).click('#ed .ed-left .item >> text=Shares'); await t.settle(1200);
const [chooser] = await Promise.all([P(t).waitForEvent('filechooser'), P(t).click('#ed .ed-right >> text=+ Model file')]);
await chooser.setFiles(fileURLToPath(new URL('./fixtures/cube.obj', import.meta.url)));   // .pathname gives C:\C:\… on Windows
await P(t).waitForFunction(() => (window.deck.deck.scenes.find((s) => s.id === 'split').objects || []).some((o) => o.type === 'model'), null, { timeout: 60000 });
await P(t).waitForTimeout(2500);
const shown = await P(t).evaluate(() => { const sc = window.deck.deck.scenes.find((s) => s.id === 'split'), k = sc.objects.findIndex((o) => o.type === 'model'), n = window.deck.nodeOf('split', k); return n ? !!n.userData.mover.children[0] : false; });
check(shown, 'the uploaded model is not in the 3D view');
await t.shot('android-model');
const before = refs.main;
await fileMenu(t);
const title = await P(t).textContent('#ed .menu');
console.log('menu says:', title.match(/GitHub sync[^S]*/)[0]);
check(/changes not sent yet/.test(title), 'the File menu does not say changes are waiting');
await P(t).click('#ed .menu >> text=Sync with GitHub now');
await P(t).waitForFunction(() => /In step with GitHub/.test(document.getElementById('toast').textContent), null, { timeout: 20000 }).catch(() => console.log('error: no “In step with GitHub” after Sync now'));
const files = filesAt('main'), newAssets = Object.keys(files).filter((p) => /^assets\/[0-9a-f]{32}$/.test(p) && p !== 'assets/' + cubeId);
const pushedDeck = JSON.parse(fileText('decks/main.json')), idx = JSON.parse(fileText('assets/index.json'));
console.log('commit:', commits.get(refs.main).message, '| new assets', newAssets.length, '| index', Object.keys(idx).length, '| parent ok', commits.get(refs.main).parents[0] === before);
check(refs.main !== before && commits.get(refs.main).parents[0] === before, 'Sync did not add one commit on top of GitHub’s');
check(pushedDeck.scenes.find((s) => s.id === 'split').objects.some((o) => o.type === 'model'), 'the pushed deck does not have the new model');
check(newAssets.length === 1 && blobs.get(files[newAssets[0]]).equals(disk.get('waypoint/' + newAssets[0])), 'the model file was not pushed as saved on the tablet');
check(idx[cubeId] && idx[newAssets[0].slice(7)] && !('here' in idx[newAssets[0].slice(7)]), 'assets/index.json was not merged properly');
check(/\n  "scenes"/.test(fileText('decks/main.json')), 'the deck was not written in the same layout as the computer’s');

// 4. Both sides change the deck: it asks, and “Keep the version on GitHub” takes the computer's.
commitFiles({ 'decks/main.json': JSON.stringify(Object.assign({}, pushedDeck, { title: 'Changed again on the computer' }), null, 2) + '\n' }, 'computer again');
await P(t).evaluate(() => { window.deck.deck.title = 'Changed on the tablet'; });
await P(t).click('#ed .tab >> text=Stops'); await P(t).click('#ed .ed-left .stoprow >> nth=2'); await P(t).waitForTimeout(400);
await P(t).locator('#ed .ed-right input[type=text]').first().fill('Renamed on the tablet'); await P(t).locator('#ed .ed-right input[type=text]').first().dispatchEvent('change');
await P(t).waitForTimeout(1800);
await fileMenu(t); await P(t).click('#ed .menu >> text=Sync with GitHub now');
await P(t).waitForSelector('#ed .ed-modal >> text=The deck changed in two places', { timeout: 15000 }).catch(() => console.log('error: no question when both sides changed the deck'));
await t.shot('android-conflict');
await P(t).click('#ed .ed-modal >> text=Keep the version on GitHub');
await reloadAfter(t, () => P(t).click('#ed .ed-modal >> text=Go ahead'));
const kept = await P(t).evaluate(() => window.deck.deck.title);
console.log('after keeping GitHub’s:', kept);
check(kept === 'Changed again on the computer', 'keeping GitHub’s version did not load it');

// 5. Both change again, and this time “Keep the tablet’s version” sends the tablet's deck on top.
// The app checks GitHub by itself 1.5 s after it opens (src/android.js). Let that finish first: if GitHub changes
// while it is pending, it fetches the computer's deck and reloads under the edit below (edits apply on Enter or on
// leaving the box, not per key, so the rename is not on the tablet yet when it decides).
const opened = await P(t).evaluate(() => performance.timeOrigin);
for (let waited = 0; ; waited += 100) {
  let at = 0; try { at = Date.parse(JSON.parse(disk.get('waypoint/sync.json').toString()).syncedAt); } catch (err) { /* not yet */ }
  if (at > opened) break;
  if (waited > 15000) { console.log('error: the app did not check GitHub after it opened'); break; }
  await new Promise((r) => setTimeout(r, 100));
}
commitFiles({ 'decks/main.json': JSON.stringify(Object.assign(JSON.parse(fileText('decks/main.json')), { title: 'Computer, third time' }), null, 2) + '\n' }, 'computer once more');
await P(t).click('#ed .tab >> text=Stops'); await P(t).click('#ed .ed-left .stoprow >> nth=3'); await P(t).waitForTimeout(400);
await P(t).locator('#ed .ed-right input[type=text]').first().fill('Tablet wins'); await P(t).locator('#ed .ed-right input[type=text]').first().dispatchEvent('change');
await P(t).waitForTimeout(1800);
await fileMenu(t); await P(t).click('#ed .menu >> text=Sync with GitHub now');
await P(t).waitForSelector('#ed .ed-modal >> text=The deck changed in two places', { timeout: 15000 }).catch(() => console.log('error: no question the second time'));
const head0 = refs.main;
await P(t).click('#ed .ed-modal >> text=Go ahead');
await P(t).waitForFunction(() => /In step with GitHub/.test(document.getElementById('toast').textContent), null, { timeout: 20000 }).catch(() => console.log('error: keeping the tablet’s version did not finish'));
const won = JSON.parse(fileText('decks/main.json'));
console.log('after keeping the tablet’s:', won.stops[3].name, '| on top of the computer’s commit:', commits.get(refs.main).parents[0] === head0);
check(won.stops[3].name === 'Tablet wins' && commits.get(refs.main).parents[0] === head0, 'keeping the tablet’s version did not send it on top of GitHub’s');
console.log('GitHub calls', calls);
console.log(errorsOf(t));
await t.browser.close();
