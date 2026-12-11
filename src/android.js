// The Android app's side of the page (only in dist-android/, from `node build.mjs android`; runs before boot).
//
// 1. Stands in for window.claude, as tools/serve.mjs does on the computer: the deck is kept on the tablet in
//    files/waypoint/decks/main.json and uploads in files/waypoint/assets/<id> (+ index.json), the same layout as the
//    repository. The app's MainActivity serves /_blob/<id> from that folder.
// 2. Syncs that folder with a GitHub repository (the one GitHub Desktop uses on the computer) through the GitHub API:
//    it fetches the latest deck when the app opens and sends changes a little after you edit, when the app goes to
//    the background, or from File → "Sync with GitHub now". If the deck changed on both sides it asks which to keep.
// Tests set window.WAYPOINT_FAKE_FS (and api.github.com is mocked) to run this in a desktop browser.
(function () {
  const C = window.Capacitor;
  const native = !!(C && C.isNativePlatform && C.isNativePlatform());
  if (!native && !window.WAYPOINT_FAKE_FS) return;
  const FS = window.WAYPOINT_FAKE_FS || C.Plugins.Filesystem;
  const DIR = 'DATA', BASE = 'waypoint/', DECK = 'decks/main.json', INDEX = 'assets/index.json', STATE = 'sync.json';
  const CONFIG = 'github.json';                              // { repo, branch, token }, in the app's own storage

  // The app is the editor: open straight into it.
  if (!location.hash) history.replaceState(null, '', '#edit');

  /* ---------- files on the tablet ---------- */
  const readText = async (p) => { try { return (await FS.readFile({ path: BASE + p, directory: DIR, encoding: 'utf8' })).data; } catch (err) { return null; } };
  const writeText = (p, data) => FS.writeFile({ path: BASE + p, directory: DIR, encoding: 'utf8', data, recursive: true });
  const readJSON = async (p, fallback) => { const t = await readText(p); try { return t ? JSON.parse(t) : fallback; } catch (err) { return fallback; } };
  const writeJSON = (p, v) => writeText(p, JSON.stringify(v, null, 2) + '\n');
  const CHUNK = 3 << 20;                                       // base64 characters per write (a multiple of 4)
  async function writeBase64(p, b64) {
    await FS.writeFile({ path: BASE + p, directory: DIR, data: b64.slice(0, CHUNK), recursive: true });
    for (let k = CHUNK; k < b64.length; k += CHUNK) await FS.appendFile({ path: BASE + p, directory: DIR, data: b64.slice(k, k + CHUNK) });
  }
  const readBase64 = async (p) => (await FS.readFile({ path: BASE + p, directory: DIR })).data;
  function blobToBase64(blob) {
    return new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, '')); r.onerror = () => fail(r.error); r.readAsDataURL(blob); });
  }
  const b64ToText = (b64) => { const bin = atob(b64.replace(/\s+/g, '')), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); };
  const pretty = (json) => JSON.stringify(JSON.parse(json), null, 2) + '\n';   // the same layout the computer saves

  let state = null;                                            // { head, deckSha, dirty, syncedAt }: what was last in step with GitHub
  const loadState = async () => { if (!state) state = await readJSON(STATE, { head: '', deckSha: '', dirty: false, syncedAt: '' }); return state; };
  const saveState = () => writeJSON(STATE, state);
  let edits = 0;                                               // bumps on every local change, so a sync can tell if more came in meanwhile
  async function changed() { await loadState(); edits++; if (!state.dirty) { state.dirty = true; await saveState(); } schedulePush(); }

  /* ---------- the services the page asks for (window.claude.use) ---------- */
  const memory = new Map();
  const doc = (p) => ({
    async get() {
      if (p !== 'deck/main') return { exists: memory.has(p), data: () => memory.get(p) };
      const t = await readText(DECK);
      return t ? { exists: true, data: () => ({ json: JSON.stringify(JSON.parse(t)), savedAt: '' }) } : { exists: false, data: () => undefined };
    },
    async set(d) {
      if (p !== 'deck/main') { memory.set(p, d); return; }
      const text = pretty(d.json);
      if (text === (await readText(DECK))) return;
      await writeText(DECK, text);
      await changed();
    },
    onSnapshot(cb) { this.get().then(cb, () => {}); return () => {}; },
  });
  const hex = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const services = {
    db: { doc },
    user: { canEdit: async () => true },
    assets: {
      async upload(blob, o) {
        const id = hex();
        await writeBase64('assets/' + id, await blobToBase64(blob));
        const idx = await readJSON(INDEX, {});
        idx[id] = { type: (o && o.type) || blob.type || 'application/octet-stream', size: blob.size, added: new Date().toISOString(), here: true };
        await writeJSON(INDEX, idx);
        await changed();
        return { id, sizeBytes: blob.size };
      },
    },
  };
  window.claude = { local: true, use: (name) => Promise.resolve(services[name] || null) };

  /* ---------- GitHub ---------- */
  let config = {};
  const configLoaded = readJSON(CONFIG, {}).then((c) => { config = c || {}; });
  const cfg = () => config;
  const ready = () => { const c = cfg(); return !!(c.repo && c.token); };
  async function gh(path, opts) {
    const c = cfg(), o = opts || {};
    let res;
    try {
      res = await fetch('https://api.github.com/repos/' + c.repo + path, {
        method: o.method || 'GET', cache: 'no-store',
        headers: Object.assign({ Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, o.body ? { 'Content-Type': 'application/json' } : {}),
        body: o.body ? JSON.stringify(o.body) : undefined,
      });
    } catch (err) { const e = new Error('No connection to GitHub right now.'); e.offline = true; throw e; }
    if (!res.ok) {
      const e = new Error(res.status === 401 ? 'GitHub did not accept the access token.' : res.status === 403 ? 'The access token is not allowed to do that (it needs Contents: read and write).' : res.status === 404 ? 'GitHub could not find that repository or branch (check the name, and that the token can see it).' : 'GitHub said ' + res.status + '.');
      e.status = res.status; throw e;
    }
    return res.json();
  }
  const branch = () => encodeURIComponent(cfg().branch || 'main');
  async function remote() {
    const ref = await gh('/git/ref/heads/' + branch());
    const commit = await gh('/git/commits/' + ref.object.sha);
    const tree = await gh('/git/trees/' + commit.tree.sha + '?recursive=1');
    const files = {};
    for (const t of tree.tree) if (t.type === 'blob') files[t.path] = t.sha;
    return { head: ref.object.sha, tree: commit.tree.sha, files };
  }
  const blobB64 = async (sha) => (await gh('/git/blobs/' + sha)).content.replace(/\s+/g, '');
  const isAsset = (p) => /^assets\/[0-9a-f]{32}$/.test(p);

  // Fetch what is new on GitHub. Returns 'conflict' when both sides changed the deck.
  // Only the files the deck mentions come down (old uploads it no longer uses stay on GitHub). Each one is noted in the
  // index as it arrives, so a download that is cut off carries on where it stopped, and a new deck replaces the
  // tablet's only once all of its files are here.
  async function pull(R) {
    await loadState();
    const deckSha = R.files[DECK];
    let incoming = null;
    if (deckSha && deckSha !== state.deckSha) {
      if (state.dirty && await readText(DECK)) return 'conflict';
      incoming = b64ToText(await blobB64(deckSha));
    }
    const text = incoming || (await readText(DECK)) || '';
    const idx = await readJSON(INDEX, {});
    const need = Object.keys(R.files).filter(isAsset).map((p) => p.slice(7)).filter((id) => text.includes(id) && !(idx[id] && idx[id].here));
    if (need.length) {
      let theirs = {};
      if (R.files[INDEX]) { try { theirs = JSON.parse(b64ToText(await blobB64(R.files[INDEX]))); } catch (err) { /* not JSON: ignore */ } }
      for (let k = 0; k < need.length; k++) {
        toast('Getting the deck’s pictures and models from GitHub: ' + (k + 1) + ' of ' + need.length + '…', 120000);
        await writeBase64('assets/' + need[k], await blobB64(R.files['assets/' + need[k]]));
        idx[need[k]] = Object.assign({ type: 'application/octet-stream' }, theirs[need[k]], idx[need[k]], { here: true });
        await writeJSON(INDEX, idx);
      }
      if (incoming === null) toast('Got the deck’s pictures and models from GitHub.');
    }
    if (incoming !== null) { await writeText(DECK, incoming); state.deckSha = deckSha; }
    if (!state.dirty) state.head = R.head;
    await saveState();
    return incoming !== null ? 'reload' : 'ok';
  }

  // Send the tablet's deck and new uploads to GitHub as one commit. force: keep the tablet's deck even if GitHub's changed.
  async function push(R, force) {
    await loadState();
    const local = await readText(DECK);
    if (!state.dirty || !local) return 'ok';
    if (!force && R.files[DECK] && R.files[DECK] !== state.deckSha) return 'conflict';
    const at = edits;
    const entries = [];
    const blob = async (content, encoding) => (await gh('/git/blobs', { method: 'POST', body: { content, encoding } })).sha;
    const deckSha = await blob(local, 'utf-8');
    entries.push({ path: DECK, mode: '100644', type: 'blob', sha: deckSha });
    const idx = await readJSON(INDEX, {});
    for (const id of Object.keys(idx)) {
      if (R.files['assets/' + id]) continue;
      entries.push({ path: 'assets/' + id, mode: '100644', type: 'blob', sha: await blob(await readBase64('assets/' + id), 'base64') });
    }
    if (entries.length > 1 || !R.files[INDEX]) {                // new uploads: also update assets/index.json, merged with GitHub's
      let theirs = {};
      if (R.files[INDEX]) { try { theirs = JSON.parse(b64ToText(await blobB64(R.files[INDEX]))); } catch (err) { theirs = {}; } }
      const merged = Object.assign({}, theirs);
      for (const [k, v] of Object.entries(idx)) { const { here, ...rest } = v; merged[k] = Object.assign({}, merged[k], rest); }
      entries.push({ path: INDEX, mode: '100644', type: 'blob', sha: await blob(JSON.stringify(merged, null, 2) + '\n', 'utf-8') });
    }
    const tree = await gh('/git/trees', { method: 'POST', body: { base_tree: R.tree, tree: entries } });
    const commit = await gh('/git/commits', { method: 'POST', body: { message: 'Waypoint on the tablet: save the deck', tree: tree.sha, parents: [R.head] } });
    await gh('/git/refs/heads/' + branch(), { method: 'PATCH', body: { sha: commit.sha, force: false } });
    for (const id of Object.keys(idx)) idx[id].here = true;
    await writeJSON(INDEX, idx);
    Object.assign(state, { head: commit.sha, deckSha, dirty: edits !== at, syncedAt: new Date().toISOString() });
    await saveState();
    return 'ok';
  }

  let busy = null, pushTimer = 0, editor = null, pendingConflict = false;
  const toast = (t, ms) => { if (window.deck && window.deck.toast) window.deck.toast(t, ms || 4000); };
  function schedulePush() { clearTimeout(pushTimer); if (ready()) pushTimer = setTimeout(() => sync({ quiet: true }), 45000); }
  async function sync(o) {
    o = o || {};
    if (!ready()) { if (!o.quiet) settings(); return; }
    if (busy) return busy;
    clearTimeout(pushTimer);
    busy = (async () => {
      try {
        let R = await remote();
        let r = o.keep === 'github' ? 'conflict' : await pull(R);
        if (o.keep === 'github') {
          await writeText(DECK, b64ToText(await blobB64(R.files[DECK])));
          Object.assign(state, { deckSha: R.files[DECK], dirty: false, head: R.head });
          await saveState(); r = 'reload';
          await pull(R);
        } else if (r !== 'reload') {
          for (let tries = 0; tries < 2; tries++) {
            try { r = (r === 'conflict' && !o.keep) ? 'conflict' : await push(R, o.keep === 'tablet'); break; }
            catch (err) { if (err.status !== 422 || tries) throw err; R = await remote(); }   // GitHub moved on meanwhile: try once more
          }
        }
        if (r === 'conflict') { pendingConflict = true; askConflict(); return; }
        pendingConflict = false;
        state.syncedAt = new Date().toISOString(); await saveState();
        if (r === 'reload') { toast('Got the latest deck from GitHub.'); setTimeout(() => location.reload(), 900); return; }
        if (!o.quiet) toast('In step with GitHub.');
      } catch (err) {
        if (!o.quiet || !err.offline) toast((err.offline ? '' : 'GitHub sync: ') + err.message + (err.offline ? ' Changes are kept on the tablet and sent later.' : ''), 7000);
        console.warn('GitHub sync:', err);
      } finally { busy = null; }
    })();
    return busy;
  }

  /* ---------- dialogs (they use the editor's own) ---------- */
  function field(label, input, help) {
    return mk('label', { style: 'display:block;margin:12px 0 0' }, [mk('div', { style: 'font-weight:600;margin-bottom:4px', textContent: label }), input, help ? mk('div', { className: 'sub', style: 'margin-top:4px', textContent: help }) : null]);
  }
  function mk(tag, props, kids) { const e = Object.assign(document.createElement(tag), props || {}); (kids || []).forEach((k) => k && e.append(k)); return e; }
  function settings() {
    if (!editor) return;
    const c = cfg();
    const repo = mk('input', { type: 'text', value: c.repo || '', placeholder: 'your-name/Waypoint', autocapitalize: 'off', spellcheck: false });
    const br = mk('input', { type: 'text', value: c.branch || 'main', autocapitalize: 'off', spellcheck: false });
    const tok = mk('input', { type: 'password', value: c.token || '', placeholder: 'github_pat_…', autocomplete: 'off' });
    const form = mk('div', {}, [
      field('Repository', repo, 'The one GitHub Desktop syncs on your computer, as owner/name.'),
      field('Branch', br),
      field('Access token', tok, 'On github.com: Settings → Developer settings → Fine-grained tokens → Generate new token. Choose only this repository, and under Repository permissions set Contents to “Read and write”.'),
    ]);
    editor.modal('Sync with GitHub', 'The tablet keeps its own copy of your deck and models and swaps changes with this repository. On your computer, use Pull and Push in GitHub Desktop to get the same changes.', null, async () => {
      const next = { repo: repo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, ''), branch: br.value.trim() || 'main', token: tok.value.trim() };
      if (next.repo && !/^[\w.-]+\/[\w.-]+$/.test(next.repo)) { toast('Write the repository as owner/name.'); return false; }
      const old = config;
      config = next;
      if (next.repo && next.token) {
        try { await gh('/git/ref/heads/' + branch()); }
        catch (err) { config = old; toast(err.message, 7000); return false; }
      }
      await writeJSON(CONFIG, next);
      if (!next.repo || !next.token) { toast('GitHub sync is off.'); return true; }
      if (old.repo !== next.repo || (old.branch || 'main') !== next.branch) { await loadState(); Object.assign(state, { head: '', deckSha: '' }); await saveState(); }
      sync();
      return true;
    }, form);
  }
  function askConflict() {
    if (!editor) return;                                       // asked once the editor is up
    const tablet = mk('input', { type: 'radio', name: 'keep', value: 'tablet', checked: true }), github = mk('input', { type: 'radio', name: 'keep', value: 'github' });
    const opt = (input, text) => mk('label', { style: 'display:flex;gap:8px;align-items:center;margin:10px 0 0' }, [input, mk('span', { textContent: text })]);
    editor.modal('The deck changed in two places', 'Since the last sync it was changed here and on GitHub (from your computer). Choose the one to keep; the other is replaced. Both stay in the repository’s history on GitHub.', null, () => {
      sync({ keep: github.checked ? 'github' : 'tablet' }); return true;
    }, mk('div', {}, [opt(tablet, 'Keep the tablet’s version and send it to GitHub'), opt(github, 'Keep the version on GitHub')]));
  }
  function ago(iso) {
    if (!iso) return '';
    const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(iso).toLocaleDateString();
  }

  window.waypointHost = {
    attach(env) { editor = env; if (pendingConflict) askConflict(); },
    menu() {
      const on = ready(), s = state || {};
      const title = !on ? 'GitHub sync (off)' : s.dirty ? 'GitHub sync · changes not sent yet' : s.syncedAt ? 'GitHub sync · in step ' + ago(s.syncedAt) : 'GitHub sync';
      return [{ title, items: on ? [{ label: 'Sync with GitHub now', run: () => sync() }, { label: 'GitHub sync settings…', run: settings }] : [{ label: 'Set up GitHub sync…', run: settings }] }];
    },
    sync, settings,
  };

  // Sync when the app opens, and send changes when it goes to the background.
  window.addEventListener('load', () => setTimeout(async () => { await configLoaded; await loadState(); if (ready()) sync({ quiet: true }); }, 1500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ready() && state && state.dirty) sync({ quiet: true }); });
})();
