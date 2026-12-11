// From an overview stop, clicking a place flies to that place's first stop. It used to hit-test the plinth discs; since
// plinths are opt-in (a scene stands on one only with plinth: true), it hits the place's spot on the ground instead,
// disc or no disc. The demo deck opens on its overview, and none of its places has a plinth.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1200, height: 800, reduce: true });
const P = t.page;
await t.settle(1200);
check((await t.state()).stop === 0, 'the demo deck opens on its overview');

const target = await P.evaluate(() => {
  const d = window.deck.deck, r = window.deck.rec('growth'), T = window.deck.THREE;
  const v = new T.Vector3(r.planX, 0, r.planZ).project(window.deck.camera), c = document.querySelector('canvas').getBoundingClientRect();
  const first = d.stops.findIndex((s) => s.scene && window.deck.chain(s.scene)[0] === 'growth');
  return { x: c.left + (v.x + 1) / 2 * c.width, y: c.top + (1 - v.y) / 2 * c.height, first, plinth: !!r.def.plinth };
});
console.log(JSON.stringify(target));
check(!target.plinth, 'the place clicked has no plinth (the case that broke)');
check(target.first > 0, 'the place has a stop of its own');
await P.mouse.click(target.x, target.y);
await t.settle(1500);
const s = await t.state();
check(s.stop === target.first, 'clicking a place on the overview flies to its first stop (' + (target.first + 1) + '), is at stop ' + (s.stop + 1));
await t.shot('flyclick');
console.log(errorsOf(t));
await t.browser.close();
