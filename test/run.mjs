// Runs the browser checks one after another: `npm test` (all) or `npm test -- st2 v1` (some).
// Each check prints what it measured; this reports which ones exited badly or logged console errors.
// Screenshots land in test/out/ — look at them, they are the real check.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const ALL = ['android', 'touch', 'v1', 'u1', 's1', 's3', 'morph', 'st1', 'st2', 'st3',
  'ed1', 'ed2', 'e2d', 'eddark', 'palette', 'trans', 'templates', 'runtime',
  'objects', 'charts', 'face', 'entrances', 'spot', 'mood', 'chapters', 'walk', 'plinth', 'flyclick', 'inside', 'nk', 'nkinstall', 'export', 'exportui', 'nkexport', 'tint', 'glow', 'seethrough', 'typing'];
const pick = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const list = pick.length ? pick : ALL;
const bad = [];
for (const name of list) {
  const out = await new Promise((done) => {
    const p = spawn(process.execPath, [here + name + '.mjs'], { cwd: here + '..' });
    let text = '';
    p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; });
    p.on('close', (code) => done({ code, text }));
  });
  const errors = /PAGEERROR|^\s*error:/m.test(out.text);
  console.log((out.code === 0 && !errors ? '✓ ' : '✗ ') + name);
  if (out.code !== 0 || errors || process.argv.includes('--verbose')) { console.log(out.text.trim().split('\n').map((l) => '    ' + l).join('\n')); if (out.code !== 0 || errors) bad.push(name); }
}
console.log(bad.length ? '\nProblems in: ' + bad.join(', ') : '\nAll checks ran clean. Screenshots: test/out/');
process.exit(bad.length ? 1 : 0);
