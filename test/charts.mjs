// Line chart and donut chart objects growing in.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1280, height: 800, reduce: false, hash: '#stop-12' });
const P = t.page;
await t.settle(800);
await P.evaluate(() => { const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'mechanism');
  sc.objects = [{ type: 'linechart', values: [0.4, 0.9, 0.7, 1.5, 2.1], labels: '2021, 2022, 2023, 2024, 2025', width: 3, position: [0, 0, -1.4], appear: { from: 1, style: 'grow' } },
    { type: 'donut', values: [45, 30, 25], lift: true, radius: 0.9, position: [2.2, 0, 1.4], appear: { from: 1, style: 'grow' } }];
  window.deck.setDeck(d, ['mechanism']); });
await P.waitForTimeout(800);
await P.keyboard.press('ArrowRight'); await P.waitForTimeout(1100); await t.shot('charts-mid');
await t.settle(1500); await t.shot('charts-done');
console.log(errorsOf(t));
await t.browser.close();
