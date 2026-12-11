// `npm run nk:install` copies the generated deck (decks/nk.json) over the editor's deck (decks/main.json). Once the
// owner edits the deck in the editor, that copy would silently throw his work away. So: it refuses when main.json has
// anything nk.json doesn't, and says how to go ahead; with --force it first keeps his copy in main.before-install.json.
// Works on copies in a temporary folder; never touches decks/.
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check } from './lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = join(root, 'tools', 'nk', 'install.mjs');
const dir = mkdtempSync(join(tmpdir(), 'nkinstall-'));
const from = join(dir, 'nk.json'), to = join(dir, 'main.json'), kept = join(dir, 'main.before-install.json');
const run = (...extra) => spawnSync(process.execPath, [script, '--from', from, '--to', to, ...extra], { encoding: 'utf8' });
try {
  check(existsSync(script), 'tools/nk/install.mjs exists');
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  check(/tools\/nk\/install\.mjs/.test(pkg.scripts['nk:install'] || ''), 'npm run nk:install runs tools/nk/install.mjs, is ' + pkg.scripts['nk:install']);

  // No editor deck yet: it just copies.
  writeFileSync(from, '{"v":1}');
  let r = run();
  check(r.status === 0 && readFileSync(to, 'utf8') === '{"v":1}', 'with no main.json it copies, status ' + r.status + ' ' + r.stderr);

  // Same content: nothing to lose, so it copies a newer generated deck.
  writeFileSync(from, '{"v":2}');
  writeFileSync(to, '{"v":1}');
  // …but main.json differs from the new nk.json, and the script cannot know it was the old generated copy: it refuses.
  r = run();
  check(r.status !== 0, 'main.json that differs from nk.json is not replaced without --force, status ' + r.status);
  check(readFileSync(to, 'utf8') === '{"v":1}', 'main.json is left exactly as it was');
  check(/--force/.test(r.stdout + r.stderr) && /main\.json/.test(r.stdout + r.stderr), 'the refusal says what to do, said: ' + (r.stdout + r.stderr).trim());

  // --force: keeps the editor's copy first, then replaces it.
  writeFileSync(to, '{"edited":true}');
  r = run('--force');
  check(r.status === 0 && readFileSync(to, 'utf8') === '{"v":2}', 'with --force it replaces main.json, status ' + r.status + ' ' + r.stderr);
  check(existsSync(kept) && readFileSync(kept, 'utf8') === '{"edited":true}', 'with --force the editor\'s copy is kept in main.before-install.json');

  // Identical files: nothing to do, and no complaint.
  r = run();
  check(r.status === 0 && readFileSync(to, 'utf8') === '{"v":2}', 'identical files: exits 0, status ' + r.status);
  console.log('nk:install guard ok');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
