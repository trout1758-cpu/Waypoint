import { open } from '../lib.mjs';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('/opt/npm-tools/node_modules/sharp');
const [,, tag = 'd', w = '1200', h = '750', dark = '0', mobile = '0', only = ''] = process.argv;
const t = await open({ width: +w, height: +h, dark: dark === '1', mobile: mobile === '1', dpr: mobile === '1' ? 2 : 1, reduce: true });
await t.page.waitForFunction(() => window.deck && window.deck.state().standIns >= 3, null, { timeout: 90000 }).catch(() => console.log('warm timeout'));
const names = [], n = await t.page.evaluate(() => window.deck.stops.length);
for (let i = 0; i < n; i++) {
  if (only && !only.split(',').includes(String(i))) continue;
  await t.page.evaluate((k) => window.deck.goTo(k + 1), i);
  await t.settle(900);
  const s = await t.state();
  console.log(String(i).padStart(2), s.name.padEnd(8), 'loaded', JSON.stringify(s.loaded), 'calls', s.calls, 'tris', s.triangles, 'geo', s.geometries, 'tex', s.textures);
  const f = tag + '-' + String(i).padStart(2, '0'); names.push(f); await t.shot(f);
}
console.log(t.logs.filter((l) => !/ReadPixels/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
const tall = +h > +w, cols = tall ? 4 : 2, rows = tall ? 1 : 2, per = cols * rows, cw = tall ? 360 : 720, ch = Math.round(cw * +h / +w);
for (let p = 0; p * per < names.length; p++) {
  const tiles = await Promise.all(names.slice(p * per, p * per + per).map(async (nm, j) => ({ input: await sharp('test/out/' + nm + '.png').resize(cw, ch).toBuffer(), left: (j % cols) * cw, top: Math.floor(j / cols) * ch })));
  await sharp({ create: { width: cols * cw, height: rows * ch, channels: 3, background: '#888' } }).composite(tiles).png().toFile('test/out/sheet-' + tag + '-' + p + '.png');
}
