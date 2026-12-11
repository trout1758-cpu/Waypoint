// npm run nk:install [-- --force] — put the generated NK deck (decks/nk.json) where the editor opens it (decks/main.json).
// The editor saves its changes into main.json, so a plain copy would throw them away: when main.json holds anything
// nk.json doesn't, this refuses and says so. --force keeps the editor's copy in main.before-install.json, then copies.
// (--from / --to name other files; the check in test/nkinstall.mjs uses them.)
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const args = process.argv.slice(2), opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const from = opt('--from', join(root, 'decks', 'nk.json')), to = opt('--to', join(root, 'decks', 'main.json'));
const force = args.includes('--force'), kept = join(dirname(to), 'main.before-install.json');

const next = readFileSync(from, 'utf8');
if (existsSync(to)) {
  const now = readFileSync(to, 'utf8');
  if (now === next) { console.log('decks/main.json is already the generated deck; nothing to do.'); process.exit(0); }
  if (!force) {
    console.log('Not replacing decks/main.json: it differs from the generated deck, so it may hold changes made in the editor.\n'
      + 'To replace it anyway (your copy is kept in decks/main.before-install.json): npm run nk:install -- --force');
    process.exit(1);
  }
  writeFileSync(kept, now);
  console.log('Kept the editor\'s copy in ' + kept);
}
copyFileSync(from, to);
console.log('Installed ' + from + ' as ' + to);
