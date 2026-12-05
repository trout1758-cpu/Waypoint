import { open } from './lib.mjs';
const A = await open({ width: 1280, height: 760, reduce: true, before: (p) => p.addInitScript(() => localStorage.setItem('waypoint-preview-stats', '1')) });
await A.settle(600);
await A.page.keyboard.press('ArrowRight'); await A.settle(900); await A.shot('v1-a');
await A.page.click('#btnOverview'); await A.page.waitForTimeout(400); await A.shot('v1-grid');
await A.page.click('.pt-card >> nth=4'); await A.settle(600); await A.shot('v1-c');
console.log(await A.page.evaluate(() => [...document.querySelectorAll('.tools button')].filter((b) => !b.hidden).map((b) => b.title)));
console.log(A.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'ok');
await A.browser.close();
