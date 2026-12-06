// Transitions: pick each kind for the flight into stop 8 and watch it play (fade overlay, scene scale),
// then "Make all previews" fills every stop thumbnail. (The old trans and thumbs checks.)
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900 });
const P = t.page;
await P.waitForTimeout(1500);
await P.click('#btnEdit');
await P.waitForSelector('#ed .trans');
const chips = await P.locator('#ed .trans').count();
console.log('transition chips', chips);
check(chips === (await P.evaluate(() => window.deck.deck.stops.length)) - 1, 'expected one transition chip between each pair of stops');

await P.click('#ed .trans >> nth=6'); await P.waitForTimeout(1500);
const openAll = () => P.evaluate(() => document.querySelectorAll('#ed .ed-right details.sec').forEach((d) => { d.open = true; }));
const kinds = { Fade: 'fade', Pop: 'pop', 'Whip turn': 'turn', Swoop: 'swoop', Straight: 'direct', Cut: 'cut' };
for (const [label, type] of Object.entries(kinds)) {
  await openAll();
  await P.click('#ed .tcard b >> text=' + label);
  const samples = [];
  for (let k = 0; k < 6; k++) {
    await P.waitForTimeout(220);
    samples.push(await P.evaluate(() => { const fx = +getComputedStyle(document.getElementById('fx')).opacity, g = window.deck.groupOf('growth'); return fx.toFixed(2) + '/' + (g ? g.scale.x.toFixed(2) : '-'); }));
  }
  const saved = await P.evaluate(() => window.deck.deck.stops[7].transition);
  console.log(label.padEnd(10), samples.join(' '), '→', JSON.stringify(saved));
  check(saved && saved.type === type, label + ' was not saved as the transition into stop 8');
  if (label === 'Fade') check(samples.some((s) => +s.split('/')[0] > 0.05), 'Fade never faded the view');
  await t.settle(600);
}
await t.shot('trans-panel');

await P.click('#ed .ed-left >> text=Make all previews');
await P.waitForFunction(() => /Done/.test(document.getElementById('toast').textContent), null, { timeout: 180000 }).catch(() => console.log('error: Make all previews never finished'));
const thumbs = await P.evaluate(() => [...document.querySelectorAll('#ed .ed-left .stoprow')].map((r) => !!r.querySelector('img')));
console.log('previews', thumbs.map((x, i) => (i + 1) + (x ? '✓' : '✗')).join(' '));
check(thumbs.length && thumbs.every(Boolean), 'some stops have no preview picture');
await P.evaluate(() => { document.querySelector('#ed .ed-left .list').scrollTop = 0; }); await P.waitForTimeout(200);
await P.screenshot({ path: 'test/out/trans-thumbs.png', clip: { x: 0, y: 150, width: 300, height: 520 } });
console.log(errorsOf(t));
await t.browser.close();
