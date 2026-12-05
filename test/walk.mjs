// Visits every stop in the preview and screenshots it, printing what each one loads and costs.
// `node test/walk.mjs [tag] [width] [height] [dark 0|1] [mobile 0|1] [only=3,4,5]`. Screenshots: test/out/<tag>-NN.png
import { open, check, errorsOf } from './lib.mjs';
const [,, tag = 'walk', w = '1200', h = '750', dark = '0', mobile = '0', only = ''] = process.argv;
const t = await open({ width: +w, height: +h, dark: dark === '1', mobile: mobile === '1', dpr: mobile === '1' ? 2 : 1, reduce: true });
await t.page.waitForFunction(() => window.deck && window.deck.state().standIns >= 3, null, { timeout: 90000 }).catch(() => console.log('warm timeout'));
const n = await t.page.evaluate(() => window.deck.stops.length);
for (let i = 0; i < n; i++) {
  if (only && !only.split(',').includes(String(i))) continue;
  await t.page.evaluate((k) => window.deck.goTo(k + 1), i);
  await t.settle(900);
  const s = await t.state();
  console.log(String(i).padStart(2), s.name.padEnd(8), 'loaded', JSON.stringify(s.loaded), 'calls', s.calls, 'tris', s.triangles, 'geo', s.geometries, 'tex', s.textures);
  check(s.stop === i, 'did not arrive at stop ' + (i + 1));
  check(s.calls > 0, 'stop ' + (i + 1) + ' drew nothing');
  await t.shot(tag + '-' + String(i).padStart(2, '0'));
}
console.log(errorsOf(t));
await t.browser.close();
