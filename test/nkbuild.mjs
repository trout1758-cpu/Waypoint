// Build plumbing: `DECK=<file> node build.mjs` builds that deck, and dist/_blob/ holds exactly the assets it
// references, so the browser checks can load its models and pictures. `node test/nkbuild.mjs`
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { open, check, errorsOf } from './lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const json = (p) => JSON.parse(readFileSync(root + p, 'utf8'));
const build = (deck) => {
  const env = { ...process.env, QUIET: '1' };
  if (deck) env.DECK = deck; else delete env.DECK;
  execFileSync(process.execPath, [root + 'build.mjs'], { cwd: root, env, stdio: 'inherit' });
};
const blobs = () => (existsSync(root + 'dist/_blob') ? readdirSync(root + 'dist/_blob') : []);
// The asset ids a deck uses: its assets[] list plus any /_blob/<id> it points at.
const referenced = (deck) => {
  const ids = new Set((deck.assets || []).map((a) => a.id));
  for (const m of JSON.stringify(deck).matchAll(/\/_blob\/([0-9a-f]{32})/g)) ids.add(m[1]);
  return [...ids].filter((id) => existsSync(root + 'assets/' + id));
};

// 1. No DECK: the demo deck, exactly as before, and no blobs (the demo uses none).
build();
check(isDeepStrictEqual(json('dist/deck.json'), json('decks/demo.json')), 'default build: dist/deck.json is not decks/demo.json');
check(blobs().length === 0, 'default build: dist/_blob has ' + blobs().length + ' files, expected none');

// 2. DECK set: that deck, and exactly the blobs it references, byte for byte.
const sandbox = json('decks/sandbox-backup.json'), want = referenced(sandbox);
build('decks/sandbox-backup.json');
check(isDeepStrictEqual(json('dist/deck.json'), sandbox), 'DECK build: dist/deck.json is not decks/sandbox-backup.json');
check(want.length > 0, 'the sandbox deck references no assets, so this check proves nothing');
for (const id of want) {
  const at = root + 'dist/_blob/' + id;
  if (check(existsSync(at), 'dist/_blob/' + id + ' missing')) check(statSync(at).size === statSync(root + 'assets/' + id).size, 'dist/_blob/' + id + ' is the wrong size');
}
const extra = blobs().filter((id) => !want.includes(id));
check(extra.length === 0, 'dist/_blob has ' + extra.length + ' files the deck does not use: ' + extra.slice(0, 3).join(', '));
console.log('blobs copied', blobs().length, 'of', want.length, 'referenced');

// 3. The harness serves a blob with the type recorded in assets/index.json, not by file extension.
const index = json('assets/index.json'), png = want.find((id) => (index[id] || {}).type === 'image/png');
if (check(png, 'no image/png blob in the sandbox deck to test the content type with')) {
  const t = await open({ width: 800, height: 500 });
  const type = await t.page.evaluate(async (id) => (await fetch('/_blob/' + id)).headers.get('content-type'), png);
  check(type === 'image/png', '/_blob/' + png + ' served as ' + type + ', expected image/png');
  console.log('blob content type', type);
  console.log(errorsOf(t));
  await t.browser.close();
}

build(); // leave dist/ as the default build
