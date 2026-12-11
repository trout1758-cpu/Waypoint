// The editor by touch, on a tablet-sized screen with real touch events: two fingers slide and zoom the view,
// a finger drags a text item, a double tap starts typing in it, and "Move later" reorders stops without a keyboard.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1138, height: 712, mobile: true, reduce: true, hash: '#edit' });
const P = t.page, cdp = await P.context().newCDPSession(P);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
async function gesture(from, to, steps = 8) {
  await touch('touchStart', from);
  for (let k = 1; k <= steps; k++) await touch('touchMove', from.map((p, j) => [p[0] + (to[j][0] - p[0]) * k / steps, p[1] + (to[j][1] - p[1]) * k / steps]));
  await touch('touchEnd', []);
  await P.waitForTimeout(300);
}
await P.waitForSelector('#ed .ed-left .item', { timeout: 20000 });
await P.click('#ed .ed-left .stoprow >> nth=1'); await t.settle(800);
const view = await P.evaluate(() => { const r = window.deck.canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });

// Two fingers moving together slide the view; spreading them zooms.
const rig0 = await P.evaluate(() => ((c) => ({ focus: c.camera.focus, zoom: c.camera.zoom }))(window.deck.cameraSettings()));
await gesture([[view.x - 60, view.y], [view.x + 60, view.y]], [[view.x - 60 + 120, view.y + 50], [view.x + 60 + 120, view.y + 50]]);
const rig1 = await P.evaluate(() => ((c) => ({ focus: c.camera.focus, zoom: c.camera.zoom }))(window.deck.cameraSettings()));
console.log('focus', JSON.stringify(rig0.focus), '→', JSON.stringify(rig1.focus));
check(JSON.stringify(rig0.focus) !== JSON.stringify(rig1.focus), 'two fingers did not slide the view');
await gesture([[view.x - 40, view.y], [view.x + 40, view.y]], [[view.x - 140, view.y], [view.x + 140, view.y]]);
const rig2 = await P.evaluate(() => ((c) => ({ focus: c.camera.focus, zoom: c.camera.zoom }))(window.deck.cameraSettings()));
console.log('zoom', rig1.zoom, '→', rig2.zoom);
check(rig2.zoom < rig1.zoom, 'spreading two fingers did not zoom in');

// A finger drags the title; a double tap starts typing.
const title = P.locator('#overlay .ov-el[data-type="text"]').first();
const id = await title.getAttribute('data-id');
const b = await title.boundingBox();
const it0 = await P.evaluate((id) => window.deck.deck.stops[1].overlay.find((o) => o.id === id), id);
await gesture([[b.x + b.width / 2, b.y + b.height / 2]], [[b.x + b.width / 2 + 80, b.y + b.height / 2 - 40]]);
const it1 = await P.evaluate((id) => window.deck.deck.stops[1].overlay.find((o) => o.id === id), id);
console.log('text item', it0.x.toFixed(1), it0.y.toFixed(1), '→', it1.x.toFixed(1), it1.y.toFixed(1));
check(it1.x > it0.x + 3 && it1.y < it0.y - 2, 'dragging a text item with a finger did not move it');
const b2 = await title.boundingBox(), c = [b2.x + b2.width / 2, b2.y + b2.height / 2];
await touch('touchStart', [c]); await touch('touchEnd', []); await P.waitForTimeout(120);
await touch('touchStart', [[c[0] + 7, c[1] + 5]]); await touch('touchEnd', []); await P.waitForTimeout(300);
const typing = await P.evaluate(() => !!document.querySelector('#overlay .ov-text[contenteditable]'));
check(typing, 'a double tap (fingers a few pixels apart) did not start typing');
await t.shot('touch-typing');
await P.keyboard.press('Escape'); await P.waitForTimeout(200);

// Move a stop later from its panel (no keyboard, no mouse drag).
await P.click('#ed .ed-left .stoprow >> nth=2'); await P.waitForTimeout(400);
const name0 = await P.evaluate(() => JSON.stringify(window.deck.deck.stops[2]));
await P.tap('#ed .ed-right >> text=Move later'); await P.waitForTimeout(500);
check((await P.evaluate(() => JSON.stringify(window.deck.deck.stops[3]))) === name0, 'Move later did not move the stop');
await t.shot('touch-moved');
console.log(errorsOf(t));
await t.browser.close();
