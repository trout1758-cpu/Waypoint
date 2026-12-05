import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1200);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(800);
await P.click('#ed .ed-left .item >> nth=11'); await t.settle(800);
await P.screenshot({ path: 'test/out/p3-stop.png', fullPage: false });
// scroll inspector to the caption/notes part
await P.evaluate(() => { const r = document.querySelector('#ed .ed-right'); r.scrollTop = 420; });
await P.waitForTimeout(200); await t.shot('p3-stop-fields');
await P.click('#ed .tab >> text=Scenes'); await P.waitForTimeout(300);
await P.click('#ed .ed-left .item >> text=SN2 reaction'); await t.settle(1200);
await P.click('#ed .ed-right >> text=+ Add object'); await P.waitForTimeout(300);
await t.shot('p3-menu');
await P.click('#ed .menu >> text=Molecule'); await t.settle(1200);
await t.shot('p3-molecule');
await P.click('#ed .ed-right >> text=Scenes'); 
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
