// The asset ingest: figures from the PowerPoint, renders from models-in/, and the sandbox deck's models all
// get ids in assets/, entries in assets/index.json and friendly keys in tools/nk/manifest.json.
// `node test/ingest.mjs` (NK_PPTX=<file> overrides where the PowerPoint is read from)
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { check } from './lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const pptx = process.env.NK_PPTX || 'C:/Users/trout/.claude/uploads/e084f893-f22e-4d8a-9b5d-c4d37e389e85/5a15a563-2nd_Draft_-_How_Tumors_Inhibit_Natural_Killer_Cells.pptx';
const args = ['--figures', pptx, '--models', 'models-in', '--sandbox', 'decks/sandbox-backup.json'];
const ingest = () => execFileSync(process.execPath, [root + 'tools/ingest-assets.mjs', ...args], { cwd: root, encoding: 'utf8' });
const read = (p) => readFileSync(root + p, 'utf8');

if (!check(existsSync(pptx), 'the PowerPoint is not at ' + pptx + ' (set NK_PPTX)')) process.exit(1);

const out1 = ingest(), index1 = read('assets/index.json');
const out2 = ingest(), index2 = read('assets/index.json');
check(index1 === index2, 'running the ingest twice changed assets/index.json');
console.log(out2.trim());

const index = JSON.parse(index2);
const bad = Object.keys(index).filter((id) => !/^[0-9a-f]{32}$/.test(id));
check(bad.length === 0, 'index ids that are not 32 lower-case hex: ' + bad.join(', '));

const manifest = JSON.parse(read('tools/nk/manifest.json'));
for (const [key, a] of Object.entries(manifest)) {
  const at = root + 'assets/' + a.id;
  if (check(existsSync(at), key + ': assets/' + a.id + ' missing')) check(statSync(at).size === a.size, key + ': size ' + a.size + ' does not match the file');
  check(index[a.id], key + ': ' + a.id + ' has no entry in assets/index.json');
  check(a.kind === 'image' || a.kind === 'model', key + ': kind is ' + a.kind);
}

const figures = ['fig_human_flux', 'fig_mouse_flux', 'fig_met_mouse', 'fig_met_human', 'fig_becn1_protein', 'fig_becn1_killing',
  'fig_cxcr4_mfi', 'fig_cxcl12_flux', 'fig_cxcl12_killing', 'fig_plerix_flux', 'fig_plerix_killing', 'diagram_therapy_cycle', 'diagram_mechanism'];
for (const key of figures) {
  if (!check(manifest[key], 'figure ' + key + ' missing from the manifest')) continue;
  const want = key === 'diagram_mechanism' ? 'image/jpeg' : 'image/png';
  check((index[manifest[key].id] || {}).type === want, key + ' is ' + (index[manifest[key].id] || {}).type + ', expected ' + want);
}

// The sandbox models the deck reuses resolve by name.
for (const key of ['nk_cell_stylized', 'tumor_tissue_lite', 'TGFb_receptor_unbound_surface', 'TGFb_receptor_bound_surface',
  'TGF-beta_dimer_surface', 'CXCR4_unbound_surface', 'CXCR4_bound_surface', 'CXCL12_surface']) {
  check(manifest[key] && manifest[key].kind === 'model', 'sandbox model ' + key + ' missing from the manifest');
}
// Same-named sandbox files with different content stay reachable: three different tumor_v3_lite.glb exist.
check(Object.keys(manifest).filter((k) => k.startsWith('tumor_v3_lite')).length === 3, 'expected all three tumor_v3_lite versions in the manifest');
// It reports which requested models have not arrived: every `name.glb` heading in the request doc, less models-in/.
// A request whose **Status.** line says Dropped is off the list; one delivered as numbered variants (name_1.glb) counts.
const sections = read('docs/model-requests.md').split(/^(?=## \d+\. `)/m).map((sec) => [sec.match(/^## \d+\. `([^`]+)\.glb`/), sec]).filter(([m]) => m);
check(sections.length === 24, 'expected 24 requested models in docs/model-requests.md, found ' + sections.length);
const dropped = sections.filter(([, sec]) => /^\*\*Status\.\*\*.*\bdropped\b/im.test(sec)).map(([m]) => m[1]);
check(dropped.join() === 'flow_cytometer', 'expected only flow_cytometer marked dropped, found ' + (dropped.join() || 'none'));
const requested = sections.map(([m]) => m[1]).filter((n) => !dropped.includes(n));
const arrived = requested.filter((n) => existsSync(root + 'models-in/' + n + '.glb') || existsSync(root + 'models-in/' + n + '_1.glb'));
for (const n of arrived) { const k = manifest[n] ? n : n + '_1'; check(manifest[k] && manifest[k].kind === 'model', 'arrived render ' + n + ' missing from the manifest'); }
const missing = requested.length - arrived.length;
check(new RegExp('still missing: ' + missing + '\\b').test(out2), 'the ingest did not report ' + missing + ' requested models still missing');
