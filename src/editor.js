/* ==========================================================================
   Waypoint editor. Loaded on demand from index.html by the Edit button (or E).
   It edits the same deck object the presentation plays, saves it, and can
   export it as deck.json.
   ========================================================================== */
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const CSS = `
#stage.editing { --ed-left: 280px; --ed-right: 340px; background: color-mix(in srgb, var(--bg) 86%, var(--ink)); }
#stage.editing #view { box-shadow: 0 1px 14px rgb(0 0 0 / .14); }
@media (max-width: 899px) { #stage.editing { --ed-left: 220px; --ed-right: 280px; } }
#ed { --ed-bg: #F6F8FA; --ed-line: rgb(19 35 58 / .14); --ed-soft: rgb(19 35 58 / .06); --ed-sel: rgb(238 78 27 / .12); color-scheme: light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) #ed { --ed-bg: #12223A; --ed-line: rgb(232 239 249 / .14); --ed-soft: rgb(232 239 249 / .06); --ed-sel: rgb(255 107 53 / .18); color-scheme: dark; } }
:root[data-theme="dark"] #ed { --ed-bg: #12223A; --ed-line: rgb(232 239 249 / .14); --ed-soft: rgb(232 239 249 / .06); --ed-sel: rgb(255 107 53 / .18); color-scheme: dark; }
#ed { position: absolute; inset: 0; pointer-events: none; font: 14px/1.4 var(--font-body); color: var(--ink); }
#ed[hidden] { display: none; }
#ed .ed-top, #ed .ed-left, #ed .ed-right, #ed .ed-tools, #ed .ed-modal, #ed .ed-pickbar, #ed .ed-help { pointer-events: auto; }
#ed .ed-top { position: absolute; left: 0; right: 0; top: 0; height: 56px; display: flex; align-items: center; gap: 8px; padding: 0 10px;
  background: var(--ed-bg); border-bottom: 1px solid var(--ed-line); }
#ed .rib { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 3px; overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; padding: 0 4px; }
#ed .rsep { flex: 0 0 auto; width: 1px; height: 24px; margin: 0 5px; background: var(--ed-line); }
#ed .mode { flex: 0 0 auto; display: inline-flex; padding: 3px; border: 1px solid var(--ed-line); border-radius: 10px; gap: 2px; }
#ed .mode button { height: 28px; padding: 0 11px; border: 0; border-radius: 7px; background: none; font-weight: 600; font-size: 13px; color: var(--muted); }
#ed .mode button[aria-pressed="true"] { background: var(--ink); color: var(--bg); }
#ed .pan { flex: 0 0 auto; width: 32px; height: 32px; border: 1px solid var(--ed-line); border-radius: 8px; background: none; display: grid; place-items: center; }
#ed .pan:hover { border-color: var(--ink); }
#ed .pan[aria-pressed="false"] { background: var(--ed-soft); }
#ed.no-left .ed-left, #ed.no-right .ed-right { display: none; }
#ed .tbtn { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; min-width: 32px; height: 32px; padding: 0 7px; border: 1px solid transparent; border-radius: 8px; background: none; font-size: 13.5px; line-height: 1; gap: 6px; white-space: nowrap; }
#ed .tbtn:hover:not(:disabled) { background: var(--ed-soft); border-color: var(--ed-line); }
#ed .tbtn.on { background: var(--ed-sel); border-color: var(--accent); }
#ed .tbtn:disabled { opacity: .35; cursor: default; }
#ed .ed-badge { display: inline-flex; align-items: center; gap: 8px; font: 600 12px/1 var(--font-mono); letter-spacing: .08em; text-transform: uppercase; }
#ed .ed-badge::before { content: ""; width: 9px; height: 9px; border-radius: 50%; background: var(--accent); }
#ed .ed-status { flex: 0 1 auto; min-width: 0; max-width: 130px; overflow: hidden; text-overflow: ellipsis; font: 500 11px/1.2 var(--font-mono); color: var(--muted); white-space: nowrap; }
#ed .ed-status.bad { color: var(--accent-ink); }
#ed button { font: inherit; color: inherit; cursor: pointer; }
#ed .b { height: 34px; padding: 0 12px; border: 1px solid var(--ed-line); border-radius: 9px; background: transparent; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
#ed .b:hover:not(:disabled) { border-color: var(--ink); }
#ed .b:disabled { opacity: .4; cursor: default; }
#ed .b.primary { background: var(--ink); color: var(--bg); border-color: var(--ink); font-weight: 600; }
#ed .b.primary:hover { background: var(--accent); border-color: var(--accent); color: #fff; }
#ed .b.small { height: 28px; padding: 0 9px; font-size: 13px; border-radius: 8px; }
#ed .b.on { background: var(--ed-sel); border-color: var(--accent); }
#ed .b.danger:hover { border-color: var(--accent); color: var(--accent-ink); }
#ed .ed-left, #ed .ed-right { position: absolute; top: 56px; bottom: 0; background: var(--ed-bg); overflow: auto; }
#ed .ed-left { left: 0; width: var(--ed-left, 300px); border-right: 1px solid var(--ed-line); display: flex; flex-direction: column; }
#ed .ed-right { right: 0; width: var(--ed-right, 340px); border-left: 1px solid var(--ed-line); padding: 14px 16px 40px; }
#ed .tabs { display: flex; gap: 4px; padding: 10px 12px 0; border-bottom: 1px solid var(--ed-line); }
#ed .tab { padding: 8px 12px; border: 0; background: none; border-bottom: 2px solid transparent; font-weight: 600; color: var(--muted); }
#ed .tab[aria-selected="true"] { color: var(--ink); border-bottom-color: var(--accent); }
#ed .rowbar { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px; border-bottom: 1px solid var(--ed-line); }
#ed .list { padding: 6px; display: flex; flex-direction: column; gap: 2px; overflow: auto; }
#ed .item { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 8px 10px; border: 1px solid transparent; border-radius: 10px; background: none; }
#ed .item:hover { background: var(--ed-soft); }
#ed .item.off b, #ed .item.off .n { opacity: .5; }
#ed .olist { display: flex; flex-direction: column; margin: 4px 0 8px; }
#ed .olist .row { display: flex; align-items: center; gap: 8px; min-height: 34px; padding: 3px 6px; border-radius: 8px; }
#ed .olist .row:hover { background: var(--ed-soft); }
#ed .olist .row.on { background: var(--ed-sel); }
#ed .olist .row a { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: inherit; text-decoration: none; }
#ed .olist .row a:hover { text-decoration: underline; }
#ed .olist .row.off a { opacity: .5; }
#ed .olist .row select { max-width: 7.5rem; font-size: 12px; }
#ed .olist .tag { flex: none; font: 500 10.5px/1 var(--font-mono); letter-spacing: .04em; color: var(--accent-ink); }
#ed .star { flex: none; width: 26px; height: 26px; padding: 0; border: 0; border-radius: 7px; background: none; color: var(--muted); font-size: 14px; line-height: 1; }
#ed .star:hover { background: var(--ed-soft); color: inherit; }
#ed .star.on { color: #D39B12; }
#ed .item[aria-current="true"] { background: var(--ed-sel); border-color: rgb(238 78 27 / .4); }
#ed .item .n { min-width: 24px; height: 24px; display: grid; place-items: center; border-radius: 7px; background: var(--ink); color: var(--bg); font: 600 11px/1 var(--font-mono); }
#ed .item .t { display: flex; flex-direction: column; min-width: 0; }
#ed .item .t b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#ed .item .t small { color: var(--muted); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#ed .item .m { font: 500 11px/1 var(--font-mono); color: var(--muted); }
#ed .chap { margin: 10px 8px 2px; font: 600 10.5px/1 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--accent-ink); }
#ed .item.drop-before { box-shadow: inset 0 2px 0 var(--accent); }
#ed .stoprow { position: relative; display: grid; grid-template-columns: 76px 1fr auto; align-items: center; gap: 10px; padding: 6px 8px; }
#ed .thumb { position: relative; width: 76px; height: 48px; border-radius: 7px; overflow: hidden; background: var(--ed-soft); border: 1px solid var(--ed-line); display: grid; place-items: center; font: 600 10px/1.1 var(--font-mono); color: var(--muted); text-align: center; }
#ed .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
#ed .thumb .n { position: absolute; left: 3px; top: 3px; min-width: 20px; height: 18px; font-size: 10px; border-radius: 5px; }
#ed .trans { align-self: center; display: inline-flex; align-items: center; gap: 6px; margin: -7px 0 -7px 34px; z-index: 1; position: relative; width: max-content; padding: 3px 10px 3px 8px;
  border: 1px solid var(--ed-line); border-radius: 999px; background: var(--ed-bg); font: 500 11.5px/1.2 var(--font-mono); color: var(--muted); }
#ed .trans:hover { border-color: var(--ink); color: var(--ink); }
#ed .trans[aria-current="true"] { border-color: var(--accent); color: var(--accent-ink); background: var(--ed-sel); }
#ed .trans b { color: var(--ink); font-weight: 600; }
#ed .tgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 6px 0 4px; }
#ed .tcard { text-align: left; padding: 9px 10px; border: 1px solid var(--ed-line); border-radius: 10px; background: none; }
#ed .tcard:hover { border-color: var(--ink); }
#ed .tcard[aria-pressed="true"] { border-color: var(--accent); background: var(--ed-sel); }
#ed .tcard b { display: block; font-weight: 600; }
#ed .tcard small { display: block; color: var(--muted); font-size: 11.5px; line-height: 1.35; margin-top: 2px; }
#ed .pair { display: grid; grid-template-columns: 1fr auto 1fr; gap: 8px; align-items: center; margin: 8px 0; }
#ed .pair .thumb { width: 100%; height: 72px; }
#ed .pair span { font: 600 16px/1 var(--font-mono); color: var(--accent-ink); }
#ed .tree .item { grid-template-columns: auto 1fr auto; }
#ed .tree .ind { display: inline-block; width: calc(var(--d) * 14px); }
#ed h2 { margin: 4px 0 2px; font: 700 19px/1.2 var(--font-display); letter-spacing: -.01em; }
#ed details.sec { border-top: 1px solid var(--ed-line); margin: 12px -16px 0; padding: 0 16px; }
#ed details.sec > summary { list-style: none; cursor: pointer; padding: 12px 0 4px; font: 600 11px/1.2 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--accent-ink); display: flex; justify-content: space-between; }
#ed details.sec > summary::-webkit-details-marker { display: none; }
#ed details.sec > summary::after { content: "+"; font-size: 14px; color: var(--muted); }
#ed details.sec[open] > summary::after { content: "−"; }
#ed details.sec[open] { padding-bottom: 8px; }
#ed h3 { margin: 18px 0 8px; font: 600 11px/1.2 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--accent-ink); }
#ed .sub { margin: 0 0 6px; color: var(--muted); font-size: 12.5px; }
#ed .f { display: grid; gap: 4px; margin: 8px 0; }
#ed .f > span { font-size: 12.5px; color: var(--muted); font-weight: 500; }
#ed .f.inline { grid-template-columns: 1fr auto; align-items: center; }
#ed input[type=text], #ed input[type=password], #ed input[type=number], #ed textarea, #ed select { width: 100%; box-sizing: border-box; padding: 7px 9px; border: 1px solid var(--ed-line); border-radius: 8px; background: var(--bg); color: var(--ink); font: inherit; font-size: 13.5px; }
#ed textarea { min-height: 76px; resize: vertical; line-height: 1.45; }
#ed input:focus, #ed textarea:focus, #ed select:focus { outline: 2px solid var(--accent); outline-offset: 0; border-color: transparent; }
#ed .vec { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
#ed .vec label { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 4px; font: 500 11px/1 var(--font-mono); color: var(--muted); }
#ed .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
#ed input[type=color] { width: 44px; height: 30px; padding: 0; border: 1px solid var(--ed-line); border-radius: 8px; background: none; }
#ed input[type=checkbox] { width: 18px; height: 18px; accent-color: var(--accent); }
#ed input[type=range] { width: 100%; accent-color: var(--accent); }
#ed .acts { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0; }
#ed .note { margin: 8px 0; padding: 9px 11px; border-radius: 10px; background: var(--ed-soft); font-size: 12.5px; color: var(--muted); }
#ed .empty { padding: 30px 10px; text-align: center; color: var(--muted); }
#ed .ed-tools { position: absolute; top: 68px; left: calc(var(--ed-left, 300px) + 12px); display: flex; gap: 6px; padding: 5px; border: 1px solid var(--ed-line); border-radius: 12px; background: var(--ed-bg); }
#ed .ed-help { position: absolute; bottom: 4px; left: var(--ed-left, 300px); right: var(--ed-right, 340px); text-align: center; font-size: 11.5px; color: var(--muted); pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 10px; }
#ed .ed-pickbar { position: absolute; top: 68px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 14px; border-radius: 12px; background: var(--ink); color: var(--bg); font-weight: 500; }
#ed .ed-pickbar .b { border-color: rgb(255 255 255 / .3); color: var(--bg); }
#ed .ed-modal { position: absolute; inset: 0; display: grid; place-items: center; background: rgb(var(--bg-rgb) / .6); }
#ed .ed-modal > div { width: min(560px, calc(100% - 32px)); max-height: calc(100% - 64px); overflow: auto; padding: 20px; border-radius: 16px; background: var(--ed-bg); border: 1px solid var(--ed-line); box-shadow: 0 20px 60px rgb(0 0 0 / .18); }
#ed .ed-modal textarea { min-height: 220px; font: 12px/1.45 var(--font-mono); }
#ed .menu { position: absolute; z-index: 5; min-width: 220px; padding: 6px; border: 1px solid var(--ed-line); border-radius: 12px; background: var(--ed-bg); box-shadow: 0 12px 40px rgb(0 0 0 / .16); pointer-events: auto; }
#ed .menu button { display: block; width: 100%; text-align: left; padding: 8px 10px; border: 0; border-radius: 8px; background: none; }
#ed .menu button:hover { background: var(--ed-soft); }
#ed .menu .mcheck { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 8px; cursor: pointer; }
#ed .menu .mcheck:hover { background: var(--ed-soft); }
#ed .menu .g { padding: 8px 10px 4px; font: 600 10.5px/1 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
#ed :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
`;

const TRANSITION_INFO = {
  auto: { label: 'Automatic', icon: '✦', about: 'Picks for you: a glide inside one scene, a swoop into or out of a nested scene, a flight across the floor between stations.' },
  swoop: { label: 'Swoop', icon: '⤴', about: 'Pulls up and away from where you are, sweeps over, and comes down into the next stop.' },
  direct: { label: 'Straight', icon: '→', about: 'One smooth, straight move to the next view. No climbing out first.' },
  fade: { label: 'Fade', icon: '◐', about: 'Fades to the background, then fades in on the next stop.' },
  pop: { label: 'Pop', icon: '⇅', about: 'The current scene shrinks away, then the next one pops up in its place.' },
  turn: { label: 'Whip turn', icon: '↻', about: 'The camera whips round toward the next scene, then cuts to it.' },
  cut: { label: 'Cut', icon: '│', about: 'Jumps straight to the next stop with no animation.' },
};

const MOTION_INFO = {
  none: { label: 'Still', about: 'The camera holds its position until you press Next.' },
  orbit: { label: 'Orbit', about: 'The camera circles the scene and keeps going.', fields: [['speed', 'Speed (degrees per second, negative goes the other way)', 7, 1]] },
  sweep: { label: 'Sweep', about: 'The camera swings back and forth around the scene.', fields: [['angle', 'How far it swings (degrees)', 40, 1], ['period', 'Seconds for one full swing', 12, 0.5]] },
  pan: { label: 'Pan', about: 'The camera slides side to side, still facing the same way.', fields: [['distance', 'How far it slides (scene units)', 1, 0.1], ['period', 'Seconds for one full slide', 10, 0.5]] },
  dolly: { label: 'Dolly', about: 'The camera eases in and out.', fields: [['amount', 'How much (0.2 = 20 percent closer and farther)', 0.2, 0.05], ['period', 'Seconds for one full cycle', 10, 0.5]] },
};

export async function open(api, env) {
  const { THREE: T, Models, Presets, Objects } = env.W;
  const DEG = Math.PI / 180, r3 = (v) => Math.round(v * 1000) / 1000;
  const $stage = document.getElementById('stage');
  if (!document.getElementById('ed-css')) { const st = document.createElement('style'); st.id = 'ed-css'; st.textContent = CSS; document.head.appendChild(st); }

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }

  /* ---------- state ---------- */
  let deck = api.deck;
  if (!deck.assets) deck.assets = [];
  let sel = { kind: 'stop', stop: api.current };
  let tab = 'stops', gizmoMode = 'translate', pick = null;
  const undo = [], redo = [];
  let pending = null;
  let db = null, assets = null, downloads = null;
  const ready = Promise.all([env.use('db'), env.use('assets'), env.use('downloads')]).then(([a, b, c]) => { db = a; assets = b; downloads = c; showSaveState(); });

  /* ---------- the editor's frame ---------- */
  const status = h('span', { class: 'ed-status', role: 'status', 'aria-live': 'polite' });
  const bUndo = h('button', { class: 'b', type: 'button', title: 'Undo (Ctrl+Z)', onclick: () => doUndo() }, '↶ Undo');
  const bRedo = h('button', { class: 'b', type: 'button', title: 'Redo (Ctrl+Shift+Z)', onclick: () => doRedo() }, '↷ Redo');
  const bDeck = h('button', { class: 'b', type: 'button', onclick: (e) => deckMenu(e.currentTarget), title: 'Save a copy of this presentation, or open one' }, 'File ▾');
  const bPresent = h('button', { class: 'b primary', type: 'button', onclick: () => present(sel.kind === 'stop' ? sel.stop : null) }, '▶ Preview');
  bUndo.textContent = '↶'; bUndo.setAttribute('aria-label', 'Undo'); bRedo.textContent = '↷'; bRedo.setAttribute('aria-label', 'Redo');
  // Panels on either side fold away; the 3D view and its 16:9 slide frame take the room.
  let folded = { left: false, right: false };
  try { folded = Object.assign(folded, JSON.parse(localStorage.getItem('waypoint-ed-panels') || '{}')); } catch (err) { /* private mode */ }
  const bLeft = h('button', { class: 'pan', type: 'button', title: 'Show or hide the stops and scenes list (Ctrl+Shift+←)', 'aria-label': 'Stops and scenes list', onclick: () => fold('left') }, '◧');
  const bRight = h('button', { class: 'pan', type: 'button', title: 'Show or hide the settings panel (Ctrl+Shift+→)', 'aria-label': 'Settings panel', onclick: () => fold('right') }, '◨');
  const spacer = h('span', { style: 'flex:1' });
  const top = h('div', { class: 'ed-top' }, bLeft, bUndo, bRedo, h('span', { class: 'ed-badge' }, 'Editing'), spacer, status, bDeck, bPresent, bRight);
  const tabStops = h('button', { class: 'tab', type: 'button', role: 'tab', onclick: () => { tab = 'stops'; renderLeft(); } }, 'Stops');
  const tabScenes = h('button', { class: 'tab', type: 'button', role: 'tab', onclick: () => { tab = 'scenes'; renderLeft(); } }, 'Scenes');
  const leftBar = h('div', { class: 'rowbar' }), leftList = h('div', { class: 'list' });
  const left = h('div', { class: 'ed-left' }, h('div', { class: 'tabs', role: 'tablist' }, tabStops, tabScenes), leftBar, leftList);
  const right = h('div', { class: 'ed-right' });
  let rightStale = false;   // a redraw waiting for the cursor to leave the panel (renderRightSoon)
  right.addEventListener('focusout', (e) => { if (rightStale && !right.contains(e.relatedTarget)) renderRight(); });
  let surroundings = true, snapOn = false;
  function toggleSnap() { snapOn = !snapOn; tc.setTranslationSnap(snapOn ? 0.1 : null); tc.setRotationSnap(snapOn ? 15 * DEG : null); tc.setScaleSnap(snapOn ? 0.1 : null); refreshTools(); }
  // Keep the scene tool row's pressed buttons in step without rebuilding the whole panel.
  function refreshTools() {
    renderRibbon();
    const old = right.querySelector('.toolrow[aria-label="Scene tools"]');
    if (old && (sel.kind === 'object' || sel.kind === 'scene' || (sel.kind === 'stop' && sel.obj != null))) old.replaceWith(sceneTools());
  }
  const help = h('div', { class: 'ed-help' });
  const HELP = {
    stop: 'Drag the view to aim the camera · Click words or shapes to edit them · Click an object to change it for this stop only · ? shortcuts',
    scene: 'Click an object to select it · W move, R turn, S size · Drag the view to look around · ? shortcuts',
  };
  const root = h('div', { id: 'ed' }, top, left, right, help);
  $stage.appendChild(root);
  // On-screen elements of a stop: words, shapes, lines, pictures (editor2d.js).
  const els = make2D({
    api, h, W: env.W,
    stopDef: (i) => deck.stops[i] || null,
    stopIndex: () => (sel.kind === 'stop' ? sel.stop : -1),
    deck: () => deck,
    begin: () => begin(), end: () => end(),
    commit: (fn) => commit(fn, { light: true }),
    light: () => apply({ light: true }),
    labelOf: (id) => labelOf(id), popup: (m, a) => popup(m, a), pickFile: (acc, fn) => pickFile(acc, fn), storeImage: (f) => storeImage(f),
    changed: () => renderRight(),
    backToStop: () => { els.clearSelection(); renderRight(); },
    stylesChanged: () => { W.Overlay.setStyles(deck.textStyles); els.refresh(); },
  });

  /* ---------- layout: panels, and the 16:9 frame the view is drawn in ---------- */
  function layout() {
    if (root.hidden) return;
    const sw = $stage.clientWidth, sh = $stage.clientHeight, narrow = sw < 900;
    const L = folded.left ? 0 : (narrow ? 220 : 280), R = folded.right ? 0 : (narrow ? 280 : 340), T = 56, pad = 12;
    // The view keeps the shape of the presenting screen (this window), just smaller, so what you lay out is what shows.
    const ar = sw / Math.max(1, sh), rw = Math.max(60, sw - L - R - pad * 2), rh = Math.max(40, sh - T - pad * 2 - 14);
    const w = Math.min(rw, rh * ar), hh = w / ar;
    const set = (k, v) => $stage.style.setProperty(k, Math.round(v) + 'px');
    set('--ed-left', L); set('--ed-right', R);
    set('--ed-vx', L + pad + (rw - w) / 2); set('--ed-vy', T + pad + (rh - hh) / 2); set('--ed-vw', w); set('--ed-vh', hh);
    root.classList.toggle('no-left', folded.left); root.classList.toggle('no-right', folded.right);
    bLeft.setAttribute('aria-pressed', String(!folded.left)); bRight.setAttribute('aria-pressed', String(!folded.right));
  }
  function unlayout() { ['--ed-left', '--ed-right', '--ed-vx', '--ed-vy', '--ed-vw', '--ed-vh'].forEach((k) => $stage.style.removeProperty(k)); }
  function fold(side) {
    folded[side] = !folded[side];
    try { localStorage.setItem('waypoint-ed-panels', JSON.stringify(folded)); } catch (err) { /* private mode */ }
    layout();
  }
  window.addEventListener('resize', () => { if (api.editing) layout(); });

  /* ---------- small tool buttons, used in the panels ---------- */
  const tb = (label, title, onclick, o = {}) => h('button', { class: 'tbtn' + (o.on ? ' on' : ''), type: 'button', title, 'aria-label': o.aria || title, 'aria-pressed': o.on != null ? String(!!o.on) : null, disabled: o.disabled, hidden: o.hidden, onclick }, ...[].concat(label).map((x) => (typeof x === 'string' ? h('span', { text: x }) : x)));
  const rsep = () => h('span', { class: 'rsep' });
  function menuOf(anchor, entries) {
    const m = h('div', { class: 'menu', role: 'menu' }, ...entries.map(([l, fn, o = {}]) => (l === '-' ? h('div', { class: 'g' }, fn) : h('button', { type: 'button', role: 'menuitem', 'aria-checked': o.on != null ? String(!!o.on) : null, onclick: () => { m.remove(); fn(); } }, (o.on ? '✓ ' : '') + l))));
    popup(m, anchor);
  }
  // The tool row at the top of a scene's or an object's panel: everything for arranging things in the space.
  function sceneTools() {
    const here = sel.scene, nested = !!(here && sceneDef(here) && sceneDef(here).parent), handles = !!tcTarget;
    return h('div', { class: 'toolrow', role: 'toolbar', 'aria-label': 'Scene tools' },
      tb('✥', 'Move (W)', () => setGizmo('translate'), { on: handles && gizmoMode === 'translate', disabled: !handles }),
      tb('⟳', 'Turn (R)', () => setGizmo('rotate'), { on: handles && gizmoMode === 'rotate', disabled: !handles }),
      tb('⤢', 'Size (S)', () => setGizmo('scale'), { on: handles && gizmoMode === 'scale', disabled: !handles }),
      tb('Snap', 'Snap moves and turns to steps (N)', toggleSnap, { on: snapOn }),
      rsep(),
      tb(['+', 'Add ▾'], 'Add an object to this scene', (e) => addMenu(e.currentTarget, here)),
      tb('⧉', 'Duplicate (Ctrl+D)', () => dupObject(sel.scene, sel.obj), { disabled: sel.kind !== 'object' }),
      tb('🗑', 'Delete (Del)', () => delObject(sel.scene, sel.obj), { disabled: sel.kind !== 'object' }),
      rsep(),
      tb('◎', 'Frame the selection (F)', frameSelected),
      nested ? tb(surroundings ? 'Hide surroundings' : 'Show surroundings', 'Show or hide the scenes this one sits inside', () => { surroundings = !surroundings; api.setSurroundings(surroundings); renderRight(); }, { on: !surroundings }) : null);
  }
  function renderRibbon() { help.textContent = sel.kind === 'stop' || sel.kind === 'transition' ? HELP.stop : HELP.scene; }
  // A stop's on-screen words and shapes can be clicked and edited whenever that stop is selected.
  let overlayStop = -2;
  function syncOverlay() {
    const i = sel.kind === 'stop' ? sel.stop : sel.kind === 'transition' ? sel.stop : -1;
    const want = sel.kind === 'stop';
    if (want && !els.on) els.enter(); else if (!want && els.on) els.leave();
    $stage.classList.toggle('el-edit', want);
    api.showAllObjects(i < 0);
    if (i !== overlayStop) { overlayStop = i; els.clearSelection(); }
    else els.refresh();
  }
  async function storeImage(f) {
    if (!/^image\//.test(f.type)) { api.toast('That is not a picture file.'); return null; }
    try {
      const { blob, url } = await shrinkImage(f);
      await ready;
      if (assets) { const up = await assets.upload(blob, { type: blob.type || f.type }); deck.assets.push({ id: up.id, name: f.name, size: up.sizeBytes, kind: 'image' }); return '/_blob/' + up.id; }
      if (url.length < 350000) return url;
      api.toast('That picture is too big to keep without file storage. Try one under about 250 KB.', 7000);
    } catch (err) { api.toast('Could not add ' + f.name + '. ' + ((err && err.message) || ''), 7000); }
    return null;
  }

  /* ---------- 3D handles ---------- */
  const tc = new TransformControls(api.camera, api.canvas);
  tc.setSize(window.matchMedia && matchMedia('(any-pointer: coarse)').matches ? 1.25 : 0.85);   // bigger for fingers
  api.scene.add(tc);
  let tcTarget = null;              // { kind: 'object'|'nested'|'root', id, index, node }
  let boxHelper = null;
  tc.addEventListener('dragging-changed', (e) => {
    if (e.value) {
      begin();
      // The first drag at a stop starts that stop's own numbers from where the object is now.
      if (tcTarget && tcTarget.kind === 'tweak') {
        const n = tcTarget.node, tw = tweakOf(stopDef(tcTarget.stop), tcTarget.oid);
        if (!tw.position) { tw.position = n.position.toArray().map(r3); tw.rotation = [n.rotation.x, n.rotation.y, n.rotation.z].map((v) => r3(v / DEG)); tw.scale = n.scale.toArray().map(r3); api.update({ scenes: [], floor: false }); }
      }
      return;
    }
    if (tcTarget && tcTarget.kind === 'root') api.update(); else if (tcTarget && (tcTarget.kind === 'object' || tcTarget.kind === 'tweak')) api.update({ scenes: [], floor: false });
    end(); renderRight(); drawPath();
  });
  tc.addEventListener('objectChange', () => {
    const t = tcTarget;
    if (!t) return;
    const o = t.node;
    if (t.kind === 'object') {
      const d = sceneDef(t.id).objects[t.index], k = sceneStep(t.id);
      const pos = o.position.toArray().map(r3), rot = [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => r3(v / DEG)), sc = o.scale.toArray().map(r3);
      if (k <= 0) { d.position = pos; d.rotation = rot; d.scale = sc; }
      else setLook(d, k, gizmoMode === 'rotate' ? 'rotation' : gizmoMode === 'scale' ? 'scale' : 'position', gizmoMode === 'rotate' ? rot : gizmoMode === 'scale' ? sc : pos);
    } else if (t.kind === 'tweak') {
      const tw = tweakOf(stopDef(t.stop), t.oid);
      tw.position = o.position.toArray().map(r3);
      tw.rotation = [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => r3(v / DEG));
      tw.scale = o.scale.toArray().map(r3);
    } else if (t.kind === 'nested') {
      const pl = sceneDef(t.id).place;
      pl.position = o.position.toArray().map(r3);
      pl.rotation = [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => r3(v / DEG));
      pl.scale = r3(o.scale.x) || 0.001;
      o.scale.setScalar(pl.scale);
      api.update({ floor: false });
    } else if (t.kind === 'root') {
      const pl = sceneDef(t.id).place;
      pl.x = r3(o.position.x); pl.z = r3(o.position.z);
      if (gizmoMode === 'rotate') pl.yaw = r3(o.rotation.y / DEG);
      api.update({ floor: false });
    }
  });
  function hideMarks(on) {
    if (boxHelper) boxHelper.visible = !on;
    tc.visible = !on && !root.hidden && !!tc.object;
    markers.forEach((m) => { m.visible = !on; });
    if (on) setTimeout(() => { hideMarks(false); api.render(); }, 80);
  }
  function detachGizmo() {
    tc.detach();
    if (tcTarget && tcTarget.proxy) tcTarget.node.removeFromParent();
    tcTarget = null;
    if (boxHelper) { boxHelper.removeFromParent(); boxHelper.dispose(); boxHelper = null; }
    clearPath();
  }
  function attachGizmo() {
    detachGizmo();
    if (sel.kind === 'stop' && sel.obj != null) {
      const node = api.nodeOf(sel.scene, sel.obj), o = (sceneDef(sel.scene) || {}).objects && sceneDef(sel.scene).objects[sel.obj];
      if (!node || !o) return;
      tcTarget = { kind: 'tweak', id: sel.scene, index: sel.obj, node, stop: sel.stop, oid: ensureId(o) };
      tc.attach(node);
      boxHelper = new T.BoxHelper(node, 0xEE4E1B);
      api.helpers.add(boxHelper);
    } else if (sel.kind === 'object') {
      const node = api.nodeOf(sel.scene, sel.obj);
      if (!node) return;
      tcTarget = { kind: 'object', id: sel.scene, index: sel.obj, node };
      tc.attach(node);
      boxHelper = new T.BoxHelper(node, 0xEE4E1B);
      api.helpers.add(boxHelper);
      drawPath();
    } else if (sel.kind === 'scene' && sel.handles) {
      const d = sceneDef(sel.scene);
      if (!d) return;
      const proxy = new T.Object3D();
      if (d.parent) {
        const pg = api.groupOf(d.parent);
        if (!pg) return;
        const p = d.place || {}, pos = p.position || [0, 0, 0], rot = p.rotation || [0, 0, 0];
        proxy.position.set(+pos[0] || 0, +pos[1] || 0, +pos[2] || 0);
        proxy.rotation.set((+rot[0] || 0) * DEG, (+rot[1] || 0) * DEG, (+rot[2] || 0) * DEG);
        proxy.scale.setScalar(+(p.scale ?? 0.1) || 0.1);
        pg.add(proxy);
        tcTarget = { kind: 'nested', id: sel.scene, node: proxy, proxy: true };
      } else {
        const pl = api.plan(sel.scene);
        proxy.position.set(pl.x, 0, pl.z); proxy.rotation.y = pl.yaw * DEG;
        api.scene.add(proxy);
        tcTarget = { kind: 'root', id: sel.scene, node: proxy, proxy: true };
      }
      tc.attach(proxy);
    }
    applyGizmoMode();
  }
  // The route a keyed object takes between states: a dashed line through each key, with a dot per state.
  let pathLine = null;
  function clearPath() { if (pathLine) { pathLine.removeFromParent(); pathLine.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); pathLine = null; } }
  function drawPath() {
    clearPath();
    if (sel.kind !== 'object') return;
    const o = (sceneDef(sel.scene).objects || [])[sel.obj], g = api.groupOf(sel.scene);
    if (!o || !o.states || !g) return;
    const raw = Array.from({ length: nStates(sel.scene) }, (_, k) => lookOf(o, k, 'position'));
    if (!raw.some((p) => p.join() !== raw[0].join())) return;
    const pts = raw.map((p) => g.localToWorld(new T.Vector3(+p[0] || 0, +p[1] || 0, +p[2] || 0)));
    pathLine = new T.Group();
    const line = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0xEE4E1B, dashSize: 0.08 * api.matrixOf(sel.scene).sigma, gapSize: 0.05 * api.matrixOf(sel.scene).sigma, depthTest: false, transparent: true }));
    line.computeLineDistances(); line.renderOrder = 999; pathLine.add(line);
    const r = 0.06 * api.matrixOf(sel.scene).sigma;
    pts.forEach((p, k) => { const dot = new T.Mesh(new T.SphereGeometry(r, 12, 8), new T.MeshBasicMaterial({ color: k ? 0xEE4E1B : 0x13233A, depthTest: false, transparent: true })); dot.position.copy(p); dot.renderOrder = 999; pathLine.add(dot); });
    api.helpers.add(pathLine);
  }
  function applyGizmoMode() {
    const t = tcTarget;
    let mode = gizmoMode;
    if (t && t.kind === 'root' && mode === 'scale') mode = 'translate';
    tc.setMode(mode);
    tc.showY = !(t && t.kind === 'root' && mode === 'translate');
    tc.showX = tc.showZ = !(t && t.kind === 'root' && mode === 'rotate');
    tc.setSpace(t && (t.kind === 'object' || t.kind === 'tweak') && mode !== 'scale' ? 'world' : 'local');
    refreshTools();
    api.render();
  }
  function setGizmo(m) { gizmoMode = m; applyGizmoMode(); }

  // Rings that mark where nested scenes sit inside the scene being looked at.
  let markers = [];
  function drawMarkers() {
    markers.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); });
    markers = [];
    const here = api.state().scene;
    for (const d of deck.scenes) {
      if (!d.parent || (d.parent !== here && d.id !== here)) continue;
      const m = api.matrixOf(d.id);
      if (!m || d.id === here) continue;
      const radius = +(d.radius || 3);
      const ring = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 96), new T.MeshBasicMaterial({ color: sel.kind === 'scene' && sel.scene === d.id ? 0xEE4E1B : 0x3F6FB8, depthTest: false, transparent: true, opacity: 0.85 }));
      ring.matrixAutoUpdate = false;
      ring.matrix.copy(m.matrix).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)).multiply(new T.Matrix4().makeScale(radius, radius, radius));
      ring.renderOrder = 10; ring.userData.childScene = d.id;
      api.helpers.add(ring);
      markers.push(ring);
    }
    api.render();
  }

  /* ---------- engine hooks ---------- */
  const hooks = {
    blockPointer: () => tc.axis !== null && tc.object != null,
    tap: (x, y, e) => onTap(x, y, e),
    mounted: (rec) => {
      if ((sel.kind === 'object' && sel.scene === rec.id) || (sel.kind === 'scene' && sel.handles && sceneDef(sel.scene) && sceneDef(sel.scene).parent === rec.id)) attachGizmo();
      drawMarkers();
      if (sel.kind === 'object' && sel.scene === rec.id) renderRightSoon();
    },
    rendered: () => { if (boxHelper && tcTarget) boxHelper.update(); if (snapWanted >= 0) { if (tc.visible || markers.some((m) => m.visible) || (boxHelper && boxHelper.visible)) { hideMarks(true); api.render(); } else snapNow(); } },
    landed: (i) => { drawMarkers(); refreshTools(); if (sel.kind === 'stop' && sel.stop === i && !(thumbs.get(i) && thumbs.get(i).key === stopKey(i))) wantSnap(i); },
  };

  /* ---------- editing the deck ---------- */
  const sceneDef = (id) => deck.scenes.find((s) => s.id === id) || null;
  const stopDef = (i) => deck.stops[i] || null;
  const labelOf = (id) => { const d = sceneDef(id); return d ? d.label || (Presets[d.preset] || {}).label || d.id : '(missing)'; };
  function begin() { if (pending == null) pending = JSON.stringify(deck); }
  function end() {
    if (pending == null) return;
    const now = JSON.stringify(deck);
    if (now !== pending) { undo.push(pending); if (undo.length > 120) undo.shift(); redo.length = 0; scheduleSave(); }
    pending = null;
    refreshUndo();
  }
  // Apply an edit. scenes: ids whose content must be rebuilt. light: captions only.
  function apply(o = {}) {
    if (o.light) { api.update({ scenes: [], floor: false }); return; }
    api.update({ scenes: o.scenes || [], floor: o.floor !== false });
    drawMarkers();
  }
  function commit(fn, o = {}) { begin(); fn(); apply(o); end(); if (o.render !== false) renderAll(); }
  function diffScenes(a, b) {
    const ids = new Set([...a.scenes.map((s) => s.id), ...b.scenes.map((s) => s.id)]), out = [];
    const js = (d, id) => JSON.stringify(d.scenes.find((s) => s.id === id) || null);
    ids.forEach((id) => { if (js(a, id) !== js(b, id)) out.push(id); });
    return out;
  }
  function restore(json) {
    const next = JSON.parse(json), changed = diffScenes(deck, next);
    detachGizmo();
    deck = next;
    api.setDeck(deck, changed);
    fixSelection();
    renderAll(); drawMarkers(); scheduleSave();
  }
  function doUndo() { end(); if (!undo.length) return; redo.push(JSON.stringify(deck)); restore(undo.pop()); refreshUndo(); }
  function doRedo() { if (!redo.length) return; undo.push(JSON.stringify(deck)); restore(redo.pop()); refreshUndo(); }
  function refreshUndo() { bUndo.disabled = !undo.length; bRedo.disabled = !redo.length; }
  function fixSelection() {
    if (sel.kind === 'stop' && !stopDef(sel.stop)) sel = { kind: 'stop', stop: Math.max(0, deck.stops.length - 1) };
    if (sel.kind === 'stop' && sel.obj != null && !(sceneDef(sel.scene) && (sceneDef(sel.scene).objects || [])[sel.obj] && stopDef(sel.stop).scene === sel.scene)) { delete sel.obj; delete sel.scene; }
    if ((sel.kind === 'scene' || sel.kind === 'object') && !sceneDef(sel.scene)) sel = { kind: 'stop', stop: api.current };
    if (sel.kind === 'object' && !(sceneDef(sel.scene).objects || [])[sel.obj]) sel = { kind: 'scene', scene: sel.scene };
  }

  /* ---------- saving ---------- */
  let saveTimer = 0, saving = false, again = false, lastSaved = '';
  function setStatus(text, bad) { status.textContent = text; status.classList.toggle('bad', !!bad); }
  function showSaveState() { if (!lastSaved) setStatus(db ? 'Changes save automatically' : env.runtime ? 'Changes save in this browser only' : 'Changes save in this browser'); }
  function scheduleSave() { setStatus('Unsaved changes'); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 900); }
  async function saveNow() {
    if (saving) { again = true; return; }
    const json = JSON.stringify(deck);
    try { localStorage.setItem(env.LOCAL_KEY, json); } catch (err) { /* storage off */ }
    if (!db) { lastSaved = json; setStatus(env.runtime ? 'Saved in this browser only' : 'Saved in this browser'); return; }
    saving = true; setStatus('Saving…');
    const write = () => db.doc('deck/main').set({ json, savedAt: new Date().toISOString() });
    try { await write(); lastSaved = json; setStatus('Saved'); }
    catch (err) {
      if (err && err.code === 'unavailable') {
        await new Promise((r) => setTimeout(r, 600 + Math.random() * 600));
        try { await write(); lastSaved = json; setStatus('Saved'); } catch (e2) { setStatus('Could not save. Changes are kept in this browser.', true); }
      } else if (err && err.code === 'invalid_argument' && json.length > 250000) setStatus('Deck too large to save (over 256 KB)', true);
      else if (err && err.code === 'invalid_argument') setStatus('You can view but not save this deck', true);
      else setStatus('Could not save. Changes are kept in this browser.', true);
    }
    saving = false;
    if (again) { again = false; saveNow(); }
  }

  /* ---------- left: stops and scenes ---------- */
  let dragFrom = -1;
  function renderLeft() {
    tabStops.setAttribute('aria-selected', String(tab === 'stops'));
    tabScenes.setAttribute('aria-selected', String(tab === 'scenes'));
    leftBar.replaceChildren(); leftList.replaceChildren();
    if (tab === 'stops') {
      const i = sel.kind === 'stop' || sel.kind === 'transition' ? sel.stop : -1;
      leftBar.append(
        h('button', { class: 'b small', type: 'button', onclick: addStop, title: 'Add a stop after the selected one, using the current view' }, '+ Stop'),
        h('span', { class: 'sub', style: 'align-self:center;margin:0', text: 'Drag to reorder' }));
      deck.stops.forEach((st, k) => {
        if (k > 0) {
          const tr = api.transitionFor(k), info = TRANSITION_INFO[tr.type];
          leftList.append(h('button', { class: 'trans', type: 'button', 'aria-current': String(sel.kind === 'transition' && sel.stop === k), title: 'How the camera gets from stop ' + k + ' to stop ' + (k + 1),
            onclick: () => selectTransition(k) }, info.icon, ' ', h('b', { text: info.label }), tr.duration ? ' · ' + tr.duration + ' s' : ''));
        }
        if (st.chapter) leftList.append(h('div', { class: 'chap', text: st.chapter }));
        const where = st.overview ? 'Floor plan' : labelOf(st.scene), mot = st.motion && st.motion.type && st.motion.type !== 'none' ? (MOTION_INFO[st.motion.type] || {}).label : '';
        const row = h('button', { class: 'item stoprow', type: 'button', draggable: 'true', 'aria-current': String(sel.kind === 'stop' && k === i),
          onclick: () => selectStop(k),
          ondragstart: (e) => { dragFrom = k; e.dataTransfer.effectAllowed = 'move'; },
          ondragover: (e) => { if (dragFrom < 0) return; e.preventDefault(); row.classList.add('drop-before'); },
          ondragleave: () => row.classList.remove('drop-before'),
          ondrop: (e) => { e.preventDefault(); row.classList.remove('drop-before'); if (dragFrom >= 0 && dragFrom !== k) moveStop(dragFrom, dragFrom < k ? k - 1 : k); dragFrom = -1; } },
          thumbOf(k),
          h('span', { class: 't' }, h('b', { text: stopName(st) }), h('small', { text: where + (st.skip ? ' · skipped' : '') + ((st.overlay || []).length ? ' · ' + st.overlay.length + ' on screen' : '') })),
          h('span', { class: 'm', text: mot }));
        if (st.skip) row.style.opacity = '.6';
        leftList.append(row);
      });
      leftList.append(h('div', { class: 'acts', style: 'padding: 4px 6px' }, btn('Make all previews', () => makeAllThumbs(), { title: 'Visit every stop once and take a small picture of it' })));
    } else {
      const cur = sel.kind === 'scene' || sel.kind === 'object' ? sel.scene : null;
      leftBar.append(
        h('button', { class: 'b small', type: 'button', onclick: (e) => templateMenu(e.currentTarget, null), title: 'A new scene with its own spot on the floor plan, blank or from a template' }, '+ Scene'),
        h('button', { class: 'b small', type: 'button', disabled: !cur, onclick: (e) => templateMenu(e.currentTarget, cur), title: 'A new scene placed inside the selected one' }, '+ Inside selected'),
        h('button', { class: 'b small danger', type: 'button', disabled: !cur, onclick: () => delScene(cur) }, 'Delete'));
      leftList.classList.add('tree');
      leftList.append(h('button', { class: 'item', type: 'button', 'aria-current': String(sel.kind === 'deck'), onclick: () => selectDeck() },
        h('span', { class: 'n' }, '⌂'), h('span', { class: 't' }, h('b', { text: 'Presentation settings' }), h('small', { text: 'Name, floor plan, look, text styles' })), h('span')));
      const walk = (parent, depth) => deck.scenes.filter((s) => (s.parent || null) === parent || (parent === null && s.parent && !sceneDef(s.parent))).forEach((s) => {
        leftList.append(h('button', { class: 'item', type: 'button', 'aria-current': String(s.id === cur), style: '--d:' + depth, onclick: () => selectScene(s.id) },
          h('span', {}, h('span', { class: 'ind' }), depth ? '↳ ' : '◯ '),
          h('span', { class: 't' }, h('b', { text: labelOf(s.id) }), h('small', { text: s.preset ? (Presets[s.preset] || {}).label || s.preset : (s.objects || []).length + ' objects' })),
          h('span', { class: 'm', text: depth ? '×' + (+(s.place && s.place.scale) || 0.1) : '' })));
        walk(s.id, depth + 1);
      });
      walk(null, 0);
    }
  }

  /* ---------- right: inspector ---------- */
  // Field helpers. What you type applies when you press Enter or leave the box (in a multi-line box Shift+Enter starts
  // a new line), not on every key: each key rebuilt the scene, and the rebuilt panel lost the box you were typing in.
  // Undo records one step per change.
  function input(type, value, onApply, onDone, extra = {}) {
    const el = h(type === 'textarea' ? 'textarea' : 'input', Object.assign(type === 'textarea' ? {} : { type }, extra));
    el.value = value ?? '';
    let last = el.value;
    el.addEventListener('focus', () => { last = el.value; });
    const apply = () => {
      if (el.value === last) return;
      last = el.value;
      begin(); onApply(el.value, el); if (onDone) onDone(el.value, el); end();
    };
    el.addEventListener('change', apply);
    if (type === 'textarea') el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); apply(); } });
    return el;
  }
  const field = (label, control, hint) => h('label', { class: 'f' }, h('span', {}, label), control, hint ? h('small', { class: 'sub', text: hint }) : null);
  const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  function textField(label, get, set, o = {}) { return field(label, input(o.multiline ? 'textarea' : 'text', get(), (v) => { set(v); apply(o.apply || { light: true }); if (o.relist) renderLeft(); }, null, { placeholder: o.placeholder || '' }), o.hint); }
  function numField(label, get, set, o = {}) { return field(label, input('number', get(), (v) => { if (v === '') return; set(num(v)); apply(o.apply || {}); }, null, { step: o.step ?? 0.1, min: o.min, max: o.max }), o.hint); }
  function vecField(label, get, set, o = {}) {
    const v = get() || [0, 0, 0];
    const box = h('div', { class: 'vec' }, ...['x', 'y', 'z'].map((ax, i) => h('label', {}, ax, input('number', r3(+v[i] || 0), (val) => { if (val === '') return; const now = (get() || [0, 0, 0]).slice(); now[i] = num(val); set(now); apply(o.apply || {}); }, null, { step: o.step ?? 0.1 }))));
    return field(label, box, o.hint);
  }
  function selectField(label, options, get, set, o = {}) {
    const el = h('select', {}, ...options.map(([v, l]) => h('option', { value: v }, l)));
    el.value = get() ?? '';
    el.addEventListener('change', () => commit(() => set(el.value), o.apply || {}));
    return field(label, el, o.hint);
  }
  function colorField(label, get, set, o = {}) {
    const el = h('input', { type: 'color' });
    el.value = /^#[0-9a-f]{6}$/i.test(get() || '') ? get() : '#c5cdd8';
    el.addEventListener('input', () => { begin(); set(el.value); apply(o.apply || {}); });
    el.addEventListener('change', () => end());
    return h('label', { class: 'f inline' }, h('span', {}, label), el);
  }
  function checkField(label, get, set, o = {}) {
    const el = h('input', { type: 'checkbox' });
    el.checked = !!get();
    el.addEventListener('change', () => commit(() => set(el.checked), o.apply || {}));
    return h('label', { class: 'f inline' }, h('span', {}, label), el);
  }
  const btn = (text, onclick, o = {}) => h('button', { class: 'b small' + (o.primary ? ' primary' : '') + (o.danger ? ' danger' : ''), type: 'button', onclick, title: o.title, disabled: o.disabled }, text);

  const put = (...kids) => right.append(...kids.flat().filter((x) => x != null && x !== false));
  let shownSel = '';
  // Simple field makers for the 2D panel: set() changes the item and redraws; undo is per field.
  const f2 = {
    num: (label, get, set, step = 0.5) => field(label, input('number', Math.round((+get() || 0) * 100) / 100, (v) => { if (v === '') return; set(num(v)); els.refresh(); }, null, { step })),
    text: (label, get, set) => field(label, input('textarea', get(), (v) => { set(v); els.refresh(); })),
    textInline: (label, get, set) => field(label, input('text', get(), (v) => { set(v); els.refresh(); })),
    select: (label, opts, get, set) => { const el = h('select', {}, ...opts.map(([v, l]) => h('option', { value: v }, l))); el.value = get(); el.addEventListener('change', () => { begin(); set(el.value); end(); els.refresh(); renderRight(); }); return field(label, el); },
    check: (label, get, set) => { const el = h('input', { type: 'checkbox' }); el.checked = !!get(); el.addEventListener('change', () => { begin(); set(el.checked); end(); els.refresh(); }); return h('label', { class: 'f inline' }, h('span', {}, label), el); },
    color: (label, get, set, allowNone) => colorField(label, () => get() || '#13233A', (v) => { set(v); els.refresh(); }, { apply: { light: true } }),
    btn,
  };
  // Redraw the right panel, but not while a box in it has the cursor (typing, or a colour picker open): redrawing would
  // take the box away. Then it redraws when the cursor leaves the panel. It waits a moment first: Tab out of a box
  // reports the change before the next box has the cursor, and redrawing then would throw that next box away.
  let soon = 0;
  function renderRightSoon() {
    if (soon) return;
    soon = setTimeout(() => {
      soon = 0;
      const a = document.activeElement;
      if (a && right.contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /^(text|number|color|search)$/.test(a.type)))) { rightStale = true; return; }
      renderRight();
    });
  }
  function renderRight() {
    rightStale = false;
    const key = JSON.stringify([sel.kind, sel.stop, sel.scene, sel.obj]);
    if (key !== shownSel) { right.scrollTop = 0; shownSel = key; }
    right.replaceChildren();
    if (sel.kind === 'stop' && els.hasSelection() && sel.obj != null) { delete sel.obj; delete sel.scene; detachGizmo(); }
    if (sel.kind === 'stop' && els.panel(put, f2)) { sectionize(); return; }
    if (sel.kind === 'stop' && sel.obj != null) stopObjectPanel(sel.stop, sel.scene, sel.obj);
    else if (sel.kind === 'stop') stopPanel(sel.stop);
    else if (sel.kind === 'scene') scenePanel(sel.scene);
    else if (sel.kind === 'object') objectPanel(sel.scene, sel.obj);
    else if (sel.kind === 'deck') deckPanel();
    else if (sel.kind === 'transition') transitionPanel(sel.stop);
    sectionize();
  }
  function renderAll() { syncOverlay(); renderLeft(); renderRight(); renderRibbon(); }
  // Fold the inspector into sections under its small headings; the first stays open, the rest remember what you opened.
  const openSections = new Set(['On screen', 'Staging', 'Objects at this stop', 'States', 'Place at this stop', 'Everywhere', 'Coming and going', 'Getting here', 'Text', 'Line', 'Box', 'Look', 'Position', 'Coming in', 'What it contains', 'Place', 'Text styles', 'Shape', 'Colour']);
  function sectionize() {
    const kids = [...right.children], out = [];
    let cur = null;
    kids.forEach((k) => {
      if (k.tagName === 'H3') {
        const name = k.textContent;
        cur = h('details', { class: 'sec' }); cur.open = openSections.has(name);
        const sum = h('summary', {}, name);
        cur.append(sum); out.push(cur);
        const d = cur; d.addEventListener('toggle', () => { if (d.open) openSections.add(name); else openSections.delete(name); });
      } else if (cur) cur.append(k); else out.push(k);
    });
    right.replaceChildren(...out);
  }

  // What a stop is called in the list: its name, else its first words on screen, else its place.
  function stopName(st) {
    const t = (st.overlay || []).find((x) => x.type === 'text' && x.text);
    return st.name || (t && t.text.split('\n')[0]) || (st.overview ? deck.title || 'Floor plan' : labelOf(st.scene));
  }
  const CUE_IN = [['grow', 'grows in'], ['fade', 'fades in'], ['rise', 'rises'], ['drop', 'drops in'], ['pop', 'pops'], ['spin', 'spins in'], ['draw', 'draws in'], ['instant', 'just appears']];
  const CUE_OUT = [['grow', 'shrinks away'], ['fade', 'fades out'], ['rise', 'sinks'], ['drop', 'flies up'], ['pop', 'pops out'], ['spin', 'spins out'], ['draw', 'draws out'], ['instant', 'just goes']];
  function stopPanel(i) {
    const st = stopDef(i);
    if (!st) { put(h('p', { class: 'empty', text: 'No stop selected.' })); return; }
    const sd = st.scene && sceneDef(st.scene), pre = sd ? Presets[sd.preset] : null;
    const sceneOpts = [['', 'Floor plan (overview)'], ...deck.scenes.map((x) => [x.id, labelOf(x.id) + (x.parent ? '  (inside ' + labelOf(x.parent) + ')' : '')])];
    put(
      h('h2', { text: 'Stop ' + (i + 1) }),
      textField('Name', () => st.name || '', (v) => { if (v.trim()) st.name = v; else delete st.name; }, { relist: true, placeholder: stopName(st), hint: 'Only shown in your list of stops.' }),
      h('div', { class: 'acts' }, btn('▶ Preview from here', () => present(i), { primary: true }), btn('Duplicate', () => dupStop(i)), btn('Delete', () => delStop(i), { danger: true, disabled: deck.stops.length < 2 })),
      h('div', { class: 'acts' }, btn('Move earlier', () => moveStop(i, i - 1), { disabled: i === 0 }), btn('Move later', () => moveStop(i, i + 1), { disabled: i === deck.stops.length - 1 })),

      // Words, shapes and pictures on the screen.
      h('h3', { text: 'On screen' }),
      els.insertRow(),
      els.listRows(),
      h('p', { class: 'sub', text: 'Click anything on the screen to select it; double-click (or just type) to change words. Copy and paste works between stops.' }),

      // The camera and the space: where it looks, how it moves, what is there.
      h('h3', { text: 'Staging' }),
      selectField('Scene', sceneOpts, () => st.scene || '', (v) => { if (v) { st.scene = v; delete st.overview; } else { delete st.scene; st.overview = true; } }, { apply: {} }),
      h('p', { class: 'sub', text: 'Aim the camera by dragging in the view (Shift-drag or two fingers slide it, scroll or pinch zooms), then save it for this stop.' }),
      h('div', { class: 'acts' }, btn('📷 Save this camera view', () => useView(i), { primary: true }), btn('Back to the saved view', () => api.flyTo(i, { quiet: true, instant: true }))),
    );
    const m = st.motion && st.motion.type ? st.motion : { type: 'none' }, info = MOTION_INFO[m.type] || MOTION_INFO.none;
    const prev = h('input', { type: 'checkbox' });
    prev.addEventListener('change', () => api.setMotionPreview(prev.checked));
    put(
      selectField('Camera while here', Object.entries(MOTION_INFO).map(([k, v]) => [k, v.label]), () => m.type, (v) => {
        if (v === 'none') delete st.motion;
        else { st.motion = { type: v }; (MOTION_INFO[v].fields || []).forEach(([key, , def]) => { st.motion[key] = def; }); }
      }, { apply: { light: true } }),
      m.type !== 'none' ? h('p', { class: 'sub', text: info.about }) : null,
      ...(info.fields || []).map(([key, label, def, step]) => numField(label, () => m[key] ?? def, (v) => { st.motion[key] = v; }, { step, apply: { light: true } })),
      m.type !== 'none' ? h('label', { class: 'f inline' }, h('span', {}, 'Play the motion here'), prev) : null,
    );
    if (sd) put(...stateRow(i, st, sd));
    put(h('label', { class: 'f inline' }, h('span', {}, 'Sky tint at this stop'), (() => { const c = h('input', { type: 'color' }); c.value = st.mood || '#E6EAEF'; c.addEventListener('input', () => { begin(); st.mood = c.value; apply({ light: true }); }); c.addEventListener('change', () => { end(); renderRight(); }); return c; })()),
      st.mood ? h('div', { class: 'acts' }, btn('No tint', () => commit(() => { delete st.mood; }, { light: true }))) : null);

    // The scene's objects at this stop: shown or hidden, moved, for this stop only.
    if (sd && (sd.objects || []).length) {
      const spot = [].concat(st.spotlight || []), prevSt = deck.stops.slice(0, i).map((x, j) => [x, j]).reverse().find(([x]) => x.scene === sd.id);
      put(h('h3', { text: 'Objects at this stop' }),
        h('p', { class: 'sub', text: 'Untick to hide an object at this stop only. Click a name (or the object in the view) to move it for this stop only. ★ keeps it bright and fades the rest.' }),
        h('div', { class: 'olist' }, ...sd.objects.map((o, k) => {
          const v = o.id ? api.visFor(i, sd.id, o.id) : { show: true, inState: true }, shown = v.show;
          const tw = o.id && st.tweaks && st.tweaks[o.id], moved = !!(tw && (tw.position || tw.rotation || tw.scale)), changed = moved || !!(tw && tw.hidden != null);
          const box = h('input', { type: 'checkbox', 'aria-label': 'Shown at this stop' }); box.checked = shown;
          box.addEventListener('change', () => commit(() => setShownAt(i, o, box.checked), { light: true }));
          // How it arrives or leaves, when it does so here.
          const before = prevSt && o.id ? api.visFor(prevSt[1], sd.id, o.id).show : null;
          const styleSel = before != null && before !== shown ? (() => {
            const el = h('select', { 'aria-label': shown ? 'How it comes in' : 'How it leaves' }, ...(shown ? CUE_IN : CUE_OUT).map(([val, l]) => h('option', { value: val }, l)));
            el.value = (tw && tw.style) || (shown ? (o.appear && o.appear.style) : (o.exit || (o.appear && o.appear.style))) || (o.type === 'arrow' || o.type === 'linechart' ? 'draw' : 'grow');
            el.addEventListener('change', () => commit(() => { tweakOf(st, ensureId(o)).style = el.value; }, { light: true }));
            return el;
          })() : null;
          const star = h('button', { type: 'button', class: 'star' + (o.id && spot.includes(o.id) ? ' on' : ''), title: 'Spotlight: keep this bright and fade the rest of the scene', 'aria-pressed': String(!!(o.id && spot.includes(o.id))), onclick: () => commit(() => {
            ensureId(o);
            const now = [].concat(st.spotlight || []).filter((x) => x !== o.id);
            if (!spot.includes(o.id)) now.push(o.id);
            if (now.length) st.spotlight = now; else delete st.spotlight;
          }, { light: true }) }, '★');
          const undo = changed ? h('button', { type: 'button', class: 'star', title: 'Undo this stop’s changes to it (back to what “' + stateName(sd.id, v.state || 0) + '” says)', onclick: () => commit(() => { delete st.tweaks[o.id]; tidyTweaks(st); }, { light: true }) }, '↺') : null;
          return h('div', { class: 'row' + (shown ? '' : ' off') + (sel.obj === k && sel.scene === sd.id ? ' on' : '') }, box,
            h('a', { href: '#', title: 'Move or change it for this stop only', onclick: (e) => { e.preventDefault(); selectStopObject(i, sd.id, k); } }, o.name || (Objects.TYPES[o.type] || {}).label || o.type),
            changed ? h('small', { class: 'tag', text: 'changed here' }) : null,
            styleSel, undo, star);
        })));
    }

    if (i > 0) put(h('h3', { text: 'Getting here' }),
      h('div', { class: 'acts' }, btn('Arrives by: ' + TRANSITION_INFO[api.transitionFor(i).type].label + ' ›', () => selectTransition(i), { title: 'Change how the camera travels here from the stop before' }), btn('▶ Play it', () => playInto(i))));

    const cam = st.overview ? deck.overview || {} : st.camera || {};
    put(h('h3', { text: 'Exact camera numbers' }),
      h('div', { class: 'two' },
        numField('Turn (degrees)', () => cam.azimuth ?? 0, (v) => { cam.azimuth = v; setCam(st, cam); }, { step: 1, apply: { light: true } }),
        numField('Height (degrees)', () => cam.elevation ?? 15, (v) => { cam.elevation = Math.max(-80, Math.min(89.5, v)); setCam(st, cam); }, { step: 1, apply: { light: true } })),
      numField('Zoom (smaller is closer)', () => cam.zoom ?? 1, (v) => { cam.zoom = Math.max(0.001, v); setCam(st, cam); }, { step: 0.05, apply: { light: true } }),
      st.overview ? null : vecField('Looks at (a point in the scene)', () => cam.focus || [0, 1, 0], (v) => { cam.focus = v; setCam(st, cam); }, { apply: { light: true } }),
      st.offset ? h('div', { class: 'acts' }, btn('Centre the subject on screen', () => commit(() => { delete st.offset; }, { light: true }), { title: 'This stop keeps its subject off to one side (from an older caption layout)' })) : null);

    put(h('h3', { text: 'More' }),
      textField('Starts a chapter called', () => st.chapter || '', (v) => { if (v.trim()) st.chapter = v.trim(); else delete st.chapter; }, { apply: { light: true }, relist: true, placeholder: 'e.g. Methods', hint: 'Chapters group the stop grid (G) and [ ] jump between them.' }),
      checkField('Skip this stop (keep it as a backup)', () => !!st.skip, (v) => { if (v) st.skip = true; else delete st.skip; }, { apply: { light: true } }),
      h('p', { class: 'sub', text: st.audio ? '♪ ' + (st.audio.name || 'Audio') + ' plays when this stop is reached.' : 'Sound: a recording that plays when this stop is reached.' }),
      h('div', { class: 'acts' },
        btn(st.audio ? 'Replace sound…' : 'Add sound…', () => pickFile('audio/*,.mp3,.m4a,.wav,.ogg', (f) => importAudio(f, i))),
        st.audio ? btn('▶ Listen', () => { const a = new Audio(st.audio.src); a.play().catch(() => api.toast('Could not play it here.')); }) : null,
        st.audio ? btn('Remove', () => commit(() => { delete st.audio; }, { light: true }), { danger: true }) : null));
  }
  // One object at one stop: its changes here apply to this stop only.
  function stopObjectPanel(i, id, k) {
    const st = stopDef(i), d = sceneDef(id), o = d && (d.objects || [])[k];
    if (!st || !o || st.scene !== id) { delete sel.obj; delete sel.scene; stopPanel(i); return; }
    const oid = ensureId(o), v = api.visFor(i, id, oid), tw = (st.tweaks && st.tweaks[oid]) || {}, moved = !!(tw.position || tw.rotation || tw.scale);
    const name = o.name || (Objects.TYPES[o.type] || {}).label || o.type, sName = stateName(id, v.state || 0);
    const now = (f) => (tw[f] || lookOf(o, v.state || 0, f));
    const setT = (f) => (val) => { const t = tweakOf(st, oid); ['position', 'rotation', 'scale'].forEach((g) => { if (!t[g]) t[g] = now(g).slice(); }); t[f] = val; };
    put(
      sceneTools(),
      h('p', { class: 'sub' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); delete sel.obj; delete sel.scene; detachGizmo(); renderAll(); } }, '← Stop ' + (i + 1))),
      h('h2', { text: name }),
      h('p', { class: 'sub', text: 'At stop ' + (i + 1) + ' only. The scene is in “' + sName + '”; whatever you don’t change here follows that state.' }),
      h('label', { class: 'f inline' }, h('span', {}, 'Shown at this stop'), (() => { const c = h('input', { type: 'checkbox' }); c.checked = v.show; c.addEventListener('change', () => commit(() => setShownAt(i, o, c.checked), { light: true })); return c; })()),
      h('h3', { text: 'Place at this stop' }),
      h('p', { class: 'sub', text: moved ? 'Moved for this stop.' : 'Where “' + sName + '” puts it. Drag the handles (W move, R turn, S size) or type numbers to move it for this stop only.' }),
      vecField('Position', () => now('position'), setT('position'), { apply: { light: true } }),
      vecField('Turn (degrees)', () => now('rotation'), setT('rotation'), { step: 5, apply: { light: true } }),
      vecField('Size', () => now('scale'), setT('scale'), { apply: { light: true } }),
      h('div', { class: 'acts' },
        moved ? btn('Back to where the state puts it', () => commit(() => { delete tw.position; delete tw.rotation; delete tw.scale; tidyTweaks(st); }, { light: true })) : null,
        Object.keys(tw).length ? btn('Undo all changes here', () => commit(() => { delete st.tweaks[oid]; tidyTweaks(st); }, { light: true })) : null),
      h('h3', { text: 'Everywhere' }),
      h('p', { class: 'sub', text: 'To change it for every stop that uses “' + sName + '”, edit the state; to change the object itself (colour, text, shape), edit it in the scene.' }),
      h('div', { class: 'acts' },
        btn('Edit “' + sName + '” ›', () => { selectObject(id, k); showState(id, v.state || 0); attachGizmo(); renderAll(); }),
        btn('Make this stop’s look a new state', () => newStateFromStop(i))),
    );
  }
  function selectStopObject(i, id, k) {
    if (!(sel.kind === 'stop' && sel.stop === i)) { selectStop(i); }
    els.clearSelection();
    sel = { kind: 'stop', stop: i, scene: id, obj: k };
    attachGizmo(); renderAll(); refreshTools();
  }
  function setCam(st, cam) { if (st.overview) deck.overview = cam; else st.camera = cam; api.update({ floor: false }); api.flyTo(deck.stops.indexOf(st), { instant: true, quiet: true }); }
  function useView(i) {
    const st = stopDef(i), c = api.cameraSettings();
    commit(() => {
      if (!c.scene) { st.overview = true; delete st.scene; deck.overview = { azimuth: c.camera.azimuth, elevation: c.camera.elevation, zoom: c.camera.zoom }; }
      else { if (st.scene !== c.scene) { st.scene = c.scene; delete st.overview; } st.camera = c.camera; }
    }, { light: true });
    api.update({ floor: false });
    thumbs.delete(i); wantSnap(i);
    api.toast('Saved this view for stop ' + (i + 1) + (c.scene ? ' (in ' + labelOf(c.scene) + ')' : '') + '.');
  }
  function playInto(i) { api.flyTo(i - 1, { instant: true, quiet: true }); setTimeout(() => api.flyTo(i, { quiet: true }), 350); }

  function scenePanel(id) {
    const d = sceneDef(id);
    if (!d) return;
    const pre = Presets[d.preset], parent = d.parent ? sceneDef(d.parent) : null;
    const presetOpts = [['', 'Nothing (add your own objects)'], ...Object.entries(Presets).map(([k, p]) => [k, p.label])];
    const descendants = (x) => deck.scenes.filter((s) => s.parent === x).flatMap((s) => [s.id, ...descendants(s.id)]);
    const parentOpts = [['', 'Nothing: stand on the floor plan'], ...deck.scenes.filter((s) => s.id !== id && !descendants(id).includes(s.id)).map((s) => [s.id, labelOf(s.id)])];
    put(
      sceneTools(),
      h('h2', { text: labelOf(id) }),
      h('p', { class: 'sub', text: parent ? 'A scene inside ' + labelOf(parent.id) + '. The camera dives into it from there.' : 'A scene with its own spot on the floor plan.' }),
      textField('Name', () => d.label || '', (v) => { d.label = v; }, { relist: true, apply: {} }),
      h('div', { class: 'acts' }, btn('Look at it', () => api.viewScene(id)), btn('Add a stop for this scene', () => addStopFor(id))),
      h('h3', { text: 'What it contains' }),
      Object.keys(Presets).length ? selectField('Ready-made content', presetOpts, () => d.preset || '', (v) => { if (v) { d.preset = v; if (!d.radius && Presets[v]) d.radius = Presets[v].radius; } else delete d.preset; }, { apply: { scenes: [id] } }) : null,
      pre ? h('p', { class: 'sub', text: pre.about }) : null,
      objectList(id),
      ...statesSection(id),
      h('h3', { text: 'Where it is' }),
      selectField('Inside', parentOpts, () => d.parent || '', (v) => reparent(id, v || null), { apply: { scenes: [id] } }),
    );
    if (parent) {
      const p = d.place || (d.place = { position: [0, 0, 0], rotation: [0, 0, 0], scale: 0.1 });
      put(
        numField('Size inside ' + labelOf(parent.id), () => p.scale ?? 0.1, (v) => { p.scale = Math.max(0.0001, v); }, { step: 0.01, apply: { floor: false }, hint: '1 = full size. 0.1 = one tenth. Smaller makes the dive deeper.' }),
        vecField('Position in ' + labelOf(parent.id), () => p.position, (v) => { p.position = v; }, { apply: { floor: false } }),
        vecField('Turn (degrees)', () => p.rotation, (v) => { p.rotation = v; }, { step: 1, apply: { floor: false } }),
        h('div', { class: 'acts' },
          btn('Click a spot on ' + labelOf(parent.id), () => startPick(id), { primary: true, title: 'Click a surface; the scene sits on it, facing out' }),
          btn(sel.handles ? 'Hide handles' : 'Move with handles', () => { sel.handles = !sel.handles; if (sel.handles) api.viewScene(parent.id, { stay: api.state().scene === parent.id }); attachGizmo(); renderRight(); })),
      );
    } else {
      const p = d.place || (d.place = {}), at = api.plan(id) || { x: 0, z: 0, yaw: 0 };
      put(
        h('div', { class: 'two' },
          numField('Floor X', () => r3(p.x ?? at.x), (v) => { p.x = v; if (p.z == null) p.z = r3(at.z); }, { step: 0.5 }),
          numField('Floor Z', () => r3(p.z ?? at.z), (v) => { p.z = v; if (p.x == null) p.x = r3(at.x); }, { step: 0.5 })),
        checkField('Face along the route automatically', () => p.yaw == null || p.yaw === '', (on) => { if (on) delete p.yaw; else p.yaw = r3(at.yaw); }),
        p.yaw != null && p.yaw !== '' ? numField('Facing (degrees)', () => p.yaw, (v) => { p.yaw = v; }, { step: 5 }) : null,
        checkField('Stand on a plinth', () => d.plinth === true, (on) => { if (on) d.plinth = true; else delete d.plinth; }),
        h('div', { class: 'acts' }, btn(sel.handles ? 'Hide handles' : 'Move with handles', () => { sel.handles = !sel.handles; attachGizmo(); renderRight(); })),
      );
    }
    put(
      numField('Room it takes up', () => d.radius ?? (pre ? pre.radius : 3), (v) => { d.radius = Math.max(0.05, v); }, { step: 0.1, hint: 'In its own units. Sets how far away the camera starts, and how big its plinth is if it has one.' }),
    );
    put(h('div', { class: 'acts' }, btn('Delete this scene', () => delScene(id), { danger: true })));
  }

  function objectList(id) {
    const d = sceneDef(id), list = d.objects || [];
    const box = h('div', {});
    box.append(h('div', { class: 'acts' }, btn('+ Add object', (e) => addMenu(e.currentTarget, id), { primary: true }), btn('+ Model file', () => pickModelFile(id))));
    if (!list.length) box.append(h('p', { class: 'sub', text: d.preset ? 'No extra objects. Add some to build on the ready-made content.' : 'Empty. Add shapes, figures, labels, charts or model files.' }));
    const k = sceneStep(id), many = nStates(id) > 1;
    list.forEach((o, i) => box.append(h('button', { class: 'item' + (hiddenIn(o, k) ? ' off' : ''), type: 'button', onclick: () => selectObject(id, i), 'aria-current': String(sel.kind === 'object' && sel.scene === id && sel.obj === i) },
      h('span', { class: 'n' }, String(i + 1)), h('span', { class: 't' }, h('b', { text: o.name || (Objects.TYPES[o.type] || {}).label || o.type }), h('small', { text: ((Objects.TYPES[o.type] || {}).label || o.type) + (hiddenIn(o, k) ? ' · hidden in ' + (many ? '“' + stateName(id, k) + '”' : 'the scene') : '') })), h('span'))));
    return box;
  }

  function objectPanel(id, i) {
    const d = sceneDef(id), o = d && (d.objects || [])[i];
    if (!o) return;
    const type = Objects.TYPES[o.type] || { label: o.type };
    const rebuild = { scenes: [id] };
    put(
      sceneTools(),
      h('p', { class: 'sub' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); selectScene(id, { stay: true }); } }, '← ' + labelOf(id))),
      h('h2', { text: o.name || type.label }),
      textField('Name', () => o.name || '', (v) => { o.name = v; }, { placeholder: type.label }),
      ...objectStateFields(id, i, o, rebuild),
      h('h3', { text: 'Place' }),
      h('p', { class: 'sub', text: (sceneStep(id) > 0 ? 'In “' + stateName(id, sceneStep(id)) + '”. ' : '') + 'Drag the handles in the view, or type numbers. Keys: W move, R turn, S size.' }),
      vecField('Position', () => lookOf(o, sceneStep(id), 'position'), (v) => { setLook(o, sceneStep(id), 'position', v); }, { apply: rebuild }),
      vecField('Turn (degrees)', () => lookOf(o, sceneStep(id), 'rotation'), (v) => { setLook(o, sceneStep(id), 'rotation', v); }, { step: 5, apply: rebuild }),
      vecField('Size', () => lookOf(o, sceneStep(id), 'scale'), (v) => { setLook(o, sceneStep(id), 'scale', v); }, { apply: rebuild }),
      sceneStep(id) > 0 && o.states && o.states[sceneStep(id)] && ['position', 'rotation', 'scale'].some((f) => o.states[sceneStep(id)][f])
        ? h('div', { class: 'acts' }, btn('Put it where the first state has it', () => commit(() => { const e = o.states[sceneStep(id)]; delete e.position; delete e.rotation; delete e.scale; tidyStates(o); }, rebuild))) : null,
      h('h3', { text: type.label }),
    );
    const t = o.type;
    if (Objects.TYPES[t] && Objects.TYPES[t].group === 'Shapes') {
      put(colorField('Colour', () => o.color, (v) => { o.color = v; }, { apply: rebuild }),
        checkField('Low-poly (faceted)', () => o.lowPoly, (v) => { o.lowPoly = v; }, { apply: rebuild }),
        numField('Opacity (0 to 1)', () => o.opacity ?? 1, (v) => { o.opacity = Math.max(0.05, Math.min(1, v)); }, { step: 0.05, apply: rebuild }));
    } else if (t === 'text') {
      put(textField('Text', () => o.text || '', (v) => { o.text = v; }, { apply: rebuild }),
        numField('Text height', () => o.size ?? 0.3, (v) => { o.size = Math.max(0.02, v); }, { step: 0.05, apply: rebuild }),
        colorField('Text colour', () => o.color || '#13233A', (v) => { o.color = v; }, { apply: rebuild }),
        colorField('Background', () => o.fill || '#FFFFFF', (v) => { o.fill = v; }, { apply: rebuild }));
    } else if (t === 'bars') {
      put(textField('Bar heights, separated by commas', () => (o.values || []).join(', '), (v) => { o.values = v.split(/[,\s]+/).map(Number).filter(Number.isFinite); }, { apply: rebuild, hint: 'In scene units. 1 is about a metre in a human-sized scene.' }),
        textField('Colours, separated by commas', () => [].concat(o.colors || []).join(', '), (v) => { o.colors = v.split(/[,\s]+/).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)); }, { apply: rebuild, hint: 'One colour for all bars, or several to split them into groups.' }),
        numField('Bar width', () => o.barWidth ?? 0.16, (v) => { o.barWidth = Math.max(0.01, v); }, { step: 0.02, apply: rebuild }));
    } else if (t === 'linechart') {
      put(textField('Values, separated by commas', () => (o.values || []).join(', '), (v) => { o.values = v.split(/[,\s]+/).map(Number).filter(Number.isFinite); }, { apply: rebuild, hint: 'Heights in scene units.' }),
        textField('Labels under the points (commas)', () => o.labels || '', (v) => { o.labels = v; }, { apply: rebuild, placeholder: '2021, 2022, 2023' }),
        h('div', { class: 'two' },
          numField('Width', () => o.width ?? 2, (v) => { o.width = Math.max(0.2, v); }, { step: 0.1, apply: rebuild }),
          numField('Line thickness', () => o.thickness ?? 0.035, (v) => { o.thickness = Math.max(0.005, v); }, { step: 0.005, apply: rebuild })),
        colorField('Colour', () => o.color || '#EE4E1B', (v) => { o.color = v; }, { apply: rebuild }),
        h('p', { class: 'sub', text: 'With "Appear at state" set, the line draws itself from left to right.' }));
    } else if (t === 'donut') {
      put(textField('Values, separated by commas', () => (o.values || []).join(', '), (v) => { o.values = v.split(/[,\s]+/).map(Number).filter((x) => x > 0); }, { apply: rebuild, hint: 'Any numbers; each slice is its share of the total.' }),
        textField('Colours, separated by commas', () => [].concat(o.colors || []).join(', '), (v) => { o.colors = v.split(/[,\s]+/).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)); }, { apply: rebuild }),
        h('div', { class: 'two' },
          numField('Radius', () => o.radius ?? 0.7, (v) => { o.radius = Math.max(0.05, v); }, { step: 0.05, apply: rebuild }),
          numField('Hole (0 = pie)', () => o.hole ?? 0.45, (v) => { o.hole = Math.max(0, Math.min(0.95, v)); }, { step: 0.05, apply: rebuild })),
        numField('Thickness', () => o.height ?? 0.18, (v) => { o.height = Math.max(0.01, v); }, { step: 0.02, apply: rebuild }),
        checkField('Raise the first slice', () => !!o.lift, (v) => { if (v) o.lift = true; else delete o.lift; }, { apply: rebuild }));
    } else if (t === 'sign') {
      put(textField('Text (Shift+Enter for a new line)', () => o.text || '', (v) => { o.text = v; }, { multiline: true, apply: rebuild }),
        numField('Letter height', () => o.size ?? 0.3, (v) => { o.size = Math.max(0.02, v); }, { step: 0.05, apply: rebuild }),
        h('div', { class: 'two' },
          selectField('Font', [['display', 'Headline'], ['mono', 'Typewriter']], () => o.font || 'display', (v) => { o.font = v; }, { apply: rebuild }),
          selectField('Lines up', [['center', 'Centred'], ['left', 'Left'], ['right', 'Right']], () => o.align || 'center', (v) => { o.align = v; }, { apply: rebuild })),
        colorField('Text colour', () => o.color || '#13233A', (v) => { o.color = v; }, { apply: rebuild }),
        checkField('Card behind the text', () => !!o.fill, (v) => { o.fill = v ? '#FFFFFF' : ''; }, { apply: rebuild }),
        o.fill ? colorField('Card colour', () => o.fill, (v) => { o.fill = v; }, { apply: rebuild }) : null,
        checkField('Turn to face the camera', () => !!o.face, (v) => { if (v) o.face = true; else delete o.face; }, { apply: rebuild }),
        h('p', { class: 'sub', text: 'A sign stays where you turn it (R), unless it faces the camera. A Text label always faces the camera.' }));
    } else if (t === 'number') {
      put(numField('Number', () => o.value ?? 0, (v) => { o.value = v; }, { step: 1, apply: rebuild }),
        h('div', { class: 'two' },
          textField('Before it', () => o.prefix || '', (v) => { o.prefix = v; }, { apply: rebuild, placeholder: '$' }),
          textField('After it', () => o.suffix || '', (v) => { o.suffix = v; }, { apply: rebuild, placeholder: ' %' })),
        numField('Decimal places', () => o.decimals ?? 0, (v) => { o.decimals = Math.max(0, Math.min(6, Math.round(v))); }, { step: 1, min: 0, apply: rebuild }),
        numField('Text height', () => o.size ?? 0.4, (v) => { o.size = Math.max(0.05, v); }, { step: 0.05, apply: rebuild }),
        colorField('Text colour', () => o.color || '#13233A', (v) => { o.color = v; }, { apply: rebuild }),
        colorField('Background', () => o.fill || '#FFFFFF', (v) => { o.fill = v; }, { apply: rebuild }),
        h('p', { class: 'sub', text: 'Give it an "Appear at state" below and it counts up from zero as it comes in.' }));
    } else if (t === 'callout') {
      put(textField('Text', () => o.text || '', (v) => { o.text = v; }, { apply: rebuild }),
        h('div', { class: 'two' },
          numField('Line height', () => o.lift ?? 0.8, (v) => { o.lift = v; }, { step: 0.05, apply: rebuild }),
          numField('Lean sideways', () => o.lean ?? 0.25, (v) => { o.lean = v; }, { step: 0.05, apply: rebuild })),
        numField('Text height', () => o.size ?? 0.24, (v) => { o.size = Math.max(0.03, v); }, { step: 0.02, apply: rebuild }),
        colorField('Line colour', () => o.line || '#13233A', (v) => { o.line = v; }, { apply: rebuild }),
        colorField('Text colour', () => o.color || '#13233A', (v) => { o.color = v; }, { apply: rebuild }),
        colorField('Background', () => o.fill || '#FFFFFF', (v) => { o.fill = v; }, { apply: rebuild }),
        h('p', { class: 'sub', text: 'The dot at the bottom is the object\'s position: move it onto the thing you are pointing at.' }));
    } else if (t === 'arrow') {
      put(vecField('Ends at (from its start)', () => o.to || [1, 0, 0], (v) => { o.to = v; }, { apply: rebuild }),
        h('div', { class: 'acts' }, btn('Point it at a spot…', () => pointArrow(id, i))),
        h('div', { class: 'two' },
          numField('Curve', () => o.bend ?? 0.35, (v) => { o.bend = v; }, { step: 0.05, apply: rebuild }),
          numField('Thickness', () => o.width ?? 0.05, (v) => { o.width = Math.max(0.005, v); }, { step: 0.01, apply: rebuild })),
        numField('Head size (0 = no head)', () => o.head ?? 1, (v) => { o.head = Math.max(0, v); }, { step: 0.1, apply: rebuild }),
        colorField('Colour', () => o.color || '#EE4E1B', (v) => { o.color = v; }, { apply: rebuild }),
        h('p', { class: 'sub', text: 'Set "Appear at state" and the entrance "Draw in" to have it draw itself when you press Next.' }));
    } else if (t === 'image') {
      const files = [['', 'Choose…'], ...(deck.assets || []).filter((a) => a.kind === 'image').map((a) => ['/_blob/' + a.id, a.name])];
      if (o.src && !files.some(([v]) => v === o.src)) files.push([o.src, o.src.startsWith('data:') ? 'Pasted picture' : o.src]);
      put(selectField('Picture', files, () => o.src || '', (v) => { o.src = v; }, { apply: rebuild }),
        h('div', { class: 'acts' }, btn('Upload a picture…', () => pickFile('image/*', (f) => importImage(f, id, i)), { primary: !o.src })),
        numField('Width', () => o.width ?? 1.6, (v) => { o.width = Math.max(0.05, v); }, { step: 0.1, apply: rebuild }),
        numField('Frame thickness (0 = none)', () => o.border ?? 0.04, (v) => { o.border = Math.max(0, v); }, { step: 0.01, apply: rebuild }),
        colorField('Frame colour', () => o.frame || '#FFFFFF', (v) => { o.frame = v; }, { apply: rebuild }),
        checkField('Always face the camera', () => !!o.billboard, (v) => { if (v) o.billboard = true; else delete o.billboard; }, { apply: rebuild }));
    } else if (t === 'molecule') {
      const node = api.nodeOf(id, i), n = node && node.userData.mover.children[0] && node.userData.mover.children[0].userData.atoms;
      put(selectField('Molecule', [...Object.entries(Objects.SAMPLES).map(([k, v]) => [k, v.label]), ...(o.data ? [['__file', o.dataName || 'From your file']] : [])], () => (o.data ? '__file' : o.sample || 'ethanol'), (v) => { if (v !== '__file') { o.sample = v; delete o.data; delete o.dataName; } }, { apply: rebuild }),
        h('div', { class: 'acts' }, btn('Load a structure file…', () => pickFile('.xyz,.mol,.sdf,.pdb,.mol2,.txt', (f) => importMolecule(f, id, i)), { title: '.xyz, .mol, .sdf or .pdb (PubChem → Download → 3D SDF works well)' })),
        h('p', { class: 'sub', text: (n ? n + ' atoms shown. ' : '') + 'Files: .xyz, .mol, .sdf or .pdb. PubChem’s “3D conformer → SDF” download works well.' }),
        selectField('Look', [['ball', 'Ball and stick'], ['stick', 'Sticks only'], ['space', 'Space-filling']], () => o.look || 'ball', (v) => { o.look = v; }, { apply: rebuild }),
        checkField('Show hydrogens', () => o.hydrogens !== false, (v) => { o.hydrogens = v; }, { apply: rebuild }),
        numField('Size (largest width)', () => o.fit ?? 1, (v) => { o.fit = Math.max(0.05, v); }, { step: 0.1, apply: rebuild }));
    } else if (t === 'model') {
      const files = [['', 'Choose…'], ...(deck.assets || []).map((a) => ['/_blob/' + a.id, a.name]), ...localModels.map((m) => [m.key, m.name + ' (this visit only)'])];
      if (o.src && !files.some(([v]) => v === o.src)) files.push([o.src, o.src]);
      put(selectField('File', files, () => o.src || '', (v) => { o.src = v; }, { apply: rebuild }),
        h('div', { class: 'acts' }, btn('Upload a model file…', () => pickModelFile(id, i))),
        numField('Height (0 keeps the file\'s own size)', () => o.height ?? 0, (v) => { o.height = Math.max(0, v); }, { step: 0.1, apply: rebuild }),
        colorField('Colour', () => o.tint, (v) => { o.tint = v; }, { apply: rebuild }),
        o.tint ? h('div', { class: 'acts' }, btn('Use the file’s own colours', () => commit(() => { delete o.tint; }, rebuild)))
          : h('p', { class: 'sub', text: 'Shows the file’s own colours. Pick a colour to recolour the whole model.' }));
      const node = api.nodeOf(id, i), info = node && node.userData.mover.children[0] && node.userData.mover.children[0].userData.model;
      if (info && info.clips.length) put(selectField('Animation', [['', 'First clip'], ...info.clips.map((c) => [c, c]), ['false', 'None']], () => (o.clip === false ? 'false' : o.clip ?? ''), (v) => { if (v === '') delete o.clip; else o.clip = v === 'false' ? false : v; }, { apply: rebuild }));
    }
    const shownAt = deck.stops.map((st, k) => [st, k]).filter(([st]) => st.scene === id).map(([, k]) => k);
    put(
      h('h3', { text: 'Motion' }),
      h('div', { class: 'two' },
        numField('Spin (degrees per second)', () => o.spin ?? 0, (v) => { if (v) o.spin = v; else delete o.spin; }, { step: 5, apply: rebuild }),
        numField('Float up and down', () => o.bob ?? 0, (v) => { if (v) o.bob = v; else delete o.bob; }, { step: 0.02, apply: rebuild })),
      h('h3', { text: 'At each stop' }),
      h('p', { class: 'sub', text: shownAt.length ? 'Each stop shows a state of the scene, and can change this object for itself only. ' + shownAt.map((k) => { const v = o.id ? api.visFor(k, id, o.id) : { show: true }, t = o.id && deck.stops[k].tweaks && deck.stops[k].tweaks[o.id]; return 'Stop ' + (k + 1) + ': ' + (v.show ? 'shown' : 'hidden') + (t && (t.position || t.hidden != null) ? ' (changed there)' : ''); }).join(' · ') + '.' : 'No stops look at this scene yet.' }),
      shownAt.length ? h('div', { class: 'acts' }, ...shownAt.slice(0, 8).map((k) => btn('Stop ' + (k + 1), () => selectStopObject(k, id, i)))) : null,
      h('h3', { text: 'Coming and going' }),
      h('div', { class: 'two' },
        selectField('Comes in by', CUE_IN, () => (o.appear && o.appear.style) || (o.type === 'arrow' || o.type === 'linechart' ? 'draw' : 'grow'), (v) => { o.appear = { style: v }; }, { apply: rebuild }),
        selectField('Leaves by', CUE_OUT, () => o.exit || (o.appear && o.appear.style) || (o.type === 'arrow' || o.type === 'linechart' ? 'draw' : 'grow'), (v) => { o.exit = v; }, { apply: rebuild })),
      h('p', { class: 'sub', text: 'Used whenever a stop brings it in or takes it away. A stop can pick a different way for itself.' }),
      ...linkFields(o, rebuild),
      checkField('Shrink away when the camera dives inside a scene nested here', () => o.hideInside, (v) => { if (v) o.hideInside = true; else delete o.hideInside; }, { apply: rebuild }),
      checkField('Show only while the camera is inside this scene', () => o.onlyInside, (v) => { if (v) o.onlyInside = true; else delete o.onlyInside; }, { apply: rebuild }),
      h('div', { class: 'acts' }, btn('Duplicate', () => dupObject(id, i)), btn('Delete', () => delObject(id, i), { danger: true })),
    );
  }

  /* ---------- scene states (templates) and per-stop tweaks ----------
     A scene's states are its set-ups: which objects are there and where they sit. The first state is
     each object's own numbers; later states store only what differs (o.states[k]). A stop picks a state
     and can tweak single objects for itself only (st.tweaks[id]). */
  const viewState = new Map();                  // the state each scene is shown in while you work on it
  const nStates = (id) => api.stateCount(id);
  function stateName(id, k) { const d = sceneDef(id), s2 = d && d.states && d.states[k]; return (s2 && s2.name) || 'State ' + (k + 1); }
  const stateOpts = (id) => Array.from({ length: nStates(id) }, (_, k) => [String(k), stateName(id, k)]);
  function sceneStep(id) { const r = api.rec(id); return r ? Math.max(0, Math.round(r.s || 0)) : 0; }
  function showState(id, k) { viewState.set(id, k); api.setSceneState(id, k); drawPath(); }
  function ensureStateNames(d, n) { d.states = Array.isArray(d.states) ? d.states : []; while (d.states.length < n) d.states.push({ name: 'State ' + (d.states.length + 1) }); }
  const FIELD_DEF = { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] };
  // Where an object sits in state k (falls back to its own numbers).
  const lookOf = (o, k, f) => ((k > 0 && o.states && o.states[k] && o.states[k][f]) || o[f] || FIELD_DEF[f]).slice();
  const hiddenIn = (o, k) => !!(o.states && o.states[k] && o.states[k].hidden);
  function setLook(o, k, f, v) {
    if (k <= 0) { o[f] = v; return; }
    o.states = o.states || {}; o.states[k] = o.states[k] || {}; o.states[k][f] = v;
  }
  function setHiddenIn(o, k, hide) {
    o.states = o.states || {};
    const e = o.states[k] || (o.states[k] = {});
    if (hide) e.hidden = true; else delete e.hidden;
    tidyStates(o);
  }
  function tidyStates(o) { if (!o.states) return; Object.keys(o.states).forEach((k) => { if (!o.states[k] || !Object.keys(o.states[k]).length) delete o.states[k]; }); if (!Object.keys(o.states).length) delete o.states; }
  function addState(id, from) {
    const d = sceneDef(id), n = nStates(id), name = stateName(id, from) + ' (copy)';
    if (!d) return;
    commit(() => {
      ensureStateNames(d, n + 1); d.states[n] = { name };
      (d.objects || []).forEach((o) => {
        if (o.states && o.states[from]) o.states[n] = JSON.parse(JSON.stringify(o.states[from]));
      });
    }, { scenes: [id], render: false });
    showState(id, n); renderAll();
    api.toast('Added “' + name + '”. Change it, then pick it on any stop.', 3200);
  }
  function delState(id, k) {
    const d = sceneDef(id);
    if (!d || k <= 0) return;
    commit(() => {
      if (Array.isArray(d.states)) d.states.splice(k, 1);
      (d.objects || []).forEach((o) => {
        if (!o.states) return;
        const ns = {};
        Object.entries(o.states).forEach(([key, v]) => { const j = +key; if (j < k) ns[j] = v; else if (j > k) ns[j - 1] = v; });
        o.states = ns; tidyStates(o);
      });
      deck.stops.forEach((st) => {
        if (st.scene !== id) return;
        const s2 = +st.state || 0;
        if (s2 === k) { if (k - 1 > 0) st.state = k - 1; else delete st.state; } else if (s2 > k) st.state = s2 - 1;
      });
    }, { scenes: [id], render: false });
    showState(id, Math.max(0, k - 1)); renderAll();
  }
  // The stop-only change for one object, made on demand.
  function tweakOf(st, oid) { st.tweaks = st.tweaks || {}; return st.tweaks[oid] || (st.tweaks[oid] = {}); }
  function tidyTweaks(st) { if (!st.tweaks) return; Object.keys(st.tweaks).forEach((k) => { if (!st.tweaks[k] || !Object.keys(st.tweaks[k]).length) delete st.tweaks[k]; }); if (!Object.keys(st.tweaks).length) delete st.tweaks; }
  function ensureId(o) { if (!o.id) o.id = objId(); return o.id; }
  // Show or hide an object at one stop: only stored when it differs from what the stop's state says.
  function setShownAt(i, o, show) {
    const st = stopDef(i), oid = ensureId(o), v = api.visFor(i, st.scene, oid);
    const t = tweakOf(st, oid);
    if (show === v.inState) delete t.hidden; else t.hidden = !show;
    if (show === v.inState) delete t.style;
    tidyTweaks(st);
  }
  // The scene state a stop shows, with a link to edit it.
  function stateRow(i, st, sd) {
    const sel2 = h('select', { 'aria-label': 'Scene state' }, ...stateOpts(sd.id).map(([v, l]) => h('option', { value: v }, l)));
    sel2.value = String(Math.min(+st.state || 0, nStates(sd.id) - 1));
    sel2.addEventListener('change', () => { commit(() => { if (+sel2.value) st.state = +sel2.value; else delete st.state; }, { light: true }); api.flyTo(i, { instant: true, quiet: true }); });
    return [
      field('Scene state', sel2, 'Which set-up of ' + labelOf(sd.id) + ' this stop shows. Tweak single objects for this stop below.'),
      h('div', { class: 'acts' }, btn('Edit this state ›', () => { selectScene(sd.id); showState(sd.id, +st.state || 0); renderAll(); }), btn('+ New state from this stop', () => newStateFromStop(i))),
    ];
  }
  // Turn this stop's tweaks into a state of their own (handy when another stop wants the same look).
  function newStateFromStop(i) {
    const st = stopDef(i), d = sceneDef(st.scene), from = +st.state || 0, n = nStates(st.scene);
    if (!d) return;
    commit(() => {
      ensureStateNames(d, n + 1); d.states[n] = { name: (st.name || 'Stop ' + (i + 1)) + ' look' };
      (d.objects || []).forEach((o) => {
        const base = o.states && o.states[from] ? JSON.parse(JSON.stringify(o.states[from])) : {};
        const t = o.id && st.tweaks && st.tweaks[o.id];
        if (t) { ['position', 'rotation', 'scale'].forEach((f) => { if (t[f]) base[f] = t[f].slice(); }); if (t.hidden != null) { if (t.hidden) base.hidden = true; else delete base.hidden; } }
        if (Object.keys(base).length) { o.states = o.states || {}; o.states[n] = base; }
      });
      st.state = n;
      if (st.tweaks) Object.values(st.tweaks).forEach((t) => { delete t.hidden; delete t.position; delete t.rotation; delete t.scale; });
      tidyTweaks(st);
    }, { scenes: [st.scene], render: false });
    api.flyTo(i, { instant: true, quiet: true }); renderAll();
    api.toast('Made “' + stateName(st.scene, n) + '” from this stop. Other stops can pick it now.', 3600);
  }
  // Scene panel: the list of states.
  function statesSection(id) {
    const d = sceneDef(id), pre = Presets[d.preset], n = nStates(id), preN = (pre && pre.states) || 1;
    const showing = Math.min(sceneStep(id), n - 1);
    const rows = Array.from({ length: n }, (_, k) => {
      const used = deck.stops.map((st, j) => (st.scene === id && (+st.state || 0) === k ? j + 1 : 0)).filter(Boolean);
      return h('button', { class: 'item', type: 'button', 'aria-current': String(k === showing), onclick: () => { showState(id, k); renderRight(); } },
        h('span', { class: 'n' }, k === showing ? '●' : String(k + 1)),
        h('span', { class: 't' }, h('b', { text: stateName(id, k) }), h('small', { text: used.length ? 'Stop' + (used.length > 1 ? 's ' : ' ') + used.join(', ') : 'No stops use it yet' })), h('span'));
    });
    return [
      h('h3', { text: 'States' }),
      h('p', { class: 'sub', text: 'A state is one set-up of this scene: which objects are there and where they sit. Each stop picks a state. Pick one here to see it and change it.' }),
      h('div', {}, ...rows),
      textField('Name of the state shown', () => stateName(id, showing), (v) => { ensureStateNames(d, n); d.states[showing].name = v.trim() || 'State ' + (showing + 1); }, { apply: { light: true } }),
      h('p', { class: 'sub', text: showing > 0 ? 'Objects you move, turn, size or hide now change “' + stateName(id, showing) + '” only. Hidden objects show faintly so you can still pick them.' : 'This is the first state. Changes here carry into the other states wherever those haven’t changed the same thing.' }),
      h('div', { class: 'acts' }, btn('+ New state (copy of this one)', () => addState(id, showing), { primary: true }), showing >= Math.max(1, preN) ? btn('Delete this state', () => delState(id, showing), { danger: true }) : null),
      preN > 1 ? h('p', { class: 'sub', text: 'The ready-made content also moves through ' + preN + ' steps: state 1 shows its first step, state 2 its second, and so on.' }) : null,
    ];
  }
  // Object panel: which state you are editing, and whether the object is there in it.
  function objectStateFields(id, i, o, rebuild) {
    const n = nStates(id), k = Math.min(sceneStep(id), n - 1), out = [];
    if (n > 1) {
      const pickS = h('select', { 'aria-label': 'State' }, ...stateOpts(id).map(([v, l]) => h('option', { value: v }, l)));
      pickS.value = String(k);
      pickS.addEventListener('change', () => { showState(id, +pickS.value); attachGizmo(); renderRight(); });
      out.push(field('Editing the scene in', pickS, k > 0 ? 'Changes below apply to this state only.' : 'The first state: changes carry into the others unless they change it too.'));
    }
    out.push(checkField(n > 1 ? 'There in “' + stateName(id, k) + '”' : 'Shown', () => !hiddenIn(o, k), (v) => { ensureId(o); setHiddenIn(o, k, !v); }, { apply: rebuild }));
    return out;
  }
  // What clicking the object does while presenting.
  function linkFields(o, rebuild) {
    const l = o.link || {}, kind = l.stop ? 'stop' : l.url ? 'url' : l.note != null ? 'note' : 'none';
    const out = [h('h3', { text: 'When clicked in the presentation' }),
      selectField('Clicking it', [['none', 'Does nothing'], ['stop', 'Goes to a stop'], ['url', 'Opens a web page'], ['note', 'Shows a note card']], () => kind, (v) => {
        if (v === 'none') delete o.link;
        else o.link = v === 'stop' ? { stop: Math.min(deck.stops.length, (api.current || 0) + 2) } : v === 'url' ? { url: 'https://' } : { note: 'More detail about this.', title: o.name || '' };
      }, { apply: rebuild })];
    if (kind === 'stop') out.push(selectField('Stop', deck.stops.map((st, k) => [String(k + 1), (k + 1) + ' · ' + stopName(st)]), () => String(l.stop), (v) => { o.link.stop = +v; }, { apply: rebuild }));
    if (kind === 'url') out.push(textField('Address (https://…)', () => l.url || '', (v) => { o.link.url = v.trim(); }, { apply: rebuild }));
    if (kind === 'note') out.push(textField('Card title', () => l.title || '', (v) => { o.link.title = v; }, { apply: { light: true } }), textField('Card text', () => l.note || '', (v) => { o.link.note = v; }, { multiline: true, apply: { light: true } }));
    if (kind !== 'none') out.push(checkField('Pulsing ring so people know to click', () => l.pulse !== false, (v) => { if (v) delete o.link.pulse; else o.link.pulse = false; }, { apply: rebuild }));
    return out;
  }
  const objId = () => 'o' + Math.random().toString(36).slice(2, 7);
  // Stop inspector: which objects stay bright while the rest of the scene is ghosted.
  function spotlightFields(i) {
    const st = stopDef(i), sd = st && st.scene && sceneDef(st.scene), objs = (sd && sd.objects) || [];
    if (!sd) return [];
    const list = [].concat(st.spotlight || []);
    const out = [h('h3', { text: 'Spotlight' }), h('p', { class: 'sub', text: objs.length ? 'Tick objects to keep bright at this stop; everything else in the scene is ghosted.' : 'Add objects to this scene to spotlight them at a stop.' })];
    objs.forEach((o, k) => {
      const on = list.includes(o.id) || list.includes(o.name) || list.includes(k);
      out.push(checkField(o.name || (Objects.TYPES[o.type] || {}).label || o.type, () => on, (v) => {
        if (!o.id) o.id = objId();
        const cur = [].concat(st.spotlight || []).filter((x) => x !== o.id && x !== o.name && x !== k);
        if (v) cur.push(o.id);
        if (cur.length) st.spotlight = cur; else delete st.spotlight;
      }, { apply: { scenes: [st.scene] } }));
    });
    if (list.length) out.push(h('div', { class: 'acts' }, btn('Clear the spotlight', () => commit(() => { delete st.spotlight; }, { light: true }))));
    return out;
  }

  function transitionPanel(i) {
    const st = stopDef(i), prev = stopDef(i - 1);
    if (!st || !prev) { put(h('p', { class: 'empty', text: 'No transition selected.' })); return; }
    const tr = st.transition || {}, type = TRANSITION_INFO[tr.type] ? tr.type : 'auto';
    const name = (x) => x.title || (x.overview ? 'Floor plan' : labelOf(x.scene));
    put(
      h('h2', { text: 'Stop ' + i + ' → stop ' + (i + 1) }),
      h('p', { class: 'sub', text: 'How the camera gets from “' + name(prev) + '” to “' + name(st) + '”. Going back plays it the other way.' }),
      h('div', { class: 'pair' }, thumbOf(i - 1, true), h('span', { text: TRANSITION_INFO[type].icon }), thumbOf(i, true)),
      h('h3', { text: 'Kind' }),
      h('div', { class: 'tgrid', role: 'group', 'aria-label': 'Transition kind' }, ...Object.entries(TRANSITION_INFO).map(([k, v]) =>
        h('button', { class: 'tcard', type: 'button', 'aria-pressed': String(k === type), onclick: () => { commit(() => { if (k === 'auto' && !tr.duration) delete st.transition; else st.transition = Object.assign({}, st.transition, { type: k }); }, { light: true }); playInto(i); } },
          h('b', {}, v.icon + '  ' + v.label), h('small', { text: v.about })))),
    );
    if (type !== 'cut') {
      const autoLen = h('input', { type: 'checkbox' });
      autoLen.checked = !tr.duration;
      autoLen.addEventListener('change', () => commit(() => {
        if (autoLen.checked) { if (st.transition) delete st.transition.duration; if (st.transition && (!st.transition.type || st.transition.type === 'auto')) delete st.transition; }
        else st.transition = Object.assign({ type }, st.transition, { duration: type === 'fade' || type === 'turn' ? 1.1 : type === 'pop' ? 1.3 : 2 });
      }, { light: true }));
      put(h('h3', { text: 'Length' }), h('label', { class: 'f inline' }, h('span', {}, 'Choose the length automatically'), autoLen));
      if (tr.duration) put(numField('Seconds', () => tr.duration, (v) => { st.transition.duration = Math.max(0.2, Math.min(12, v)); }, { step: 0.1, apply: { light: true } }));
    }
    put(
      h('div', { class: 'acts' }, btn('▶ Play it', () => playInto(i), { primary: true }), btn('Use this for every stop', () => {
        commit(() => deck.stops.forEach((x, k) => { if (k === 0) return; if (type === 'auto' && !tr.duration) delete x.transition; else x.transition = JSON.parse(JSON.stringify(st.transition)); }), { light: true });
        api.toast('Every stop now arrives with ' + TRANSITION_INFO[type].label.toLowerCase() + '.');
      })),
      h('p', { class: 'sub', text: 'The two stops’ camera angles still shape the move: Swoop and Straight travel between them, the others cut between them.' }),
    );
  }

  /* ---------- small pictures of each stop ---------- */
  const thumbs = new Map();                                            // stop index → { key, url }
  const stopKey = (k) => { const x = deck.stops[k] || {}; return JSON.stringify([x.scene, x.camera, x.state, x.overview ? deck.overview : 0]); };
  function thumbOf(k, big) {
    const st = stopDef(k), t = thumbs.get(k), fresh = t && t.key === stopKey(k);
    const box = h('span', { class: 'thumb' }, fresh ? h('img', { src: t.url, alt: '' }) : (st && st.overview ? 'PLAN' : st ? labelOf(st.scene).slice(0, 10) : ''));
    if (!big) box.append(h('span', { class: 'n' }, String(k + 1).padStart(2, '0')));
    return box;
  }
  let snapWanted = -1, snapTimer = 0;
  const snapCanvas = document.createElement('canvas');
  snapCanvas.width = 228; snapCanvas.height = 144;
  function snapNow() {
    const k = snapWanted, st = stopDef(k);
    if (k < 0 || !st || api.flying) return;
    if (api.current !== k) { snapWanted = -1; return; }                // the camera has moved on to another stop
    const loaded = api.state().loaded, need = st.scene ? api.chain(st.scene) : [];
    if (!need.every((id) => loaded.includes(id))) return;
    const c = api.canvas, x = snapCanvas.getContext('2d'), w = c.width, hh = c.height, s2 = Math.min(w / 228, hh / 144);
    try { x.drawImage(c, (w - 228 * s2) / 2, (hh - 144 * s2) / 2, 228 * s2, 144 * s2, 0, 0, 228, 144); thumbs.set(k, { key: stopKey(k), url: snapCanvas.toDataURL('image/jpeg', 0.72) }); }
    catch (err) { /* canvas not readable */ }
    snapWanted = -1;
    if (tab === 'stops') renderLeft();
    if (sel.kind === 'transition') renderRight();
  }
  let batch = false;
  function wantSnap(k) { if (batch) return; clearTimeout(snapTimer); snapTimer = setTimeout(() => { if (!batch && api.current === k) { snapWanted = k; api.render(); } }, 500); }
  async function makeAllThumbs() {
    const back = sel;
    batch = true; clearTimeout(snapTimer);
    api.toast('Taking a picture of each stop…', 60000);
    for (let k = 0; k < deck.stops.length; k++) {
      const sk = stopDef(k);
      api.setEditFocus(sk && sk.scene && sceneDef(sk.scene) ? sk.scene : null);
      api.flyTo(k, { instant: true, quiet: true });
      const t0 = performance.now();
      await new Promise((res) => {
        const tick = () => {
          const st = stopDef(k), need = st && st.scene ? api.chain(st.scene) : [], loaded = api.state().loaded;
          if (!api.flying && need.every((id) => loaded.includes(id)) && performance.now() - t0 > 300) {
            snapWanted = k; api.render();
            const t1 = performance.now(), done = () => { if (snapWanted !== k || performance.now() - t1 > 2500) res(); else { api.render(); setTimeout(done, 60); } };
            setTimeout(done, 60);
          }
          else if (performance.now() - t0 > 8000) res();
          else setTimeout(tick, 80);
        };
        tick();
      });
    }
    batch = false;
    api.toast('Done.', 1500);
    sel = back;
    if (sel.kind === 'stop') api.flyTo(sel.stop, { instant: true, quiet: true });
    if (sel.kind === 'transition') api.flyTo(sel.stop - 1, { instant: true, quiet: true });
    renderAll();
  }

  function deckPanel() {
    put(
      h('h2', { text: 'Presentation' }),
      h('p', { class: 'sub', text: 'Settings for the whole presentation: its name, the floor plan view, its look and your text styles.' }),
      textField('Name', () => deck.name || '', (v) => { deck.name = v; }),
      textField('Title on the floor plan', () => deck.title || '', (v) => { deck.title = v; }),
      textField('Intro text', () => deck.intro || '', (v) => { deck.intro = v; }, { multiline: true }),
      numField('Distance between plinths placed automatically', () => deck.spacing ?? 15, (v) => { deck.spacing = Math.max(4, v); }, { step: 1 }),
      h('h3', { text: 'Overview camera' }),
      h('div', { class: 'acts' }, btn('Look at the floor plan', () => api.viewOverview()), btn('Use the current view', () => { const c = api.cameraSettings(); if (c.scene) { api.toast('Look at the floor plan first, then save the view.'); return; } commit(() => { deck.overview = { azimuth: c.camera.azimuth, elevation: c.camera.elevation, zoom: c.camera.zoom }; }, { light: true }); }, { primary: true })),
      h('h3', { text: 'Look' }),
      h('div', { class: 'two' },
        selectField('Light or dark', [['auto', 'Follow the device'], ['light', 'Light'], ['dark', 'Dark']], () => (deck.theme && deck.theme.mode) || 'auto', (v) => { deck.theme = Object.assign({}, deck.theme, { mode: v }); }, { apply: { light: true } }),
        selectField('Font', api.FONT_PAIRS.map((f) => [f, FONT_LABEL[f]]), () => (deck.theme && deck.theme.font) || 'bricolage', (v) => { deck.theme = Object.assign({}, deck.theme, { font: v }); }, { apply: { light: true } })),
      h('div', { class: 'two' },
        colorField('Accent colour', () => (deck.theme && deck.theme.accent) || '#EE4E1B', (v) => { deck.theme = Object.assign({}, deck.theme, { accent: v }); }, { apply: { light: true } }),
        colorField('Background', () => (deck.theme && deck.theme.background) || '#E6EAEF', (v) => { deck.theme = Object.assign({}, deck.theme, { background: v }); }, { apply: { light: true } })),
      h('div', { class: 'two' },
        checkField('Floor grid', () => !(deck.theme && deck.theme.grid === false), (v) => { deck.theme = Object.assign({}, deck.theme, { grid: v }); }, { apply: { light: true } }),
        checkField('Route line', () => !(deck.theme && deck.theme.route === false), (v) => { deck.theme = Object.assign({}, deck.theme, { route: v }); }, { apply: { light: true } })),
      deck.theme ? h('div', { class: 'acts' }, btn('Back to the standard look', () => commit(() => { delete deck.theme; }, { light: true }))) : null,
      h('h3', { text: 'Text styles' }),
      ...els.stylesSection(f2),
      h('h3', { text: 'Your model files' }),
      (deck.assets || []).length ? h('div', {}, ...deck.assets.map((a) => h('p', { class: 'sub', text: a.name + ' · ' + (a.size / 1048576).toFixed(1) + ' MB' }))) : h('p', { class: 'sub', text: 'None uploaded yet. Add one from any scene with “+ Model file”.' }),
    );
  }

  /* ---------- selection ---------- */
  function selectStop(i) {
    detachGizmo(); api.setMotionPreview(false); api.setEditPreview(true);
    sel = { kind: 'stop', stop: i };
    const st = stopDef(i);
    api.setEditFocus(st && st.scene && sceneDef(st.scene) ? st.scene : null);
    api.flyTo(i, { quiet: true, instant: true });
    renderAll();
  }
  function selectTransition(i) {
    detachGizmo(); api.setMotionPreview(false); api.setEditPreview(true);
    sel = { kind: 'transition', stop: i };
    const st = stopDef(i);
    api.setEditFocus(st && st.scene && sceneDef(st.scene) ? st.scene : null);
    api.flyTo(i - 1, { instant: true, quiet: true });
    renderAll();
  }
  function selectScene(id, o = {}) {
    detachGizmo(); api.setEditPreview(false);
    sel = { kind: 'scene', scene: id };
    if (!o.stay || api.state().scene !== id) api.viewScene(id); else api.setEditFocus(id);
    api.setSceneState(id, Math.min(viewState.get(id) ?? sceneStep(id), nStates(id) - 1));
    if (tab !== 'scenes') tab = 'scenes';
    renderAll(); drawMarkers(); refreshTools();
  }
  function selectObject(id, i) {
    api.setEditPreview(false);
    sel = { kind: 'object', scene: id, obj: i };
    if (api.state().scene !== id) api.viewScene(id); else api.setEditFocus(id);
    api.setSceneState(id, Math.min(viewState.get(id) ?? sceneStep(id), nStates(id) - 1));
    attachGizmo();
    renderAll(); refreshTools();
  }
  function selectDeck() { detachGizmo(); api.setEditPreview(false); sel = { kind: 'deck' }; api.viewOverview(); renderAll(); }

  let pendingClick = null;
  function onTap(x, y) {
    if (pick) { finishPick(x, y); return; }
    if (pendingClick) {
      const fn = pendingClick, here = api.state().scene, g = here && api.groupOf(here), own = sel.kind === 'object' ? api.nodeOf(sel.scene, sel.obj) : null;
      const inside = (o) => { for (let p = o; p; p = p.parent) if (p === own) return true; return false; };
      const hit = g && api.raycast(x, y).intersectObject(g, true).find((h2) => !inside(h2.object));
      pendingClick = null;
      if (!hit) { api.toast('That missed. Click on something in the scene.'); return; }
      fn(hit); return;
    }
    // On a stop, clicking the view only lets go of the selected words or shapes; objects are edited from Scenes.
    if (sel.kind === 'transition') return;
    if (sel.kind === 'stop') {
      if (els.hasSelection()) { els.clearSelection(); renderRight(); return; }
      // Clicking an object picks it for this stop only.
      const st = stopDef(sel.stop), here = st && st.scene;
      const hit = here && api.pick(x, y, (r) => r.id === here);
      if (hit && hit.index >= 0 && hit.sceneId === here) { selectStopObject(sel.stop, here, hit.index); return; }
      if (sel.obj != null) { delete sel.obj; delete sel.scene; detachGizmo(); renderAll(); }
      return;
    }
    const ring = api.raycast(x, y).intersectObjects(markers, false)[0];
    if (ring) { selectScene(ring.object.userData.childScene, { stay: true }); return; }
    const here = api.state().scene;
    const hit = api.pick(x, y, (r) => r.id === here || (r.def.parent === here));
    if (hit && hit.index >= 0 && hit.sceneId === here) { selectObject(hit.sceneId, hit.index); return; }
    if (hit && hit.sceneId !== here) { selectScene(hit.sceneId, { stay: true }); return; }
    if (sel.kind === 'object') { sel = { kind: 'scene', scene: sel.scene }; detachGizmo(); renderAll(); }
  }

  /* ---------- placing a nested scene on a surface ---------- */
  let pickBar = null;
  function startPick(id) {
    const d = sceneDef(id);
    if (!d || !d.parent) return;
    pick = { id, parent: d.parent };
    if (api.state().scene !== d.parent) api.viewScene(d.parent); else api.setEditFocus(d.parent);
    pickBar = h('div', { class: 'ed-pickbar', role: 'status' }, 'Click where ' + labelOf(id) + ' should sit in ' + labelOf(d.parent) + '.', btn('Cancel', () => endPick()));
    root.append(pickBar);
  }
  function endPick() { pick = null; if (pickBar) pickBar.remove(); pickBar = null; }
  function finishPick(x, y) {
    const g = api.groupOf(pick.parent), m = api.matrixOf(pick.parent);
    const hit = g && api.raycast(x, y).intersectObject(g, true).find((h2) => h2.face);
    if (!hit) { api.toast('That missed. Click on a surface of ' + labelOf(pick.parent) + '.'); return; }
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const inv = m.matrix.clone().invert(), local = hit.point.clone().applyMatrix4(inv), nl = n.applyQuaternion(m.quat.clone().invert()).normalize();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), nl), e = new T.Euler().setFromQuaternion(q);
    const id = pick.id;
    commit(() => { const pl = sceneDef(id).place || (sceneDef(id).place = { scale: 0.1 }); pl.position = local.toArray().map(r3); pl.rotation = [e.x, e.y, e.z].map((v) => r3(v / DEG)); }, { floor: false });
    endPick();
    api.toast(labelOf(id) + ' now sits there. Adjust its size under “Size inside”.');
  }

  /* ---------- adding and removing ---------- */
  function newId(base) { let n = 1, id = base; while (sceneDef(id)) id = base + '-' + ++n; return id; }
  function addStop() {
    const at = sel.kind === 'stop' ? sel.stop + 1 : deck.stops.length;
    const c = api.cameraSettings();
    const st = c.scene ? { scene: c.scene, title: 'New stop', camera: c.camera } : { overview: true, title: 'New stop' };
    commit(() => deck.stops.splice(at, 0, st), { light: true, render: false });
    api.update({ floor: false });
    sel = { kind: 'stop', stop: at };
    tab = 'stops'; renderAll();
    api.flyTo(at, { instant: true, quiet: true });
  }
  function addStopFor(id) {
    const c = api.state().scene === id ? api.cameraSettings() : { scene: id, camera: undefined };
    const at = deck.stops.length;
    commit(() => deck.stops.push({ scene: id, title: labelOf(id), camera: c.camera }), { light: true, render: false });
    sel = { kind: 'stop', stop: at }; tab = 'stops'; renderAll();
    api.flyTo(at, { quiet: true });
  }
  // A set of stops that walk round a scene, starting from the current view (or the scene's first stop).
  function addTour(id, n) {
    const c = api.state().scene === id ? api.cameraSettings().camera : ((deck.stops.find((x) => x.scene === id && x.camera) || {}).camera || { focus: [0, 0.8, 0], azimuth: 0, elevation: 20, zoom: 1 });
    const at = (sel.kind === 'stop' ? sel.stop : deck.stops.length - 1) + 1;
    const made = Array.from({ length: n }, (_, k) => ({ scene: id, title: labelOf(id) + ' (' + (k + 1) + ' of ' + n + ')', camera: Object.assign({}, c, { azimuth: r3(((c.azimuth || 0) + k * 360 / n + 540) % 360 - 180) }) }));
    commit(() => deck.stops.splice(at, 0, ...made), { light: true, render: false });
    api.update({ floor: false }); thumbs.clear();
    selectStop(at);
    api.toast('Added ' + n + ' stops that go round ' + labelOf(id) + '.');
  }
  function dupStop(i) { commit(() => deck.stops.splice(i + 1, 0, JSON.parse(JSON.stringify(deck.stops[i]))), { light: true, render: false }); sel = { kind: 'stop', stop: i + 1 }; renderAll(); }
  function moveStop(from, to) {
    if (to < 0 || to >= deck.stops.length) return;
    commit(() => { const [s] = deck.stops.splice(from, 1); deck.stops.splice(to, 0, s); }, { render: false });
    thumbs.clear();
    sel = { kind: 'stop', stop: to }; renderAll();
  }
  function delStop(i) {
    if (deck.stops.length < 2) return;
    commit(() => deck.stops.splice(i, 1), { light: true, render: false });
    thumbs.clear();
    sel = { kind: 'stop', stop: Math.min(i, deck.stops.length - 1) }; renderAll();
    api.toast('Stop deleted. Undo brings it back.');
  }
  // Ready-made layouts for a new scene. Each makes objects plus (optionally) a few stops.
  const TEMPLATES = {
    blank: { label: 'Blank', about: 'A block and a label to start from.', objects: () => [
      { type: 'box', name: 'Block', position: [0, 0.5, 0], scale: [1, 1, 1], color: '#6C7F9B', lowPoly: true },
      { type: 'text', name: 'Label', text: 'New scene', position: [0, 1.6, 0], size: 0.35 }] },
    title: { label: 'Title card', about: 'A big standing headline with a subtitle.', caption: 'hidden', objects: () => [
      { type: 'sign', name: 'Headline', text: 'Your big title', size: 0.55, font: 'display', color: '#13233A', fill: '', position: [0, 0.9, 0] },
      { type: 'sign', name: 'Subtitle', text: 'A line that sets up the talk', size: 0.2, font: 'mono', color: '#4E5F77', fill: '', position: [0, 0.35, 0.05] }] },
    data: { label: 'Data story', about: 'A bar chart that grows in, a big number that counts up, and a note.', states: 2, objects: () => [
      { type: 'bars', name: 'Chart', values: [0.5, 0.9, 1.3, 1.9], colors: ['#9AA6B6', '#EE4E1B'], barWidth: 0.32, gap: 0.12, position: [-0.6, 0, 0], appear: { from: 1, style: 'grow' } },
      { type: 'number', name: 'Big number', value: 380, suffix: '%', size: 0.45, position: [1.4, 1.5, 0.2], appear: { from: 2, style: 'fade' } },
      { type: 'callout', name: 'Note', text: 'growth since 2020', lift: 0.6, lean: 0.3, position: [0.15, 1.95, 0], appear: { from: 2, style: 'pop' } }] },
    compare: { label: 'Side by side', about: 'Two plinth spots with labels and an arrow between them.', states: 1, objects: () => [
      { type: 'cylinder', name: 'Left spot', position: [-1.3, 0.05, 0], scale: [1.4, 0.1, 1.4], color: '#C5CDD8' },
      { type: 'cylinder', name: 'Right spot', position: [1.3, 0.05, 0], scale: [1.4, 0.1, 1.4], color: '#C5CDD8' },
      { type: 'gem', name: 'Before', position: [-1.3, 0.6, 0], scale: [0.7, 0.7, 0.7], color: '#6C7F9B', spin: 20 },
      { type: 'gem', name: 'After', position: [1.3, 0.6, 0], scale: [0.9, 0.9, 0.9], color: '#EE4E1B', spin: 20, appear: { from: 1, style: 'pop' } },
      { type: 'arrow', name: 'Change', position: [-0.7, 1.1, 0], to: [1.4, 0, 0], bend: 0.3, width: 0.05, appear: { from: 1, style: 'draw' } },
      { type: 'text', name: 'Left label', text: 'Before', position: [-1.3, 1.45, 0], size: 0.26 },
      { type: 'text', name: 'Right label', text: 'After', position: [1.3, 1.6, 0], size: 0.26, appear: { from: 1, style: 'fade' } }] },
    molecule: { label: 'Molecule stage', about: 'A molecule on a turntable with labelled atoms you can point at.', states: 1, objects: () => [
      { type: 'molecule', name: 'Molecule', sample: 'ethanol', fit: 2.2, position: [0, 0.2, 0], spin: 12 },
      { type: 'callout', name: 'Point', text: 'hydroxyl group', lift: 0.7, lean: 0.4, position: [0.9, 1.4, 0], appear: { from: 1, style: 'pop' } }] },
    timeline: { label: 'Timeline', about: 'Four milestones along a path; each appears on the next stop.', states: 3, objects: () => [
      { type: 'box', name: 'Track', position: [0, 0.03, 0], scale: [4.6, 0.06, 0.12], color: '#C5CDD8' },
      ...[0, 1, 2, 3].map((k) => ({ type: 'sign', name: 'Milestone ' + (k + 1), text: ['2019', '2021', '2023', '2025'][k] + '\nMilestone', size: 0.21, font: 'mono', fill: '#FFFFFF', position: [-1.8 + k * 1.2, 0.08, 0], rotation: [0, 0, 0], appear: k ? { from: k, style: 'rise' } : undefined })),
      { type: 'arrow', name: 'Progress', position: [-1.8, 0.75, 0.2], to: [3.6, 0, 0], bend: 0.12, width: 0.04, appear: { from: 3, style: 'draw' } }] },
    gallery: { label: 'Picture wall', about: 'Three frames on an arc. Click one, then “Upload a picture”.', objects: () => [-1, 0, 1].map((k) => ({ type: 'image', name: 'Picture ' + (k + 2), src: '', width: 1.1, position: [k * 1.35, 0.15, -Math.abs(k) * 0.4], rotation: [0, -k * 22, 0] })) },
  };
  function templateMenu(anchor, parentId) {
    const menu = h('div', { class: 'menu', role: 'menu' }, h('div', { class: 'g' }, 'New scene from'),
      ...Object.entries(TEMPLATES).map(([k, tpl]) => h('button', { type: 'button', role: 'menuitem', title: tpl.about, onclick: () => { menu.remove(); addScene(parentId, k); } }, tpl.label)));
    popup(menu, anchor);
  }
  function addScene(parentId, template = 'blank') {
    const tpl = TEMPLATES[template] || TEMPLATES.blank;
    const id = newId(parentId ? 'inside-' + parentId : template === 'blank' ? 'scene' : template);
    const def = { id, label: template === 'blank' ? 'New scene' : tpl.label, radius: parentId ? 2 : 3, objects: JSON.parse(JSON.stringify(tpl.objects())) };
    if (parentId) { const p = sceneDef(parentId); def.parent = parentId; def.place = { position: [0, 0, 0], rotation: [0, 0, 0], scale: r3(Math.min(0.3, (+(p.radius || 3)) / 8)) }; }
    commit(() => deck.scenes.push(def), { scenes: [id], render: false });
    if (!parentId) { const at = api.plan(id); commit(() => { def.place = { x: r3(at.x), z: r3(at.z) }; }, { render: false }); }
    if (template !== 'blank') {
      // A stop for each state, so Next walks through the template right away.
      const at = deck.stops.length;
      commit(() => { for (let s2 = 0; s2 <= (tpl.states || 0); s2++) deck.stops.push({ scene: id, state: s2 || undefined, title: s2 ? tpl.label + ', part ' + (s2 + 1) : tpl.label, camera: { focus: [0, 0.8, 0], azimuth: 0, elevation: 14, zoom: 1 }, caption: tpl.caption ? { position: tpl.caption } : undefined }); api.migrate(deck); }, { scenes: [id], render: false });
      api.update({ floor: false });
      sel = { kind: 'stop', stop: at }; tab = 'stops'; renderAll(); api.flyTo(at, { instant: true, quiet: true });
      api.toast('Added “' + tpl.label + '” with ' + ((tpl.states || 0) + 1) + (tpl.states ? ' stops' : ' stop') + ' at the end.', 4000);
      return;
    }
    selectScene(id);
    if (parentId) api.toast('Added inside ' + labelOf(parentId) + '. Use “Click a spot” to place it.');
  }
  function delScene(id) {
    const gone = new Set([id]);
    let grew = true;
    while (grew) { grew = false; deck.scenes.forEach((s) => { if (s.parent && gone.has(s.parent) && !gone.has(s.id)) { gone.add(s.id); grew = true; } }); }
    const label = labelOf(id);
    detachGizmo();
    commit(() => {
      deck.scenes = deck.scenes.filter((s) => !gone.has(s.id));
      deck.stops = deck.stops.filter((s) => !(s.scene && gone.has(s.scene)));
      if (!deck.stops.length) deck.stops.push({ overview: true });
    }, { scenes: [...gone], render: false });
    sel = { kind: 'stop', stop: Math.min(api.current, deck.stops.length - 1) };
    renderAll(); drawMarkers();
    api.toast('Deleted ' + label + (gone.size > 1 ? ' and ' + (gone.size - 1) + ' scene(s) inside it' : '') + ', with its stops. Undo brings them back.', 6000);
  }
  function reparent(id, parentId) {
    const d = sceneDef(id);
    if (parentId) {
      const p = sceneDef(parentId);
      d.parent = parentId;
      d.place = { position: [0, 0, 0], rotation: [0, 0, 0], scale: r3(Math.min(0.3, (+(p.radius || 3)) / ((+d.radius || 3) * 2))) };
    } else {
      delete d.parent;
      d.place = {};
      api.update({ floor: false });
      const at = api.plan(id); d.place = { x: r3(at.x), z: r3(at.z) };
    }
  }
  function addMenu(anchor, id) {
    const groups = {};
    Object.entries(Objects.TYPES).forEach(([k, t]) => { (groups[t.group] = groups[t.group] || []).push([k, t]); });
    const menu = h('div', { class: 'menu', role: 'menu' }, ...Object.entries(groups).flatMap(([g, items]) => [h('div', { class: 'g', text: g }), ...items.map(([k, t]) => h('button', { type: 'button', role: 'menuitem', onclick: () => { close(); if (k === 'model') pickModelFile(id); else addObject(id, k); } }, t.label))]));
    popup(menu, anchor);
    const close = () => menu.remove();
  }
  function addObject(id, type, extra = {}) {
    const d = sceneDef(id), t = Objects.TYPES[type], here = api.state().scene === id ? api.cameraSettings().camera.focus : [0, 0, 0];
    const rad = +(d.radius || (Presets[d.preset] || {}).radius || 3);
    const s = t.group === 'Shapes' ? r3(rad / 5) : ['sign', 'number', 'callout', 'arrow', 'image', 'molecule', 'linechart', 'donut'].includes(type) ? r3(Math.max(0.05, rad / 3)) : 1;
    const o = Object.assign({ type, name: t.label + ' ' + ((d.objects || []).filter((x) => x.type === type).length + 1) }, JSON.parse(JSON.stringify(t.defaults || {})),
      { position: [r3(here[0]), t.group === 'Shapes' ? r3(s / 2) : type === 'text' ? r3(rad * 0.5) : 0, r3(here[2])], rotation: [0, 0, 0], scale: [s, s, s] }, extra);
    if (t.group === 'Shapes') { o.color = '#6C7F9B'; o.lowPoly = true; }
    if (!d.objects) d.objects = [];
    const i = d.objects.length;
    commit(() => d.objects.push(o), { scenes: [id], render: false });
    selectObject(id, i);
  }
  function dupObject(id, i) { const d = sceneDef(id), copy = JSON.parse(JSON.stringify(d.objects[i])); copy.position = (copy.position || [0, 0, 0]).map((v, k) => (k === 0 ? r3(v + 0.3) : v)); commit(() => d.objects.splice(i + 1, 0, copy), { scenes: [id], render: false }); selectObject(id, i + 1); }
  function delObject(id, i) { detachGizmo(); commit(() => sceneDef(id).objects.splice(i, 1), { scenes: [id], render: false }); sel = { kind: 'scene', scene: id }; renderAll(); }

  /* ---------- pictures and structure files ---------- */
  const anyPicker = h('input', { type: 'file', hidden: true });
  root.append(anyPicker);
  let anyPick = null;
  function pickFile(accept, then) { anyPicker.accept = accept; anyPick = then; anyPicker.click(); }
  anyPicker.addEventListener('change', () => { const f = anyPicker.files[0]; anyPicker.value = ''; if (f && anyPick) anyPick(f); });
  const readAs = (f, how) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r[how](f); });
  async function shrinkImage(f, max = 2048) {
    // Big photos are scaled down to at most 2048 px on the long side and saved as JPEG (PNG if it has see-through parts).
    const url = await readAs(f, 'readAsDataURL'), img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    if (k >= 1 && f.size < 1.5 * 1048576) return { blob: f, url };
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const type = /png|gif|webp/.test(f.type) ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((ok) => cv.toBlob(ok, type, 0.88));
    return { blob, url: cv.toDataURL(type, 0.88) };
  }
  async function importImage(f, id, i) {
    if (!/^image\//.test(f.type)) { api.toast('That is not a picture file.'); return; }
    api.toast('Adding ' + f.name + '…', 20000);
    let src;
    try {
      const { blob, url } = await shrinkImage(f);
      await ready;
      if (assets) { const up = await assets.upload(blob, { type: blob.type || f.type }); src = '/_blob/' + up.id; deck.assets.push({ id: up.id, name: f.name, size: up.sizeBytes, kind: 'image' }); }
      else if (url.length < 350000) src = url;
      else { api.toast('That picture is too big to keep without file storage. Try one under about 250 KB.', 7000); return; }
    } catch (err) { api.toast('Could not add ' + f.name + '. ' + ((err && err.message) || ''), 7000); return; }
    const d = sceneDef(id);
    if (i != null && d.objects[i]) commit(() => { d.objects[i].src = src; }, { scenes: [id] });
    else addObject(id, 'image', { src, name: f.name.replace(/\.[^.]+$/, '') });
    api.toast('Added ' + f.name + '.');
  }
  async function importAudio(f, i) {
    if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|ogg)$/i.test(f.name)) { api.toast('That is not an audio file.'); return; }
    api.toast('Adding ' + f.name + '…', 30000);
    let src;
    try {
      await ready;
      if (assets) { const up = await assets.upload(f, { type: f.type || 'audio/mpeg' }); src = '/_blob/' + up.id; deck.assets.push({ id: up.id, name: f.name, size: up.sizeBytes, kind: 'audio' }); }
      else if (f.size < 900000) src = await readAs(f, 'readAsDataURL');
      else { api.toast('That recording is too big to keep without file storage (about 900 KB at most here).', 7000); return; }
    } catch (err) { api.toast('Could not add ' + f.name + '. ' + ((err && err.message) || ''), 7000); return; }
    commit(() => { stopDef(i).audio = { src, name: f.name }; }, { light: true });
    api.toast('Narration added to stop ' + (i + 1) + '.');
  }
  async function importMolecule(f, id, i) {
    if (f.size > 400000) { api.toast('That structure file is over 400 KB. Large proteins are too heavy for a slide; try a smaller one.', 7000); return; }
    const text = await readAs(f, 'readAsText'), mol = Objects.parseMolecule(text);
    if (!mol.atoms.length) { api.toast('No atoms found in ' + f.name + '. Use .xyz, .mol, .sdf or .pdb.', 6000); return; }
    const d = sceneDef(id), name = f.name.replace(/\.[^.]+$/, '');
    if (i != null && d.objects[i]) commit(() => { d.objects[i].data = text; d.objects[i].dataName = name; }, { scenes: [id] });
    else addObject(id, 'molecule', { data: text, dataName: name, name });
    api.toast('Loaded ' + mol.atoms.length + ' atoms from ' + f.name + '.');
  }
  // Click in the view to set where an arrow ends.
  function pointArrow(id, i) {
    const d = sceneDef(id), o = d.objects[i];
    pendingClick = (hit) => {
      const node = api.nodeOf(id, i); if (!node || !hit) return;
      const local = node.worldToLocal(hit.point.clone());
      commit(() => { o.to = local.toArray().map(r3); }, { scenes: [id] });
      api.toast('Arrow end set.');
    };
    api.toast('Click where the arrow should point.', 5000);
  }

  /* ---------- model files ---------- */
  const localModels = [];
  const picker = h('input', { type: 'file', multiple: true, hidden: true, accept: '.glb,.gltf,.bin,.fbx,.obj,.mtl,.stl,.ply,.png,.jpg,.jpeg,.webp' });
  root.append(picker);
  let pickFor = null;
  function pickModelFile(id, i) { pickFor = { id, i }; picker.click(); }
  picker.addEventListener('change', () => { const files = [...picker.files]; picker.value = ''; if (files.length && pickFor) importModel(files, pickFor.id, pickFor.i); });
  async function importModel(files, id, index) {
    let reg;
    try { reg = Models.register(files); } catch (err) { api.toast(err.message, 6000); return; }
    api.toast('Reading ' + reg.name + '…', 20000);
    let src = reg.key, note = '';
    try {
      const model = await Models.entry(reg.key);
      await ready;
      if (assets) {
        api.toast('Packing ' + reg.name + ' for the deck…', 30000);
        const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
        const json = await new GLTFExporter().parseAsync(model.root, { binary: false, embedImages: true, animations: model.clips || [], onlyVisible: false, maxTextureSize: 2048 });
        const blob = new Blob([JSON.stringify(json)], { type: 'application/json' });
        if (blob.size > 20 * 1048576) throw Object.assign(new Error('too_large'), { code: 'too_large' });
        api.toast('Uploading ' + reg.name + ' (' + (blob.size / 1048576).toFixed(1) + ' MB)…', 60000);
        const up = await assets.upload(blob, { type: 'application/json' });
        src = '/_blob/' + up.id;
        deck.assets.push({ id: up.id, name: reg.name, size: up.sizeBytes });
      } else {
        localModels.push({ key: reg.key, name: reg.name });
        note = env.runtime ? ' It is not stored, so it will be gone after a reload.' : ' Put the file in the models folder and pick it by path to keep it.';
      }
    } catch (err) {
      const why = err && err.code === 'too_large' ? 'It is over 20 MB once packed; try a smaller file or fewer textures.' : err && err.code === 'quota_or_state' ? 'This page has no room left for files.' : (err && err.message) || 'Unknown problem.';
      api.toast('Could not add ' + reg.name + '. ' + why, 8000);
      return;
    }
    const d = sceneDef(id), rad = +(d.radius || (Presets[d.preset] || {}).radius || 3);
    if (index != null && d.objects[index]) commit(() => { d.objects[index].src = src; d.objects[index].type = 'model'; }, { scenes: [id] });
    else addObject(id, 'model', { src, name: reg.name.replace(/\.[^.]+$/, ''), height: r3(rad * 0.5) });
    api.toast('Added ' + reg.name + '.' + note, note ? 8000 : 4000);
  }
  // Drop files on the view to add them to the scene being looked at.
  const onDrop = (e) => {
    if (!api.editing || !e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault(); e.stopPropagation();
    $stage.classList.remove('dragging');
    const here = api.state().scene;
    if (!here) { api.toast('Look at a scene first, then drop the model on it.'); return; }
    importModel([...e.dataTransfer.files], here);
  };
  const onOver = (e) => { if (api.editing && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); $stage.classList.add('dragging'); document.getElementById('dropText').textContent = api.state().scene ? 'Drop to add it to ' + labelOf(api.state().scene) : 'Look at a scene first'; } };
  window.addEventListener('dragover', onOver);
  window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $stage.classList.remove('dragging'); });
  window.addEventListener('drop', onDrop);

  /* ---------- deck file menu ---------- */
  function popup(menu, anchor) {
    root.append(menu);
    const r = anchor.getBoundingClientRect(), sr = $stage.getBoundingClientRect();
    menu.style.top = (r.bottom - sr.top + 6) + 'px';
    menu.style.left = Math.min(r.left - sr.left, sr.width - 240) + 'px';
    setTimeout(() => window.addEventListener('pointerdown', function off(e) { if (!menu.contains(e.target)) { menu.remove(); window.removeEventListener('pointerdown', off, true); } }, true), 0);
    const first = menu.querySelector('button'); if (first) first.focus();
  }
  function deckMenu(anchor) {
    const item = (text, fn) => h('button', { type: 'button', role: 'menuitem', onclick: () => { menu.remove(); fn(); } }, text);
    const menu = h('div', { class: 'menu', role: 'menu' },
      h('div', { class: 'g' }, 'This presentation'),
      item('Save a copy to this computer', exportFile), item('Open a saved copy…', importDeck),
      canExport() ? item('Export presentation (one file to present from)', exportPresentation) : null,
      ...hostItems().flatMap((g, k) => [h('div', { class: 'g', text: g.title }), ...g.items.map((m) => item(m.label, m.run))]),
      h('div', { class: 'g' }, 'Preview'),
      h('label', { class: 'mcheck' }, h('input', { type: 'checkbox', checked: statsPref(), onchange: (e) => { statsPref(e.target.checked); } }), h('span', { text: 'Show stats while previewing' })),
      h('div', { class: 'g' }, 'Start again'),
      item('Replace it with the example presentation', resetDeck));
    popup(menu, anchor);
  }
  // Extra File-menu groups from the app the editor runs in (the Android app adds GitHub sync: src/android.js).
  // Only the computer's local server can make the presentation file (tools/export.mjs). The tablet app also says it is
  // local (src/android.js) but runs as a host of its own (window.waypointHost), with no server to export with.
  function canExport() { return !!(window.claude && window.claude.local && !window.waypointHost); }
  function hostItems() { try { return (window.waypointHost && window.waypointHost.menu()) || []; } catch (err) { return []; } }
  // Whether the preview shows the stats readout (counts, cost, what it will run on). Kept per browser.
  function statsPref(v) {
    if (v === undefined) { try { return localStorage.getItem('waypoint-preview-stats') === '1'; } catch (err) { return false; } }
    try { localStorage.setItem('waypoint-preview-stats', v ? '1' : '0'); } catch (err) { /* private mode */ }
    api.setStats(!!v);
  }
  async function exportFile() {
    await ready;
    const json = JSON.stringify(deck, null, 2);
    const name = (deck.name || 'presentation').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'presentation';
    if (downloads) { try { await downloads.save({ filename: name + '.json', data: json }); return; } catch (err) { if (err && err.code === 'declined') return; } }
    modal('Your presentation as text', 'Copy all of this and keep it as a .json file. “Open a saved copy” brings it back.', json, null);
  }
  // One HTML file with everything inside, to present from (offline, from a USB stick). The local server makes it
  // (tools/export.mjs) from the deck as it is on screen, so unsaved changes are in it.
  async function exportPresentation() {
    await ready;
    api.toast('Making the presentation file…', 60000);
    try {
      const res = await fetch('/__local/export', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(deck) });
      const r = await res.json().catch(() => ({ error: 'The app did not answer (' + res.status + ').' }));
      if (!res.ok) throw new Error(r.error || res.status);
      api.toast('Saved ' + r.path + ' (' + r.mb + ' MB). Open it in Chrome or Edge to present.', 12000);
    } catch (err) { api.toast('Could not export: ' + ((err && err.message) || err), 12000); }
  }
  function importDeck() {
    const file = h('input', { type: 'file', accept: '.json,application/json' });
    const m = modal('Open a saved copy', 'Choose a presentation file you saved before (.json), or paste its text. It replaces what is open now; Undo brings it back.', '', (text) => {
      let next;
      try { next = JSON.parse(text); } catch (err) { api.toast('That is not a saved presentation: ' + err.message, 7000); return false; }
      if (!next || !Array.isArray(next.scenes) || !Array.isArray(next.stops)) { api.toast('That text has no scenes and stops.', 6000); return false; }
      undo.push(JSON.stringify(deck)); redo.length = 0; restore(JSON.stringify(next)); refreshUndo();
      return true;
    }, file);
    file.addEventListener('change', async () => { if (file.files[0]) m.area.value = await file.files[0].text(); });
  }
  async function resetDeck() {
    modal('Replace it with the example?', 'This swaps your whole presentation for the example one. Save a copy first if you want to keep yours; Undo also brings it back while this page stays open.', null, async () => {
      try { const next = await env.fromFile(); undo.push(JSON.stringify(deck)); redo.length = 0; restore(JSON.stringify(next)); refreshUndo(); } catch (err) { api.toast('Could not load the example: ' + err.message); }
      return true;
    });
  }
  function modal(title, text, value, onOk, extra) {
    const area = value != null ? h('textarea', { 'aria-label': title, spellcheck: 'false' }) : null;
    if (area) area.value = value;
    const close = () => wrap.remove();
    const wrap = h('div', { class: 'ed-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onkeydown: (e) => { if (e.key === 'Escape') close(); } },
      h('div', {}, h('h2', { text: title }), h('p', { class: 'sub', text }), extra || null, area,
        h('div', { class: 'acts' }, onOk ? h('button', { class: 'b primary', type: 'button', onclick: async () => { if ((await onOk(area ? area.value : null)) !== false) close(); } }, area && !value ? 'Load' : 'Go ahead') : null,
          h('button', { class: 'b', type: 'button', onclick: close }, onOk ? 'Cancel' : 'Close'))));
    root.append(wrap);
    (area || wrap.querySelector('button')).focus();
    if (area && value) area.select();
    return { area, close };
  }

  /* ---------- command palette: Ctrl+K or / — type what you want to do ---------- */
  const PAL_CSS = `
  #ed .ed-pal { position: absolute; inset: 0; z-index: 60; display: flex; justify-content: center; align-items: flex-start; padding-top: 12vh; background: rgb(0 0 0 / .18); pointer-events: auto; }
  #ed .ed-pal > div { width: min(40rem, calc(100% - 32px)); max-height: 66vh; display: flex; flex-direction: column; border: 1px solid var(--ed-line); border-radius: 16px; background: var(--ed-bg); box-shadow: 0 24px 60px rgb(0 0 0 / .28); overflow: hidden; }
  #ed .ed-pal input { border: 0 !important; border-bottom: 1px solid var(--ed-line) !important; border-radius: 0 !important; padding: 16px 18px !important; font-size: 16px !important; outline: none !important; background: transparent !important; }
  #ed .ed-pal ul { list-style: none; margin: 0; padding: 6px; overflow: auto; }
  #ed .ed-pal li { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 9px; cursor: pointer; }
  #ed .ed-pal li[aria-selected="true"] { background: var(--ed-sel); }
  #ed .ed-pal li small { margin-left: auto; font: 500 11px/1 var(--font-mono); color: var(--muted); letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; }
  #ed .ed-pal li mark { background: none; color: var(--accent-ink); font-weight: 700; }
  #ed .ed-pal .none { padding: 14px; color: var(--muted); }
  #ed .ed-pal footer { padding: 8px 14px; border-top: 1px solid var(--ed-line); font: 500 11px/1.3 var(--font-mono); color: var(--muted); }`;
  root.append(h('style', {}, PAL_CSS));
  function commands() {
    const out = [], add = (label, group, run, keys) => out.push({ label, group, run, keys });
    const i = sel.kind === 'stop' || sel.kind === 'transition' ? sel.stop : api.current, st = stopDef(i);
    const here = sel.scene || api.state().scene || (st && st.scene);
    add('Preview from the start', 'Preview', () => present(0));
    add('Preview from this stop', 'Preview', () => present(i));
    add('Undo', 'Edit', doUndo, 'Ctrl+Z'); add('Redo', 'Edit', doRedo, 'Ctrl+Shift+Z');
    add('Add a stop with the current view', 'Stops', addStop);
    if (st) {
      add('Duplicate this stop', 'Stops', () => dupStop(i), 'Ctrl+D');
      add('Delete this stop', 'Stops', () => delStop(i));
      add('Use the current view for this stop', 'Stops', () => useView(i));
      add('Copy this stop’s view', 'Stops', () => { viewClip = { scene: st.scene, overview: !!st.overview, camera: JSON.parse(JSON.stringify(st.overview ? deck.overview || {} : st.camera || {})), motion: st.motion ? JSON.parse(JSON.stringify(st.motion)) : null }; api.toast('View copied. Use “Paste the copied view” on another stop.'); });
      if (viewClip) add('Paste the copied view into this stop', 'Stops', () => { commit(() => { if (viewClip.overview) { st.overview = true; delete st.scene; } else { st.scene = viewClip.scene; delete st.overview; st.camera = JSON.parse(JSON.stringify(viewClip.camera)); } if (viewClip.motion) st.motion = JSON.parse(JSON.stringify(viewClip.motion)); }, { light: true }); api.flyTo(i, { instant: true, quiet: true }); thumbs.delete(i); wantSnap(i); });
      add('Move this stop up', 'Stops', () => moveStop(i, i - 1)); add('Move this stop down', 'Stops', () => moveStop(i, i + 1));
      api.transitions.forEach((tr) => add('Arrive by ' + TRANSITION_INFO[tr].label.toLowerCase() + ' (stop ' + (i + 1) + ')', 'Transition', () => commit(() => { if (tr === 'auto') delete st.transition; else st.transition = Object.assign({}, st.transition, { type: tr }); }, { light: true })));
      Object.entries(MOTION_INFO).forEach(([k, v]) => add('Camera motion: ' + v.label, 'Motion', () => commit(() => { if (k === 'none') delete st.motion; else { st.motion = { type: k }; (v.fields || []).forEach(([key, , def]) => { st.motion[key] = def; }); } }, { light: true })));
      if (st.spotlight) add('Clear the spotlight at this stop', 'Stops', () => commit(() => { delete st.spotlight; }, { light: true }));
    }
    if (sel.kind === 'object') {
      const o = (sceneDef(sel.scene).objects || [])[sel.obj];
      if (o) {
        add('Duplicate the selected object', 'Object', () => dupObject(sel.scene, sel.obj), 'Ctrl+D');
        add('Delete the selected object', 'Object', () => delObject(sel.scene, sel.obj), 'Del');
        add('Copy the selected object', 'Object', copyObject, 'Ctrl+C');
        add('Frame the selected object', 'Object', frameSelected, 'F');
        add('Drop it onto the floor', 'Object', () => commit(() => { o.position = [o.position[0], 0, o.position[2]]; }, { scenes: [sel.scene] }));
        add('Reset its turn', 'Object', () => commit(() => { o.rotation = [0, 0, 0]; }, { scenes: [sel.scene] }));
        if (st && st.scene === sel.scene) add('Spotlight it at stop ' + (i + 1), 'Object', () => commit(() => { if (!o.id) o.id = objId(); st.spotlight = [...new Set([].concat(st.spotlight || []).concat(o.id))]; }, { light: true }));
      }
    }
    if (clip) add('Paste ' + (clip.name || clip.type) + (here ? ' into ' + labelOf(here) : ''), 'Object', pasteObject, 'Ctrl+V');
    if (here && sceneDef(here)) {
      Object.entries(Objects.TYPES).forEach(([k, t]) => add('Add ' + t.label.toLowerCase() + ' to ' + labelOf(here), 'Add', () => (k === 'model' ? pickModelFile(here) : k === 'image' ? pickFile('image/*', (f) => importImage(f, here)) : addObject(here, k))));
      add('Add a stop for ' + labelOf(here), 'Scenes', () => addStopFor(here));
      [3, 4, 6].forEach((n) => add('Add a ' + n + '-stop tour around ' + labelOf(here) + ' from this view', 'Stops', () => addTour(here, n)));
      add('Duplicate the scene ' + labelOf(here), 'Scenes', () => dupScene(here));
      add('Add a scene inside ' + labelOf(here), 'Scenes', () => addScene(here));
    }
    Object.entries(TEMPLATES).forEach(([k, tpl]) => add('New scene: ' + tpl.label.toLowerCase() + ' (' + tpl.about.replace(/\.$/, '').toLowerCase() + ')', 'Scenes', () => addScene(null, k)));
    add(snapOn ? 'Turn snapping off' : 'Turn snapping on', 'View', toggleSnap, 'N');
    add('Floor grid: ' + (deck.theme && deck.theme.grid === false ? 'show it' : 'hide it'), 'Theme', () => commit(() => { deck.theme = Object.assign({}, deck.theme, { grid: deck.theme && deck.theme.grid === false }); }, { light: true }));
    add('Route line between places: ' + (deck.theme && deck.theme.route === false ? 'show it' : 'hide it'), 'Theme', () => commit(() => { deck.theme = Object.assign({}, deck.theme, { route: deck.theme && deck.theme.route === false }); }, { light: true }));
    if (st && !st.overview) add('Mood colour for this stop…', 'Stops', () => { selectStop(i); setTimeout(() => { const f = document.querySelector('#ed .ed-right input[type=color][data-mood]'); if (f) f.click(); }, 300); });
    add(surroundings ? 'Hide surroundings' : 'Show surroundings', 'View', () => { surroundings = !surroundings; api.setSurroundings(surroundings); refreshTools(); });
    add('Look at the floor plan', 'View', () => selectDeck());
    add('Make all previews', 'View', () => makeAllThumbs());
    [['auto', 'Follow the device'], ['light', 'Light'], ['dark', 'Dark']].forEach(([m, l]) => add('Theme: ' + l, 'Theme', () => commit(() => { deck.theme = Object.assign({}, deck.theme, { mode: m }); }, { light: true })));
    api.FONT_PAIRS.forEach((f) => add('Font: ' + FONT_LABEL[f], 'Theme', () => commit(() => { deck.theme = Object.assign({}, deck.theme, { font: f }); }, { light: true })));
    add('Save a copy to this computer', 'File', exportFile); add('Open a saved copy…', 'File', importDeck);
    if (canExport()) add('Export presentation', 'File', exportPresentation);
    hostItems().forEach((g) => g.items.forEach((m) => add(m.label, 'File', m.run)));
    deck.stops.forEach((s2, k) => add('Go to stop ' + (k + 1) + ' · ' + (s2.title || (s2.overview ? 'Overview' : labelOf(s2.scene))), 'Go', () => selectStop(k)));
    deck.scenes.forEach((sc) => add('Open scene ' + labelOf(sc.id), 'Go', () => selectScene(sc.id)));
    deck.scenes.forEach((sc) => (sc.objects || []).forEach((o, k) => add('Select ' + (o.name || o.type) + ' in ' + labelOf(sc.id), 'Go', () => selectObject(sc.id, k))));
    return out;
  }
  const FONT_LABEL = { bricolage: 'Bricolage (default)', inter: 'Inter', grotesk: 'Space Grotesk', serif: 'Fraunces (serif)', playfair: 'Playfair Display (serif)', rounded: 'Nunito (rounded)' };
  // Subsequence match; consecutive and word-start hits score higher.
  function score(q, text) {
    const t = text.toLowerCase(); let qi = 0, sc = 0, run = 0; const hits = [];
    for (let k = 0; k < t.length && qi < q.length; k++) {
      if (t[k] === q[qi]) { hits.push(k); run++; sc += 1 + run * 2 + (k === 0 || t[k - 1] === ' ' ? 6 : 0); qi++; } else run = 0;
    }
    return qi === q.length ? { sc: sc - t.length * 0.02, hits } : null;
  }
  let palette = null;
  function openPalette() {
    if (palette) return;
    const all = commands(), input = h('input', { type: 'text', placeholder: 'Type a command: add molecule, caption right, go to 5, theme dark…', 'aria-label': 'Command' });
    const list = h('ul', { role: 'listbox' });
    const wrap = h('div', { class: 'ed-pal', onclick: (e) => { if (e.target === wrap) closePalette(); } }, h('div', {}, input, list, h('footer', {}, '↑ ↓ to choose · Enter to run · Esc to close')));
    let shown = [], at = 0;
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      shown = (q ? all.map((c) => ({ c, m: score(q, c.label) })).filter((x) => x.m).sort((a, b) => b.m.sc - a.m.sc).slice(0, 60) : all.filter((c) => c.group !== 'Go').slice(0, 60).map((c) => ({ c, m: null })));
      at = Math.min(at, Math.max(0, shown.length - 1));
      list.replaceChildren(...shown.map(({ c, m }, k) => {
        const lab = h('span');
        if (m) { let last = 0; m.hits.forEach((x) => { lab.append(c.label.slice(last, x), h('mark', {}, c.label[x])); last = x + 1; }); lab.append(c.label.slice(last)); } else lab.textContent = c.label;
        const li = h('li', { role: 'option', 'aria-selected': String(k === at), onclick: () => run(k), onmousemove: () => { if (at !== k) { at = k; mark(); } } }, lab, h('small', {}, c.keys ? c.keys + ' · ' + c.group : c.group));
        return li;
      }));
      if (!shown.length) list.append(h('li', { class: 'none' }, 'Nothing matches.'));
    };
    const mark = () => [...list.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === at)));
    const run = (k) => { const x = shown[k]; closePalette(); if (x) { try { x.c.run(); } catch (err) { console.error(err); api.toast('That did not work: ' + err.message); } } };
    input.addEventListener('input', () => { at = 0; draw(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { at = Math.min(shown.length - 1, at + 1); mark(); list.children[at] && list.children[at].scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { at = Math.max(0, at - 1); mark(); list.children[at] && list.children[at].scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
      else if (e.key === 'Enter') { run(at); e.preventDefault(); }
      else if (e.key === 'Escape') { closePalette(); e.preventDefault(); }
      e.stopPropagation();
    });
    root.append(wrap); palette = wrap; draw(); input.focus();
  }
  function closePalette() { if (palette) { palette.remove(); palette = null; } }

  /* ---------- clipboard, nudging, framing, scene copies ---------- */
  let clip = null, viewClip = null;
  function copyObject() {
    if (sel.kind !== 'object') return;
    const o = sceneDef(sel.scene).objects[sel.obj];
    clip = JSON.parse(JSON.stringify(o)); delete clip.id;
    try { navigator.clipboard.writeText(JSON.stringify({ waypointObject: clip })).catch(() => {}); } catch (err) { /* fine */ }
    api.toast('Copied ' + (o.name || o.type) + '. Ctrl+V pastes it into whichever scene you are looking at.', 3000);
  }
  function pasteObject(obj = clip) {
    const here = api.state().scene || sel.scene;
    if (!obj || !here || !sceneDef(here)) { api.toast('Look at a scene first, then paste.'); return; }
    const d = sceneDef(here), copy = JSON.parse(JSON.stringify(obj));
    delete copy.id;
    if (sel.kind === 'object' && sel.scene === here) copy.position = (copy.position || [0, 0, 0]).map((v, k) => (k === 0 ? r3(v + 0.3) : v));
    if (!d.objects) d.objects = [];
    const i = d.objects.length;
    commit(() => d.objects.push(copy), { scenes: [here], render: false });
    selectObject(here, i);
  }
  // Paste from outside: a picture, a structure file's text, or an object copied from another deck.
  window.addEventListener('paste', (e) => {
    if (!api.editing || (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable="true"], [contenteditable="plaintext-only"]'))) return;
    if (sel.kind === 'stop') { els.onPaste(e); return; }
    const dt = e.clipboardData; if (!dt) return;
    const here = api.state().scene || sel.scene;
    const img = [...dt.files].find((f) => /^image\//.test(f.type));
    if (img) { e.preventDefault(); if (here) importImage(img, here); else api.toast('Look at a scene first, then paste the picture.'); return; }
    const text = dt.getData('text/plain') || '';
    try { const j = JSON.parse(text); if (j && j.waypointObject) { e.preventDefault(); pasteObject(j.waypointObject); return; } } catch (err) { /* not ours */ }
    if (here && /V2000|^(ATOM|HETATM)/m.test(text)) { e.preventDefault(); importMolecule(new File([text], 'pasted.sdf'), here); return; }
    if (clip) { e.preventDefault(); pasteObject(); }
  });
  function frameSelected() {
    if (sel.kind !== 'object') { const here = api.state().scene; if (here) api.viewScene(here); return; }
    const node = api.nodeOf(sel.scene, sel.obj); if (!node) return;
    const T3 = api.THREE, box = new T3.Box3().setFromObject(node);
    if (box.isEmpty()) return;
    const m = api.matrixOf(sel.scene), inv = m.matrix.clone().invert();
    const c = box.getCenter(new T3.Vector3()).applyMatrix4(inv), rad = box.getSize(new T3.Vector3()).length() / 2 / m.sigma;
    api.frame(sel.scene, c.toArray(), rad);
  }
  let nudgeTimer = 0;
  function nudge(dx, dy, dz, turn) {
    const atStop = sel.kind === 'stop' && sel.obj != null;
    if (sel.kind !== 'object' && !atStop) return false;
    const od = sceneDef(sel.scene).objects[sel.obj], k = sceneStep(sel.scene), node = api.nodeOf(sel.scene, sel.obj);
    // Move relative to the way the camera faces, so → always goes right on screen.
    const az = (api.cameraSettings().camera.azimuth || 0) * Math.PI / 180, c = Math.cos(az), s2 = Math.sin(az);
    const now = (f) => (node ? (f === 'position' ? node.position.toArray() : [node.rotation.x / DEG, node.rotation.y / DEG, node.rotation.z / DEG]) : lookOf(od, k, f)).map(r3);
    const p = now('position');
    p[0] = r3(p[0] + dx * c + dz * s2); p[2] = r3(p[2] - dx * s2 + dz * c); p[1] = r3(p[1] + dy);
    begin();
    if (atStop) {
      const tw = tweakOf(stopDef(sel.stop), ensureId(od));
      if (!tw.rotation && node) { tw.rotation = now('rotation'); tw.scale = node.scale.toArray().map(r3); }
      tw.position = p;
      if (turn) { const r = (tw.rotation || now('rotation')).slice(); r[1] = r3(((r[1] + turn) % 360 + 360) % 360); tw.rotation = r; }
    } else {
      setLook(od, k, 'position', p);
      if (turn) { const r = lookOf(od, k, 'rotation'); r[1] = r3(((r[1] + turn) % 360 + 360) % 360); setLook(od, k, 'rotation', r); }
    }
    api.update({ scenes: [], floor: false });
    if (node && !od.states && !atStop) Objects.applyTransform(node, od);
    api.render();
    clearTimeout(nudgeTimer); nudgeTimer = setTimeout(() => { end(); renderRight(); drawPath(); }, 500);
    return true;
  }
  function dupScene(id) {
    const src = sceneDef(id), nid = newId(id + '-copy');
    const copy = JSON.parse(JSON.stringify(src)); copy.id = nid; copy.label = labelOf(id) + ' copy';
    if (copy.place && copy.place.position) copy.place.position = copy.place.position.map((v, k) => (k === 0 ? r3(v + 0.5) : v));
    else delete copy.place;
    commit(() => deck.scenes.push(copy), { scenes: [nid], render: false });
    if (!copy.parent) { const at = api.plan(nid); commit(() => { copy.place = { x: r3(at.x), z: r3(at.z) }; }, { render: false }); }
    selectScene(nid);
    api.toast('Copied ' + labelOf(id) + '. Its stops were not copied; add some with “Add a stop for this scene”.', 5000);
  }

  function editorKeys() {
    const rows = [['Ctrl+Shift+← / →', 'Fold the left / right panel'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / redo'], ['Ctrl+S', 'Save now'], ['Ctrl+K', 'Find any command by typing'],
      ['On a stop', ''], ['Click / Shift-click', 'Select words or shapes on the screen'], ['Double-click or just type', 'Change the words'], ['Arrows (Shift = bigger)', 'Nudge what is selected'],
      ['Ctrl+B / I / U', 'Bold, italic, underline'], ['Ctrl+C / V / D', 'Copy, paste (also onto other stops), duplicate'], ['Ctrl+] / Ctrl+[', 'Bring forward / send backward'], ['Ctrl+A', 'Select everything on the screen'], ['Alt while dragging', 'No snapping'], ['Delete', 'Delete what is selected'],
      ['In a scene', ''], ['W / R / S', 'Move / turn / size handles'], ['N', 'Snapping on or off'], ['Arrows, PageUp / PageDown', 'Nudge the object'], ['[ ]', 'Turn the object 15°'], ['F', 'Frame the selected object'], ['Ctrl+C / V / D', 'Copy, paste, duplicate objects'],
      ['?', 'This list']];
    const list = h('div', { class: 'keys' }, ...rows.map(([k, w]) => h('p', { class: 'sub' }, h('b', { text: k + '  ' }), w)));
    modal('Editor shortcuts', 'In the preview: arrows move between stops, G shows all stops, F is full screen, E comes back here.', null, null, list);
  }

  /* ---------- keys ---------- */
  function onKey(e) {
    if (!api.editing) return;
    const typing = e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"], [contenteditable="plaintext-only"]');
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !typing) { e.preventDefault(); fold(e.key === 'ArrowLeft' ? 'left' : 'right'); return; }
    if (mod && (e.key === 'z' || e.key === 'Z')) { if (typing) return; e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
    if (mod && (e.key === 'y' || e.key === 'Y')) { if (typing) return; e.preventDefault(); doRedo(); return; }
    if (mod && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openPalette(); return; }
    if (palette) return;
    if (mod && !typing && (e.key === 's' || e.key === 'S')) { e.preventDefault(); clearTimeout(saveTimer); saveNow(); api.toast('Saved.', 1400); return; }
    // With a stop selected, keys go first to its on-screen elements (delete, nudge, type, copy…).
    if (sel.kind === 'stop' && els.onKey(e)) return;
    if (mod && !typing) {
      const k = e.key.toLowerCase();
      if (k === 'c' && sel.kind === 'object' && !String(window.getSelection() || '')) { copyObject(); e.preventDefault(); return; }
      if (k === 'd') { if (sel.kind === 'object') dupObject(sel.scene, sel.obj); else if (sel.kind === 'stop') dupStop(sel.stop); e.preventDefault(); return; }
      if (k === 's') { e.preventDefault(); clearTimeout(saveTimer); saveNow(); api.toast('Saved.', 1400); return; }
      return;                                                            // Ctrl+V arrives as a paste event
    }
    if (typing || e.altKey) return;
    if (e.key === '/' ) { e.preventDefault(); openPalette(); return; }
    if (e.key === '?') { e.preventDefault(); editorKeys(); return; }
    const big = e.shiftKey ? 5 : 1, step = 0.05 * big;
    const arrows = { ArrowLeft: [-step, 0, 0], ArrowRight: [step, 0, 0], ArrowUp: [0, 0, -step], ArrowDown: [0, 0, step], PageUp: [0, step, 0], PageDown: [0, -step, 0] };
    if (arrows[e.key] && (sel.kind === 'object' || (sel.kind === 'stop' && sel.obj != null))) { if (nudge(...arrows[e.key])) e.preventDefault(); return; }
    if ((e.key === '[' || e.key === ']') && (sel.kind === 'object' || (sel.kind === 'stop' && sel.obj != null))) { nudge(0, 0, 0, (e.key === ']' ? 15 : -15) / (e.shiftKey ? 3 : 1)); e.preventDefault(); return; }
    if ((e.key === 'f' || e.key === 'F')) { frameSelected(); e.preventDefault(); return; }
    if (e.key === 'n' || e.key === 'N') { toggleSnap(); e.preventDefault(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && sel.kind === 'stop' && tab === 'stops') { const n = sel.stop + (e.key === 'ArrowDown' ? 1 : -1); if (n >= 0 && n < deck.stops.length) selectStop(n); e.preventDefault(); return; }
    if (e.key === 'Escape') { if (pick) endPick(); else if (sel.kind === 'stop' && sel.obj != null) { delete sel.obj; delete sel.scene; detachGizmo(); renderAll(); } else if (sel.kind === 'object') { sel = { kind: 'scene', scene: sel.scene }; detachGizmo(); renderAll(); } return; }
    if (e.key === 'w' || e.key === 'W') setGizmo('translate');
    else if (e.key === 'r' || e.key === 'R') setGizmo('rotate');
    else if (e.key === 's' || e.key === 'S') setGizmo('scale');
    else if ((e.key === 'Delete' || e.key === 'Backspace') && sel.kind === 'object') delObject(sel.scene, sel.obj);
    else return;
    e.preventDefault();
  }
  window.addEventListener('keydown', onKey);

  /* ---------- in and out ---------- */
  function present(i) {
    end();
    clearTimeout(saveTimer); saveNow();
    detachGizmo(); endPick();
    markers.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); }); markers = [];
    els.leave();
    $stage.classList.remove('el-edit');
    api.showAllObjects(false);
    root.hidden = true; tc.visible = false;
    unlayout();
    api.setSurroundings(true);
    api.setStats(statsPref());
    api.setEditing(false);
    if (i != null) api.flyTo(i);
    try { if (location.hash === '#edit') history.replaceState(null, '', location.pathname); } catch (err) { /* sandboxed */ }
  }
  function show() {
    root.hidden = false; tc.visible = true;
    deck = api.deck;
    layout();
    api.setSurroundings(surroundings);
    api.setEditing(true, hooks);
    sel = { kind: 'stop', stop: api.current };
    const st = stopDef(sel.stop);
    api.setEditFocus(st && st.scene ? st.scene : null);
    api.setEditPreview(true); api.flyTo(sel.stop, { instant: true, quiet: true });
    renderAll(); refreshUndo(); showSaveState(); drawMarkers(); refreshTools();
    if (window.innerWidth < 900) api.toast('The editor works best on a wider screen.', 6000);
  }
  show();
  if (window.waypointHost && window.waypointHost.attach) { try { window.waypointHost.attach({ modal }); } catch (err) { console.error(err); } }
  return { show, present };
}
