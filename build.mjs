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
