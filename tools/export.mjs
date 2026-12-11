// Export a deck as ONE self-contained HTML file to present from: opened straight from disk (file://), offline.
//   npm run export                         → decks/main.json  → exports/<deck name>.html
//   npm run export -- --deck decks/nk.json [--out some/where.html]
// Inside the file: Preview's page without the editor, three.js and only the add-ons the deck needs, the engine, the
// deck, and every file the deck uses (base64). A classic script turns the code into blob: modules behind an import
// map; src/export-boot.js then turns the files into blob: URLs and starts the deck. Nothing is fetched.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = (...p) => readFileSync(resolve(ROOT, ...p));
const srcText = (f) => read('src', f).toString('utf8').trimEnd();

// The engine bundle, as build.mjs makes dist/waypoint.js: its file list is read from build.mjs so the two never differ.
// (The exporter does not run the build: dist/ belongs to the editor and the checks.)
const ENGINE_PARTS = (() => {
  const m = /\[((?:\s*'[a-z0-9]+',?)+)\s*\]\.map\(\(n\) => r\(n \+ '\.js'\)\)/.exec(read('build.mjs').toString('utf8'));
  if (!m) throw new Error('build.mjs changed: could not find the list of engine files');
  return [...m[1].matchAll(/'([a-z0-9]+)'/g)].map((x) => x[1]);
})();
const engineSource = () => "import * as THREE from 'three';\n\n" + ENGINE_PARTS.map((n) => srcText(n + '.js')).join('\n\n')
  + '\n\nexport { THREE, Kit, Models, Presets, Objects, Overlay, Waypoint, Present };\n';

// three.js add-ons: their relative imports become 'three/addons/…' names, and what they import comes along.
const ADDONS = resolve(ROOT, 'node_modules/three/examples/jsm');
function addAddon(name, code) {
  if (code[name]) return;
  const rel = name.replace(/^three\/addons\//, ''), here = posix.dirname(rel);
  let text = readFileSync(resolve(ADDONS, rel), 'utf8');
  const deps = [];
  text = text.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\2/g, (m, pre, q, spec) => {
    const dep = 'three/addons/' + posix.normalize(posix.join(here, spec));
    deps.push(dep);
    return pre + q + dep + q;
  });
  code[name] = text;
  for (const d of deps) addAddon(d, code);
}

const sniff = (b) => {
  const s = b.subarray(0, 16).toString('latin1');
  if (s.startsWith('\x89PNG')) return 'image/png';
  if (s.startsWith('\xff\xd8')) return 'image/jpeg';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image/webp';
  if (s.startsWith('GIF8')) return 'image/gif';
  if (s.startsWith('glTF')) return 'model/gltf-binary';
  if (/^\s*</.test(s)) return 'image/svg+xml';
  if (/^\s*\{/.test(s)) return 'model/gltf+json';
  return 'application/octet-stream';
};
const slug = (s) => String(s || 'deck').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deck';
const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// JSON inside <script type="application/json">: no "<" can close the element early.
const inlineJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
// A glTF's JSON part (binary GLB or text glTF).
function gltfJsonOf(bytes) {
  if (bytes.subarray(0, 4).toString('latin1') === 'glTF') return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
  return JSON.parse(bytes.toString('utf8'));
}
// Compress a glTF model with meshopt: the same shapes and materials, stored smaller (the engine decodes it with
// three.js's meshopt decoder). Other model formats pass through as they are.
let packer = null;
export async function packModel(bytes, name) {
  const head = bytes.subarray(0, 4).toString('latin1');
  if (head !== 'glTF' && !/^\s*\{/.test(bytes.subarray(0, 16).toString('latin1'))) return { bytes, format: 'raw' };
  const json = gltfJsonOf(bytes), used = json.extensionsUsed || [];
  if (used.includes('KHR_draco_mesh_compression')) throw new Error(name + ' uses Draco compression, which the export cannot repack. Export it from Blender without Draco.');
  for (const r of [...(json.buffers || []), ...(json.images || [])]) {
    if (r.uri && !r.uri.startsWith('data:')) throw new Error(name + ' needs the file ' + r.uri + ' beside it. Export it from Blender as a single .glb.');
  }
  if (!packer) {
    const [{ NodeIO }, { ALL_EXTENSIONS }, fns, { MeshoptEncoder, MeshoptDecoder }] = await Promise.all([
      import('@gltf-transform/core'), import('@gltf-transform/extensions'), import('@gltf-transform/functions'), import('meshoptimizer')]);
    await MeshoptEncoder.ready; await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
    packer = { io, fns, MeshoptEncoder };
  }
  const { io, fns, MeshoptEncoder } = packer;
  const doc = head === 'glTF' ? await io.readBinary(new Uint8Array(bytes)) : await io.readJSON({ json, resources: {} });
  doc.setLogger({ debug() {}, info() {}, warn() {}, error: console.error });
  // prune keeps empty nodes and every vertex attribute: compression changes how the model is stored, never what is in it.
  await doc.transform(fns.dedup(), fns.weld(), fns.prune({ keepLeaves: true, keepAttributes: true }), fns.meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  return { bytes: Buffer.from(await io.writeBinary(doc)), format: 'glb' };
}

// The page's fonts, from the @fontsource packages instead of Google Fonts: the Latin and Latin-extended pieces Preview
// would download, as data: URLs, under the family names the page's CSS uses. Bricolage is the variable font with its
// optical-size axis (as Preview asks Google for); Plex Mono comes in the three weights the page uses.
export function fontFaces() {
  const faces = (pkg, css, family) => {
    const dir = resolve(ROOT, 'node_modules', pkg);
    if (!existsSync(resolve(dir, css))) throw new Error('The font package ' + pkg + ' is missing: run npm install.');
    return [...readFileSync(resolve(dir, css), 'utf8').matchAll(/\/\* ([^*]+?) \*\/\s*(@font-face\s*\{[^}]*\})/g)]
      .filter((m) => /-latin(-ext)?-/.test(m[1]))
      .map((m) => m[2]
        .replace(/font-family:[^;]+;/, "font-family: '" + family + "';")
        .replace(/src:[^;]+;/, (src) => {
          const file = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(src)[1];
          return 'src: url(data:font/woff2;base64,' + readFileSync(resolve(dir, 'files', file)).toString('base64') + ") format('woff2');";
        }));
  };
  return [
    ...faces('@fontsource-variable/bricolage-grotesque', 'opsz.css', 'Bricolage Grotesque'),
    ...['400', '500', '600'].flatMap((w) => faces('@fontsource/ibm-plex-mono', w + '.css', 'IBM Plex Mono')),
  ].join('\n');
}

// Who uses an asset, for error messages: "scene › object" or "stop N".
function userOf(deck, id) {
  const has = (v) => JSON.stringify(v).includes('/_blob/' + id);
  for (const sc of deck.scenes || []) for (const o of sc.objects || []) if (has(o)) return (sc.label || sc.id) + ' › ' + (o.name || o.type);
  const i = (deck.stops || []).findIndex(has);
  return i >= 0 ? 'stop ' + (i + 1) : 'the deck';
}

// The font pairs a deck's theme can pick besides the default (engine.js FONT_PAIRS). Preview fetches them from Google
// Fonts; the export does not carry them yet, so a deck using one stops with this name instead of losing its font offline.
const OTHER_FONTS = { inter: 'Inter', grotesk: 'Space Grotesk', serif: 'Fraunces', playfair: 'Playfair Display', rounded: 'Nunito' };

// deck: the deck itself (the editor sends what is on screen), or deckPath: a deck file.
export async function exportDeck({ deck: given = null, deckPath = resolve(ROOT, 'decks/main.json'), outPath = null, assetsDir = resolve(ROOT, 'assets') } = {}) {
  const t0 = Date.now();
  const deckText = given ? JSON.stringify(given) : readFileSync(deckPath, 'utf8'), deck = JSON.parse(deckText);
  const font = deck.theme && deck.theme.font;
  if (font && OTHER_FONTS[font]) throw new Error('This presentation uses the ' + OTHER_FONTS[font] + ' font, which exports cannot carry yet. Switch its font back to Bricolage (Theme → Font) to export.');

  // Only the files the deck points at.
  const ids = [...new Set([...deckText.matchAll(/\/_blob\/([0-9a-f]{32})/g)].map((m) => m[1]))];
  const files = {};
  for (const id of ids) {
    const p = resolve(assetsDir, id), meta = (deck.assets || []).find((a) => a.id === id) || {};
    if (!existsSync(p)) throw new Error('Missing file: ' + (meta.name || id) + ' (used by ' + userOf(deck, id) + ') is not in ' + assetsDir);
    let bytes = readFileSync(p);
    try { bytes = (await packModel(bytes, meta.name || id)).bytes; }
    catch (err) { throw new Error(err.message + ' (used by ' + userOf(deck, id) + ')'); }
    files[id] = [sniff(bytes), bytes.toString('base64')];
  }
  deck.assets = (deck.assets || []).filter((a) => files[a.id]);

  // Code: three.js, the add-ons the engine may load for these files, the engine, the start-up.
  const code = { three: read('node_modules/three/build/three.module.min.js').toString('utf8') };
  addAddon('three/addons/environments/RoomEnvironment.js', code);
  const kinds = new Set(Object.values(files).map(([t]) => t));
  if (kinds.has('model/gltf-binary') || kinds.has('model/gltf+json')) {
    addAddon('three/addons/loaders/GLTFLoader.js', code);
    addAddon('three/addons/utils/SkeletonUtils.js', code);
    addAddon('three/addons/libs/meshopt_decoder.module.js', code);
  }
  if (kinds.has('application/octet-stream')) for (const l of ['FBXLoader', 'OBJLoader', 'MTLLoader', 'STLLoader', 'PLYLoader']) addAddon('three/addons/loaders/' + l + '.js', code);
  code.waypoint = engineSource();
  code.boot = srcText('export-boot.js');
  const code64 = Object.fromEntries(Object.entries(code).map(([k, v]) => [k, Buffer.from(v, 'utf8').toString('base64')]));

  // The page: Preview's, without the CDN import map, the preload, the web fonts link and the editor's boot.
  let page = srcText('index.html');
  const cut = (re, what) => { if (!re.test(page)) throw new Error('index.html changed: could not find ' + what); page = page.replace(re, ''); };
  cut(/<script type="importmap">[\s\S]*?<\/script>\s*/, 'the import map');
  cut(/<link rel="modulepreload"[^>]*>\s*/, 'the module preload');
  cut(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/, 'the web fonts link');
  page = page.replace(/<\/head>/, () => '<style>\n' + fontFaces() + '\n</style>\n</head>');
  page = page.replace(/<title>[\s\S]*?<\/title>/, '<title>' + escHtml(deck.title || deck.name || 'Presentation') + '</title>');
  const start = `<script type="application/json" id="wp-code">${inlineJson(code64)}</script>
<script type="application/json" id="wp-deck">${inlineJson(deck)}</script>
<script type="application/json" id="wp-files">${inlineJson(files)}</script>
<script>
(function () {
  var code = JSON.parse(document.getElementById('wp-code').textContent), imports = {};
  Object.keys(code).forEach(function (k) {
    var bin = atob(code[k]), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    imports[k] = URL.createObjectURL(new Blob([u], { type: 'text/javascript' }));
  });
  var map = document.createElement('script'); map.type = 'importmap'; map.textContent = JSON.stringify({ imports: imports }); document.head.appendChild(map);
  var boot = document.createElement('script'); boot.type = 'module'; boot.textContent = "import 'boot';"; document.body.appendChild(boot);
})();
</script>`;
  const bootRe = /<script type="module">\s*\/\*@boot\*\/\s*<\/script>/;
  if (!bootRe.test(page)) throw new Error('index.html changed: could not find the boot module');
  page = page.replace(bootRe, () => start);

  const out = outPath ? resolve(outPath) : resolve(ROOT, 'exports', slug(deck.name || deck.title) + '.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, page + '\n');
  return { outPath: out.replace(/\\/g, '/'), bytes: Buffer.byteLength(page) + 1, assets: ids.length, ms: Date.now() - t0 };
}

// Run as a script.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  try {
    const r = await exportDeck({ deckPath: arg('--deck') ? resolve(arg('--deck')) : undefined, outPath: arg('--out') });
    console.log('exported ' + r.outPath + ' · ' + (r.bytes / 1048576).toFixed(1) + ' MB · ' + r.assets + ' files · ' + (r.ms / 1000).toFixed(1) + ' s');
  } catch (err) { console.error('Export stopped: ' + err.message); process.exit(1); }
}
