import { open } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1200);
console.log('migrated stop 4:', JSON.stringify(await P.evaluate(() => { const s = window.deck.deck.stops[3]; return { name: s.name, title: s.title, overlay: (s.overlay || []).map((x) => [x.style, x.text.slice(0, 18), x.x, x.y]), offset: s.offset }; })));
await t.shot('s1-present');
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(800);
await P.click('#ed .ed-left .item >> nth=3'); await t.settle(800);
await t.shot('s1-stop');
const tt = await P.evaluate(() => { const e = [...document.querySelectorAll('#overlay .ov-el')].find((x) => /researchers/.test(x.textContent)); const r = e.getBoundingClientRect(); return [r.x + 40, r.y + r.height / 2]; });
await P.mouse.click(tt[0], tt[1]); await P.waitForTimeout(400);
await t.shot('s1-selected');
await P.mouse.move(tt[0], tt[1]); await P.mouse.down(); await P.mouse.move(tt[0] + 120, tt[1] - 200, { steps: 6 }); await P.mouse.up(); await P.waitForTimeout(300);
await P.mouse.dblclick(tt[0] + 120, tt[1] - 200); await P.waitForTimeout(200); await P.keyboard.press('Control+End'); await P.keyboard.type('!'); await P.keyboard.press('Escape'); await P.keyboard.press('Escape');
console.log('after edit:', JSON.stringify(await P.evaluate(() => (window.deck.deck.stops[3].overlay || []).map((x) => [x.style, x.text.slice(0, 40), x.x, x.y]))));
await P.click('#ed .ed-right button:has-text("Text ▾")'); await P.click('#ed .menu button:has-text("Heading")'); await P.waitForTimeout(300);
await P.keyboard.type('A new heading'); await P.keyboard.press('Escape'); await P.waitForTimeout(300);
await t.shot('s1-heading');
// edit the Heading style colour via the style box
await P.keyboard.press('Escape');
// toggle an object off at this stop (lab has no objects; use mechanism stop later)
await P.click('#ed .tab >> text=Scenes'); await P.click('#ed .ed-left .item >> text=SN2 reaction'); await t.settle(800);
await t.shot('s1-scene');
await P.click('#ed .tab >> text=Stops'); await P.click('#ed .ed-left .item >> nth=13'); await t.settle(800);
await t.shot('s1-mechstop');
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
