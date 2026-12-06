// Editing one object in one state from the scene panel (PageUp lifts it), then checking the preview at each state.
import { open } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1000);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(800);
await P.click('#ed .tab >> text=Scenes'); await P.click('#ed .ed-left .item >> text=Steps'); await t.settle(800);
await P.click('#ed .ed-right .item >> text=Arrows'); await P.waitForTimeout(400);
await P.click('#ed .ed-right .item >> text=Push'); await P.waitForTimeout(500);
await P.keyboard.press('PageUp'); await P.keyboard.press('PageUp'); await P.waitForTimeout(900);
const o = () => P.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'steps').objects.find((o) => o.id === 'push'));
console.log('obj', JSON.stringify(await o()));
await t.shot('st3-objstate');
console.log(await P.evaluate(() => document.querySelector('#ed .ed-right').innerText.slice(0, 700)));
// preview: stop with state 1 vs state 0
await P.click('#ed button:has-text("Preview")'); await t.settle(600);
for (const st of [0, 1]) {
  const i = await P.evaluate((st) => window.deck.deck.stops.findIndex((s) => s.scene === 'steps' && (s.state || 0) === st), st);
  await P.evaluate((i) => window.deck.flyTo(i), i); await t.settle(1500);
  console.log('state', st, await P.evaluate(() => { const n = window.deck.groupOf('steps').userData.nodes.find((x) => x.userData.def.id === 'push'); return n.position.toArray().map((v) => v.toFixed(2)).join(',') + ' vis ' + n.userData.mover.visible; }));
}
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
