import { open } from '../lib.mjs';
const t = await open({ width: 1600, height: 960, reduce: false });
const P = t.page;
await P.waitForTimeout(1000);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(800);
await P.click('#ed .ed-left .item >> nth=3'); await t.settle(600);
await P.mouse.click(800, 500); await P.keyboard.press('Tab'); await P.waitForTimeout(300);
// title text box with glow, then copy to next stop and move it there
await P.keyboard.press('t'); await P.keyboard.type('Morphing title'); await P.keyboard.press('Escape');
await P.click('#ed .ed-right >> text=Copy to the next stop'); await P.waitForTimeout(200);
await P.keyboard.press('Escape'); await P.keyboard.press('a'); await P.waitForTimeout(200); await P.keyboard.press('Escape');
await t.shot('e2d2-stop4');
await P.click('#ed .ed-left .item >> nth=4'); await t.settle(600);
// move the copied title on stop 5
const b = await P.evaluate(() => { const e = document.querySelector('#overlay .ov-el.t-text'); const r = e.getBoundingClientRect(); return [r.x + 20, r.y + 10]; });
await P.mouse.move(b[0], b[1]); await P.mouse.down(); await P.mouse.move(b[0] + 250, b[1] - 150, { steps: 8 }); await P.mouse.up();
await P.waitForTimeout(200); await t.shot('e2d2-stop5');
console.log(JSON.stringify(await P.evaluate(() => [3, 4].map((k) => (window.deck.deck.stops[k].overlay || []).map((x) => [x.id, x.type, x.x, x.y])))));
await P.click('#ed .ed-left .item >> nth=3'); await t.settle(400);
await P.click('#ed .ed-top >> text=Present'); await t.settle(1500);
await P.keyboard.press('ArrowRight'); await P.waitForTimeout(700); await t.shot('e2d2-mid');
await t.settle(1500); await t.shot('e2d2-end');
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
