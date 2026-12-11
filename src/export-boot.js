// Start-up of an exported presentation (see tools/export.mjs). Everything comes from inside this page: the deck, its
// pictures and models (base64 in #wp-files), the engine and three.js (blob: modules named by the import map).
// Never the network, never a deck saved in this browser.
import * as W from 'waypoint';

const fail = (text) => window.waypointFail(text);
let deck;
try {
  const files = JSON.parse(document.getElementById('wp-files').textContent), urls = {};
  for (const [id, [type, b64]] of Object.entries(files)) {
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    urls[id] = URL.createObjectURL(new Blob([bytes], { type }));
  }
  const text = document.getElementById('wp-deck').textContent.replace(/\/_blob\/([0-9a-f]{32})/g, (m, id) => urls[id] || m);
  deck = JSON.parse(text);
} catch (err) { fail('This presentation file is damaged: ' + err.message); throw err; }

// 3D labels are drawn once onto canvases: their fonts (inside this file) are loaded first.
try {
  const faces = ['400 1em "Bricolage Grotesque"', '700 1em "Bricolage Grotesque"', '400 1em "IBM Plex Mono"', '500 1em "IBM Plex Mono"', '600 1em "IBM Plex Mono"'];
  await Promise.race([Promise.all(faces.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 3000))]);
} catch (err) { /* draw with fallbacks */ }

const api = W.Waypoint.start(deck, W.Kit);
window.deck = api;
try { window.present = W.Present.attach(api, { use: () => Promise.resolve(null), runtime: false, mayEdit: () => Promise.resolve(false) }); }
catch (err) { console.error('Presenter tools failed to start:', err); }
{ const f = document.getElementById('fail'); if (/not loaded yet/.test(f.textContent)) f.hidden = true; }
