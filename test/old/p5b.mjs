import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true, hash: '#stop-13' });
const P = t.page;
await t.settle(1000);
await P.evaluate(() => {
  const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'mechanism');
  sc.objects = [{ id: 'm1', type: 'molecule', sample: 'benzene', fit: 1.4, position: [-2.6, 0.3, 1.6], link: { note: 'Six carbons.', title: 'Benzene' } }];
  window.deck.setDeck(d, ['mechanism']);
});
await P.waitForTimeout(1500);
const pt2 = await P.evaluate(() => { const n = window.deck.nodeOf('mechanism', 0); const T = window.deck.THREE; let im; n.traverse((o) => { if (o.isInstancedMesh && !im) im = o; }); const m = new T.Matrix4(); im.getMatrixAt(0, m); const v = new T.Vector3().setFromMatrixPosition(m).applyMatrix4(im.matrixWorld).project(window.deck.camera); const r = window.deck.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
console.log(pt2);
const info = await P.evaluate(([x, y]) => { const g = window.deck.groupOf('mechanism'); const hits = window.deck.raycast(x, y).intersectObject(g, true); return hits.slice(0, 3).map((h) => { const chain = []; for (let o = h.object; o; o = o.parent) chain.push(o.type + (o.userData.isObject ? '*' : '')); return chain.join('<'); }); }, pt2);
console.log(info);
P.on('console', (m) => console.log('C', m.text()));
await P.evaluate(() => window.deck.on('link', (d) => console.log('LINK', d.id)));
await P.mouse.click(pt2[0], pt2[1]); await P.waitForTimeout(500);
console.log('note shown', await P.evaluate(() => !!document.querySelector('.pt-note')));
await t.browser.close();
