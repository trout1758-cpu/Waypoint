// A basic shape's `glow` makes it give off its own colour (a fluorescent dye, a lit marker): the material's emissive
// is the shape's colour at that strength. A shape without `glow` gives off nothing.
import { open, check } from './lib.mjs';
const t = await open({ width: 1200, height: 800, dark: true, reduce: true, hash: '#stop-12' });
const P = t.page;
await t.settle(1200);

const seen = await P.evaluate(async () => {
  const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'steps');
  sc.objects = [
    { id: 'lit', name: 'Lit', type: 'sphere', color: '#7CF29A', glow: 1.2, opacity: 0.35, position: [-0.8, 0.5, 0], rotation: [0, 0, 0], scale: [0.8, 0.8, 0.8] },
    { id: 'plain', name: 'Plain', type: 'sphere', color: '#7CF29A', position: [0.8, 0.5, 0], rotation: [0, 0, 0], scale: [0.8, 0.8, 0.8] },
  ];
  window.deck.setDeck(d, ['steps']);
  const mat = (i) => { let m = null; const node = window.deck.nodeOf('steps', i); if (node) node.traverse((o) => { if (!m && o.isMesh) m = o.material; }); return m; };
  for (let k = 0; k < 50 && (!mat(0) || !mat(1)); k++) await new Promise((r) => setTimeout(r, 100));
  return [0, 1].map((i) => { const m = mat(i); return m && { emissive: '#' + m.emissive.getHexString(), intensity: m.emissiveIntensity, opacity: m.opacity }; });
});
console.log(JSON.stringify(seen));
const [lit, plain] = seen;
check(lit && lit.emissive === '#7cf29a' && lit.intensity === 1.2, 'a glowing shape gives off its colour at its strength, is ' + JSON.stringify(lit));
check(lit && lit.opacity === 0.35, 'glow keeps the shape see-through when asked, is ' + JSON.stringify(lit));
check(plain && plain.emissive === '#000000', 'a shape without glow gives off nothing, is ' + JSON.stringify(plain));
await t.settle(600);
await t.shot('glow');
await t.browser.close();
