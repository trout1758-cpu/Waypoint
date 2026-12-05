import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1000);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(800);
await P.click('#ed .ed-left .item >> nth=3'); await t.settle(800);
await t.shot('e2d-3d-stop');
await P.mouse.click(700, 500); await P.keyboard.press('Tab'); await P.waitForTimeout(500);
await t.shot('e2d-2d');
await P.keyboard.press('t'); await P.waitForTimeout(300);
await P.keyboard.type('Hello slide');
await P.keyboard.press('Escape'); await P.keyboard.press('Escape'); await P.waitForTimeout(300);
await P.keyboard.press('r'); await P.waitForTimeout(300);
await t.shot('e2d-items');
console.log(JSON.stringify(await P.evaluate(() => window.deck.deck.stops[3].overlay)));
// drag the rectangle
const box = await P.evaluate(() => { const e = document.querySelector('#overlay .ov-el.t-rect'); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; });
await P.mouse.move(box[0], box[1]); await P.mouse.down(); await P.mouse.move(box[0] + 100, box[1] + 40, { steps: 6 }); await P.mouse.up();
// resize via se handle
const hd = await P.evaluate(() => { const e = document.querySelector('.ov-ui [data-h="se"]'); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
await P.mouse.move(hd[0], hd[1]); await P.mouse.down(); await P.mouse.move(hd[0] + 60, hd[1] + 30, { steps: 5 }); await P.mouse.up();
await P.waitForTimeout(300); await t.shot('e2d-moved');
console.log(JSON.stringify(await P.evaluate(() => window.deck.deck.stops[3].overlay.map((x) => [x.type, x.x, x.y, x.w, x.h]))));
await P.keyboard.press('Control+z'); await P.waitForTimeout(200);
console.log('after undo', JSON.stringify(await P.evaluate(() => window.deck.deck.stops[3].overlay.map((x) => [x.type, x.x, x.y, x.w, x.h]))));
await P.click('#ed .pan >> nth=0'); await P.click('#ed .pan >> nth=1'); await P.waitForTimeout(400); await t.shot('e2d-folded');
await P.click('#ed .ed-top >> text=Present'); await t.settle(1500); await t.shot('e2d-present');
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
