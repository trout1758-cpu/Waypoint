// Spotlight (one object stays bright, the rest fade) and hotspot note cards in the preview.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true, hash: '#stop-12' });
const P = t.page;
await t.settle(1000);
await P.evaluate(() => {
  const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'mechanism');
  sc.objects = [
    { id: 'm1', type: 'molecule', sample: 'benzene', fit: 1.4, position: [-2.6, 0.3, 1.6], link: { note: 'Six carbons, alternating double bonds.', title: 'Benzene' } },
    { id: 'm2', type: 'molecule', sample: 'water', fit: 1.0, position: [2.6, 0.3, 1.8], link: { stop: 3 } },
    { id: 's1', type: 'sign', text: 'Spotlight test', size: 0.3, fill: '#FFFFFF', position: [0, 0, -2.6] },
  ];
  d.stops[12].spotlight = ['m1'];
  window.deck.setDeck(d, ['mechanism']);
});
await P.waitForTimeout(1500);
await t.shot('spot-plain');
await P.keyboard.press('ArrowRight'); await t.settle(1500); await t.shot('spot-spot');
// click on benzene: find its screen position
const pt = await P.evaluate(() => { const n = window.deck.nodeOf('mechanism', 0); const v = n.getWorldPosition(new window.deck.THREE.Vector3()); v.y += 0.6 * 0; v.project(window.deck.camera); const r = window.deck.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
const pt2 = await P.evaluate(() => { const n = window.deck.nodeOf('mechanism', 0); const b = new window.deck.THREE.Box3().setFromObject(n.userData.mover.children[0]); const v = b.getCenter(new window.deck.THREE.Vector3()).project(window.deck.camera); const r = window.deck.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
await P.mouse.click(pt2[0], pt2[1]); await P.waitForTimeout(500);
await t.shot('spot-note');
const note = await P.evaluate(() => !!document.querySelector('.pt-note'));
console.log('note shown', note);
check(note, 'clicking an object with a note did not show the note card');
await P.keyboard.press('ArrowLeft'); await t.settle(1500); await t.shot('spot-unspot');
console.log(errorsOf(t));
await t.browser.close();
