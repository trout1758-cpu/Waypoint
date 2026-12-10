// Puts the NK deck's assets into Waypoint's asset store (assets/<id> + assets/index.json) and names them in
// tools/nk/manifest.json, which the deck generator reads. Safe to run again whenever new renders arrive.
//
//   node tools/ingest-assets.mjs --figures <deck.pptx | unpacked folder> --models models-in --sandbox decks/sandbox-backup.json
//
// --figures  the PowerPoint's pictures, under fixed names (fig_human_flux, diagram_mechanism, ...)
// --models   every .glb in the folder, named by file name without .glb (the names in docs/model-requests.md)
// --sandbox  names the models an existing deck already uploaded, by file name; no files are copied
//
// New files get id = md5 of their bytes, so running again with the same files changes nothing.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ASSETS = join(root, 'assets'), INDEX = join(ASSETS, 'index.json'), MANIFEST = join(root, 'tools/nk/manifest.json');

// Which PowerPoint picture is which figure. Fixed: read off the slides, see the design doc.
const FIGURES = {
  image10: 'fig_human_flux', image2: 'fig_mouse_flux',
  image6: 'fig_met_mouse', image1: 'fig_met_human',
  image13: 'fig_becn1_protein', image3: 'fig_becn1_killing',
  image9: 'fig_cxcr4_mfi', image7: 'fig_cxcl12_flux',
  image11: 'fig_cxcl12_killing', image4: 'fig_plerix_flux',
  image5: 'fig_plerix_killing', image8: 'diagram_therapy_cycle',
  image12: 'diagram_mechanism',
};
const IMAGE_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };

const arg = (name) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : null; };
const readJson = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback);
const md5 = (buf) => createHash('md5').update(buf).digest('hex');

mkdirSync(ASSETS, { recursive: true });
mkdirSync(join(root, 'tools/nk'), { recursive: true });
const index = readJson(INDEX, {});
const manifest = readJson(MANIFEST, {});

// Store bytes under their md5; an id already in the store is left exactly as it is.
function store(buf, type) {
  const id = md5(buf);
  if (!existsSync(join(ASSETS, id))) writeFileSync(join(ASSETS, id), buf);
  if (!index[id]) index[id] = { type, size: buf.length, added: new Date().toISOString() };
  return id;
}

// The files in a .zip (a .pptx is one), read from its central directory. Stored and deflated entries only.
function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not a zip file');
  const files = new Map();
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = buf.readUInt16LE(eocd + 10); n > 0; n--) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('broken zip directory');
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42), name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28), raw = buf.subarray(start, start + size);
    if (method === 0 || method === 8) files.set(name, () => (method === 0 ? Buffer.from(raw) : inflateRawSync(raw)));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

// 1. Sandbox models: already in the store under the ids the editor gave them; this only names them.
//    Same-named files: the newest takes the plain name, older different versions become name~<id7>.
const sandbox = arg('sandbox');
if (sandbox) {
  const groups = new Map();
  for (const a of readJson(join(root, sandbox), {}).assets || []) {
    if (!existsSync(join(ASSETS, a.id))) continue;
    const stem = basename(a.name, extname(a.name));
    if (!groups.has(stem)) groups.set(stem, []);
    groups.get(stem).push(a);
  }
  for (const [stem, list] of groups) {
    list.sort((x, y) => String((index[y.id] || {}).added).localeCompare(String((index[x.id] || {}).added)));
    const seen = new Set();
    for (const a of list) {
      const bytes = readFileSync(join(ASSETS, a.id)), sum = md5(bytes);
      if (seen.has(sum)) continue; // an identical copy of one already named
      const key = seen.size === 0 ? stem : stem + '~' + a.id.slice(0, 7);
      seen.add(sum);
      const kind = a.kind === 'image' || /^image\//.test((index[a.id] || {}).type) ? 'image' : 'model';
      if (!(manifest[key] && manifest[key].from === 'models-in')) manifest[key] = { id: a.id, name: a.name, size: bytes.length, kind, from: 'sandbox' };
    }
  }
}

// 2. Figures from the PowerPoint (or a folder it was unpacked into).
const figures = arg('figures');
if (figures) {
  const pictures = new Map();
  if (statSync(figures).isDirectory()) {
    const dir = existsSync(join(figures, 'ppt/media')) ? join(figures, 'ppt/media') : figures;
    for (const f of readdirSync(dir)) pictures.set(f, () => readFileSync(join(dir, f)));
  } else {
    for (const [name, get] of unzip(readFileSync(figures))) if (name.startsWith('ppt/media/')) pictures.set(name.slice(10), get);
  }
  for (const [file, get] of pictures) {
    const key = FIGURES[basename(file, extname(file))], type = IMAGE_TYPES[extname(file).toLowerCase()];
    if (!key || !type) continue;
    const bytes = get(), id = store(bytes, type);
    manifest[key] = { id, name: file, size: bytes.length, kind: 'image', from: 'figures' };
  }
  const absent = Object.values(FIGURES).filter((k) => !manifest[k]);
  if (absent.length) console.log('figures not found: ' + absent.join(', '));
}

// 3. Renders from the Blender agent. A re-render replaces the name's id; the old file stays in the store.
const models = arg('models');
if (models && existsSync(join(root, models))) {
  for (const f of readdirSync(join(root, models)).filter((n) => extname(n).toLowerCase() === '.glb').sort()) {
    const bytes = readFileSync(join(root, models, f)), id = store(bytes, 'model/gltf-binary');
    manifest[basename(f, extname(f))] = { id, name: f, size: bytes.length, kind: 'model', from: 'models-in' };
  }
}

writeFileSync(INDEX, JSON.stringify(index, null, 2) + '\n');
const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]));
writeFileSync(MANIFEST, JSON.stringify(sorted, null, 2) + '\n');

// What the model requests still need.
const doc = join(root, 'docs/model-requests.md');
if (existsSync(doc)) {
  // One section per request; a **Status.** line saying Dropped takes it off the list, and a model may arrive as numbered variants (name_1, name_2).
  const requested = readFileSync(doc, 'utf8').split(/^(?=## \d+\. `)/m).map((sec) => [sec.match(/^## \d+\. `([^`]+)\.glb`/), sec])
    .filter(([m, sec]) => m && !/^\*\*Status\.\*\*.*\bdropped\b/im.test(sec)).map(([m]) => m[1]);
  const arrived = (n) => [n, n + '_1'].some((k) => manifest[k] && manifest[k].from === 'models-in');
  const missing = requested.filter((n) => !arrived(n));
  console.log('manifest: ' + Object.keys(sorted).length + ' names · requested models still missing: ' + missing.length);
  if (missing.length && missing.length < requested.length) console.log('  ' + missing.join(', '));
}
