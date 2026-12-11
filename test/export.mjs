// The exporter: one HTML file that presents a deck offline, opened straight from disk (file://).
// Every http(s) request is blocked, so anything the file still needs from outside shows up here as a failure.
import { open, check, errorsOf } from './lib.mjs';
import { exportDeck } from '../tools/export.mjs';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/');
const out = root + 'test/out/';

// ---- fixtures: a red sphere as a plain (uncompressed) GLB, and the app icon as a picture
function sphere(rad = 1, w = 64, hgt = 40) {
  const pos = [], nor = [], idx = [];
  for (let y = 0; y <= hgt; y++) for (let x = 0; x <= w; x++) {
    const u = (x / w) * Math.PI * 2, v = (y / hgt) * Math.PI, n = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
    nor.push(...n); pos.push(...n.map((c) => c * rad));
  }
  for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) { const a = y * (w + 1) + x, b = a + w + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx) };
}
// glTF JSON + one buffer for the sphere; uri: undefined (GLB), a data: URI, or a file name.
function gltfOf(m, uri) {
  const pb = Buffer.from(m.pos.buffer), nb = Buffer.from(m.nor.buffer), ib = Buffer.from(m.idx.buffer), bin = Buffer.concat([pb, nb, ib]);
  const min = [0, 1, 2].map((k) => Math.min(...m.pos.filter((_, i) => i % 3 === k))), max = [0, 1, 2].map((k) => Math.max(...m.pos.filter((_, i) => i % 3 === k)));
  const json = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1], metallicFactor: 0, roughnessFactor: 0.6 } }],
    buffers: [Object.assign({ byteLength: bin.length }, uri === undefined ? {} : { uri: uri === 'data' ? 'data:application/octet-stream;base64,' + bin.toString('base64') : uri })],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pb.length, target: 34962 }, { buffer: 0, byteOffset: pb.length, byteLength: nb.length, target: 34962 }, { buffer: 0, byteOffset: pb.length + nb.length, byteLength: ib.length, target: 34963 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: m.pos.length / 3, type: 'VEC3', min, max }, { bufferView: 1, componentType: 5126, count: m.nor.length / 3, type: 'VEC3' }, { bufferView: 2, componentType: 5123, count: m.idx.length, type: 'SCALAR' }],
  };
  return { json, bin };
}
function glb(m) {
  const { json, bin } = gltfOf(m);
  const pad = (b, c) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, c)]);
  const j = pad(Buffer.from(JSON.stringify(json)), 0x20), b = pad(bin, 0);
  const head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + j.length + 8 + b.length, 8);
  jh.writeUInt32LE(j.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(b.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, jh, j, bh, b]);
}
const GLB = '0123456789abcdef0123456789abcdef', PNG = 'fedcba9876543210fedcba9876543210', GLTF = '00112233445566778899aabbccddeeff', LOOSE = 'ffeeddccbbaa99887766554433221100';
const fxRoot = out + 'export-fixture/', fxAssets = fxRoot + 'assets/';
rmSync(fxRoot, { recursive: true, force: true }); mkdirSync(fxAssets, { recursive: true });
const ball = glb(sphere());
writeFileSync(fxAssets + GLB, ball);
writeFileSync(fxAssets + GLTF, JSON.stringify(gltfOf(sphere(), 'data').json));
writeFileSync(fxAssets + LOOSE, JSON.stringify(gltfOf(sphere(), 'box.bin').json));
writeFileSync(fxAssets + PNG, readFileSync(root + 'app/icon.png'));
const fixture = (models) => ({
  version: 1, name: 'Fixture </script><!-- deck', title: 'Fixture', theme: { mode: 'dark' },
  assets: [...[...new Map(models.map(([id, name]) => [id, { id, name, size: 1, kind: 'model' }])).values()], { id: PNG, name: 'icon.png', size: 1, kind: 'image' }],
  scenes: [{ id: 'room', label: 'Room', radius: 3, objects: models.map(([id], i) => ({ id: 'm' + i, type: 'model', name: 'Model ' + i, src: '/_blob/' + id, height: 1, position: [i * 1.5, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] })) }],
  stops: [{ scene: 'room', name: 'Room', camera: { focus: [0, 0.5, 0], azimuth: 20, elevation: 15, zoom: 1 }, overlay: [{ id: 'pic', type: 'image', src: '/_blob/' + PNG, x: 4, y: 4, w: 16, h: 24 }] },
    { scene: 'room', name: 'Room again', camera: { focus: [0, 0.5, 0], azimuth: 60, elevation: 15, zoom: 1 }, overlay: [] }],
});
writeFileSync(fxRoot + 'deck.json', JSON.stringify(fixture([[GLB, 'ball.glb'], [GLTF, 'ball.gltf'], [GLB, 'ball.glb']])));
writeFileSync(fxRoot + 'loose.json', JSON.stringify(fixture([[LOOSE, 'loose.gltf']])));

// Open an exported file from disk with the network blocked.
async function openExport(path, size = { width: 1280, height: 800 }) {
  let blocked = 0;
  const t = await open({ ...size, reduce: true, url: 'file:///' + path, before: (page) => page.route(/^https?:\/\//, (r) => { blocked++; r.abort(); }) });
  return Object.assign(t, { blocked: () => blocked });
}

// ---- the demo deck
const demo = await exportDeck({ deckPath: root + 'decks/demo.json', outPath: out + 'export-demo.html' });
console.log('demo export:', (demo.bytes / 1048576).toFixed(2), 'MB,', demo.assets, 'files,', demo.ms, 'ms');
{
  const t = await openExport(demo.outPath), P = t.page;
  check(await P.evaluate(() => !!window.deck), 'the exported demo did not start');
  check((await P.evaluate(() => window.deck.deck.stops.length)) === 16, 'the exported demo does not have 16 stops');
  await t.settle(600);
  await P.keyboard.press('ArrowRight'); await t.settle(600);
  check((await t.state()).stop === 1, 'ArrowRight did not move to stop 2, is at ' + ((await t.state()).stop + 1));
  await P.keyboard.press('ArrowLeft'); await t.settle(600);
  check((await t.state()).stop === 0, 'ArrowLeft did not move back to stop 1');
  check(await P.evaluate(() => document.getElementById('btnEdit').hidden), 'the export shows an Edit button');
  // The page's two families come from inside the file. (document.fonts.check() is also true when a family has no web
  // font at all, so look for the font faces themselves, loaded.)
  const fonts = await P.evaluate(async () => {
    await Promise.all(['700 32px "Bricolage Grotesque"', '400 16px "Bricolage Grotesque"', '500 12px "IBM Plex Mono"', '600 12px "IBM Plex Mono"'].map((q) => document.fonts.load(q)));
    return [...document.fonts].filter((x) => x.status === 'loaded').map((x) => x.family.replace(/["']/g, '') + ' ' + x.weight);
  });
  console.log('fonts loaded:', [...new Set(fonts)].join(', ') || 'none');
  check(fonts.some((x) => x.startsWith('Bricolage Grotesque ')), 'Bricolage Grotesque did not load from inside the file');
  check(['500', '600'].every((w) => fonts.includes('IBM Plex Mono ' + w)), 'IBM Plex Mono 500 and 600 did not load from inside the file');
  await t.shot('export-demo');
  // A deck the editor once saved in this browser must not replace the one inside the file.
  await P.evaluate(() => localStorage.setItem('waypoint-deck', JSON.stringify({ name: 'Other', scenes: [], stops: [{ overview: true, overlay: [] }] })));
  await P.reload(); await P.waitForFunction(() => window.deck && window.deck.state, null, { timeout: 20000 });
  check((await P.evaluate(() => window.deck.deck.stops.length)) === 16, 'after the browser held another deck, the export showed that one instead of its own');
  await P.evaluate(() => localStorage.removeItem('waypoint-deck'));
  check(t.blocked() === 0, 'the exported demo asked the network for ' + t.blocked() + ' thing(s)');
  console.log(errorsOf(t));
  await t.browser.close();
}

// ---- a deck with a model file and a picture
const fx = await exportDeck({ deckPath: fxRoot + 'deck.json', outPath: out + 'export-fixture.html', assetsDir: fxAssets });
console.log('fixture export:', (fx.bytes / 1024).toFixed(0), 'KB,', fx.assets, 'files');
{
  const html = readFileSync(fx.outPath, 'utf8');
  const files = JSON.parse(/<script type="application\/json" id="wp-files">([\s\S]*?)<\/script>/.exec(html)[1]);
  check(Object.keys(files).length === 3, 'the export should hold 3 files (ball.glb once, ball.gltf, the picture), holds ' + Object.keys(files).length);
  const packed = Buffer.from(files[GLB][1], 'base64'), fromText = Buffer.from(files[GLTF][1], 'base64');
  console.log('ball.glb', ball.length, '→', packed.length, 'bytes');
  check(packed.length < ball.length * 0.75, 'the model was not compressed: ' + ball.length + ' → ' + packed.length + ' bytes');
  check(packed.includes('EXT_meshopt_compression'), 'the model inside the export does not use meshopt compression');
  check(fromText.subarray(0, 4).toString('latin1') === 'glTF', 'the text glTF was not turned into a binary GLB');
}
// A deck given as an object (what the editor sends) exports the same way.
{
  const r = await exportDeck({ deck: JSON.parse(readFileSync(fxRoot + 'deck.json', 'utf8')), outPath: out + 'export-object.html', assetsDir: fxAssets });
  check(r.assets === 3, 'a deck passed as an object should export its 3 files, exported ' + r.assets);
}
// A font pair the export does not carry (it would be fetched from Google, which fails offline) stops the export.
{
  let msg = '';
  try { await exportDeck({ deck: { ...JSON.parse(readFileSync(fxRoot + 'deck.json', 'utf8')), theme: { mode: 'dark', font: 'inter' } }, outPath: out + 'export-inter.html', assetsDir: fxAssets }); } catch (err) { msg = err.message; }
  check(/Inter/.test(msg), 'a deck in the Inter font should stop the export with a message naming Inter; got: ' + (msg || 'no error'));
}
// A model that needs a file beside it cannot travel: the export stops and names that file.
{
  let msg = '';
  try { await exportDeck({ deckPath: fxRoot + 'loose.json', outPath: out + 'export-loose.html', assetsDir: fxAssets }); } catch (err) { msg = err.message; }
  check(/box\.bin/.test(msg), 'a model needing box.bin beside it should stop the export with a message naming box.bin; got: ' + (msg || 'no error'));
}
{
  const t = await openExport(fx.outPath), P = t.page;
  const reds = () => P.evaluate(() => [0, 1, 2].map((i) => { const n = window.deck.nodeOf('room', i); let m = false; if (n) n.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.r > 0.9 && o.material.color.g < 0.1) m = true; }); return m; }));
  await P.waitForFunction(() => [0, 1, 2].every((i) => { const n = window.deck.nodeOf('room', i); let m = false; if (n) n.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.r > 0.9) m = true; }); return m; }), null, { timeout: 20000 }).catch(() => {});
  const r = await reds();
  check(r.every(Boolean), 'not every model inside the export loaded (red mesh per object: ' + r.join(', ') + ')');
  await t.settle(300);
  const size = await P.evaluate(() => {
    let box = null;
    window.deck.nodeOf('room', 0).traverse((o) => { if (!o.isMesh || !(o.material && o.material.color && o.material.color.r > 0.9 && o.material.color.g < 0.1)) return; const p = o.geometry.attributes.position, v = o.position.clone();   // every point in the scene's frame (a turned box would read wider)
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (!box) box = [v.x, v.y, v.z, v.x, v.y, v.z]; for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], v.getComponent(k)); box[k + 3] = Math.max(box[k + 3], v.getComponent(k)); } } });
    return box ? [box[3] - box[0], box[4] - box[1], box[5] - box[2]] : null;
  });
  console.log('ball size in the scene', size && size.map((v) => v.toFixed(4)).join(' × '));
  check(size && size.every((v) => Math.abs(v / size[1] - 1) < 0.005), 'the compressed ball is no longer round: ' + JSON.stringify(size));
  const img = await P.evaluate(() => { const i = document.querySelector('#overlay img'); return i ? i.naturalWidth : -1; });
  check(img > 0, 'the picture inside the export did not load (naturalWidth ' + img + ')');
  check(await P.evaluate(() => document.title.includes('Fixture')), 'the deck name with </script> in it broke the page');
  check(t.blocked() === 0, 'the exported fixture asked the network for ' + t.blocked() + ' thing(s)');
  await t.shot('export-fixture');
  console.log(errorsOf(t));
  await t.browser.close();
}
