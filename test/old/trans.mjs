import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900 });
await t.page.waitForTimeout(1500);
await t.page.click('#btnEdit');
await t.page.waitForSelector('#ed .trans');
console.log('chips', await t.page.locator('#ed .trans').count());
// transition into stop 8 (mice), from city
await t.page.click('#ed .trans >> nth=6'); await t.page.waitForTimeout(1500);
for (const kind of ['Fade', 'Pop', 'Whip turn', 'Swoop', 'Straight', 'Cut']) {
  await t.page.click('#ed .tcard b >> text=' + kind);
  const samples = [];
  for (let k = 0; k < 8; k++) { await t.page.waitForTimeout(220); samples.push(await t.page.evaluate(() => { const fx = getComputedStyle(document.getElementById('fx')).opacity; const g = window.deck.groupOf('city'), m = window.deck.groupOf('mice'); return (+fx).toFixed(2) + '/' + (g ? (g.scale.x / window.deck.matrixOf('city').sigma).toFixed(2) : '-') + '/' + (m ? (m.scale.x).toFixed(2) : '-') + (window.deck.flying ? '*' : ''); })); }
  if (kind === 'Pop') await t.shot('tr-pop');
  console.log(kind.padEnd(10), samples.join(' '), '→', JSON.stringify(await t.page.evaluate(() => window.deck.deck.stops[7].transition)));
  await t.settle(600);
}
await t.page.fill('#ed .ed-right input[type=number]', '').catch(() => {});
// make all previews
await t.page.click('#ed .ed-left >> text=Make all previews');
await t.page.waitForFunction(() => document.querySelectorAll('#ed .thumb img').length >= 14, null, { timeout: 180000 }).catch(() => console.log('thumb timeout'));
console.log('thumbs', await t.page.locator('#ed .ed-left .thumb img').count());
await t.page.click('#ed .trans >> nth=1'); await t.page.waitForTimeout(1500);
await t.shot('tr-editor');
console.log(t.logs.filter((l) => !/ReadPixels/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
