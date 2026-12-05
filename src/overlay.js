/* ============================================================================
   Overlay: flat 2D elements (text boxes, shapes, lines, pictures) drawn over
   the 3D view, one set per stop, laid out like a slide.

   x, y, w, h are percentages of the view (x, y = top-left); text size and line
   widths are percentages of its height. Text can follow a named text style
   (deck.textStyles); anything set on the item itself wins over its style.
   Items that share an id on consecutive stops glide from one place to the
   other ("morph"); the rest fade out and the new ones come in with their own
   entrance.

   item = { id, type: 'text'|'rect'|'ellipse'|'line'|'arrow'|'image',
            x, y, w, h, rot,                     // boxes
            x1, y1, x2, y2,                      // lines and arrows
            text, size, font, bold, italic, underline, align, valign, color,
            fill, stroke, sw, radius, opacity, shadow, src,
            anim: { type: 'fade'|'rise'|'pop'|'wipe'|'none', delay } }
   ========================================================================== */
const Overlay = (() => {
  const FONTS = { display: 'var(--font-display)', body: 'var(--font-body)', mono: 'var(--font-mono)', serif: 'Georgia, "Times New Roman", serif' };
  const CSS = `
  .ov-layer { position: absolute; inset: 0; pointer-events: none; container-type: size; overflow: hidden; }
  .ov-frame { position: absolute; inset: 0; container-type: size; }
  .ov-el { position: absolute; box-sizing: border-box; transform-origin: 50% 50%; }
  .ov-in { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .ov-el.t-text .ov-in { position: relative; inset: auto; min-height: 100%; }
  .ov-shape { position: absolute; inset: 0; box-sizing: border-box; }
  .ov-el.t-ellipse .ov-shape { border-radius: 50%; }
  .ov-text { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: flex-start; padding: .35em .5em; box-sizing: border-box;
    white-space: pre-wrap; overflow-wrap: break-word; line-height: 1.18; outline: none; min-height: 1.2em; }
  .ov-text[data-v="middle"] { justify-content: center; } .ov-text[data-v="bottom"] { justify-content: flex-end; }
  .ov-el img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
  .ov-line { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .ov-morph .ov-el { transition: left var(--mt, .9s) ease, top var(--mt, .9s) ease, width var(--mt, .9s) ease, height var(--mt, .9s) ease, transform var(--mt, .9s) ease, opacity .5s ease, color .5s ease; }
  .ov-morph .ov-line line { transition: x1 var(--mt, .9s) ease, y1 var(--mt, .9s) ease, x2 var(--mt, .9s) ease, y2 var(--mt, .9s) ease; }
  .ov-el.enter .ov-in { animation: var(--anim, ov-fade) .6s cubic-bezier(.2, .7, .2, 1) both; animation-delay: var(--delay, 0s); }
  .ov-el.leaving .ov-in { animation: ov-out .3s ease forwards; }
  @keyframes ov-fade { from { opacity: 0; } }
  @keyframes ov-rise { from { opacity: 0; transform: translateY(4cqh); } }
  @keyframes ov-pop { from { opacity: 0; transform: scale(.82); } 70% { transform: scale(1.03); } }
  @keyframes ov-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
  @keyframes ov-none { from { opacity: 1; } }
  @keyframes ov-out { to { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .ov-el.enter .ov-in { animation-name: ov-fade; } .ov-morph .ov-el { transition-duration: .01s; } }
  `;
  let styled = false;
  function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  const isLine = (t) => t === 'line' || t === 'arrow';
  // Text styles: starting templates; the deck keeps its own editable list.
  const DEFAULT_STYLES = [
    { id: 'title', name: 'Title', font: 'display', size: 5.6, bold: true, spacing: -0.03, line: 1.04 },
    { id: 'heading', name: 'Heading', font: 'display', size: 3.4, bold: true, spacing: -0.02, line: 1.1 },
    { id: 'body', name: 'Body', font: 'body', size: 2.1, color: '#4E5F77', line: 1.5 },
    { id: 'label', name: 'Label', font: 'mono', size: 1.45, upper: true, spacing: 0.14, color: '#B4390C' },
  ];
  const TEXT_KEYS = ['font', 'size', 'bold', 'italic', 'underline', 'align', 'color', 'upper', 'spacing', 'line', 'glow'];
  let styles = new Map(DEFAULT_STYLES.map((x) => [x.id, x]));
  function setStyles(list) { styles = new Map((Array.isArray(list) ? list : DEFAULT_STYLES).filter((x) => x && x.id).map((x) => [x.id, x])); }
  // The look a text item ends up with: its style, then whatever it sets itself.
  function resolve(it) {
    const st = (it.style && styles.get(it.style)) || {}, out = {};
    TEXT_KEYS.forEach((k) => { if (it[k] !== undefined && it[k] !== null && it[k] !== '') out[k] = it[k]; else if (st[k] !== undefined && st[k] !== '') out[k] = st[k]; });
    return out;
  }
  const hasText = (t) => t === 'text' || t === 'rect' || t === 'ellipse';
  const num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const SVGNS = 'http://www.w3.org/2000/svg';

  function frameOf(layer) {
    style();
    layer.classList.add('ov-layer');
    let f = layer.querySelector(':scope > .ov-frame');
    if (!f) { f = document.createElement('div'); f.className = 'ov-frame'; layer.appendChild(f); }
    return f;
  }
  const newId = () => 'e' + Math.random().toString(36).slice(2, 8);

  function build(item) {
    const el = document.createElement('div'), inner = document.createElement('div');
    el.className = 'ov-el'; inner.className = 'ov-in'; el.appendChild(inner);
    el.dataset.id = item.id; el.dataset.type = item.type;
    return el;
  }
  // Fill an element's content to match the item (rebuilt each time: items are small).
  function paint(el, it) {
    const inner = el.firstChild, t = it.type;
    el.className = 'ov-el t-' + t + (el.classList.contains('enter') ? ' enter' : '') + (el.classList.contains('leaving') ? ' leaving' : '') + (el.classList.contains('sel') ? ' sel' : '');
    el.dataset.type = t;
    el.style.opacity = it.opacity != null && it.opacity < 1 ? String(Math.max(0, it.opacity)) : '';
    if (isLine(t)) {
      Object.assign(el.style, { left: '0', top: '0', width: '100%', height: '100%', transform: '' });
      let svg = inner.querySelector('svg');
      if (!svg) {
        inner.replaceChildren();
        svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('class', 'ov-line'); svg.setAttribute('viewBox', '0 0 160 90'); svg.setAttribute('preserveAspectRatio', 'none');
        const defs = document.createElementNS(SVGNS, 'defs'), mk = document.createElementNS(SVGNS, 'marker'), path = document.createElementNS(SVGNS, 'path');
        const mid = 'ovh-' + Math.random().toString(36).slice(2, 8);
        mk.setAttribute('id', mid); mk.setAttribute('viewBox', '0 0 10 10'); mk.setAttribute('refX', '7'); mk.setAttribute('refY', '5');
        mk.setAttribute('markerWidth', '4'); mk.setAttribute('markerHeight', '4'); mk.setAttribute('orient', 'auto-start-reverse');
        path.setAttribute('d', 'M0,0 L10,5 L0,10 z'); mk.appendChild(path); defs.appendChild(mk); svg.appendChild(defs);
        const hit = document.createElementNS(SVGNS, 'line'); hit.setAttribute('class', 'hit'); hit.setAttribute('stroke', 'transparent'); hit.setAttribute('stroke-width', '3'); svg.appendChild(hit);
        const ln = document.createElementNS(SVGNS, 'line'); ln.setAttribute('class', 'main'); ln.dataset.marker = mid; svg.appendChild(ln);
        inner.appendChild(svg);
      }
      const ln = svg.querySelector('line.main'), hit = svg.querySelector('line.hit'), path = svg.querySelector('marker path');
      const col = it.stroke || it.color || '#13233A', w = num(it.sw, 0.45) * 0.9;
      ln.setAttribute('x1', num(it.x1, 20) * 1.6); ln.setAttribute('y1', num(it.y1, 50) * 0.9);
      ln.setAttribute('x2', num(it.x2, 80) * 1.6); ln.setAttribute('y2', num(it.y2, 50) * 0.9);
      ['x1', 'y1', 'x2', 'y2'].forEach((k) => hit.setAttribute(k, ln.getAttribute(k)));
      ln.setAttribute('stroke', col); ln.setAttribute('stroke-width', String(w)); ln.setAttribute('stroke-linecap', 'round');
      ln.setAttribute('stroke-dasharray', it.dash ? (w * 3) + ' ' + (w * 2.2) : '');
      if (t === 'arrow') ln.setAttribute('marker-end', 'url(#' + ln.dataset.marker + ')'); else ln.removeAttribute('marker-end');
      if (t === 'arrow' && it.both) ln.setAttribute('marker-start', 'url(#' + ln.dataset.marker + ')'); else ln.removeAttribute('marker-start');
      path.setAttribute('fill', col);
      return;
    }
    if (inner.querySelector('svg')) inner.replaceChildren();
    Object.assign(el.style, {
      left: num(it.x, 10) + '%', top: num(it.y, 10) + '%', width: num(it.w, 30) + '%',
      height: t === 'text' ? 'auto' : num(it.h, 10) + '%', minHeight: t === 'text' ? num(it.h, 8) + '%' : '',
      transform: it.rot ? 'rotate(' + it.rot + 'deg)' : '',
    });
    // Shape (fill and outline), picture, then text on top.
    let shape = inner.querySelector(':scope > .ov-shape');
    const wantShape = t === 'rect' || t === 'ellipse' || (t === 'text' && (it.fill || it.stroke)) || (t === 'image' && it.stroke);
    if (wantShape && !shape) { shape = document.createElement('div'); shape.className = 'ov-shape'; inner.prepend(shape); }
    if (!wantShape && shape) { shape.remove(); shape = null; }
    if (shape) {
      shape.style.background = it.fill || 'transparent';
      shape.style.border = it.stroke ? 'calc(' + num(it.sw, 0.3) + ' * 1cqh) solid ' + it.stroke : '0';
      shape.style.borderRadius = t === 'ellipse' ? '50%' : 'calc(' + num(it.radius, t === 'rect' ? 1.2 : 0.8) + ' * 1cqh)';
      shape.style.boxShadow = it.shadow ? '0 1cqh 3cqh rgb(0 0 0 / .22)' : '';
    }
    let img = inner.querySelector(':scope > img');
    if (t === 'image') {
      if (!img) { img = document.createElement('img'); img.alt = ''; img.draggable = false; inner.insertBefore(img, inner.querySelector('.ov-text')); }
      if (img.getAttribute('src') !== (it.src || '')) { if (it.src) img.src = it.src; else img.removeAttribute('src'); }
      img.style.objectFit = it.fit === 'contain' ? 'contain' : 'cover';
      img.style.borderRadius = 'calc(' + num(it.radius, 0) + ' * 1cqh)';
      img.style.boxShadow = it.shadow ? '0 1cqh 3cqh rgb(0 0 0 / .22)' : '';
    } else if (img) img.remove();
    let tx = inner.querySelector(':scope > .ov-text');
    if (hasText(t)) {
      if (!tx) { tx = document.createElement('div'); tx.className = 'ov-text'; inner.appendChild(tx); }
      if (tx.contentEditable !== 'true' && tx.contentEditable !== 'plaintext-only' && tx.textContent !== (it.text || '')) tx.textContent = it.text || '';
      const S = resolve(it), font = S.font || 'display';
      Object.assign(tx.style, {
        fontSize: 'calc(' + num(S.size, t === 'text' ? 4.5 : 3.6) + ' * 1cqh)', fontFamily: FONTS[font] || FONTS.display,
        fontWeight: S.bold ? '700' : (font === 'body' || font === 'mono' || font === 'serif' ? '400' : '600'), fontStyle: S.italic ? 'italic' : '',
        textDecoration: S.underline ? 'underline' : '', textAlign: S.align || (t === 'text' ? 'left' : 'center'),
        color: S.color || (t === 'text' ? 'var(--ink)' : '#FFFFFF'), letterSpacing: S.spacing != null ? S.spacing + 'em' : (font === 'display' ? '-0.015em' : ''),
        textTransform: S.upper ? 'uppercase' : '', lineHeight: S.line ? String(S.line) : '',
        textShadow: S.glow ? '0 0 .5em rgb(var(--bg-rgb) / .9), 0 0 1em rgb(var(--bg-rgb) / .7)' : '',
      });
      tx.dataset.v = it.valign || (t === 'text' ? 'top' : 'middle');
    } else if (tx) tx.remove();
  }

  /* Show a stop's items. opts: instant (no animation), enterDelay (s, added to each entrance),
     morph (s, how long shared items take to glide), keep (do not touch leaving items). */
  function show(layer, items, opts = {}) {
    const f = frameOf(layer);
    items = (items || []).filter((it) => it && it.type);
    const have = new Map([...f.querySelectorAll(':scope > .ov-el')].filter((e) => !e.classList.contains('leaving')).map((e) => [e.dataset.id, e]));
    const ids = new Set(items.map((it) => it.id));
    f.classList.toggle('ov-morph', !opts.instant && !!opts.morph);
    if (opts.morph) f.style.setProperty('--mt', Math.max(0.3, Math.min(2.2, opts.morph)) + 's');
    // Leaving
    have.forEach((e, id) => {
      if (ids.has(id)) return;
      if (opts.instant) { e.remove(); return; }
      e.classList.remove('enter'); e.classList.add('leaving');
      setTimeout(() => e.remove(), 340);
    });
    let prev = null;
    items.forEach((it) => {
      let e = have.get(it.id);
      const fresh = !e;
      if (fresh) e = build(it);
      if (fresh && !opts.instant) {
        const a = (it.anim && it.anim.type) || 'fade';
        e.classList.add('enter');
        e.style.setProperty('--anim', 'ov-' + (['fade', 'rise', 'pop', 'wipe', 'none'].includes(a) ? a : 'fade'));
        e.style.setProperty('--delay', ((opts.enterDelay || 0) + num(it.anim && it.anim.delay, 0)) + 's');
      } else if (opts.instant) e.classList.remove('enter');
      paint(e, it);
      // Keep z-order: insert after the previous item.
      const want = prev ? prev.nextSibling : f.firstChild;
      if (e !== want) f.insertBefore(e, want);
      prev = e;
    });
    // Clean the entrance class once played, so later restyles do not replay it.
    if (!opts.instant) setTimeout(() => f.querySelectorAll(':scope > .ov-el.enter').forEach((e) => { if (!e.classList.contains('leaving')) e.classList.remove('enter'); }), 600 + 1000 * ((opts.enterDelay || 0) + Math.max(0, ...items.map((it) => num(it.anim && it.anim.delay, 0)))));
    return f;
  }
  function clear(layer, instant) { show(layer, [], { instant }); }

  // Defaults for a new item of each type, centred in the frame.
  function make(type, extra = {}) {
    const base = { id: newId(), type };
    if (type === 'text') Object.assign(base, { x: 30, y: 42, w: 40, h: 8, text: 'Click to add text', style: 'body' });
    else if (type === 'rect') Object.assign(base, { x: 40, y: 38, w: 20, h: 24, fill: '#EE4E1B', text: '', radius: 1.2 });
    else if (type === 'ellipse') Object.assign(base, { x: 42, y: 36, w: 16, h: 28, fill: '#2B7BD8', text: '' });
    else if (type === 'line') Object.assign(base, { x1: 30, y1: 50, x2: 70, y2: 50, stroke: '#13233A', sw: 0.45 });
    else if (type === 'arrow') Object.assign(base, { x1: 30, y1: 60, x2: 70, y2: 40, stroke: '#EE4E1B', sw: 0.6 });
    else if (type === 'image') Object.assign(base, { x: 35, y: 28, w: 30, h: 44, src: '', radius: 0.8 });
    return Object.assign(base, extra);
  }
  return { show, clear, frameOf, paint, make, newId, isLine, hasText, setStyles, resolve, DEFAULT_STYLES, TEXT_KEYS, FONTS: Object.keys(FONTS) };
})();
