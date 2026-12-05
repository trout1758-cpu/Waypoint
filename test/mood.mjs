// A stop's mood colour tints the sky, then fades back on the next stop. Grid and route line turned off.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1280, height: 800, reduce: false, hash: '#stop-8' });
const P = t.page;
await t.settle(800);
await P.evaluate(() => { const d = window.deck.deck; d.stops[8].mood = '#F6D9C8'; d.theme = { grid: false, route: false }; window.deck.setDeck(d, []); });
await P.keyboard.press('ArrowRight'); await t.settle(2500); await t.shot('mood-mood');
await P.keyboard.press('ArrowRight'); await t.settle(2500); await t.shot('mood-after');
console.log(errorsOf(t));
await t.browser.close();
