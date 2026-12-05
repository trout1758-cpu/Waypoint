// Build: bundle src/ into dist/ (index.html with the boot script inlined, waypoint.js, editor.js),
// copy public/ (draco decoder, sample models) and decks/demo.json (as deck.json, the example deck).
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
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
writeFileSync(at('./dist/deck.json'), readFileSync(at('./decks/demo.json')));

if (!process.env.QUIET) console.log('built dist/  index.html', (html.length / 1024).toFixed(1) + ' KB · waypoint.js', (engine.length / 1024).toFixed(1) + ' KB');
