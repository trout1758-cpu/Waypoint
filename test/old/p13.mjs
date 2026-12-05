import { open } from '../lib.mjs';
const t = await open({ width: 1280, height: 800, reduce: false, hash: '#stop-12' });
const P = t.page;
await t.settle(800);
await P.keyboard.press('ArrowRight'); await t.settle(1800); await t.shot('p13-attack');
await P.keyboard.press('ArrowRight'); await t.settle(1500); await t.shot('p13-ts');
await P.keyboard.press('End'); await t.settle(1500); await t.shot('p13-end');
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
