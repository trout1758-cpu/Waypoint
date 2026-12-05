import { open } from './lib.mjs';
const A = await open({ width: 1280, height: 760, reduce: true, hash: '#stop-12' });
await A.settle(1200);
console.log(await A.page.evaluate(() => JSON.stringify({ objs: window.deck.deck.scenes.find((s) => s.id === 'mechanism').objects.map((o) => [o.id, o.states, o.appear, o.exit]), tweaks: window.deck.deck.stops.map((s, i) => s.tweaks ? i + ':' + JSON.stringify(s.tweaks) : null).filter(Boolean) })));
for (const n of [12, 13, 14, 15]) {
  await A.page.evaluate((n) => window.deck.goTo(n), n); await A.settle(1500);
  console.log(n, await A.page.evaluate(() => { const ns = window.deck.groupOf('mechanism').userData.nodes; return ns.map((x) => x.userData.def.id + ':' + (x.userData.mover.visible ? 'V' : '-') + (x.userData.cue ? x.userData.cue.amt.toFixed(2) : '')).join(' '); }));
  await A.shot('st1-' + n);
}
console.log(A.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'ok');
await A.browser.close();
