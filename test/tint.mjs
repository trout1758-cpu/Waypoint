// A model object's `tint` recolours that one instance. Two objects from the same file must not share materials:
// tinting one leaves the other in the file's own colour. A tinted textured model keeps its texture.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1200, height: 800, reduce: true, hash: '#stop-12' });
const P = t.page;
await t.settle(1200);

const { label, seen } = await P.evaluate(async () => {
  // One triangle as an embedded glTF; `tex` adds a 2×2 base-colour texture.
  const gltf = (tex) => {
    const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), uv = new Float32Array([0, 0, 1, 0, 0, 1]);
    const bytes = new Uint8Array(pos.byteLength + uv.byteLength);
    bytes.set(new Uint8Array(pos.buffer), 0); bytes.set(new Uint8Array(uv.buffer), pos.byteLength);
    const b64 = btoa(String.fromCharCode(...bytes));
    const cv = document.createElement('canvas'); cv.width = cv.height = 2; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2);
    const doc = {
      asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }],
      materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.2, 0.4, 0.8, 1], ...(tex ? { baseColorTexture: { index: 0 } } : {}) } }],
      buffers: [{ byteLength: bytes.byteLength, uri: 'data:application/octet-stream;base64,' + b64 }],
      bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.byteLength }, { buffer: 0, byteOffset: pos.byteLength, byteLength: uv.byteLength }],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 3, type: 'VEC2' },
      ],
      ...(tex ? { images: [{ uri: cv.toDataURL() }], textures: [{ source: 0 }] } : {}),
    };
    return 'data:model/gltf+json;base64,' + btoa(JSON.stringify(doc));
  };
  const plain = gltf(false), textured = gltf(true);
  const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'steps');
  sc.objects = [
    { id: 'tinted', name: 'Tinted', type: 'model', src: plain, format: 'gltf', height: 1, tint: '#ee1b65', position: [-1.5, 0, 0] },
    { id: 'own', name: 'Own', type: 'model', src: plain, format: 'gltf', height: 1, position: [0, 0, 0] },
    { id: 'tex', name: 'Textured', type: 'model', src: textured, format: 'gltf', height: 1, tint: '#2bb3a8', position: [1.5, 0, 0] },
  ];
  window.deck.setDeck(d, ['steps']);
  const mats = (i) => {
    const node = window.deck.nodeOf('steps', i), out = [];
    if (node) node.traverse((m) => { if (m.isMesh) [].concat(m.material).forEach((mat) => out.push(mat)); });
    return out;
  };
  for (let k = 0; k < 100 && [0, 1, 2].some((i) => !mats(i).length); k++) await new Promise((r) => setTimeout(r, 100));
  return { label: sc.label, seen: [0, 1, 2].map((i) => mats(i).map((m) => ({ color: '#' + m.color.getHexString(), map: !!m.map }))) };
});
console.log(JSON.stringify(seen));
const [tinted, own, tex] = seen;
check(tinted.length && tinted.every((m) => m.color === '#ee1b65'), 'the tinted instance should be #ee1b65, is ' + JSON.stringify(tinted));
// The file's own colour, linear 0.2/0.4/0.8 in sRGB hex. Anything other than the tint is the point; pin it exactly.
check(own.length && own.every((m) => m.color !== '#ee1b65'), 'the untinted instance of the same file must keep its own colour, is ' + JSON.stringify(own));
check(own.length && own.every((m) => m.color === '#7caae7'), 'the untinted instance should be the file colour #7caae7, is ' + JSON.stringify(own));
check(tex.length && tex.every((m) => m.color === '#2bb3a8' && m.map), 'a tinted textured model keeps its texture, is ' + JSON.stringify(tex));
await t.settle(800);
await t.shot('tint');

// The editor: the model panel's Colour field writes `tint`; "Use the file's own colours" removes it.
await P.click('#btnEdit');
await P.waitForSelector('#ed .ed-left .item');
await P.click('#ed .tab >> text=Scenes');
// Objects are listed in their scene's panel: open the scene, then the object.
const objectRow = async (name) => { await P.click(`#ed .ed-left .item >> text="${label}"`); await t.settle(400); await P.click(`#ed .ed-right .item >> text="${name}"`); await t.settle(600); };
// The model's fields sit in the folded "Model file" section of the panel: open it by its heading, like a person would.
const openModelSection = async () => {
  const shut = await P.evaluate(() => [...document.querySelectorAll('#ed .ed-right details')].some((d) => !d.open && /model file/i.test(d.querySelector('summary').textContent)));
  if (shut) { await P.click('#ed .ed-right summary >> text=/model file/i'); await P.waitForTimeout(300); }
};
const tintOf = (id) => P.evaluate((id) => window.deck.deck.scenes.find((s) => s.id === 'steps').objects.find((o) => o.id === id).tint, id);
const colour = () => P.locator('#ed .ed-right label.f:has-text("Colour") input[type=color]');
await objectRow('Own');
await openModelSection();
check(await colour().count() === 1, 'the model panel should have a Colour field');
check(await P.locator('#ed .ed-right button:has-text("Use the file")').count() === 0, 'an untinted model needs no "Use the file\'s own colours" button');
check(await colour().isVisible(), 'the Colour field should show once the Model file section is open');
await colour().evaluate((el) => { el.value = '#5fa86b'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
await P.waitForTimeout(400);
check(await tintOf('own') === '#5fa86b', 'picking a colour should store tint #5fa86b, got ' + JSON.stringify(await tintOf('own')));
await colour().scrollIntoViewIfNeeded();
await t.shot('tint-editor');
await objectRow('Tinted');
await openModelSection();
await P.click('#ed .ed-right button:has-text("Use the file")'); await P.waitForTimeout(400);
check(await tintOf('tinted') === undefined, '"Use the file\'s own colours" should remove the tint, got ' + JSON.stringify(await tintOf('tinted')));
console.log(errorsOf(t));
await t.browser.close();
