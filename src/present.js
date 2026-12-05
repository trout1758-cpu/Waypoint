/* ============================================================================
   Preview: what the exported presentation will do, layered on the engine.
   The Stops button (and G) opens a grid of every stop; type a number then
   Enter to jump; a stop's narration plays on arrival (M mutes); hotspot notes.
   ========================================================================== */
const Present = (() => {
  const CSS = `
  kbd { display: inline-block; min-width: 20px; padding: 2px 6px; border: 1px solid var(--hair); border-bottom-width: 2px; border-radius: 6px;
    font: 500 11.5px/1.3 var(--font-mono); text-align: center; color: var(--muted); }
  .pt-sheet { position: absolute; inset: 0; z-index: 40; display: flex; flex-direction: column; background: rgb(var(--bg-rgb) / .93);
    -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); padding: calc(20px + env(safe-area-inset-top)) var(--gutter) 24px; overflow: auto; }
  .pt-sheet header { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
  .pt-sheet h2 { margin: 0; font: 700 1.5rem/1.1 var(--font-display); letter-spacing: -.02em; }
  .pt-sheet input { flex: 1; max-width: 22rem; height: 40px; padding: 0 14px; border: 1px solid var(--hair); border-radius: 10px; background: transparent; font: inherit; color: inherit; }
  .pt-close { margin-left: auto; width: 40px; height: 40px; border: 1px solid var(--hair); border-radius: 10px; background: none; font-size: 20px; line-height: 1; }
  .pt-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; }
  .pt-card { position: relative; display: flex; flex-direction: column; gap: 6px; min-height: 108px; padding: 12px 14px 14px; text-align: left;
    border: 1px solid var(--hair); border-left: 4px solid var(--c, var(--hair)); border-radius: 12px; background: rgb(var(--bg-rgb) / .8); }
  .pt-card:hover, .pt-card:focus-visible { border-color: var(--ink); border-left-color: var(--c, var(--ink)); }
  .pt-card.on { background: var(--ink); color: var(--bg); }
  .pt-card.on small { color: inherit; opacity: .75; }
  .pt-card b { font: 600 12px/1 var(--font-mono); letter-spacing: .06em; }
  .pt-card small { font: 500 11px/1.25 var(--font-mono); letter-spacing: .05em; text-transform: uppercase; color: var(--accent-ink); }
  .pt-card span { font: 650 15px/1.25 var(--font-display); }
  .pt-card.skip { opacity: .55; border-style: dashed; }
  .pt-grid h3 { grid-column: 1 / -1; margin: 14px 0 0; font: 600 12px/1 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--accent-ink); }
  .pt-grid h3:first-child { margin-top: 0; }
  .pt-card i { position: absolute; right: 10px; top: 10px; font: 500 10.5px/1 var(--font-mono); font-style: normal; opacity: .6; }
  .pt-badge { position: absolute; left: 50%; top: calc(24px + env(safe-area-inset-top)); z-index: 45; transform: translateX(-50%);
    padding: 8px 14px; border-radius: 999px; background: var(--ink); color: var(--bg); font: 600 13px/1 var(--font-mono); letter-spacing: .06em; }
  .pt-note { position: absolute; left: 50%; top: calc(84px + env(safe-area-inset-top)); z-index: 28; transform: translateX(-50%); width: min(30rem, calc(100% - 2 * var(--gutter)));
    padding: 16px 44px 16px 18px; border: 1px solid var(--hair); border-left: 4px solid var(--accent); border-radius: 14px; background: rgb(var(--bg-rgb) / .97);
    box-shadow: 0 12px 34px rgb(0 0 0 / .16); font-size: 15.5px; line-height: 1.5; white-space: pre-wrap; user-select: text; -webkit-user-select: text; }
  .pt-note b { display: block; margin-bottom: 4px; font: 700 1.15rem/1.2 var(--font-display); }
  .pt-note button { position: absolute; right: 8px; top: 8px; width: 30px; height: 30px; border: 0; border-radius: 8px; background: none; font-size: 18px; }
    #stage.editing .pt-sheet, #stage.editing .pt-note { display: none; }
  `;
  const pad = (n) => String(n).padStart(2, '0');
  const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function attach(api, env = {}) {
    const $ = (id) => document.getElementById(id);
    const stage = $('stage'), st = document.createElement('style');
    st.textContent = CSS; document.head.appendChild(st);
    const S = { grid: null, digits: '' };
    const deck = () => api.deck;
    const stopDef = (i) => (api.stops[i] && api.stops[i].def) || {};
    const titleOf = (i) => { const s = api.stops[i]; if (!s) return ''; const d = s.def, t = (d.overlay || []).find((x) => x.type === 'text' && x.text); return d.name || (t && t.text.split('\n')[0]) || (s.overview ? (deck().title || 'Overview') : s.rec ? api.labelOf(s.rec.id) : 'Stop ' + (i + 1)); };
    const placeOf = (i) => { const s = api.stops[i]; return !s ? '' : s.overview ? 'Overview' : s.rec ? api.chain(s.rec.id).map(api.labelOf).join(' › ') : ''; };
    const editing = () => api.editing;

    /* ---- the Stops button (four squares) opens the grid of all stops ---- */
    const btn = $('btnOverview');
    if (btn) btn.addEventListener('click', (e) => { e.stopImmediatePropagation(); if (S.grid) closeSheets(); else openGrid(); }, true);
    /* ---- sheets: grid and help ---- */
    function sheet(title) {
      const s = el(document, 'div', 'pt-sheet'), h = el(document, 'header'), x = el(document, 'button', 'pt-close', '×');
      s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', title);
      x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', closeSheets);
      h.append(el(document, 'h2', '', title), x); s.appendChild(h);
      stage.appendChild(s);
      return { s, h, x };
    }
    function closeSheets() { if (S.grid) S.grid.remove(); S.grid = null; }
    const PALETTE = ['#EE4E1B', '#2B7BD8', '#1E9E6A', '#9A5BD3', '#D39B12', '#D23F7A', '#0FA3B1', '#6B7A8F'];
    function openGrid() {
      closeSheets();
      const { s, h, x } = sheet('Stops'), q = el(document, 'input'), g = el(document, 'div', 'pt-grid');
      q.type = 'search'; q.placeholder = 'Type to filter, Enter to go'; q.setAttribute('aria-label', 'Filter stops');
      h.insertBefore(q, x);
      const roots = [];
      const cards = api.stops.map((stp, i) => {
        const b = el(document, 'button', 'pt-card' + (i === api.current ? ' on' : '')); b.type = 'button';
        const root = stp.rec ? api.chain(stp.rec.id)[0] : null;
        if (root && !roots.includes(root)) roots.push(root);
        if (root) b.style.setProperty('--c', PALETTE[roots.indexOf(root) % PALETTE.length]);
        const tr = api.transitionFor(i);
        b.append(el(document, 'b', '', pad(i + 1)), el(document, 'small', '', placeOf(i)), el(document, 'span', '', titleOf(i)));
        if (stp.def.skip) { b.classList.add('skip'); b.append(el(document, 'i', '', 'skipped')); }
        else if (tr.type !== 'auto') b.append(el(document, 'i', '', tr.type));
        b.addEventListener('click', () => { closeSheets(); api.flyTo(i); });
        if (stp.def.chapter) g.appendChild(el(document, 'h3', '', stp.def.chapter));
        g.appendChild(b);
        return { b, i, text: (pad(i + 1) + ' ' + placeOf(i) + ' ' + titleOf(i) + ' ' + (stopDef(i).body || '')).toLowerCase() };
      });
      s.appendChild(g); S.grid = s;
      const filter = () => { const t = q.value.trim().toLowerCase(); cards.forEach((c) => { c.b.hidden = !!t && !c.text.includes(t) && String(c.i + 1) !== t; }); g.querySelectorAll('h3').forEach((x) => { x.hidden = !!t; }); };
      q.addEventListener('input', filter);
      q.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { const c = cards.find((c) => !c.b.hidden); if (c) { closeSheets(); api.flyTo(c.i); } e.preventDefault(); }
        if (e.key === 'Escape') { closeSheets(); e.preventDefault(); }
        e.stopPropagation();
      });
      const on = cards[api.current]; if (on) on.b.scrollIntoView({ block: 'center' });
      (matchMedia('(pointer: fine)').matches ? q : (on ? on.b : q)).focus();
    }
    /* ---- narration: a stop can carry an audio file that plays when you arrive ---- */
    const voice = { el: new Audio(), ctx: null, src: null, dest: null, muted: false, playing: -1 };
    voice.el.preload = 'auto'; voice.el.crossOrigin = 'anonymous';
    function route() {
      // Send the narration through an audio graph once, so a video recording can include it.
      if (voice.ctx) return;
      try { const AC = window.AudioContext || window.webkitAudioContext; voice.ctx = new AC(); voice.src = voice.ctx.createMediaElementSource(voice.el); voice.src.connect(voice.ctx.destination); voice.dest = voice.ctx.createMediaStreamDestination(); voice.src.connect(voice.dest); }
      catch (err) { voice.ctx = null; }
    }
    function speak(i) {
      const a = stopDef(i).audio;
      voice.el.pause();
      if (!a || !a.src || voice.muted || editing()) { voice.playing = -1; return; }
      if (voice.el.dataset.src !== a.src) { voice.el.src = a.src; voice.el.dataset.src = a.src; }
      voice.el.currentTime = 0; voice.playing = i;
      route(); if (voice.ctx && voice.ctx.state === 'suspended') voice.ctx.resume().catch(() => {});
      const p = voice.el.play(); if (p && p.catch) p.catch(() => { api.toast('Press any key or click once to let narration play.', 3000); voice.playing = -1; });
    }
    function toggleMute() { voice.muted = !voice.muted; if (voice.muted) voice.el.pause(); else if (stopDef(api.current).audio) speak(api.current); api.toast(voice.muted ? 'Narration muted (M).' : 'Narration on.', 1600); }

    /* ---- engine events ---- */
    api.on('fly', () => {
      if (voice.playing >= 0) { voice.el.pause(); voice.playing = -1; }
      if (S.grid) closeSheets();
    });
    api.on('land', (i) => { if (stopDef(i).audio && voice.playing !== i) speak(i); });
    let note = null;
    const closeNote = () => { if (note) { note.remove(); note = null; } };
    api.on('note', (d) => {
      closeNote();
      note = el(document, 'div', 'pt-note'); note.setAttribute('role', 'dialog');
      const x = el(document, 'button', '', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', closeNote);
      note.append(el(document, 'b', '', d.link.title || d.name || ''), String(d.link.note), x);
      stage.appendChild(note);
    });
    api.on('fly', closeNote);
    api.on('edit', (on) => { if (on) { closeSheets(); closeNote(); voice.el.pause(); } });

    /* ---- keys ---- */
    let badge = null, digitTimer = 0;
    function showDigits() {
      if (!badge) { badge = el(document, 'div', 'pt-badge'); stage.appendChild(badge); }
      badge.textContent = 'Go to ' + S.digits + '_';
      clearTimeout(digitTimer); digitTimer = setTimeout(() => { S.digits = ''; if (badge) { badge.remove(); badge = null; } }, 2200);
    }
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (editing()) return;
      const k = e.key;
      const done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (k === 'Escape') {
        if (note) closeNote(); else if (S.grid) closeSheets(); else if (S.digits) { S.digits = ''; showDigits(); } else return;
        done(); return;
      }
      if (S.grid) return;
      if (/^[0-9]$/.test(k)) { S.digits = (S.digits + k).slice(-3); showDigits(); done(); return; }
      if (k === 'Enter' && S.digits) { const n = +S.digits; S.digits = ''; if (badge) { badge.remove(); badge = null; } if (n >= 1) api.flyTo(Math.min(n, api.stops.length) - 1); done(); return; }
      if (k === 'Backspace' && S.digits) { S.digits = S.digits.slice(0, -1); showDigits(); done(); return; }
      switch (k.length === 1 ? k.toLowerCase() : k) {
        case 'g': openGrid(); break;
        case 'm': toggleMute(); break;
        default: return;
      }
      done();
    }
    window.addEventListener('keydown', (e) => onKey(e), true);


    return { speak, voice: () => ({ playing: voice.playing, muted: voice.muted, src: voice.el.dataset.src || '' }), openGrid, closeGrid: closeSheets };
  }
  return { attach };
})();
