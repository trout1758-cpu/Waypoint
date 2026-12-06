// Editor basics: opens, the view keeps the window's shape, clicking a stop jumps straight there,
// adding an object, moving it from the panel, undo, and no stray "null" text in the panel.
// (Merges the old ed1, ed4, stop1 and jump checks.)
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1500);
check(await P.evaluate(() => !document.getElementById('btnEdit').hidden), 'Edit button is hidden');
await P.click('#btnEdit');
await P.waitForSelector('#ed .ed-left .item');
await P.waitForTimeout(1200);
await t.shot('ed1-open');
check(!(await P.evaluate(() => /\bnull\b|\bundefined\b|NaN/.test(document.querySelector('#ed .ed-right').textContent))), 'the right panel shows null/undefined/NaN');

// The editor view keeps the window's aspect ratio (no letterbox to 16:9).
const view = await P.evaluate(() => { const r = window.deck.canvas.getBoundingClientRect(); return { w: r.width, h: r.height, aspect: window.deck.camera.aspect }; });
console.log('view', JSON.stringify(view));
check(Math.abs(view.w / view.h - 1440 / 900) < 0.02, 'editor view is not the window shape: ' + (view.w / view.h).toFixed(3));
check(Math.abs(view.aspect - 1440 / 900) < 0.02, 'camera aspect does not match the window: ' + view.aspect);

// Clicking a stop in the list jumps there at once (no flight).
await P.click('#ed .stoprow >> nth=7'); await P.waitForTimeout(80);
const jump = await P.evaluate(() => [window.deck.flying, window.deck.current]);
console.log('80ms after clicking stop 8: flying', jump[0], 'current', jump[1]);
check(!jump[0] && jump[1] === 7, 'clicking stop 8 did not jump straight there');

// Scenes tab → On the platform → Add object → Sphere.
await P.click('#ed .tab >> text=Scenes'); await P.waitForTimeout(300);
await P.click('#ed .ed-left .item >> text=On the platform'); await t.settle(1500);
await P.click('#ed .ed-right >> text=+ Add object'); await P.waitForTimeout(200);
await P.click('#ed .menu >> text=Sphere'); await t.settle(1500);
await t.shot('ed1-added');
const objs = () => P.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'core').objects || []);
const n0 = 7;
const added = await objs();
console.log('lab objects', added.map((o) => o.type).join(','));
check(added.length === n0 + 1 && added[n0].type === 'sphere', 'Sphere was not added to the scene');

const px = P.locator('#ed .ed-right .vec input').first();
await px.fill('0.8'); await px.dispatchEvent('change'); await P.waitForTimeout(800);
const moved = (await objs())[n0].position;
console.log('after move', JSON.stringify(moved));
check(moved && moved[0] === 0.8, 'typing x = 0.8 did not move the object');

await P.click('#ed .ed-top [aria-label="Undo"]'); await P.waitForTimeout(500);
check((await objs())[n0].position[0] !== 0.8, 'first undo did not undo the move');
await P.click('#ed .ed-top [aria-label="Undo"]'); await P.waitForTimeout(800);
check((await objs()).length === n0, 'second undo did not remove the added object');
console.log('status', await P.textContent('#ed .ed-status'));
await t.shot('ed1-undo');
console.log(errorsOf(t));
await t.browser.close();
