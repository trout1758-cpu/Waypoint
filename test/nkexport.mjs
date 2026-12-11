// The NK deck as the file Monday's talk runs from: exported, opened from disk with the network blocked, and walked
// stop by stop beside Preview. Prints, per stop: triangles, frames per second in Preview and in the export, and how
// far the export's picture is from Preview's. Screenshots: test/out/nkx-NN.png (the export).
// Needs the deck's files in assets/ (git does not track them).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { open, check, errorsOf } from './lib.mjs';
import { exportDeck } from '../tools/export.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/');
const deck = JSON.parse(readFileSync(root + 'decks/nk.json', 'utf8'));
const build = (file) => execFileSync(process.execPath, [root + 'build.mjs'], { cwd: root, env: { ...process.env, QUIET: '1', ...(file ? { DECK: file } : {}) } });
build('decks/nk.json');
process.on('exit', () => build(null));   // put the default deck back, pass or fail

// ---- the file
const x = await exportDeck({ deckPath: root + 'decks/nk.json', outPath: root + 'test/out/nk-export.html' });
const mb = x.bytes / 1048576;
console.log('export:', mb.toFixed(1), 'MB,', x.assets, 'files,', (x.ms / 1000).toFixed(1), 's');
check(mb < 12, 'the NK export is ' + mb.toFixed(1) + ' MB; the target is under 12');

// Every model in every loaded scene has its meshes (or 30 s pass).
const modelsIn = (t) => t.page.evaluate(async () => {
  const empty = () => {
    const out = [];
    for (const id of window.deck.state().loaded) {
      const sc = window.deck.deck.scenes.find((s) => s.id === id);
      (sc ? sc.objects : []).forEach((o, k) => {
        if (o.type !== 'model') return;
        const n = window.deck.nodeOf(id, k); let m = 0;
        if (n) n.traverse((c) => { if (c.isMesh) m++; });
        if (!m) out.push(id + ' › ' + (o.name || o.id));
      });
    }
    return out;
  };
  for (let w = 0; w < 120; w++) { if (!empty().length) return []; await new Promise((r) => setTimeout(r, 250)); }
  return empty();
});
const frames = (t, n) => t.page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

async function walk(t, label) {
  const rows = [];
  await t.settle(600);
  for (let i = 0; i < deck.stops.length; i++) {
    await t.page.evaluate((k) => window.deck.goTo(k + 1), i);
    await t.settle(300);
    const empty = await modelsIn(t);
    check(!empty.length, label + ': at stop ' + (i + 1) + ' these models never arrived: ' + empty.join(', '));
    await frames(t, 30);   // a stop's sideways offset eases in over a few frames
    await t.page.waitForTimeout(1100);   // let the stop settle before the screenshot
    const s = await t.state();
    check(s.stop === i, label + ': did not arrive at stop ' + (i + 1));
    const png = await t.page.screenshot(label === 'export' ? { path: root + 'test/out/nkx-' + String(i + 1).padStart(2, '0') + '.png' } : {});
    rows.push({ tris: s.triangles, calls: s.calls, png: png.toString('base64') });
  }
  return rows;
}

const size = { width: 1600, height: 1000, dark: true, reduce: true };
const pv = await open(size);
const preview = await walk(pv, 'preview');

let blocked = 0;
const ex = await open({ ...size, url: 'file:///' + x.outPath, before: (page) => page.route(/^https?:\/\//, (r) => { blocked++; r.abort(); }) });
const exported = await walk(ex, 'export');
check(blocked === 0, 'the export asked the network for ' + blocked + ' thing(s)');
check(!ex.logs.some((l) => /failed to load|Could not load/.test(l)), 'a model failed to load in the export:\n' + ex.logs.filter((l) => /failed to load|Could not load/.test(l)).join('\n'));

// How different each stop looks: both screenshots shrunk to 400×250, mean difference per channel (0–255).
const diffs = await pv.page.evaluate(async (pairs) => {
  const load = (b64) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + b64; });
  const c = document.createElement('canvas'); c.width = 400; c.height = 250;
  const g = c.getContext('2d', { willReadFrequently: true });
  const px = async (b64) => { g.drawImage(await load(b64), 0, 0, 400, 250); return g.getImageData(0, 0, 400, 250).data; };
  const out = [];
  for (const [a, b] of pairs) {
    const A = await px(a), B = await px(b); let sum = 0, n = 0;
    for (let i = 0; i < A.length; i += 4) { sum += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); n += 3; }
    out.push(sum / n);
  }
  return out;
}, preview.map((p, i) => [p.png, exported[i].png]));

// No speed column: the checks draw on the processor and Waypoint draws only when something moves, so a frame count
// here says nothing about speed on a real graphics card. Measure that by opening the export on the machine itself.
console.log('stop  name                                   triangles  differs');
deck.stops.forEach((st, i) => {
  console.log(String(i + 1).padStart(4), ' ', (st.name || '').slice(0, 36).padEnd(36), String(exported[i].tris).padStart(10), diffs[i].toFixed(2).padStart(9));
  check(diffs[i] < 4, 'stop ' + (i + 1) + ' (' + st.name + ') looks different in the export: mean difference ' + diffs[i].toFixed(2) + ' of 255');
});
console.log('preview: ' + errorsOf(pv));
console.log('export: ' + errorsOf(ex));
await pv.browser.close();
await ex.browser.close();
