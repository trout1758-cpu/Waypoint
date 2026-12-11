// Local editor server: `npm run dev`, then open http://localhost:5173/#edit
//
// Serves dist/, rebuilds when src/ changes and reloads the page, and stands in for the
// artifact services the page uses inside Claude (window.claude): the deck is saved to
// decks/main.json, uploaded pictures/models/sounds go to assets/. File → Export presentation posts the deck to
// /__local/export, which writes one HTML file to exports/ (tools/export.mjs, loaded only when asked).
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync, watch, createReadStream } from 'node:fs';
import { join, dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist'), DECKS = join(ROOT, 'decks'), ASSETS = join(ROOT, 'assets');
const PORT = +(process.env.PORT || 5173);
const THREE_DIR = join(ROOT, 'node_modules', 'three');
const LOCAL_THREE = existsSync(join(THREE_DIR, 'build', 'three.module.min.js'));   // after npm install: no internet needed for three.js
const MAIN = join(DECKS, 'main.json'), ASSET_INDEX = join(ASSETS, 'index.json');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4' };

function build() {
  const r = spawnSync(process.execPath, [join(ROOT, 'build.mjs')], { cwd: ROOT, env: { ...process.env, QUIET: '1', ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' });
  if (r.status !== 0) { console.error('Build failed:\n' + (r.stderr || r.stdout)); return false; }
  return true;
}
build();

// Stand-in for window.claude.use(): db (deck/main ↔ decks/main.json), assets (→ assets/), user (always an editor).
const SHIM = `<script>
(function () {
  var json = function (r) { if (!r.ok) throw new Error('Local server said ' + r.status); return r.json(); };
  var doc = function (p) { return {
    get: function () { return fetch('/__local/db/' + p, { cache: 'no-store' }).then(json).then(function (r) { return { exists: r.exists, data: function () { return r.data; } }; }); },
    set: function (d) { return fetch('/__local/db/' + p, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }).then(json); },
    onSnapshot: function (cb) { doc(p).get().then(cb, function () {}); return function () {}; }
  }; };
  var services = {
    db: { doc: doc },
    user: { canEdit: function () { return Promise.resolve(true); } },
    assets: { upload: function (blob, o) { return fetch('/__local/assets?type=' + encodeURIComponent((o && o.type) || blob.type || ''), { method: 'POST', body: blob }).then(json); } }
  };
  window.claude = { local: true, use: function (name) { return Promise.resolve(services[name] || null); } };
  try { var es = new EventSource('/__local/events'); es.onmessage = function (e) { if (e.data === 'reload') location.reload(); }; } catch (err) {}
})();
</script>`;

const clients = new Set();
let ownWrite = '';                                     // the last deck text this server wrote (so its own saves don't reload the page)
function reload(why) { console.log('↻ ' + why); clients.forEach((res) => res.write('data: reload\n\n')); }

const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const readBody = (req) => new Promise((ok, fail) => { const parts = []; req.on('data', (c) => parts.push(c)); req.on('end', () => ok(Buffer.concat(parts))); req.on('error', fail); });
const inside = (base, p) => { const full = resolve(base, '.' + sep + p); return full === base || full.startsWith(base + sep) ? full : null; };
const assetIndex = () => { try { return JSON.parse(readFileSync(ASSET_INDEX, 'utf8')); } catch (err) { return {}; } };
const memory = new Map();                              // other db documents (only used for this visit)

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost'), path = decodeURIComponent(url.pathname);
    if (path === '/__local/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(': hello\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
    }
    if (path.startsWith('/__local/db/')) {
      const key = path.slice('/__local/db/'.length);
      if (req.method === 'PUT') {
        const d = JSON.parse((await readBody(req)).toString('utf8'));
        if (key === 'deck/main') {
          mkdirSync(DECKS, { recursive: true });
          ownWrite = JSON.stringify(JSON.parse(d.json), null, 2) + '\n';
          writeFileSync(MAIN, ownWrite);
        } else memory.set(key, d);
        return send(res, 200, { ok: true });
      }
      if (key === 'deck/main') {
        if (!existsSync(MAIN)) return send(res, 200, { exists: false });
        const text = readFileSync(MAIN, 'utf8');
        return send(res, 200, { exists: true, data: { json: JSON.stringify(JSON.parse(text)), savedAt: statSync(MAIN).mtime.toISOString() } });
      }
      return send(res, 200, memory.has(key) ? { exists: true, data: memory.get(key) } : { exists: false });
    }
    if (path === '/__local/assets' && req.method === 'POST') {
      const body = await readBody(req), id = randomBytes(16).toString('hex'), idx = assetIndex();
      mkdirSync(ASSETS, { recursive: true });
      writeFileSync(join(ASSETS, id), body);
      idx[id] = { type: url.searchParams.get('type') || 'application/octet-stream', size: body.length, added: new Date().toISOString() };
      writeFileSync(ASSET_INDEX, JSON.stringify(idx, null, 2) + '\n');
      return send(res, 200, { id, sizeBytes: body.length });
    }
    if (path === '/__local/export' && req.method === 'POST') {
      const deck = JSON.parse((await readBody(req)).toString('utf8'));
      try {
        const { exportDeck } = await import('./export.mjs');
        const r = await exportDeck({ deck });
        console.log('exported ' + r.outPath);
        return send(res, 200, { path: resolve(r.outPath), mb: +(r.bytes / 1048576).toFixed(1), seconds: +(r.ms / 1000).toFixed(1) });
      } catch (err) { return send(res, 400, { error: err.message }); }
    }
    if (path.startsWith('/_blob/')) {
      const id = path.slice(7), file = /^[0-9a-f]{32}$/.test(id) ? join(ASSETS, id) : null;
      if (!file || !existsSync(file)) return send(res, 404, 'not found', 'text/plain');
      res.writeHead(200, { 'content-type': (assetIndex()[id] || {}).type || 'application/octet-stream' });
      return createReadStream(file).pipe(res);
    }
    if (LOCAL_THREE && path.startsWith('/_three/')) {
      const file = inside(THREE_DIR, path.slice('/_three/'.length));
      if (!file || !existsSync(file) || statSync(file).isDirectory()) return send(res, 404, 'not found', 'text/plain');
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
      return createReadStream(file).pipe(res);
    }
    // Static files from dist/; the page gets the stand-in services.
    const rel = path === '/' ? 'index.html' : path.slice(1), file = inside(DIST, rel);
    if (!file || !existsSync(file) || statSync(file).isDirectory()) return send(res, 404, 'not found', 'text/plain');
    if (rel === 'index.html') {
      let html = readFileSync(file, 'utf8').replace('<head>', '<head>\n' + SHIM);
      if (LOCAL_THREE) html = html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\//g, '/_three/');
      return send(res, 200, html, TYPES['.html']);
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  } catch (err) { console.error(err); send(res, 500, String(err && err.message), 'text/plain'); }
});

// Rebuild on source changes; reload when the deck file is changed by something other than the editor.
let timer = 0;
const later = (fn) => { clearTimeout(timer); timer = setTimeout(fn, 120); };
for (const dir of ['src', 'public']) { const d = join(ROOT, dir); if (existsSync(d)) watch(d, { recursive: true }, () => later(() => { if (build()) reload(dir + '/ changed, rebuilt'); })); }
if (existsSync(DECKS)) watch(DECKS, () => later(() => { try { if (existsSync(MAIN) && readFileSync(MAIN, 'utf8') !== ownWrite) { ownWrite = readFileSync(MAIN, 'utf8'); reload('decks/main.json changed'); } } catch (err) { /* mid-write */ } }));
try { ownWrite = readFileSync(MAIN, 'utf8'); } catch (err) { /* no deck yet */ }

// listen(port) resolves with the port the server got (0 = any free one); tools/app.mjs and app/main.mjs call it.
export function listen(port) {
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => {
      server.off('error', fail);
      const p = server.address().port;
      console.log('Waypoint editor: http://localhost:' + p + '/#edit');
      console.log('Preview only:    http://localhost:' + p + '/');
      console.log('Saving to ' + MAIN);
      ok(p);
    });
  });
}
if (!process.env.WAYPOINT_APP) listen(PORT).catch((err) => { console.error(err.code === 'EADDRINUSE' ? 'Port ' + PORT + ' is already in use (is Waypoint already running?)' : err); process.exit(1); });
