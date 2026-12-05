// Load the deck: the copy saved from the editor if there is one, otherwise deck.json beside this page.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const runtime = !!(window.claude && window.claude.use);
const use = (name) => (runtime ? Promise.resolve(window.claude.use(name)).catch(() => null) : Promise.resolve(null));
const LOCAL_KEY = 'waypoint-deck';

async function fromStore() {
  const db = await use('db');
  if (!db) return null;
  try {
    const snap = await db.doc('deck/main').get();
    if (!snap.exists) return null;
    const d = snap.data();
    return d && typeof d.json === 'string' ? JSON.parse(d.json) : null;
  } catch (err) { console.warn('Saved deck could not be read:', err); return null; }
}
function fromBrowser() {
  try { const t = localStorage.getItem(LOCAL_KEY); return t ? JSON.parse(t) : null; } catch (err) { return null; }
}
async function fromFile() {
  const res = await fetch('deck.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('deck.json was not found (' + res.status + ').');
  return res.json();
}

let W;
try { W = await import('./waypoint.js'); }
catch (err) { window.waypointFail('The 3D engine did not load. Check your connection, then reload.'); throw err; }

let deck = null, source = 'file';
const stored = runtime ? await Promise.race([fromStore(), wait(8000).then(() => null)]) : null;
if (stored) { deck = stored; source = 'store'; }
if (!deck) { const local = fromBrowser(); if (local) { deck = local; source = 'browser'; } }
if (!deck) {
  try { deck = await fromFile(); }
  catch (err) { window.waypointFail('The deck could not be loaded. ' + err.message); throw err; }
}

const api = W.Waypoint.start(deck, W.Kit);
window.deck = api;
try { if (localStorage.getItem('waypoint-preview-stats') === '1') api.setStats(true); } catch (err) { /* storage off */ }
try { window.present = W.Present.attach(api, { use, runtime, mayEdit: () => mayEdit() }); } catch (err) { console.error('Presenter tools failed to start:', err); }
{ const f = document.getElementById('fail'); if (/not loaded yet/.test(f.textContent)) f.hidden = true; }

// The editor: offered to people who can edit this page (and always when the page runs outside Claude).
let editor = null;
async function openEditor() {
  if (!editor) {
    const mod = await import('./editor.js');
    editor = await mod.open(api, { W, use, runtime, source, LOCAL_KEY, fromFile });
  } else editor.show();
}
async function mayEdit() {
  if (!runtime) return true;
  const user = await use('user');
  if (!user) return false;
  return (await user.canEdit()) === true;
}
mayEdit().then((ok) => {
  if (!ok) return;
  const b = document.getElementById('btnEdit');
  b.hidden = false;
  b.addEventListener('click', openEditor);
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'e' || e.key === 'E') && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) && !document.getElementById('stage').classList.contains('editing')) { e.preventDefault(); openEditor(); }
  });
  if (location.hash === '#edit') openEditor();
});
