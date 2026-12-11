// Build: bundle src/ into dist/ (index.html with the boot script inlined, waypoint.js, editor.js),
// copy public/ (draco decoder, sample models) and the deck (as deck.json): decks/demo.json, the example deck,
// unless DECK=<file> names another. The assets that deck uses are copied from assets/ to dist/_blob/.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
const at = (p) => new URL(p, import.meta.url);
const r = (f) => readFileSync(at('./src/' + f), 'utf8').trimEnd();
mkdirSync(at('./dist/'), { recursive: true });

const html = r('index.html').replace('/*@boot*/', () => r('boot.js'));
writeFileSync(at('./dist/index.html'), html + '\n');

const engine = "/* Waypoint 3D deck engine. Shared by the presentation (index.html) and the editor (editor.js). */\nimport * as THREE from 'three';\n\n"
  + ['models', 'kit', 'presets', 'objects', 'overlay', 'engine', 'present'].map((n) => r(n + '.js')).join('\n\n')
  + '\n\nexport { THREE, Kit, Models, Presets, Objects, Overlay, Waypoint, Present };\n';
writeFileSync(at('./dist/waypoint.js'), engine);
writeFileSync(at('./dist/editor.js'), r('editor.js') + '\n\n' + r('editor2d.js') + '\n');

if (existsSync(at('./public/'))) cpSync(at('./public/'), at('./dist/'), { recursive: true });
const deckFile = readFileSync(process.env.DECK ? resolve(process.env.DECK) : at('./decks/demo.json'));
writeFileSync(at('./dist/deck.json'), deckFile);

// Only the assets this deck references: its assets[] list and any /_blob/<id> it points at.
rmSync(at('./dist/_blob/'), { recursive: true, force: true });
const used = new Set((JSON.parse(deckFile).assets || []).map((a) => a.id));
for (const m of String(deckFile).matchAll(/\/_blob\/([0-9a-f]{32})/g)) used.add(m[1]);
for (const id of used) if (/^[0-9a-f]{32}$/.test(id) && existsSync(at('./assets/' + id))) cpSync(at('./assets/' + id), at('./dist/_blob/' + id));

if (!process.env.QUIET) console.log('built dist/  index.html', (html.length / 1024).toFixed(1) + ' KB · waypoint.js', (engine.length / 1024).toFixed(1) + ' KB');

// `node build.mjs android`: dist-android/, the web part of the Android app (see android/ and src/android.js).
// The same page plus src/android.js (on-device storage and GitHub sync), and three.js copied in, so it runs offline:
// only the three.js add-on files the code imports, followed through their own imports.
if (process.argv.includes('android')) {
  const { rmSync, readdirSync } = await import('node:fs');
  const { dirname, join, normalize } = await import('node:path');
  const out = at('./dist-android/'), three = at('./node_modules/three/');
  rmSync(out, { recursive: true, force: true });
  cpSync(at('./dist/'), out, { recursive: true });
  const need = new Set(['build/three.module.min.js']);
  for (const f of readdirSync(at('./src/'))) for (const m of readFileSync(at('./src/' + f), 'utf8').matchAll(/three\/addons\/([\w/.-]+\.js)/g)) need.add('examples/jsm/' + m[1]);
  const todo = [...need];
  while (todo.length) {
    const p = todo.pop();
    if (!p.startsWith('examples/')) continue;
    for (const m of readFileSync(new URL(p, three), 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const q = normalize(join(dirname(p), m[1])).replace(/\\/g, '/');
      if (!need.has(q)) { need.add(q); todo.push(q); }
    }
  }
  for (const p of need) { mkdirSync(new URL('three/' + dirname(p) + '/', out), { recursive: true }); cpSync(new URL(p, three), new URL('three/' + p, out)); }
  const page = readFileSync(new URL('index.html', out), 'utf8')
    .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\//g, './three/')
    .replace('initial-scale=1,', 'initial-scale=1, maximum-scale=1, user-scalable=no,')          // pinches belong to the editor, not page zoom
    .replace('<head>', '<head>\n<script>\n' + r('android.js') + '\n</script>');
  writeFileSync(new URL('index.html', out), page);
  if (!process.env.QUIET) console.log('built dist-android/  three.js files', need.size);
}
