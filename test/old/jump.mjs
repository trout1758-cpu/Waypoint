import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900 });
await t.page.waitForTimeout(1500);
await t.page.click('#btnEdit'); await t.page.waitForSelector('#ed .trans');
await t.page.click('#ed .stoprow >> nth=7');
await t.page.waitForTimeout(80);
console.log('flying 80ms after click:', await t.page.evaluate(() => window.deck.flying), 'stop', await t.page.evaluate(() => window.deck.current));
console.log(t.logs.filter((l) => !/ReadPixels/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
