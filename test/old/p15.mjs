import { open } from '../lib.mjs';
const t = await open({ width: 1280, height: 800, reduce: false, hash: '#stop-8' });
const P = t.page;
await t.settle(800);
await P.evaluate(() => { const d = window.deck.deck; d.stops[8].mood = '#F6D9C8'; d.theme = { grid: false, route: false }; window.deck.setDeck(d, []); });
await P.keyboard.press('ArrowRight'); await t.settle(2500); await t.shot('p15-mood');
await P.keyboard.press('ArrowRight'); await t.settle(2500); await t.shot('p15-after');
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
