// Scene templates: + Scene → each ready-made layout adds a scene and a stop; preview each new stop.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1000);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(600);
for (const name of ['Data story', 'Side by side', 'Timeline', 'Title card', 'Molecule stage']) {
  await P.click('#ed .tab >> text=Scenes'); await P.waitForTimeout(200);
  await P.click('#ed .ed-left button:has-text("+ Scene")'); await P.waitForTimeout(200);
  await P.click('#ed .menu button:has-text("' + name + '")'); await t.settle(900);
}
const n = await P.evaluate(() => window.deck.deck.stops.length);
console.log('stops', n);
check(n >= 16 + 5, 'expected at least one new stop per template, got ' + n + ' stops');
await P.click('#ed .ed-top >> text=Preview');
for (let k = 16; k < n; k++) { await P.evaluate((k) => window.deck.flyTo(k, { instant: true }), k); await t.settle(1600); await t.shot('templates-' + k); }
console.log(errorsOf(t));
await t.browser.close();
