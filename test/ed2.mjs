// Editor, part two: saving a stop's camera view, showing a nested scene without its surroundings,
// placing a nested scene by clicking a spot on its parent, File → Save a copy, and back to Preview.
// (From the old ed2 and ed3 checks.)
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1500);
await P.click('#btnEdit');
await P.waitForSelector('#ed .ed-left .item');

// Stop 2 (Earth): drag in the view, then save that as the stop's camera.
await P.click('#ed .ed-left .item >> nth=1'); await t.settle(1200);
const cam0 = await P.evaluate(() => JSON.stringify(window.deck.deck.stops[1].camera));
await P.mouse.move(800, 450); await P.mouse.down(); await P.mouse.move(650, 400, { steps: 6 }); await P.mouse.up();
await P.click('#ed .ed-right >> text=Save this camera view'); await P.waitForTimeout(400);
const cam1 = await P.evaluate(() => JSON.stringify(window.deck.deck.stops[1].camera));
console.log('stop 2 camera', cam0, '→', cam1);
check(cam0 !== cam1, 'Save this camera view did not change the stop camera');
await t.shot('ed2-stop-earth');

// Lab sits inside City inside Earth: hide the surroundings.
await P.click('#ed .tab >> text=Scenes'); await P.click('#ed .ed-left .item >> text=Lab'); await t.settle(1500);
await P.click('#ed .ed-right button[title="Show or hide the scenes this one sits inside"]'); await P.waitForTimeout(800);
const vis = await P.evaluate(() => ['earth', 'city', 'lab'].map((id) => { const g = window.deck.groupOf(id); return g ? g.visible : null; }));
console.log('visible earth/city/lab', JSON.stringify(vis));
check(vis[2] === true && (vis[0] === false || vis[1] === false), 'Hide surroundings did not hide Earth/City');
await t.shot('ed2-lab-alone');
await P.click('#ed .ed-right button[title="Show or hide the scenes this one sits inside"]'); await P.waitForTimeout(400);

// Place City by clicking a spot on Earth.
await P.click('#ed .ed-left .item >> text=City'); await t.settle(1500);
await P.evaluate(() => { const d = [...document.querySelectorAll('#ed .ed-right details.sec')].find((x) => /Where it is/i.test(x.querySelector('summary').textContent)); if (d) d.open = true; });
await P.click('#ed .ed-right >> text=Click a spot on Earth'); await t.settle(1800);
await t.shot('ed2-pick-before');
const before = await P.evaluate(() => JSON.stringify(window.deck.deck.scenes.find((s) => s.id === 'city').place));
const r = await P.evaluate(() => { const b = window.deck.canvas.getBoundingClientRect(); return [b.x + b.width * 0.62, b.y + b.height * 0.35]; });
await P.mouse.click(r[0], r[1]); await P.waitForTimeout(1200);
const after = await P.evaluate(() => JSON.stringify(window.deck.deck.scenes.find((s) => s.id === 'city').place));
console.log('city place changed:', before !== after);
check(before !== after, 'clicking a spot on Earth did not move City');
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
