// A model object's `opacity` (below 1) makes that one instance see-through: each of its materials keeps its own opacity
// times this, blends, and stops hiding what is behind it. Another object from the same file stays solid. Combined with
// `tint`, both apply. (A culture well, walls and medium, has to show the cells inside it.)
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1200, height: 800, reduce: true, hash: '#stop-12' });
const P = t.page;
await t.settle(1200);

const seen = await P.evaluate(async () => {
  // One triangle as an embedded glTF, with a physical material that has transmission (as Blender exports glass).
  const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const b64 = btoa(String.fromCharCode(...new Uint8Array(pos.buffer)));
  const doc = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    extensionsUsed: ['KHR_materials_transmission'],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.85, 0.87, 0.9, 1] }, extensions: { KHR_materials_transmission: { transmissionFactor: 0.6 } } }],
    buffers: [{ byteLength: pos.byteLength, uri: 'data:application/octet-stream;base64,' + b64 }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.byteLength }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] }],
  };
  const src = 'data:model/gltf+json;base64,' + btoa(JSON.stringify(doc));
  const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'steps');
  sc.objects = [
    { id: 'faint', name: 'Faint', type: 'model', src, format: 'gltf', height: 1, opacity: 0.4, position: [-1.5, 0, 0] },
    { id: 'own', name: 'Own', type: 'model', src, format: 'gltf', height: 1, position: [0, 0, 0] },
    { id: 'both', name: 'Both', type: 'model', src, format: 'gltf', height: 1, opacity: 0.5, tint: '#ee1b65', position: [1.5, 0, 0] },
  ];
  window.deck.setDeck(d, ['steps']);
  const mats = (i) => {
    const node = window.deck.nodeOf('steps', i), out = [];
    if (node) node.traverse((m) => { if (m.isMesh) [].concat(m.material).forEach((mat) => out.push(mat)); });
    return out;
  };
  for (let k = 0; k < 100 && [0, 1, 2].some((i) => !mats(i).length); k++) await new Promise((r) => setTimeout(r, 100));
  return [0, 1, 2].map((i) => mats(i).map((m) => ({ opacity: +m.opacity.toFixed(3), transparent: m.transparent, depthWrite: m.depthWrite,
    transmission: m.transmission ?? 0, color: '#' + m.color.getHexString() })));
});
console.log(JSON.stringify(seen));
const [faint, own, both] = seen;
check(faint.length && faint.every((m) => m.opacity === 0.4 && m.transparent && !m.depthWrite), 'opacity 0.4 should give a blended material at 0.4 that does not hide what is behind it, is ' + JSON.stringify(faint));
check(faint.length && faint.every((m) => m.transmission === 0), 'a see-through instance drops transmission so plain blending shows what is behind it, is ' + JSON.stringify(faint));
check(own.length && own.every((m) => m.opacity === 1 && !m.transparent && m.transmission === 0.6), 'another instance of the same file must stay as the file made it, is ' + JSON.stringify(own));
check(both.length && both.every((m) => m.opacity === 0.5 && m.transparent && m.color === '#ee1b65'), 'opacity and tint together should both apply, is ' + JSON.stringify(both));
await t.settle(800);
await t.shot('seethrough');
console.log(errorsOf(t));
await t.browser.close();
