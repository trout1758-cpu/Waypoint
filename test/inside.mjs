// `onlyInside: true` is the mirror of hideInside: an object in a nested scene shows only while the camera is in that
// scene (or deeper). A nested scene draws inside its parent whenever it is loaded, so without this its labels show,
// tiny, at the parent's stops (the NK deck's cell labels inside the dish wells). Also: the editor's checkbox for it.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1200, height: 800, reduce: true });
const P = t.page;
await t.settle(1200);

// The demo deck: 'inside' is nested in 'shapes'. Put two words in 'inside', one marked.
const at = await P.evaluate(() => {
  const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'inside');
  sc.objects.push({ id: 'w-plain', name: 'Plain word', type: 'text', text: 'plain', size: 0.3, position: [0, 1, 0] },
    { id: 'w-only', name: 'Only inside', type: 'text', text: 'only', size: 0.3, position: [0, 1.4, 0], onlyInside: true });
  window.deck.setDeck(d, ['inside']);
  const outer = d.stops.findIndex((s, i) => s.scene === 'shapes' && d.stops[i + 1] && d.stops[i + 1].scene === 'inside');
  return { outer, inner: outer + 1, k: sc.objects.length };
});
check(at.outer >= 0, 'the demo deck has a shapes stop right before an inside stop');

// Drawn = every parent visible, scaled above nothing, and not faded out.
const drawn = (ids) => P.evaluate((ids) => {
  const sc = window.deck.deck.scenes.find((s) => s.id === 'inside');
  return ids.map((id) => {
    const n = window.deck.nodeOf('inside', sc.objects.findIndex((o) => o.id === id)), m = n && n.userData.mover;
    if (!m) return false;
    for (let x = m; x; x = x.parent) if (!x.visible) return false;
    let op = 0; m.traverse((o) => { if (o.material) [].concat(o.material).forEach((mt) => { op = Math.max(op, mt.opacity ?? 1); }); });
    return m.scale.x > 0.01 && op > 0.02;
  });
}, ids);
const goto = async (i) => {
  await P.evaluate((k) => window.deck.goTo(k + 1), i);
  await t.settle(400);
  await P.waitForFunction(() => window.deck.state().loaded.includes('inside'), null, { timeout: 30000 });
  await P.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n >= 20 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
};

await goto(at.outer);
const [plainOut, onlyOut] = await drawn(['w-plain', 'w-only']);
check(plainOut, 'from the parent\'s stop, a word without onlyInside still draws inside the nested scene (as before)');
check(!onlyOut, 'from the parent\'s stop, a word with onlyInside must not draw');
await t.shot('inside-outer');
await goto(at.inner);
const [plainIn, onlyIn] = await drawn(['w-plain', 'w-only']);
check(plainIn && onlyIn, 'inside the nested scene both words draw, are ' + JSON.stringify([plainIn, onlyIn]));
await t.shot('inside-inner');

// The editor: a box beside "Shrink away when the camera dives inside", on the object's panel.
await P.click('#btnEdit');
await P.waitForSelector('#ed .ed-left .item');
await P.click('#ed .tab >> text=Scenes');
await P.click('#ed .ed-left .item >> text="On the pedestal"'); await t.settle(400);
await P.click('#ed .ed-right .item >> text="Only inside"'); await t.settle(600);
const box = await P.evaluate(() => {
  const lab = [...document.querySelectorAll('#ed .ed-right label')].find((l) => /only while the camera is inside this scene/i.test(l.textContent));
  const inp = lab && lab.querySelector('input[type=checkbox]');
  return inp ? inp.checked : null;
});
check(box === true, 'the object panel has a ticked "only while the camera is inside this scene" box for the marked word, is ' + box);
console.log(errorsOf(t));
await t.browser.close();
