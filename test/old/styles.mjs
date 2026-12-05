import { open } from '../lib.mjs';
const t = await open({ width: 1200, height: 750, reduce: true });
await t.page.waitForTimeout(1200);
await t.page.evaluate(() => window.deck.goTo(9)); await t.settle(1200);
const styles = ['instant', 'fade', 'grow', 'pop', 'drop', 'rise', 'slide-left', 'slide-right', 'spin'];
await t.page.evaluate((styles) => {
  const d = window.deck.deck.scenes.find((s) => s.id === 'mice');
  d.objects = styles.map((st, i) => ({ type: 'box', name: st, color: '#EE4E1B', lowPoly: true, position: [-1.6 + i * 0.4, 1.6, 0.6], scale: [0.25, 0.25, 0.25], appear: { from: 1, style: st }, until: 2, exit: st }));
  window.deck.update({ scenes: ['mice'] });
}, styles);
await t.page.waitForTimeout(1500);
for (const s of [0, 0.3, 0.6, 1, 2.5, 3]) {
  const row = await t.page.evaluate((s) => {
    window.deck.setSceneState('mice', s);
    return [...Array(9)].map((_, i) => { const n = window.deck.nodeOf('mice', i), m = n.userData.mover; let op = 1; m.traverse((o) => { if (o.material) op = o.material.opacity; }); return (m.visible ? 'v' : '-') + ' s' + m.scale.x.toFixed(2) + ' y' + m.position.y.toFixed(1) + ' x' + m.position.x.toFixed(1) + ' o' + op.toFixed(2); });
  }, s);
  console.log('state', s, '\n  ' + styles.map((st, i) => st.padEnd(11) + row[i]).join('\n  '));
  if (s === 0.6) { await t.page.waitForTimeout(300); await t.shot('styles-mid'); }
}
console.log(t.logs.filter((l) => !/ReadPixels/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
