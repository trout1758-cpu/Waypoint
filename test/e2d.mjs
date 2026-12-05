// The 2D layer in the editor: add a rectangle from the Shape menu, drag it, resize it by a corner handle,
// undo, copy it to the next stop, fold both panels, then preview. (The old e2d check, updated for the menus that replaced the t/r keys.)
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1000);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(800);
await P.click('#ed .ed-left .item >> nth=3'); await t.settle(800);
const items = () => P.evaluate(() => (window.deck.deck.stops[3].overlay || []).map((x) => ({ type: x.type, x: x.x, y: x.y, w: x.w, h: x.h })));
const n0 = (await items()).length;

await P.click('#ed .ed-right button:has-text("Shape ▾")'); await P.click('#ed .menu button:has-text("Rectangle")'); await P.waitForTimeout(400);
const rect0 = (await items()).find((x) => x.type === 'rect');
check(rect0 && (await items()).length === n0 + 1, 'Shape → Rectangle did not add a rectangle');
await t.shot('e2d-added');

// Drag the rectangle.
const box = await P.evaluate(() => { const r = document.querySelector('#overlay .ov-el.t-rect').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
await P.mouse.move(box[0], box[1]); await P.mouse.down(); await P.mouse.move(box[0] + 100, box[1] + 40, { steps: 6 }); await P.mouse.up(); await P.waitForTimeout(200);
const rect1 = (await items()).find((x) => x.type === 'rect');
check(rect1.x > rect0.x && rect1.y > rect0.y, 'dragging the rectangle did not move it');

// Resize from the bottom-right handle.
const hd = await P.evaluate(() => { const e = document.querySelector('.ov-ui [data-h="se"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
check(hd, 'no corner handle on the selected rectangle');
if (hd) { await P.mouse.move(hd[0], hd[1]); await P.mouse.down(); await P.mouse.move(hd[0] + 60, hd[1] + 30, { steps: 5 }); await P.mouse.up(); }
await P.waitForTimeout(300); await t.shot('e2d-moved');
const rect2 = (await items()).find((x) => x.type === 'rect');
console.log('rect', JSON.stringify([rect0, rect1, rect2]));
check(rect2.w > rect1.w && rect2.h > rect1.h, 'dragging the corner handle did not resize');

await P.keyboard.press('Control+z'); await P.waitForTimeout(200);
const rect3 = (await items()).find((x) => x.type === 'rect');
console.log('after undo', JSON.stringify(rect3));
check(rect3 && Math.abs(rect3.w - rect1.w) < 0.01, 'undo did not take back the resize');

// Copy to the next stop: same id there, so it glides between the two stops.
await P.evaluate(() => document.querySelectorAll('#ed .ed-right details.sec').forEach((d) => { d.open = true; }));
await P.click('#ed .ed-right button:has-text("Copy to the next stop")'); await P.waitForTimeout(300);
const ids = await P.evaluate(() => [3, 4].map((k) => (window.deck.deck.stops[k].overlay || []).filter((x) => x.type === 'rect').map((x) => x.id)));
console.log('rect ids on stops 4 and 5', JSON.stringify(ids));
check(ids[0].length === 1 && ids[1].includes(ids[0][0]), 'Copy to the next stop did not put the same rectangle on stop 5');

// Fold both panels: the view grows, keeping the window's shape.
await P.click('#ed .pan >> nth=0'); await P.click('#ed .pan >> nth=1'); await P.waitForTimeout(400); await t.shot('e2d-folded');
await P.click('#ed .ed-top >> text=Preview'); await t.settle(1500); await t.shot('e2d-preview');
console.log(errorsOf(t));
await t.browser.close();
