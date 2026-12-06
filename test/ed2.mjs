// Editor, part two: saving a stop's camera view, showing a nested scene without its surroundings,
// placing a nested scene by clicking a spot on its parent, File → Save a copy, and back to Preview.
// (From the old ed2 and ed3 checks.)
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1500);
await P.click('#btnEdit');
await P.waitForSelector('#ed .ed-left .item');

// Stop 2 (Shapes): drag in the view, then save that as the stop's camera.
await P.click('#ed .ed-left .item >> nth=1'); await t.settle(1200);
const cam0 = await P.evaluate(() => JSON.stringify(window.deck.deck.stops[1].camera));
await P.mouse.move(800, 450); await P.mouse.down(); await P.mouse.move(650, 400, { steps: 6 }); await P.mouse.up();
await P.click('#ed .ed-right >> text=Save this camera view'); await P.waitForTimeout(400);
const cam1 = await P.evaluate(() => JSON.stringify(window.deck.deck.stops[1].camera));
console.log('stop 2 camera', cam0, '→', cam1);
check(cam0 !== cam1, 'Save this camera view did not change the stop camera');
await t.shot('ed2-stop-shapes');

// “On the platform” sits inside “On the pedestal” inside Shapes: hide the surroundings.
await P.click('#ed .tab >> text=Scenes'); await P.click('#ed .ed-left .item >> text=On the platform'); await t.settle(1500);
await P.click('#ed .ed-right button[title="Show or hide the scenes this one sits inside"]'); await P.waitForTimeout(800);
const vis = await P.evaluate(() => ['shapes', 'inside', 'core'].map((id) => { const g = window.deck.groupOf(id); return g ? g.visible : null; }));
console.log('visible shapes/inside/core', JSON.stringify(vis));
check(vis[2] === true && (vis[0] === false || vis[1] === false), 'Hide surroundings did not hide the outer scenes');
await t.shot('ed2-lab-alone');
await P.click('#ed .ed-right button[title="Show or hide the scenes this one sits inside"]'); await P.waitForTimeout(400);

// Place “On the pedestal” by clicking a spot in Shapes.
await P.click('#ed .ed-left .item >> text=On the pedestal'); await t.settle(1500);
await P.evaluate(() => { const d = [...document.querySelectorAll('#ed .ed-right details.sec')].find((x) => /Where it is/i.test(x.querySelector('summary').textContent)); if (d) d.open = true; });
await P.click('#ed .ed-right >> text=Click a spot on Shapes'); await t.settle(1800);
await t.shot('ed2-pick-before');
const before = await P.evaluate(() => JSON.stringify(window.deck.deck.scenes.find((s) => s.id === 'inside').place));
// Aim at the sphere in Shapes, so the click lands on the scene's surface.
const r = await P.evaluate(() => { const D = window.deck, n = D.nodeOf('shapes', 1), v = n.getWorldPosition(new D.THREE.Vector3()).project(D.camera), b = D.canvas.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; });
await P.mouse.click(r[0], r[1]); await P.waitForTimeout(1200);
const after = await P.evaluate(() => JSON.stringify(window.deck.deck.scenes.find((s) => s.id === 'inside').place));
console.log('inside place changed:', before !== after);
check(before !== after, 'clicking a spot in Shapes did not move the nested scene');
await t.shot('ed2-pick-after');

// File → Save a copy: without a downloads service it shows the deck as text.
await P.click('#ed .ed-top >> text=File'); await P.click('#ed .menu >> text=Save a copy to this computer'); await P.waitForTimeout(500);
const text = await P.evaluate(() => { const a = document.querySelector('#ed .ed-modal textarea'); return a ? a.value : ''; });
check(/"stops"/.test(text), 'Save a copy did not show the deck text');
await P.keyboard.press('Escape');

// Back to Preview.
await P.click('#ed .ed-top >> text=Preview'); await t.settle(1200);
const editing = await P.evaluate(() => window.deck.editing);
console.log('editing after Preview:', editing, JSON.stringify((await t.state()).stop));
check(!editing, 'still editing after pressing Preview');
await t.shot('ed2-preview');
console.log(errorsOf(t));
await t.browser.close();
