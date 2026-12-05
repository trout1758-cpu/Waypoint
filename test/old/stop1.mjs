import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900 });
await t.page.waitForTimeout(1500);
await t.page.click('#btnEdit'); await t.page.waitForSelector('#ed .trans');
console.log('null text in panel:', await t.page.evaluate(() => /\bnull\b/.test(document.querySelector('#ed .ed-right').textContent)));
console.log(t.logs.filter((l) => !/ReadPixels/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
