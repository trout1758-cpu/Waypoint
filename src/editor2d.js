/* ==========================================================================
   A stop's on-screen elements: text, shapes, lines and pictures laid over
   the 3D view, edited right where they sit. Appended to editor.js at build
   time; make2D is called from open() with the editor's helpers.

   While a stop is selected its elements can be clicked: drag to move, the
   squares resize, the circle turns, double-click (or just type) to write.
   Empty space still belongs to the camera, so aiming the view and arranging
   the words happen in the same place without switching modes.
   ========================================================================== */
const CSS2D = `
#stage.editing.el-edit #overlay .ov-el:not(.t-line):not(.t-arrow) { pointer-events: auto; cursor: move; }
#stage.editing.el-edit #overlay .ov-el.t-line line.hit, #stage.editing.el-edit #overlay .ov-el.t-arrow line.hit { pointer-events: stroke; cursor: move; }
#stage.editing.el-edit #overlay .ov-el:not(.sel):hover { outline: 1px dashed rgb(43 123 216 / .55); outline-offset: 1px; }
#stage.editing.el-edit #overlay .ov-text[contenteditable] { cursor: text; outline: none; user-select: text; -webkit-user-select: text; }
#stage.editing.el-edit #overlay .ov-text:empty::before { content: "Type here"; opacity: .45; }
.ov-ui { position: absolute; inset: 0; pointer-events: none; }
.ov-ui .box { position: absolute; box-sizing: border-box; border: 1.5px solid #2B7BD8; transform-origin: 50% 50%; }
.ov-ui .box.soft { border-style: dashed; border-color: rgb(43 123 216 / .7); }
.ov-ui [data-h] { position: absolute; width: 11px; height: 11px; margin: -6.5px 0 0 -6.5px; box-sizing: border-box; border: 1.5px solid #2B7BD8; background: #fff; border-radius: 2px; pointer-events: auto; }
.ov-ui [data-h="rot"] { border-radius: 50%; cursor: grab; }
.ov-ui .stem { position: absolute; left: 50%; top: -24px; width: 1px; height: 24px; background: #2B7BD8; }
.ov-ui [data-h="p1"], .ov-ui [data-h="p2"] { border-radius: 50%; width: 13px; height: 13px; margin: -7.5px 0 0 -7.5px; cursor: crosshair; }
/* Touch and pen: drags stay with the editor (no scrolling), and handles are bigger and easier to hit than they look. */
#stage.editing.el-edit #overlay .ov-el, .ov-ui [data-h] { touch-action: none; }
@media (any-pointer: coarse) {
  .ov-ui [data-h] { width: 15px; height: 15px; margin: -8.5px 0 0 -8.5px; }
  .ov-ui [data-h]::before { content: ""; position: absolute; inset: -10px; border-radius: 50%; }
}
.ov-ui .guide { position: absolute; background: #E0368C; }
.ov-ui .guide.v { top: 0; bottom: 0; width: 1px; } .ov-ui .guide.h { left: 0; right: 0; height: 1px; }
.ov-ui .tag { position: absolute; transform: translate(-50%, 8px); padding: 2px 6px; border-radius: 5px; background: #13233A; color: #fff; font: 500 11px/1.3 var(--font-mono); white-space: nowrap; }
#ed .toolrow { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; margin: 6px 0 10px; }
#ed .toolrow .lbl { font-size: 12px; color: var(--muted); margin-right: 4px; }
#ed .tbtn.col { flex-direction: column; gap: 2px; }
#ed .toolrow select, #ed .toolrow input[type=number] { height: 32px; padding: 0 6px; border: 1px solid var(--ed-line); border-radius: 7px; background: var(--bg); color: var(--ink); font: inherit; font-size: 13px; width: auto; }
#ed .toolrow input[type=number] { width: 58px; }
#ed .rib-colors { display: grid; grid-template-columns: repeat(6, 26px); gap: 6px; padding: 8px; }
#ed .rib-colors button { width: 26px; height: 26px; border-radius: 6px; border: 1px solid var(--ed-line); padding: 0; }
#ed .rib-colors button.none { background: linear-gradient(135deg, transparent 45%, #E0368C 45% 55%, transparent 55%), #fff; }
#ed .rib-colors .more { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12.5px; color: var(--muted); }
#ed .swatch { display: inline-block; width: 14px; height: 4px; border-radius: 2px; }
#ed .elist { display: flex; flex-direction: column; gap: 2px; margin: 4px 0 8px; }
#ed .elist button { display: flex; align-items: center; gap: 9px; width: 100%; padding: 7px 8px; border: 1px solid transparent; border-radius: 8px; background: none; text-align: left; font-size: 13px; }
#ed .elist button:hover { background: var(--ed-soft); border-color: var(--ed-line); }
#ed .elist i { width: 20px; text-align: center; font-style: normal; color: var(--muted); }
#ed .elist span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#ed .elist small { color: var(--muted); font-size: 11px; }
#ed .olist { display: flex; flex-direction: column; gap: 2px; margin: 4px 0 8px; }
#ed .olist .row { display: flex; align-items: center; gap: 8px; padding: 4px 4px 4px 6px; border-radius: 8px; }
#ed .olist .row:hover { background: var(--ed-soft); }
#ed .olist .row > input { margin: 0; }
#ed .olist .row a { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; color: var(--ink); text-decoration: none; }
#ed .olist .row a:hover { text-decoration: underline; }
#ed .olist .row.off a { color: var(--muted); }
#ed .olist .row select { width: auto; height: 26px; padding: 0 4px; font-size: 12px; }
#ed .olist .row .star { width: 26px; height: 26px; border: 0; background: none; font-size: 15px; color: var(--muted); border-radius: 6px; }
#ed .olist .row .star.on { color: #D39B12; }
#ed .olist .row .chg { font: 600 10px/1 var(--font-mono); letter-spacing: .06em; color: var(--accent-ink); text-transform: uppercase; }
#ed .stylebox { border: 1px solid var(--ed-line); border-radius: 10px; padding: 8px 10px; margin: 6px 0; }
#ed .stylebox > summary { cursor: pointer; display: flex; align-items: baseline; gap: 8px; list-style: none; }
#ed .stylebox > summary::-webkit-details-marker { display: none; }
#ed .stylebox > summary .pv { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
`;

function make2D(ctx) {
  const { api, h } = ctx;
  const W = ctx.W, Overlay = W.Overlay;
  const layer = api.overlayEl;
  const style = document.createElement('style'); style.textContent = CSS2D; document.head.appendChild(style);
  let on = false, picked = [], drag = null, clip2d = null, editing = null, lastDown = null;
  const ui = h('div', { class: 'ov-ui' });
  const stop = () => ctx.stopDef(ctx.stopIndex());
  const items = () => { const st = stop(); return (st && st.overlay) || []; };
  const byId = (id) => items().find((x) => x.id === id);
  const elOf = (id) => layer.querySelector('.ov-el[data-id="' + window.CSS.escape(id) + '"]');
  const isLine = (it) => it && (it.type === 'line' || it.type === 'arrow');
  const r2 = (v) => Math.round(v * 100) / 100;
  const frame = () => Overlay.frameOf(layer);
  const sel1 = () => (picked.length === 1 ? byId(picked[0]) : null);
  const styles = () => ctx.deck().textStyles || (ctx.deck().textStyles = JSON.parse(JSON.stringify(Overlay.DEFAULT_STYLES)));
  const styleOf = (it) => styles().find((x) => x.id === it.style);
  const NAMES = { text: 'Text', rect: 'Rectangle', ellipse: 'Ellipse', line: 'Line', arrow: 'Arrow', image: 'Picture' };
  const ICONS = { text: 'T', rect: '▭', ellipse: '◯', line: '╱', arrow: '→', image: '🖼' };

  /* ---------- drawing ---------- */
  function draw() {
    const f = Overlay.show(layer, items(), { instant: true });
    f.querySelectorAll(':scope > .ov-el').forEach((e) => e.classList.toggle('sel', picked.includes(e.dataset.id)));
    if (on) { f.appendChild(ui); decorate(); } else ui.remove();
  }
  function boxOf(it) {
    // The item's box in percent of the view; text boxes use their drawn height.
    if (isLine(it)) return { x: Math.min(it.x1, it.x2), y: Math.min(it.y1, it.y2), w: Math.abs(it.x2 - it.x1), h: Math.abs(it.y2 - it.y1) };
    let hgt = it.h;
    const e = elOf(it.id), f = frame();
    if (e && f.clientHeight) hgt = e.offsetHeight / f.clientHeight * 100;
    return { x: it.x, y: it.y, w: it.w, h: hgt };
  }
  function decorate() {
    ui.replaceChildren();
    if (!on) return;
    const one = picked.length === 1;
    picked.forEach((id) => {
      const it = byId(id); if (!it) return;
      if (isLine(it)) {
        [['p1', it.x1, it.y1], ['p2', it.x2, it.y2]].forEach(([k, x, y]) => ui.append(h('div', { 'data-h': k, style: 'left:' + x + '%;top:' + y + '%' })));
        return;
      }
      const b = boxOf(it);
      const box = h('div', { class: 'box' + (one ? '' : ' soft'), style: 'left:' + b.x + '%;top:' + b.y + '%;width:' + b.w + '%;height:' + b.h + '%;' + (it.rot ? 'transform:rotate(' + it.rot + 'deg)' : '') });
      if (one && editing !== id) {
        [['nw', 0, 0], ['n', 50, 0], ['ne', 100, 0], ['e', 100, 50], ['se', 100, 100], ['s', 50, 100], ['sw', 0, 100], ['w', 0, 50]]
          .forEach(([k, x, y]) => box.append(h('div', { 'data-h': k, style: 'left:' + x + '%;top:' + y + '%;cursor:' + cursorFor(k, it.rot || 0) })));
        box.append(h('div', { class: 'stem' }), h('div', { 'data-h': 'rot', style: 'left:50%;top:-24px' }));
      }
      ui.append(box);
    });
    if (drag && drag.guides) drag.guides.forEach((g) => ui.append(h('div', { class: 'guide ' + g[0], style: (g[0] === 'v' ? 'left:' : 'top:') + g[1] + '%' })));
    if (drag && drag.tag) ui.append(h('div', { class: 'tag', style: 'left:' + drag.tag[0] + '%;top:' + drag.tag[1] + '%', text: drag.tag[2] }));
  }
  function cursorFor(k, rot) {
    const dirs = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'], i = dirs.indexOf(k);
    const j = (i + Math.round(((rot % 360) + 360) % 360 / 45)) % 8;
    return ['ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize'][j];
  }

  /* ---------- pointer: elements and handles take the pointer; empty space stays with the camera ---------- */
  const pct = (e) => { const r = frame().getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100, r]; };
  // Square units, so turning and resizing are not stretched by the screen's shape.
  const aspect = () => { const r = frame().getBoundingClientRect(); return r.height ? r.width / r.height : 16 / 9; };
  const U = (x, y) => [x * aspect(), y];
  const P = (X, Y) => [X / aspect(), Y];
  layer.addEventListener('pointerdown', (e) => {
    if (!on || e.button !== 0) return;
    const [x, y] = pct(e);
    if (editing) {
      const host = elOf(editing);
      if (host && host.contains(e.target)) return;           // clicks inside the text being typed
      finishText();
    }
    const hd = e.target.closest('[data-h]');
    const hitEl = e.target.closest('.ov-el');
    if (!hd && !hitEl) return;
    // (On a small item a handle can cover it; a press on a handle counts as a press on the selected item.)
    const id = hitEl ? hitEl.dataset.id : hd && sel1() ? sel1().id : null;
    // A second press on the same text within a moment starts typing.
    const now = performance.now();
    if (id && lastDown && lastDown.id === id && now - lastDown.t < 450 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) < (e.pointerType === 'mouse' ? 6 : 18)) {
      lastDown = null; e.preventDefault(); e.stopPropagation();
      if (Overlay.hasText((byId(id) || {}).type)) startText(id, null, e);
      return;
    }
    lastDown = id ? { id, t: now, x: e.clientX, y: e.clientY } : null;
    if (hd) {
      const it = sel1(); if (!it) return;
      drag = { kind: hd.dataset.h, id: it.id, start: JSON.parse(JSON.stringify(it)), x0: x, y0: y, b0: boxOf(it), moved: false };
    } else {
      if (e.shiftKey) picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id];
      else if (!picked.includes(id)) picked = [id];
      drag = { kind: 'move', x0: x, y0: y, start: picked.map((p) => byId(p)).filter(Boolean).map((it) => JSON.parse(JSON.stringify(it))), moved: false };
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    draw(); ctx.changed();
    e.preventDefault(); e.stopPropagation();
  });
  function move(e) {
    if (!drag) return;
    const [x, y, r] = pct(e);
    const dx = x - drag.x0, dy = y - drag.y0;
    if (!drag.moved && Math.hypot(dx * r.width / 100, dy * r.height / 100) < 3) return;
    if (!drag.moved) { drag.moved = true; ctx.begin(); }
    if (drag.kind === 'move') moveBy(dx, dy, e.altKey, r);
    else if (drag.kind === 'rot') rotateTo(x, y, e.shiftKey);
    else if (drag.kind === 'p1' || drag.kind === 'p2') endpoint(drag.kind, x, y, e.shiftKey, e.altKey, r);
    else resize(drag.kind, x, y, e.shiftKey);
    draw();
  }
  function up(e) {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) ctx.end();
    else if (d.kind === 'move' && !e.shiftKey && picked.length > 1) { const hit = e.target.closest && e.target.closest('.ov-el'); if (hit) picked = [hit.dataset.id]; }
    draw(); ctx.changed();
  }
  // Snap the moving group's edges and centre to the view's and other elements' edges and centres.
  function moveBy(dx, dy, free, r) {
    const st = drag.start, others = items().filter((it) => !picked.includes(it.id));
    const boxes = st.map((s) => (isLine(s) ? { x: Math.min(s.x1, s.x2), y: Math.min(s.y1, s.y2), w: Math.abs(s.x2 - s.x1), h: Math.abs(s.y2 - s.y1) } : { x: s.x, y: s.y, w: s.w, h: boxOf(s).h }));
    const g = { x: Math.min(...boxes.map((b) => b.x)), y: Math.min(...boxes.map((b) => b.y)) };
    g.w = Math.max(...boxes.map((b) => b.x + b.w)) - g.x; g.h = Math.max(...boxes.map((b) => b.y + b.h)) - g.y;
    const guides = [];
    if (!free) {
      const vx = [0, 50, 100], hy = [0, 50, 100];
      others.forEach((o) => { const b = boxOf(o); vx.push(b.x, b.x + b.w / 2, b.x + b.w); hy.push(b.y, b.y + b.h / 2, b.y + b.h); });
      const tx = 6 / r.width * 100, ty = 6 / r.height * 100;
      const best = (cands, edges, th) => { let out = null; edges.forEach((ed) => cands.forEach((c) => { const dd = c - ed; if (Math.abs(dd) < th && (!out || Math.abs(dd) < Math.abs(out.d))) out = { d: dd, at: c }; })); return out; };
      const sx = best(vx, [g.x + dx, g.x + g.w / 2 + dx, g.x + g.w + dx], tx), sy = best(hy, [g.y + dy, g.y + g.h / 2 + dy, g.y + g.h + dy], ty);
      if (sx) { dx += sx.d; guides.push(['v', sx.at]); }
      if (sy) { dy += sy.d; guides.push(['h', sy.at]); }
    }
    drag.guides = guides;
    st.forEach((s) => {
      const it = byId(s.id); if (!it) return;
      if (isLine(it)) { it.x1 = r2(s.x1 + dx); it.x2 = r2(s.x2 + dx); it.y1 = r2(s.y1 + dy); it.y2 = r2(s.y2 + dy); }
      else { it.x = r2(s.x + dx); it.y = r2(s.y + dy); }
    });
  }
  function rotateTo(x, y, fine) {
    const it = byId(drag.id), b = drag.b0, [cx, cy] = U(b.x + b.w / 2, b.y + b.h / 2), [px, py] = U(x, y);
    let a = Math.atan2(py - cy, px - cx) * 180 / Math.PI + 90;
    a = ((a % 360) + 360) % 360;
    if (!fine) { const s = Math.round(a / 15) * 15; if (Math.abs(s - a) < 4) a = s; }
    if (a > 180) a -= 360;
    it.rot = Math.round(a * 10) / 10 || 0;
    if (!it.rot) delete it.rot;
    drag.tag = [b.x + b.w / 2, b.y + b.h, Math.round(a) + '°'];
  }
  function endpoint(k, x, y, straight, free, r) {
    const it = byId(drag.id), o = k === 'p1' ? [it.x2, it.y2] : [it.x1, it.y1];
    if (straight) {
      const [ox, oy] = U(...o), [px, py] = U(x, y), ang = Math.round(Math.atan2(py - oy, px - ox) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(px - ox, py - oy);
      [x, y] = P(ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
    } else if (!free) {
      const tx = 6 / r.width * 100, ty = 6 / r.height * 100;
      [0, 50, 100].forEach((c) => { if (Math.abs(x - c) < tx) x = c; if (Math.abs(y - c) < ty) y = c; });
    }
    if (k === 'p1') { it.x1 = r2(x); it.y1 = r2(y); } else { it.x2 = r2(x); it.y2 = r2(y); }
  }
  function resize(k, x, y, keep) {
    const it = byId(drag.id), s = drag.start, b = drag.b0, ar = aspect();
    const hx = k.includes('e') ? 1 : k.includes('w') ? -1 : 0, hy = k.includes('s') ? 1 : k.includes('n') ? -1 : 0;
    const th = (s.rot || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    const W0 = b.w * ar, H0 = b.h, [cx, cy] = U(b.x + b.w / 2, b.y + b.h / 2);
    const rotv = (vx, vy) => [vx * c - vy * sn, vx * sn + vy * c];
    // The opposite handle stays put.
    const [ax0, ay0] = rotv(-hx * W0 / 2, -hy * H0 / 2), A = [cx + ax0, cy + ay0];
    const [px, py] = U(x, y), dvx = px - A[0], dvy = py - A[1];
    const lx = dvx * c + dvy * sn, ly = -dvx * sn + dvy * c;
    let Wn = hx ? Math.max(1.5, hx * lx) : W0, Hn = hy ? Math.max(1.5, hy * ly) : H0;
    if ((keep || it.type === 'image') && hx && hy) { const k2 = Math.max(Wn / W0, Hn / H0); Wn = W0 * k2; Hn = H0 * k2; }
    const [ox, oy] = rotv(hx * Wn / 2, hy * Hn / 2), C = [A[0] + ox, A[1] + oy];
    const [ncx, ncy] = P(...C), w = Wn / ar, hgt = Hn;
    it.x = r2(ncx - w / 2); it.w = r2(w);
    if (hy || it.type !== 'text') { it.y = r2(ncy - hgt / 2); it.h = r2(hgt); } else it.y = r2(s.y);
    drag.tag = [it.x + it.w / 2, (hy || it.type !== 'text' ? it.y + it.h : b.y + b.h), Math.round(it.w) + ' × ' + Math.round(hy || it.type !== 'text' ? it.h : b.h) + '%'];
  }

  /* ---------- typing ---------- */
  function startText(id, replaceWith, e) {
    const it = byId(id), el = elOf(id);
    if (!it || !el) return;
    const tx = el.querySelector('.ov-text'); if (!tx) return;
    ctx.begin();
    editing = id; picked = [id]; decorate();
    try { tx.contentEditable = 'plaintext-only'; } catch (err) { tx.contentEditable = 'true'; }
    if (tx.contentEditable !== 'plaintext-only') tx.contentEditable = 'true';
    if (replaceWith != null) { tx.textContent = replaceWith; it.text = replaceWith; }
    tx.focus();
    const range = document.createRange(), s = window.getSelection();
    const r = e && document.caretRangeFromPoint && replaceWith == null ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
    if (r && tx.contains(r.startContainer)) { s.removeAllRanges(); s.addRange(r); }
    else if (it.text === 'Click to add text' || (replaceWith == null && !e)) { range.selectNodeContents(tx); s.removeAllRanges(); s.addRange(range); }
    else { range.selectNodeContents(tx); range.collapse(false); s.removeAllRanges(); s.addRange(range); }
    tx.oninput = () => { it.text = tx.innerText.replace(/\n$/, ''); decorate(); };
    ctx.changed();
  }
  function finishText() {
    if (!editing) return;
    const id = editing; editing = null;
    const it = byId(id), el = elOf(id), tx = el && el.querySelector('.ov-text');
    if (tx) { tx.oninput = null; tx.removeAttribute('contenteditable'); }
    if (it && it.type === 'text' && !String(it.text || '').trim()) { const arr = stop().overlay; arr.splice(arr.indexOf(it), 1); picked = []; }
    ctx.end(); draw(); ctx.changed();
  }

  /* ---------- commands ---------- */
  function ensure() { const st = stop(); if (!st.overlay) st.overlay = []; return st.overlay; }
  function insert(type, extra = {}) {
    if (!stop()) return null;
    const it = Overlay.make(type, extra);
    const n = items().length % 6;
    if (!isLine(it)) { it.x += n * 2; it.y += n * 2; } else { it.y1 += n * 2; it.y2 += n * 2; }
    ctx.begin(); ensure().push(it); ctx.end();
    picked = [it.id]; draw(); ctx.changed();
    if (type === 'text') setTimeout(() => startText(it.id), 30);
    return it;
  }
  function insertText(styleId) {
    const s = styles().find((x) => x.id === styleId) || styles()[0];
    const big = s && +s.size > 3;
    insert('text', { style: s ? s.id : undefined, text: s ? s.name : 'Text', w: big ? 50 : 36, h: Math.max(4, (s ? +s.size : 3) * 1.6), x: big ? 25 : 32, y: big ? 20 : 44 });
  }
  function insertPicture() {
    ctx.pickFile('image/*', async (f) => {
      const src = await ctx.storeImage(f);
      if (!src) return;
      const img = new Image(); img.src = src;
      await new Promise((ok) => { img.onload = ok; img.onerror = ok; setTimeout(ok, 4000); });
      const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1.5, ar = aspect();
      const hgt = 40, w = Math.min(60, hgt * ratio / ar);
      insert('image', { src, w: r2(w), h: r2(w * ar / ratio), x: r2(50 - w / 2), y: r2(50 - (w * ar / ratio) / 2), name: f.name });
    });
  }
  function replacePicture() {
    const it = sel1(); if (!it || it.type !== 'image') return;
    ctx.pickFile('image/*', async (f) => { const src = await ctx.storeImage(f); if (src) { ctx.begin(); it.src = src; ctx.end(); draw(); ctx.changed(); } });
  }
  function edit(fn) { const list = picked.map(byId).filter(Boolean); if (!list.length) return; ctx.begin(); list.forEach(fn); ctx.end(); draw(); ctx.changed(); }
  function remove() {
    const arr = ensure(); ctx.begin(); stop().overlay = arr.filter((it) => !picked.includes(it.id)); if (!stop().overlay.length) delete stop().overlay; ctx.end(); picked = []; draw(); ctx.changed();
  }
  const shifted = (c) => { if (isLine(c)) { c.x1 += 2; c.x2 += 2; c.y1 += 2; c.y2 += 2; } else { c.x += 2; c.y += 2; } return c; };
  function duplicate() {
    const arr = ensure(), copies = picked.map(byId).filter(Boolean).map((it) => { const c = JSON.parse(JSON.stringify(it)); c.id = Overlay.newId(); return shifted(c); });
    if (!copies.length) return;
    ctx.begin(); arr.push(...copies); ctx.end(); picked = copies.map((c) => c.id); draw(); ctx.changed();
  }
  function copy() { const list = picked.map(byId).filter(Boolean); if (!list.length) return false; clip2d = JSON.parse(JSON.stringify(list)); api.toast('Copied. Paste on any stop.', 1600); return true; }
  function paste() {
    if (!clip2d || !stop()) return false;
    // On another stop a pasted element keeps its id, so it glides between the two stops; on the same stop it is a new copy.
    const arr = ensure(), here = new Set(arr.map((x) => x.id));
    const add = clip2d.map((it) => { const c = JSON.parse(JSON.stringify(it)); if (here.has(c.id)) { c.id = Overlay.newId(); shifted(c); } return c; });
    ctx.begin(); arr.push(...add); ctx.end(); picked = add.map((c) => c.id); draw(); ctx.changed();
    return true;
  }
  function order(how) {
    const arr = ensure(), sel = arr.filter((it) => picked.includes(it.id)), rest = arr.filter((it) => !picked.includes(it.id));
    if (!sel.length) return;
    let out;
    if (how === 'front') out = [...rest, ...sel];
    else if (how === 'back') out = [...sel, ...rest];
    else {
      out = arr.slice();
      const idx = sel.map((it) => out.indexOf(it)).sort((a, b) => (how === 'forward' ? b - a : a - b));
      idx.forEach((i) => { const j = how === 'forward' ? i + 1 : i - 1; if (j < 0 || j >= out.length || picked.includes(out[j].id)) return; [out[i], out[j]] = [out[j], out[i]]; });
    }
    ctx.begin(); stop().overlay = out; ctx.end(); draw(); ctx.changed();
  }
  function align(how) {
    const list = picked.map(byId).filter(Boolean); if (!list.length) return;
    // One element lines up with the screen; several line up with each other.
    const bs = list.map(boxOf), solo = list.length === 1;
    const L = solo ? 0 : Math.min(...bs.map((b) => b.x)), R = solo ? 100 : Math.max(...bs.map((b) => b.x + b.w));
    const T = solo ? 0 : Math.min(...bs.map((b) => b.y)), B = solo ? 100 : Math.max(...bs.map((b) => b.y + b.h));
    ctx.begin();
    list.forEach((it, k) => {
      const b = bs[k]; let dx = 0, dy = 0;
      if (how === 'left') dx = L - b.x; if (how === 'right') dx = R - (b.x + b.w); if (how === 'center') dx = (L + R) / 2 - (b.x + b.w / 2);
      if (how === 'top') dy = T - b.y; if (how === 'bottom') dy = B - (b.y + b.h); if (how === 'middle') dy = (T + B) / 2 - (b.y + b.h / 2);
      if (isLine(it)) { it.x1 = r2(it.x1 + dx); it.x2 = r2(it.x2 + dx); it.y1 = r2(it.y1 + dy); it.y2 = r2(it.y2 + dy); } else { it.x = r2(it.x + dx); it.y = r2(it.y + dy); }
    });
    ctx.end(); draw(); ctx.changed();
  }
  function nudge(dx, dy) { edit((it) => { if (isLine(it)) { it.x1 = r2(it.x1 + dx); it.x2 = r2(it.x2 + dx); it.y1 = r2(it.y1 + dy); it.y2 = r2(it.y2 + dy); } else { it.x = r2(it.x + dx); it.y = r2(it.y + dy); } }); }
  // Put copies (same ids) on the next stop or every stop: they stay put, or glide if you move them there.
  function carry(where) {
    const list = picked.map(byId).filter(Boolean); if (!list.length) return;
    const i = ctx.stopIndex(), all = ctx.deck().stops, targets = where === 'next' ? [i + 1] : all.map((_, k) => k).filter((k) => k !== i);
    ctx.begin();
    targets.forEach((k) => { const st = all[k]; if (!st) return; st.overlay = (st.overlay || []).filter((x) => !list.some((it) => it.id === x.id)).concat(JSON.parse(JSON.stringify(list))); });
    ctx.end(); ctx.changed();
    api.toast(where === 'next' ? 'Copied to the next stop. Move it there and it will glide between the two.' : 'Copied to every stop.', 3200);
  }

  /* ---------- colour picker ---------- */
  const SWATCHES = ['#13233A', '#4E5F77', '#9AA6B6', '#FFFFFF', '#F2F4F7', '#000000', '#EE4E1B', '#E3342A', '#D39B12', '#1E9E6A', '#2B7BD8', '#9A5BD3'];
  function colorMenu(anchor, current, set, allowNone) {
    const custom = h('input', { type: 'color' }); custom.value = /^#[0-9a-f]{6}$/i.test(current || '') ? current : '#13233A';
    const menu = h('div', { class: 'menu' }, h('div', { class: 'rib-colors' },
      ...SWATCHES.map((c) => h('button', { type: 'button', title: c, style: 'background:' + c, onclick: () => { menu.remove(); set(c); } })),
      allowNone ? h('button', { type: 'button', class: 'none', title: 'None', onclick: () => { menu.remove(); set(''); } }) : null,
      h('label', { class: 'more' }, 'Other colour', custom)));
    custom.addEventListener('input', () => set(custom.value, true));
    custom.addEventListener('change', () => menu.remove());
    ctx.popup(menu, anchor);
  }
  const tb = (label, title, onclick, o = {}) => h('button', { class: 'tbtn' + (o.col ? ' col' : '') + (o.on ? ' on' : ''), type: 'button', title, 'aria-label': title, 'aria-pressed': o.on != null ? String(!!o.on) : null, disabled: o.disabled, onclick }, ...[].concat(label).map((x) => (typeof x === 'string' ? h('span', { text: x }) : x)));
  const swatch = (glyph, title, value, set, allowNone) => tb([h('span', { text: glyph }), h('span', { class: 'swatch', style: 'background:' + (value || 'transparent') + ';' + (value ? '' : 'outline:1px dashed var(--muted)') })], title,
    (e) => colorMenu(e.currentTarget, value, set, allowNone), { col: true });
  const row = (...kids) => h('div', { class: 'toolrow' }, ...kids.filter(Boolean));
  const sep = () => h('span', { class: 'rsep' });

  /* ---------- the stop panel's "On screen" part: add buttons and the list ---------- */
  function insertRow() {
    return row(
      tb(['T', 'Text ▾'], 'Add text in one of your styles', (e) => {
        const m = h('div', { class: 'menu', role: 'menu' }, h('div', { class: 'g' }, 'Add text'),
          ...styles().map((s) => h('button', { type: 'button', onclick: () => { m.remove(); insertText(s.id); } }, s.name || 'Unnamed style')));
        ctx.popup(m, e.currentTarget);
      }),
      tb(['▭', 'Shape ▾'], 'Add a shape', (e) => {
        const m = h('div', { class: 'menu', role: 'menu' },
          h('button', { type: 'button', onclick: () => { m.remove(); insert('rect', { radius: 0 }); } }, 'Rectangle'),
          h('button', { type: 'button', onclick: () => { m.remove(); insert('rect'); } }, 'Rounded rectangle'),
          h('button', { type: 'button', onclick: () => { m.remove(); insert('ellipse'); } }, 'Ellipse'));
        ctx.popup(m, e.currentTarget);
      }),
      tb('╱', 'Add a line', () => insert('line')),
      tb('→', 'Add an arrow', () => insert('arrow')),
      tb(['🖼', 'Picture'], 'Add a picture', insertPicture));
  }
  function listRows() {
    const list = items();
    if (!list.length) return h('p', { class: 'sub', text: 'Nothing on the screen at this stop yet.' });
    // Top of the list is the front-most element.
    return h('div', { class: 'elist' }, ...list.slice().reverse().map((it) => {
      const s = styleOf(it), what = Overlay.hasText(it.type) && it.text ? it.text.split('\n')[0] : NAMES[it.type];
      return h('button', { type: 'button', onclick: () => { picked = [it.id]; draw(); ctx.changed(); } }, h('i', { text: ICONS[it.type] || '•' }), h('span', { text: what }), h('small', { text: s ? s.name : it.type === 'text' ? '' : NAMES[it.type] }));
    }));
  }

  /* ---------- text styles: your own named looks for text ---------- */
  const STYLE_FONTS = [['display', 'Headline font'], ['body', 'Body font'], ['mono', 'Typewriter'], ['serif', 'Serif']];
  function styleFields(s, f, after) {
    const ch = (fn) => (v) => { fn(v); ctx.stylesChanged(); if (after) after(); };
    return [
      f.textInline('Name', () => s.name || '', ch((v) => { s.name = v; })),
      h('div', { class: 'two' }, f.select('Font', STYLE_FONTS, () => s.font || 'display', ch((v) => { s.font = v; })), f.num('Size', () => s.size ?? 3, ch((v) => { s.size = Math.max(0.3, v); }), 0.1)),
      row(
        tb(h('b', { text: 'B' }), 'Bold', () => { ctx.begin(); s.bold = !s.bold; ctx.end(); ctx.stylesChanged(); ctx.changed(); }, { on: !!s.bold }),
        tb(h('i', { text: 'I' }), 'Italic', () => { ctx.begin(); s.italic = !s.italic; ctx.end(); ctx.stylesChanged(); ctx.changed(); }, { on: !!s.italic }),
        tb('Aa', 'Capitals', () => { ctx.begin(); s.upper = !s.upper; ctx.end(); ctx.stylesChanged(); ctx.changed(); }, { on: !!s.upper }),
        tb('⇤', 'Left', () => { ctx.begin(); delete s.align; ctx.end(); ctx.stylesChanged(); ctx.changed(); }, { on: !s.align || s.align === 'left' }),
        tb('↔', 'Centre', () => { ctx.begin(); s.align = 'center'; ctx.end(); ctx.stylesChanged(); ctx.changed(); }, { on: s.align === 'center' }),
        tb('⇥', 'Right', () => { ctx.begin(); s.align = 'right'; ctx.end(); ctx.stylesChanged(); ctx.changed(); }, { on: s.align === 'right' }),
        swatch('A', 'Colour', s.color, (c, live) => { if (!live) ctx.begin(); s.color = c || undefined; if (!live) ctx.end(); ctx.stylesChanged(); if (!live) ctx.changed(); }, true),
        tb('Glow', 'Soft glow behind the letters, easier to read over the 3D', () => { ctx.begin(); s.glow = !s.glow; ctx.end(); ctx.stylesChanged(); ctx.changed(); }, { on: !!s.glow })),
      h('div', { class: 'two' }, f.num('Letter spacing', () => s.spacing ?? 0, ch((v) => { s.spacing = v || undefined; }), 0.01), f.num('Line height', () => s.line ?? 1.2, ch((v) => { s.line = Math.max(0.6, v); }), 0.05)),
    ];
  }
  function stylesSection(f) {
    const list = styles();
    const out = [h('p', { class: 'sub', text: 'Your text styles. Change one and every text using it changes. Text can still be changed on its own.' })];
    list.forEach((s, k) => {
      const used = ctx.deck().stops.reduce((n, st) => n + (st.overlay || []).filter((x) => x.style === s.id).length, 0);
      const box = h('details', { class: 'stylebox' }, h('summary', {}, h('span', { class: 'pv', text: s.name || 'Unnamed', style: 'font-family:' + ({ display: 'var(--font-display)', body: 'var(--font-body)', mono: 'var(--font-mono)', serif: 'Georgia, serif' }[s.font || 'display']) + ';font-weight:' + (s.bold ? 700 : 500) + ';' + (s.italic ? 'font-style:italic;' : '') + (s.upper ? 'text-transform:uppercase;letter-spacing:.08em;font-size:12px;' : 'font-size:15px;') + (s.color ? 'color:' + s.color : '') }), h('small', { class: 'sub', style: 'margin:0', text: used ? used + ' used' : 'not used' })),
        ...styleFields(s, f),
        h('div', { class: 'acts' },
          k > 0 ? f.btn('↑', () => { ctx.begin(); list.splice(k, 1); list.splice(k - 1, 0, s); ctx.end(); ctx.changed(); }) : null,
          f.btn('Duplicate', () => { ctx.begin(); const c = JSON.parse(JSON.stringify(s)); c.id = 's' + Math.random().toString(36).slice(2, 7); c.name = (s.name || 'Style') + ' copy'; list.splice(k + 1, 0, c); ctx.end(); ctx.changed(); }),
          f.btn('Delete', () => {
            if (used && !confirm('“' + (s.name || 'This style') + '” is used ' + used + (used === 1 ? ' time' : ' times') + '. That text keeps its words but loses the style. Delete it?')) return;
            ctx.begin(); list.splice(k, 1); ctx.end(); ctx.stylesChanged(); ctx.changed();
          }, { danger: true })));
      out.push(box);
    });
    out.push(h('div', { class: 'acts' }, f.btn('+ New style', () => { ctx.begin(); list.push({ id: 's' + Math.random().toString(36).slice(2, 7), name: 'New style', font: 'body', size: 2.4 }); ctx.end(); ctx.changed(); }),
      f.btn('Reset to the starting styles', () => { if (!confirm('Replace your text styles with Title, Heading, Body and Label?')) return; ctx.begin(); ctx.deck().textStyles = JSON.parse(JSON.stringify(Overlay.DEFAULT_STYLES)); ctx.end(); ctx.stylesChanged(); ctx.changed(); })));
    return out;
  }

  /* ---------- the panel for selected elements: their own tools ---------- */
  function panel(put, f) {
    const list = picked.map(byId).filter(Boolean);
    if (!list.length) return false;
    const it = list[0], one = list.length === 1, texty = list.some((x) => Overlay.hasText(x.type));
    const allOn = (k) => list.every((x) => !!Overlay.resolve(x)[k]);
    put(h('p', { class: 'sub' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); ctx.backToStop(); } }, '← Stop ' + (ctx.stopIndex() + 1))),
      h('h2', { text: one ? NAMES[it.type] : list.length + ' elements' }),
      h('p', { class: 'sub', text: one && Overlay.hasText(it.type) ? 'Double-click it on the screen (or just start typing) to change the words.' : one && isLine(it) ? 'Drag its ends on the screen. Shift keeps it straight.' : 'Drag it on the screen; the squares resize it and the circle turns it.' }));

    if (texty) {
      const s = one ? styleOf(it) : null;
      const styleSel = h('select', { 'aria-label': 'Text style' }, h('option', { value: '' }, 'No style'), ...styles().map((x) => h('option', { value: x.id }, x.name || 'Unnamed')));
      styleSel.value = one ? it.style || '' : '';
      styleSel.addEventListener('change', () => edit((x) => { if (Overlay.hasText(x.type)) { if (styleSel.value) x.style = styleSel.value; else delete x.style; } }));
      const R = Overlay.resolve(it), size = h('input', { type: 'number', min: 0.3, max: 40, step: 0.1, 'aria-label': 'Text size', title: 'Text size (percent of the screen height)' });
      size.value = R.size ?? (it.type === 'text' ? 4.5 : 3.6);
      size.addEventListener('change', () => edit((x) => { x.size = Math.max(0.3, +size.value || 3); }));
      const font = h('select', { 'aria-label': 'Font' }, ...STYLE_FONTS.map(([v, l]) => h('option', { value: v }, l)));
      font.value = R.font || 'display';
      font.addEventListener('change', () => edit((x) => { x.font = font.value; }));
      const own = one && Overlay.TEXT_KEYS.some((k) => it[k] !== undefined && it[k] !== null && it[k] !== '');
      put(h('h3', { text: 'Text' }),
        row(h('span', { class: 'lbl', text: 'Style' }), styleSel),
        row(font, tb('A−', 'Smaller', () => edit((x) => { x.size = r2(Math.max(0.3, (Overlay.resolve(x).size ?? 3) / 1.12)); })), size, tb('A+', 'Bigger', () => edit((x) => { x.size = r2(Math.min(40, (Overlay.resolve(x).size ?? 3) * 1.12)); }))),
        row(
          tb(h('b', { text: 'B' }), 'Bold (Ctrl+B)', () => { const v = !allOn('bold'); edit((x) => { x.bold = v; }); }, { on: allOn('bold') }),
          tb(h('i', { text: 'I' }), 'Italic (Ctrl+I)', () => { const v = !allOn('italic'); edit((x) => { x.italic = v; }); }, { on: allOn('italic') }),
          tb(h('u', { text: 'U' }), 'Underline (Ctrl+U)', () => { const v = !allOn('underline'); edit((x) => { x.underline = v; }); }, { on: allOn('underline') }),
          tb('Aa', 'Capitals', () => { const v = !allOn('upper'); edit((x) => { x.upper = v; }); }, { on: allOn('upper') }),
          sep(),
          tb('⇤', 'Align left', () => edit((x) => { x.align = 'left'; }), { on: (R.align || (it.type === 'text' ? 'left' : 'center')) === 'left' }),
          tb('↔', 'Centre', () => edit((x) => { x.align = 'center'; }), { on: (R.align || (it.type === 'text' ? 'left' : 'center')) === 'center' }),
          tb('⇥', 'Align right', () => edit((x) => { x.align = 'right'; }), { on: R.align === 'right' }),
          sep(),
          swatch('A', 'Text colour', R.color, (c, live) => { if (live) { list.forEach((x) => { x.color = c; }); draw(); } else edit((x) => { x.color = c || undefined; }); }, true),
          tb('Glow', 'Soft glow behind the letters, easier to read over the 3D', () => { const v = !allOn('glow'); edit((x) => { x.glow = v; }); }, { on: allOn('glow') })));
      if (one && it.type !== 'text') put(f.select('Up and down', [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']], () => it.valign || 'middle', (v) => { it.valign = v; }));
      if (one && own && s) put(h('div', { class: 'acts' },
        f.btn('Back to plain ' + (s.name || 'style'), () => edit((x) => { Overlay.TEXT_KEYS.forEach((k) => { delete x[k]; }); })),
        f.btn('Make “' + (s.name || 'style') + '” look like this', () => { ctx.begin(); Overlay.TEXT_KEYS.forEach((k) => { if (it[k] !== undefined && it[k] !== '') { s[k] = it[k]; delete it[k]; } }); ctx.end(); ctx.stylesChanged(); ctx.changed(); })));
      if (one && !s) put(h('div', { class: 'acts' }, f.btn('Save this look as a new style', () => {
        const name = prompt('Name for the new style', 'My style'); if (!name) return;
        ctx.begin(); const R2 = Overlay.resolve(it), ns = Object.assign({ id: 's' + Math.random().toString(36).slice(2, 7), name }, R2); styles().push(ns);
        Overlay.TEXT_KEYS.forEach((k) => { delete it[k]; }); it.style = ns.id; ctx.end(); ctx.stylesChanged(); ctx.changed();
      })));
      if (one && s) {
        const d = h('details', { class: 'stylebox' }, h('summary', {}, h('span', { class: 'pv', text: 'Edit the “' + (s.name || 'style') + '” style' }), h('small', { class: 'sub', style: 'margin:0', text: 'changes all of them' })), ...styleFields(s, f));
        put(d);
      }
    }

    if (list.some((x) => !isLine(x))) {
      put(h('h3', { text: isLine(it) ? 'Look' : 'Box' }));
      const boxy = list.filter((x) => !isLine(x));
      put(row(
        boxy.some((x) => x.type !== 'image') ? swatch('◼', 'Fill', it.fill, (c, live) => { if (live) { boxy.forEach((x) => { if (x.type !== 'image') x.fill = c; }); draw(); } else edit((x) => { if (!isLine(x) && x.type !== 'image') x.fill = c; }); }, true) : null,
        swatch('▢', 'Outline', it.stroke, (c, live) => { if (live) { boxy.forEach((x) => { x.stroke = c; }); draw(); } else edit((x) => { if (!isLine(x)) x.stroke = c; }); }, true),
        tb('▒', 'Shadow', () => { const v = !boxy.every((x) => x.shadow); edit((x) => { if (!isLine(x)) x.shadow = v; }); }, { on: boxy.every((x) => x.shadow) })));
      if (one) {
        if (it.stroke) put(f.num('Outline thickness', () => it.sw ?? 0.3, (v) => { it.sw = Math.max(0.05, v); }, 0.05));
        if (it.type !== 'ellipse') put(f.num('Rounded corners', () => it.radius ?? (it.type === 'rect' ? 1.2 : 0), (v) => { it.radius = Math.max(0, v); }, 0.2));
        if (it.type === 'image') put(h('div', { class: 'acts' }, f.btn('Replace picture…', replacePicture)), f.select('Fit', [['cover', 'Fill the box (crop)'], ['contain', 'Show all of it']], () => it.fit || 'cover', (v) => { it.fit = v; }));
      }
    }
    if (one && isLine(it)) {
      put(h('h3', { text: 'Line' }),
        row(swatch('━', 'Colour', it.stroke, (c, live) => { if (live) { it.stroke = c; draw(); } else edit((x) => { x.stroke = c || '#13233A'; }); }, false),
          tb('┄', 'Dashed', () => edit((x) => { x.dash = !x.dash; }), { on: !!it.dash }),
          it.type === 'arrow' ? tb('↔', 'Heads at both ends', () => edit((x) => { x.both = !x.both; }), { on: !!it.both }) : null),
        f.num('Thickness', () => it.sw ?? 0.45, (v) => { it.sw = Math.max(0.05, v); }, 0.05));
    }
    put(f.num('See-through (0 to 1)', () => it.opacity ?? 1, (v) => { list.forEach((x) => { x.opacity = Math.max(0, Math.min(1, v)); }); }, 0.05));

    put(h('h3', { text: 'Position' }));
    if (one && !isLine(it)) put(h('div', { class: 'two' }, f.num('Left %', () => it.x, (v) => { it.x = v; }), f.num('Top %', () => it.y, (v) => { it.y = v; })),
      h('div', { class: 'two' }, f.num('Width %', () => it.w, (v) => { it.w = Math.max(1, v); }), f.num(it.type === 'text' ? 'Min height %' : 'Height %', () => it.h, (v) => { it.h = Math.max(1, v); })),
      f.num('Turn (degrees)', () => it.rot || 0, (v) => { it.rot = v; }, 1));
    if (one && isLine(it)) put(h('div', { class: 'two' }, f.num('Start x %', () => it.x1, (v) => { it.x1 = v; }), f.num('Start y %', () => it.y1, (v) => { it.y1 = v; })),
      h('div', { class: 'two' }, f.num('End x %', () => it.x2, (v) => { it.x2 = v; }), f.num('End y %', () => it.y2, (v) => { it.y2 = v; })));
    put(row(h('span', { class: 'lbl', text: 'Order' }),
        tb('⤒', 'Bring to front (Ctrl+Shift+])', () => order('front')), tb('↑', 'Bring forward (Ctrl+])', () => order('forward')),
        tb('↓', 'Send backward (Ctrl+[)', () => order('backward')), tb('⤓', 'Send to back (Ctrl+Shift+[)', () => order('back'))),
      row(h('span', { class: 'lbl', text: one ? 'Line up with the screen' : 'Line up' }),
        tb('⇤', 'Left edges', () => align('left')), tb('↔', 'Centres', () => align('center')), tb('⇥', 'Right edges', () => align('right')),
        tb('⤒', 'Tops', () => align('top')), tb('↕', 'Middles', () => align('middle')), tb('⤓', 'Bottoms', () => align('bottom'))));

    put(h('h3', { text: 'Coming in' }),
      f.select('Entrance', [['fade', 'Fade in'], ['rise', 'Rise up'], ['pop', 'Pop'], ['wipe', 'Wipe in'], ['none', 'Just appear']], () => (it.anim && it.anim.type) || 'fade', (v) => { list.forEach((x) => { x.anim = Object.assign({}, x.anim, { type: v }); }); }),
      f.num('Wait before coming in (seconds)', () => (it.anim && it.anim.delay) || 0, (v) => { list.forEach((x) => { x.anim = Object.assign({}, x.anim, { delay: Math.max(0, v) }); }); }, 0.1),
      h('p', { class: 'sub', text: 'Something that is also on the next stop does not come in again: it glides to its new place, size and colour.' }),
      h('div', { class: 'acts' }, f.btn('Copy to the next stop', () => carry('next')), f.btn('Copy to every stop', () => carry('all'))),
      h('div', { class: 'acts' }, f.btn('Duplicate', duplicate), f.btn('Delete', remove, { danger: true })));
    return true;
  }

  /* ---------- keys; true when handled ---------- */
  function onKey(e) {
    if (!on) return false;
    const mod = e.metaKey || e.ctrlKey, k = e.key;
    if (editing) {
      if (k === 'Escape') { finishText(); e.preventDefault(); return true; }
      return true;                                                      // typing goes to the text
    }
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return false;
    const list = picked.map(byId).filter(Boolean);
    if (mod) {
      const kl = k.toLowerCase();
      if (kl === 'a' && items().length) { picked = items().map((x) => x.id); draw(); ctx.changed(); e.preventDefault(); return true; }
      if (kl === 'v' && clip2d && !list.length) { paste(); e.preventDefault(); return true; }
      if (!list.length) return false;
      if (kl === 'c') { copy(); e.preventDefault(); return true; }
      if (kl === 'x') { copy(); remove(); e.preventDefault(); return true; }
      if (kl === 'v' && clip2d) { paste(); e.preventDefault(); return true; }
      if (kl === 'd') { duplicate(); e.preventDefault(); return true; }
      if (kl === 'b') { const v = !list.every((x) => Overlay.resolve(x).bold); edit((x) => { x.bold = v; }); e.preventDefault(); return true; }
      if (kl === 'i') { const v = !list.every((x) => Overlay.resolve(x).italic); edit((x) => { x.italic = v; }); e.preventDefault(); return true; }
      if (kl === 'u') { const v = !list.every((x) => Overlay.resolve(x).underline); edit((x) => { x.underline = v; }); e.preventDefault(); return true; }
      if (k === ']' || k === '}') { order(e.shiftKey ? 'front' : 'forward'); e.preventDefault(); return true; }
      if (k === '[' || k === '{') { order(e.shiftKey ? 'back' : 'backward'); e.preventDefault(); return true; }
      return false;
    }
    if (!list.length || e.altKey) return false;
    if (k === 'Delete' || k === 'Backspace') { remove(); e.preventDefault(); return true; }
    if (k === 'Escape') { picked = []; draw(); ctx.changed(); e.preventDefault(); return true; }
    const step = e.shiftKey ? 2.5 : 0.5, arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (arrows[k]) { nudge(...arrows[k]); e.preventDefault(); return true; }
    if (k === 'Enter' && list.length === 1 && Overlay.hasText(list[0].type)) { startText(list[0].id); e.preventDefault(); return true; }
    // Typing over a selected text or shape replaces its words, as in PowerPoint.
    if (k.length === 1 && list.length === 1 && Overlay.hasText(list[0].type)) { startText(list[0].id, k); e.preventDefault(); return true; }
    return false;
  }
  function onPaste(e) {
    if (!on || editing) return false;
    const img = [...((e.clipboardData && e.clipboardData.files) || [])].find((f) => /^image\//.test(f.type));
    if (!img) { if (clip2d) { e.preventDefault(); paste(); return true; } return false; }
    e.preventDefault();
    ctx.storeImage(img).then((src) => { if (src) insert('image', { src }); });
    return true;
  }

  return {
    get on() { return on; },
    enter() { on = true; picked = []; editing = null; draw(); },
    leave() { if (editing) finishText(); on = false; picked = []; drag = null; draw(); },
    refresh() { if (editing && !byId(editing)) editing = null; picked = picked.filter((id) => byId(id)); draw(); },
    clearSelection() { if (editing) finishText(); picked = []; draw(); },
    hasSelection: () => picked.length > 0 || !!editing,
    panel, onKey, onPaste, insert, insertText, insertPicture, insertRow, listRows, stylesSection,
  };
}
