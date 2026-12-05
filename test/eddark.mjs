// The editor in dark mode.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true, dark: true });
await t.page.waitForTimeout(1500);
await t.page.click('#btnEdit');
await t.page.waitForSelector('#ed .ed-left .item');
await t.page.click('#ed .ed-left .item >> nth=2'); await t.settle(1800);
await t.shot('ed-dark');
console.log(errorsOf(t));
await t.browser.close();
