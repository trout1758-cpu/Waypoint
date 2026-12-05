/* ==========================================================================
   OBJECTS — the pieces you add to a scene in the editor (or in deck.json, under "objects").

   Every object has:  type, position [x,y,z], rotation [x,y,z] in degrees, scale [x,y,z], name
   Optional motion:   spin (degrees per second, around its own up axis), bob (height of a gentle float)
   Optional timing:   appear { from: state, style }, until: state, exit: style
                      It shows once the scene reaches "from", and leaves after "until".
                      Styles: "instant" (just appears or disappears), "fade", "grow", "pop",
                      "drop" (from above), "rise" (from below), "slide-left", "slide-right", "spin".
                      Leaving plays the same style in reverse ("drop" flies back up, "fade" fades out).
   Optional:          hideInside: true — shrinks away while the camera is inside a scene nested in this one
   ========================================================================== */
const Objects = (() => {
  const T = THREE, DEG = Math.PI / 180;
  const shared = new Map();
  const keep = (key, make) => { if (!shared.has(key)) { const g = make(); g.userData.shared = true; shared.set(key, g); } return shared.get(key); };
  const SHAPES = {
    box: (lo) => keep('box', () => new T.BoxGeometry(1, 1, 1)),
    sphere: (lo) => keep('sphere' + lo, () => lo ? new T.IcosahedronGeometry(0.5, 1) : new T.SphereGeometry(0.5, 40, 24)),
    cylinder: (lo) => keep('cyl' + lo, () => new T.CylinderGeometry(0.5, 0.5, 1, lo ? 7 : 48)),
    cone: (lo) => keep('cone' + lo, () => new T.CylinderGeometry(0, 0.5, 1, lo ? 6 : 48)),
    torus: (lo) => keep('torus' + lo, () => new T.TorusGeometry(0.4, 0.1, lo ? 5 : 16, lo ? 10 : 64)),
    capsule: (lo) => keep('capsule' + lo, () => new T.CapsuleGeometry(0.25, 0.5, lo ? 2 : 8, lo ? 6 : 20)),
    gem: () => keep('gem', () => new T.IcosahedronGeometry(0.5, 0)),
    pyramid: () => keep('pyramid', () => new T.CylinderGeometry(0, 0.5, 1, 4)),
  };
  const SCI_POSES = {
    stand: {},
    point: { shR: [-80, 0, 10], elR: [-10, 0, 0], head: [0, -10, 0] },
    think: { shR: [-40, 0, -10], elR: [-115, 0, 0], head: [10, 0, 0] },
    hold: { shR: [-38, 0, 14], elR: [-95, 0, 0], head: [-6, -14, 0] },
    lean: { spine: [14, 0, 0], head: [20, 0, 0], shL: [-40, 0, -8], elL: [-50, 0, 0], shR: [-40, 0, 8], elR: [-50, 0, 0] },
    wave: { shR: [0, 0, 140], elR: [0, 0, 30] },
  };

  // What the editor offers, grouped, with the fields each type shows.
  const TYPES = {
    box: { label: 'Box', group: 'Shapes', size: [1, 1, 1] },
    sphere: { label: 'Sphere', group: 'Shapes', size: [1, 1, 1] },
    cylinder: { label: 'Cylinder', group: 'Shapes', size: [1, 1, 1] },
    cone: { label: 'Cone', group: 'Shapes', size: [1, 1, 1] },
    pyramid: { label: 'Pyramid', group: 'Shapes', size: [1, 1, 1] },
    torus: { label: 'Ring', group: 'Shapes', size: [1, 1, 1] },
    capsule: { label: 'Capsule', group: 'Shapes', size: [1, 1, 1] },
    gem: { label: 'Gem', group: 'Shapes', size: [1, 1, 1] },
    text: { label: 'Text label', group: 'Labels', defaults: { text: 'Label', size: 0.3 } },
    bars: { label: 'Bar chart', group: 'Labels', defaults: { values: [0.4, 0.7, 0.5, 0.9], colors: ['#6C7F9B', '#EE4E1B'] } },
    scientist: { label: 'Scientist', group: 'Figures', defaults: { shirt: '#2A9D97', trousers: '#C9CDD3', hair: '#3A2A20', skin: '#E2B48F', longHair: false, pose: 'stand' } },
    mouse: { label: 'Mouse', group: 'Figures', defaults: { fur: '#D9DDE3', patch: false } },
    mannequin: { label: 'Mannequin', group: 'Figures', defaults: { color: '#D9BE9C', pose: 'stand' } },
    linechart: { label: 'Line chart', group: 'Labels', defaults: { values: [0.3, 0.5, 0.45, 0.8, 1.1], labels: '', width: 2, color: '#EE4E1B', thickness: 0.035 } },
    donut: { label: 'Donut chart', group: 'Labels', defaults: { values: [45, 30, 25], colors: ['#EE4E1B', '#2B7BD8', '#9AA6B6'], radius: 0.7, hole: 0.45, height: 0.18 } },
    sign: { label: 'Sign (flat text)', group: 'Labels', defaults: { text: 'Headline\nA second line', size: 0.3, color: '#13233A', fill: '#FFFFFF', font: 'display' } },
    number: { label: 'Counting number', group: 'Labels', defaults: { value: 1250, prefix: '', suffix: ' cells', decimals: 0, size: 0.4, color: '#13233A', fill: '#FFFFFF' } },
    callout: { label: 'Callout with pointer', group: 'Labels', defaults: { text: 'Look here', lift: 0.8, lean: 0.25, size: 0.24, color: '#13233A', fill: '#FFFFFF', line: '#13233A' } },
    arrow: { label: 'Arrow', group: 'Labels', defaults: { to: [1.2, 0, 0], bend: 0.35, width: 0.05, color: '#EE4E1B', head: 1 } },
    image: { label: 'Picture', group: 'Media', defaults: { src: '', width: 1.6, frame: '#FFFFFF', border: 0.04 } },
    molecule: { label: 'Molecule', group: 'Science', defaults: { sample: 'ethanol', look: 'ball', hydrogens: true, fit: 1 } },
    model: { label: 'Model file', group: 'Models', defaults: { src: '', height: 1 } },
  };

  function shape(k, d) {
    const make = SHAPES[d.type];
    const m = new T.Mesh(make(!!d.lowPoly), k.mat(d.color || '#C5CDD8', { flat: !!d.lowPoly || d.type === 'gem' || d.type === 'pyramid', opacity: d.opacity ?? 1, rough: d.rough ?? 0.8, metal: d.metal ?? 0 }));
    return m;
  }

  function bars(k, d) {
    const g = new T.Group(), vals = d.values || [], n = vals.length, w = d.barWidth ?? 0.16, gap = d.gap ?? 0.07;
    const span = n * w + (n - 1) * gap, cols = [].concat(d.colors || '#6C7F9B');
    if (d.base !== false) k.box(g, { size: [span + 0.14, 0.05, w + 0.16], at: [0, 0.025, 0], color: d.baseColor || '#F2F4F7' });
    const list = vals.map((v, i) => {
      const b = k.box(g, { size: [w, 1, w], at: [-span / 2 + w / 2 + i * (w + gap), 0.05, 0], color: cols[Math.min(cols.length - 1, Math.floor((i * cols.length) / n))] });
      b.userData.h = Math.max(0.001, +v || 0);
      b.scale.y = b.userData.h; b.position.y = 0.05 + b.userData.h / 2;
      return b;
    });
    g.userData.bars = list;
    return g;
  }

  /* ---- flat text, counters, callouts ---- */
  const FONTS = { display: '"Bricolage Grotesque", "Avenir Next", system-ui, sans-serif', mono: '"IBM Plex Mono", ui-monospace, Menlo, monospace' };
  function rounded(x, w, h, r) { x.beginPath(); x.moveTo(r, 0); x.arcTo(w, 0, w, h, r); x.arcTo(w, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, w, 0, r); x.closePath(); }
  // Paint lines of text on a canvas; returns its aspect (width / height).
  function paintText(cv, lines, o) {
    const px = 72, lh = px * 1.18, pad = o.fill ? px * 0.55 : px * 0.1, x = cv.getContext('2d');
    const font = (o.weight || 700) + ' ' + px + 'px ' + (FONTS[o.font] || FONTS.display);
    x.font = font;
    const w = Math.ceil(Math.max(1, ...lines.map((l) => x.measureText(l).width)) + pad * 2), h = Math.ceil(lines.length * lh + pad * 2 - (lh - px) * 0.6);
    cv.width = Math.min(4096, w); cv.height = Math.min(4096, h);
    x.clearRect(0, 0, cv.width, cv.height);
    if (o.fill) { rounded(x, cv.width, cv.height, Math.min(cv.height / 2, px * 0.45)); x.fillStyle = o.fill; x.fill(); }
    x.font = font; x.fillStyle = o.color || '#13233A'; x.textBaseline = 'top';
    x.textAlign = o.align === 'left' ? 'left' : o.align === 'right' ? 'right' : 'center';
    const ax = o.align === 'left' ? pad : o.align === 'right' ? cv.width - pad : cv.width / 2;
    lines.forEach((l, i) => x.fillText(l, ax, pad + i * lh + px * 0.06));
    return cv.width / cv.height;
  }
  function sign(k, d) {
    const cv = document.createElement('canvas'), lines = String(d.text ?? '').split('\n');
    const aspect = paintText(cv, lines, { font: d.font, color: d.color, fill: d.fill || '', align: d.align, weight: d.font === 'mono' ? 600 : 700 });
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const hgt = (d.size ?? 0.3) * (lines.length + (d.fill ? 0.9 : 0.1)) * 1.0;
    const m = new T.Mesh(new T.PlaneGeometry(hgt * aspect, hgt), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, toneMapped: false, depthWrite: !!d.fill }));
    m.position.y = d.standing === false ? 0 : hgt / 2;
    m.userData.noShadow = !d.fill;
    if (d.face) {
      // Turn to face the camera around its own upright axis, so it stays standing.
      const q = new T.Quaternion(), e = new T.Vector3(), c = new T.Vector3();
      m.onBeforeRender = (r, sc, cam) => {
        const p = m.parent; if (!p) return;
        p.getWorldQuaternion(q); m.getWorldPosition(e); cam.getWorldPosition(c);
        c.sub(e).applyQuaternion(q.invert());
        m.rotation.set(0, Math.atan2(c.x, c.z), 0);
      };
    }
    return m;
  }
  const fmt = (v, d) => { const n = Number(v) || 0, dec = Math.max(0, Math.min(6, +d.decimals || 0)); return (d.prefix || '') + n.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (d.suffix || ''); };
  function counter(k, d) {
    const cv = document.createElement('canvas'), o = { font: 'mono', color: d.color, fill: d.fill || '', weight: 600 };
    const widest = fmt(d.value, d);
    const aspect = paintText(cv, [widest], o);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const hgt = d.size ?? 0.4; s.scale.set(hgt * aspect * 1.25, hgt * 1.25, 1); s.position.y = hgt * 0.7;
    // Redraw at a fixed canvas size so the sprite does not change shape while counting.
    const W0 = cv.width, H0 = cv.height;
    s.userData.show = (v) => {
      const text = fmt(v, d);
      if (text === s.userData.text) return;
      s.userData.text = text;
      const x = cv.getContext('2d'); x.clearRect(0, 0, W0, H0);
      if (o.fill) { rounded(x, W0, H0, H0 * 0.3); x.fillStyle = o.fill; x.fill(); }
      x.font = '600 72px ' + FONTS.mono; x.fillStyle = o.color || '#13233A'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, W0 / 2, H0 / 2 + 4);
      tex.needsUpdate = true;
    };
    s.userData.show(d.value);
    return s;
  }
  function callout(k, d) {
    const g = new T.Group(), lift = d.lift ?? 0.8, lean = d.lean ?? 0.25, col = d.line || '#13233A';
    const dot = new T.Mesh(new T.SphereGeometry(0.035, 16, 10), k.mat(col));
    const len = Math.hypot(lift, lean), rod = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, len, 6), k.mat(col));
    rod.position.set(lean / 2, lift / 2, 0); rod.rotation.z = -Math.atan2(lean, lift);
    const tag = k.label(null, { text: String(d.text ?? ''), size: d.size ?? 0.24, fill: d.fill || '#FFFFFF', color: d.color || '#13233A' });
    tag.position.set(lean, lift + (d.size ?? 0.24) * 0.55, 0);
    g.add(dot, rod, tag);
    return g;
  }

  /* ---- arrows ---- */
  function arrow(k, d) {
    const g = new T.Group(), to = (d.to || [1, 0, 0]).map((v) => +v || 0), end = new T.Vector3(...to), len = end.length() || 1;
    const w = Math.max(0.005, d.width ?? 0.05), headL = w * 4.2 * (d.head ?? 1), headR = w * 2.1 * (d.head ?? 1);
    // Lift the middle by "bend" (as a share of the length), sideways toward +Y in the arrow's own frame.
    const mid = end.clone().multiplyScalar(0.5); mid.y += (d.bend ?? 0.35) * len;
    const curve = new T.QuadraticBezierCurve3(new T.Vector3(), mid, end);
    const segs = 64, radial = 10, tube = new T.TubeGeometry(curve, segs, w / 2, radial, false);
    const mat = k.mat(d.color || '#EE4E1B', { rough: 0.6 });
    const body = new T.Mesh(tube, mat), head = d.head === 0 ? null : new T.Mesh(new T.ConeGeometry(headR, headL, 18), mat);
    g.add(body); if (head) g.add(head);
    const cap = new T.Mesh(new T.SphereGeometry(w / 2, 12, 8), mat); g.add(cap);
    const total = tube.index.count, per = radial * 6, up = new T.Vector3(0, 1, 0), tmp = new T.Vector3();
    g.userData.draw = (a) => {
      a = Math.max(0, Math.min(1, a));
      const tEnd = head ? Math.max(0, a - headL / (curve.getLength() || 1) * 0.6) : a;
      body.geometry.setDrawRange(0, Math.min(total, Math.round(tEnd * segs) * per));
      body.visible = cap.visible = a > 0.001;
      if (head) {
        head.visible = a > 0.02;
        const tt = Math.min(1, a), p = curve.getPointAt(tt), dir = curve.getTangentAt(Math.max(0.001, tt), tmp).normalize();
        head.position.copy(p).addScaledVector(dir, -headL / 2 * 0.2);
        head.quaternion.setFromUnitVectors(up, dir);
        head.scale.setScalar(Math.min(1, a * 6));
      }
    };
    g.userData.draw(1);
    return g;
  }

  /* ---- line chart: a tube through the points that draws itself in ---- */
  function linechart(k, d) {
    const g = new T.Group(), vals = (d.values || []).map(Number).filter(Number.isFinite), n = vals.length, w = d.width ?? 2, r = d.thickness ?? 0.035;
    if (n < 2) { g.add(k.label(null, { text: 'needs two or more values', size: 0.2, fill: '#FFE7DE', color: '#9A2F0A', at: [0, 0.3, 0] })); return g; }
    const base = 0.05, pts = vals.map((v, i) => new T.Vector3(-w / 2 + (i / (n - 1)) * w, base + Math.max(0, v), 0));
    k.box(g, { size: [w + 0.2, 0.04, 0.24], at: [0, 0.02, 0], color: d.baseColor || '#F2F4F7' });
    pts.forEach((p) => { const tick = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, Math.max(0.001, p.y - base), 6), k.mat('#C5CDD8')); tick.position.set(p.x, base + (p.y - base) / 2, 0); g.add(tick); });
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal'), segs = n * 24, radial = 8;
    const mat = k.mat(d.color || '#EE4E1B', { rough: 0.55 }), tube = new T.Mesh(new T.TubeGeometry(curve, segs, r, radial, false), mat);
    g.add(tube);
    const dots = pts.map((p) => { const s2 = new T.Mesh(new T.SphereGeometry(r * 2.1, 16, 10), mat); s2.position.copy(p); g.add(s2); return s2; });
    const labels = String(d.labels || '').split(',').map((x) => x.trim());
    pts.forEach((p, i) => { if (labels[i]) { const l = k.label(null, { text: labels[i], size: 0.13, fill: '#FFFFFF', color: '#13233A' }); l.position.set(p.x, 0.16, 0.2); g.add(l); } });
    const total = tube.geometry.index.count, per = radial * 6;
    g.userData.draw = (a) => {
      a = Math.max(0, Math.min(1, a));
      tube.geometry.setDrawRange(0, Math.round(a * segs) * per); tube.visible = a > 0.001;
      dots.forEach((s2, i) => { const at = i / (n - 1); s2.visible = a >= at - 0.001; s2.scale.setScalar(Math.min(1, Math.max(0.001, (a - at) * 12 + 0.2))); });
    };
    g.userData.draw(1);
    return g;
  }
  /* ---- donut chart: wedges that rise one after another ---- */
  function donut(k, d) {
    const g = new T.Group(), vals = (d.values || []).map(Number).filter((v) => v > 0), sum = vals.reduce((a, b) => a + b, 0) || 1;
    const R = d.radius ?? 0.7, h0 = d.height ?? 0.18, inner = Math.min(0.95, Math.max(0, d.hole ?? 0.45)) * R, cols = [].concat(d.colors && [].concat(d.colors).length ? d.colors : ['#EE4E1B', '#2B7BD8', '#9AA6B6', '#1E9E6A', '#D39B12', '#9A5BD3']);
    let a0 = Math.PI / 2;
    const wedges = vals.map((v, i) => {
      const a1 = a0 - (v / sum) * Math.PI * 2, gap = vals.length > 1 ? 0.012 : 0, sh = new T.Shape();
      const s0 = a0 - gap, s1 = a1 + gap;
      sh.absarc(0, 0, R, s0, s1, true);
      if (inner > 0.001) sh.absarc(0, 0, inner, s1, s0, false); else sh.lineTo(0, 0);
      const geo = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: Math.max(6, Math.round(64 * v / sum)) });
      geo.rotateX(-Math.PI / 2);                                         // extrude upward
      const m = new T.Mesh(geo, k.mat(cols[i % cols.length], { rough: 0.6 }));
      m.scale.y = h0 * (1 + (i === 0 && d.lift ? 0.4 : 0)); m.userData.h = m.scale.y;
      g.add(m); a0 = a1; return m;
    });
    g.userData.grow = (a) => wedges.forEach((m, i) => { const t = Math.max(0.001, Math.min(1, a * (wedges.length + 1) - i)); m.scale.y = m.userData.h * t; m.visible = t > 0.002; });
    return g;
  }

  /* ---- pictures ---- */
  const loader = new T.TextureLoader();
  async function picture(k, d) {
    const g = new T.Group(), w = d.width ?? 1.6;
    if (!d.src) { g.add(k.label(null, { text: 'choose a picture', size: 0.22, fill: '#FFE7DE', color: '#9A2F0A', at: [0, 0.3, 0] })); return g; }
    let tex;
    try { tex = await loader.loadAsync(d.src); }
    catch (err) { g.add(k.label(null, { text: 'picture did not load', size: 0.22, fill: '#FFE7DE', color: '#9A2F0A', at: [0, 0.3, 0] })); return g; }
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const aspect = (tex.image && tex.image.width / tex.image.height) || 1.5, h = w / aspect;
    if (d.billboard) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: tex, toneMapped: false })); s.scale.set(w, h, 1); s.position.y = h / 2; g.add(s); return g;
    }
    const pic = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.FrontSide }));
    pic.position.set(0, h / 2 + (d.border ?? 0.04), 0.012);
    g.add(pic);
    const b = d.border ?? 0.04;
    if (b > 0) {
      const frame = new T.Mesh(new T.BoxGeometry(w + b * 2, h + b * 2, 0.02), k.mat(d.frame || '#FFFFFF', { rough: 0.7 }));
      frame.position.set(0, h / 2 + b, 0); g.add(frame);
    } else { const back = pic.clone(); back.material = k.mat('#C5CDD8'); back.rotation.y = Math.PI; back.position.z = 0.008; g.add(back); }
    return g;
  }

  /* ---- molecules: .xyz, .mol / .sdf, .pdb, or a built-in sample ---- */
  const CPK = { H: '#F4F6F8', C: '#3B4350', N: '#3256E6', O: '#E3342A', F: '#7FD04E', Cl: '#2DBE3C', Br: '#8E3A2C', I: '#7A2A8C', S: '#F2C230', P: '#F08A24', B: '#F4A9A9', Na: '#9B5CE0', K: '#7B45C9', Mg: '#4FB548', Ca: '#7C8D96', Fe: '#D2691E', Zn: '#7D80B0', Cu: '#C88033', Si: '#D8B98C', Li: '#C27BE5' };
  const COV = { H: 0.31, C: 0.76, N: 0.71, O: 0.66, F: 0.57, P: 1.07, S: 1.05, Cl: 1.02, Br: 1.2, I: 1.39, B: 0.84, Si: 1.11, Na: 1.66, K: 2.03, Mg: 1.41, Ca: 1.76, Fe: 1.32, Zn: 1.22, Cu: 1.32, Li: 1.28 };
  const VDW = { H: 1.2, C: 1.7, N: 1.55, O: 1.52, F: 1.47, P: 1.8, S: 1.8, Cl: 1.75, Br: 1.85, I: 1.98 };
  const elem = (s) => { s = String(s || '').replace(/[^A-Za-z]/g, ''); return s ? s[0].toUpperCase() + s.slice(1, 2).toLowerCase() : 'C'; };
  const ring = (n, r, el, z = 0, off = 0) => Array.from({ length: n }, (_, i) => [el, r * Math.cos(off + i * 2 * Math.PI / n), r * Math.sin(off + i * 2 * Math.PI / n), z]);
  const SAMPLES = {
    water: { label: 'Water', atoms: [['O', 0, 0, 0], ['H', 0.757, 0.586, 0], ['H', -0.757, 0.586, 0]], bonds: [[0, 1, 1], [0, 2, 1]] },
    co2: { label: 'Carbon dioxide', atoms: [['C', 0, 0, 0], ['O', 1.16, 0, 0], ['O', -1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] },
    methane: { label: 'Methane', atoms: [['C', 0, 0, 0], ['H', 0.629, 0.629, 0.629], ['H', -0.629, -0.629, 0.629], ['H', -0.629, 0.629, -0.629], ['H', 0.629, -0.629, -0.629]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
    ammonia: { label: 'Ammonia', atoms: [['N', 0, 0.12, 0], ...ring(3, 0.94, 'H', -0.27).map(([e, x, y, z]) => [e, x, z, y])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
    ethanol: { label: 'Ethanol', atoms: [['C', 0, 0, 0], ['C', 1.52, 0, 0], ['O', 2.0, 1.35, 0], ['H', 2.95, 1.3, 0], ['H', -0.37, -1.03, 0], ['H', -0.37, 0.51, 0.89], ['H', -0.37, 0.51, -0.89], ['H', 1.89, -0.51, 0.89], ['H', 1.89, -0.51, -0.89]],
      bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]] },
    benzene: { label: 'Benzene', atoms: [...ring(6, 1.39, 'C'), ...ring(6, 2.48, 'H')], bonds: [[0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1], ...[0, 1, 2, 3, 4, 5].map((i) => [i, i + 6, 1])] },
  };
  function parseMolecule(text) {
    const t = String(text || ''), atoms = [], bonds = [];
    const lines = t.split(/\r?\n/);
    const v2000 = lines.findIndex((l) => /V2000/.test(l));
    if (v2000 >= 0) {
      const c = lines[v2000], na = parseInt(c.slice(0, 3), 10), nb = parseInt(c.slice(3, 6), 10);
      for (let i = 0; i < na; i++) { const l = lines[v2000 + 1 + i] || ''; atoms.push([elem(l.slice(31, 34)), +l.slice(0, 10), +l.slice(10, 20), +l.slice(20, 30)]); }
      for (let i = 0; i < nb; i++) { const l = lines[v2000 + 1 + na + i] || ''; const a = parseInt(l.slice(0, 3), 10) - 1, b = parseInt(l.slice(3, 6), 10) - 1, o = parseInt(l.slice(6, 9), 10) || 1; if (atoms[a] && atoms[b]) bonds.push([a, b, Math.min(3, o)]); }
      return { atoms, bonds };
    }
    if (/^(ATOM|HETATM)/m.test(t)) {
      const serial = new Map();
      lines.forEach((l) => {
        if (!/^(ATOM|HETATM)/.test(l)) return;
        const el = elem(l.slice(76, 78).trim() || l.slice(12, 16).trim().replace(/^\d+/, '').slice(0, 1));
        serial.set(parseInt(l.slice(6, 11), 10), atoms.length);
        atoms.push([el, +l.slice(30, 38), +l.slice(38, 46), +l.slice(46, 54)]);
      });
      lines.forEach((l) => { if (!/^CONECT/.test(l)) return; const ids = l.slice(6).trim().split(/\s+/).map((x) => serial.get(+x)); for (let j = 1; j < ids.length; j++) if (ids[0] != null && ids[j] != null && ids[0] < ids[j]) bonds.push([ids[0], ids[j], 1]); });
      return { atoms, bonds };
    }
    lines.forEach((l) => { const m = /^\s*([A-Za-z]{1,2})\s+(-?[\d.]+(?:e-?\d+)?)\s+(-?[\d.]+(?:e-?\d+)?)\s+(-?[\d.]+(?:e-?\d+)?)/i.exec(l); if (m) atoms.push([elem(m[1]), +m[2], +m[3], +m[4]]); });
    return { atoms, bonds };
  }
  function guessBonds(atoms) {
    const out = [], n = Math.min(atoms.length, 4000);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = atoms[i], b = atoms[j], lim = ((COV[a[0]] || 0.8) + (COV[b[0]] || 0.8)) * 1.18;
      const dx = a[1] - b[1], dy = a[2] - b[2], dz = a[3] - b[3];
      if (Math.abs(dx) < lim && Math.abs(dy) < lim && Math.abs(dz) < lim && dx * dx + dy * dy + dz * dz < lim * lim) out.push([i, j, 1]);
    }
    return out;
  }
  function molecule(k, d) {
    const g = new T.Group();
    let mol = d.data ? parseMolecule(d.data) : SAMPLES[d.sample] || SAMPLES.ethanol;
    if (!mol.atoms.length) { g.add(k.label(null, { text: 'no atoms found in that file', size: 0.22, fill: '#FFE7DE', color: '#9A2F0A', at: [0, 0.3, 0] })); return g; }
    if (!mol.bonds.length) mol = { atoms: mol.atoms, bonds: guessBonds(mol.atoms) };
    const keepH = d.hydrogens !== false, idx = [], map = new Map();
    mol.atoms.forEach((a, i) => { if (keepH || a[0] !== 'H') { map.set(i, idx.length); idx.push(a); } });
    const bonds = mol.bonds.filter(([a, b]) => map.has(a) && map.has(b)).map(([a, b, o]) => [map.get(a), map.get(b), o]);
    // Centre on the middle, scale the largest extent to "fit" scene units, stand it on y = 0.
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    idx.forEach((a) => { for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], a[c + 1]); hi[c] = Math.max(hi[c], a[c + 1]); } });
    const look = d.look || 'ball', rScale = look === 'space' ? 1 : look === 'stick' ? 0 : 0.28;
    const pad = look === 'space' ? 3.4 : 1.2, ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + pad, sc = (d.fit ?? 1) / ext;
    const P = idx.map((a) => new T.Vector3(a[1] - (lo[0] + hi[0]) / 2, a[2] - (lo[1] + hi[1]) / 2, a[3] - (lo[2] + hi[2]) / 2).multiplyScalar(sc));
    const lift = (hi[1] - lo[1] + pad) / 2 * sc;
    const holder = new T.Group(); holder.position.y = lift; g.add(holder);
    const many = idx.length > 600, sph = new T.SphereGeometry(1, many ? 10 : 24, many ? 8 : 16), dummy = new T.Object3D(), col = new T.Color();
    const stickR = (look === 'stick' ? 0.16 : 0.11) * sc;
    const radius = (el) => look === 'stick' ? stickR : (look === 'space' ? (VDW[el] || 1.7) : (el === 'H' ? 0.85 : 1) * (0.35 + (COV[el] || 0.8) * 0.5) / 0.73 * rScale * 1.5) * sc;
    const atomsMesh = new T.InstancedMesh(sph, new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 }), idx.length);
    idx.forEach((a, i) => { dummy.position.copy(P[i]); dummy.scale.setScalar(radius(a[0])); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); atomsMesh.setMatrixAt(i, dummy.matrix); atomsMesh.setColorAt(i, col.set(CPK[a[0]] || '#E04FA0')); });
    holder.add(atomsMesh);
    if (look !== 'space' && bonds.length) {
      const pieces = [];
      const up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), side = new T.Vector3(), q = new T.Quaternion();
      bonds.forEach(([a, b, o]) => {
        const A = P[a], B = P[b]; dir.subVectors(B, A); const L = dir.length(); if (L < 1e-6) return; dir.divideScalar(L);
        // Offset double and triple bonds in the plane of a neighbour, or any perpendicular.
        const nb = bonds.find(([x, y]) => (x === a && y !== b) || (y === a && x !== b));
        const other = nb ? P[nb[0] === a ? nb[1] : nb[0]] : null;
        side.copy(other ? other.clone().sub(A) : new T.Vector3(0, 0, 1)).cross(dir).cross(dir);
        if (side.lengthSq() < 1e-8) side.set(1, 0, 0).cross(dir); side.normalize();
        const n = look === 'stick' ? 1 : Math.max(1, Math.min(3, o || 1)), r = n === 1 ? stickR : stickR * 0.62, gap = r * 2.4;
        q.setFromUnitVectors(up, dir);
        for (let s2 = 0; s2 < n; s2++) {
          const off = side.clone().multiplyScalar((s2 - (n - 1) / 2) * gap);
          pieces.push({ at: A.clone().addScaledVector(dir, L * 0.25).add(off), len: L / 2, q: q.clone(), r, el: idx[a][0] });
          pieces.push({ at: A.clone().addScaledVector(dir, L * 0.75).add(off), len: L / 2, q: q.clone(), r, el: idx[b][0] });
        }
      });
      const cyl = new T.CylinderGeometry(1, 1, 1, many ? 6 : 14, 1, true);
      const bondMesh = new T.InstancedMesh(cyl, new T.MeshStandardMaterial({ roughness: 0.5 }), pieces.length);
      pieces.forEach((p, i) => { dummy.position.copy(p.at); dummy.quaternion.copy(p.q); dummy.scale.set(p.r, p.len, p.r); dummy.updateMatrix(); bondMesh.setMatrixAt(i, dummy.matrix); bondMesh.setColorAt(i, col.set(look === 'stick' ? (CPK[p.el] || '#E04FA0') : (CPK[p.el] || '#9AA6B6')).lerp(new T.Color('#9AA6B6'), look === 'stick' ? 0 : 0.35)); });
      holder.add(bondMesh);
    }
    g.userData.atoms = idx.length;
    return g;
  }

  async function content(k, d) {
    switch (d.type) {
      case 'text': return k.label(null, { text: String(d.text ?? ''), size: d.size ?? 0.3, fill: d.fill || '#FFFFFF', color: d.color || '#13233A' });
      case 'bars': return bars(k, d);
      case 'scientist': {
        const f = scientist(k, null, { shirt: d.shirt, trousers: d.trousers, hair: d.hair, skin: d.skin, longHair: !!d.longHair, slim: !!d.longHair, glove: d.glove });
        pose(f, SCI_POSES[d.pose] || {});
        return f;
      }
      case 'mouse': return mouse(k, null, { fur: d.fur, patch: !!d.patch });
      case 'mannequin': return k.mannequin(null, { color: d.color, pose: d.pose || 'stand' });
      case 'sign': return sign(k, d);
      case 'linechart': return linechart(k, d);
      case 'donut': return donut(k, d);
      case 'number': return counter(k, d);
      case 'callout': return callout(k, d);
      case 'arrow': return arrow(k, d);
      case 'image': return picture(k, d);
      case 'molecule': return molecule(k, d);
      case 'model': {
        if (!d.src) return k.label(null, { text: 'choose a model file', size: 0.25, fill: '#FFE7DE', color: '#9A2F0A', at: [0, 0.3, 0] });
        return k.model(null, d.src, { height: d.height || undefined, play: d.clip ?? 0, format: d.format });
      }
      default: return SHAPES[d.type] ? shape(k, d) : k.label(null, { text: 'unknown: ' + d.type, size: 0.25 });
    }
  }

  // node (where you put it) > mover (spin, bob, appear) > content
  async function build(k, d, index, sceneId) {
    const node = new T.Group(), mover = new T.Group();
    node.add(mover);
    applyTransform(node, d);
    mover.add(await content(k, d));
    node.userData = { def: d, index, sceneId, mover, isObject: true };
    // Bounds in the object's own frame (measured while detached from its placed node).
    let local = null;
    if (d.link) { node.remove(mover); mover.updateMatrixWorld(true); local = new T.Box3().setFromObject(mover); node.add(mover); }
    if (d.link && d.link.pulse !== false) {
      // A soft ring at its feet says "you can click this" while presenting.
      const box = local, size = box.isEmpty() ? new T.Vector3(1, 1, 1) : box.getSize(new T.Vector3());
      const r = Math.max(0.12, Math.hypot(size.x, size.z) * 0.55);
      const ring = new T.Mesh(new T.RingGeometry(r * 0.86, r, 48), new T.MeshBasicMaterial({ color: d.link.color || '#EE4E1B', transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = (box.isEmpty() ? 0 : box.min.y) + 0.01; ring.userData.noShadow = true; ring.userData.spotSkip = true; ring.raycast = () => {};
      mover.add(ring); node.userData.ring = ring;
    }
    if (d.link) {
      // An invisible box over the whole object, so a click anywhere on it counts (not just on its thin parts).
      const box = local.clone();
      if (!box.isEmpty()) {
        const sz = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
        const hit = new T.Mesh(new T.BoxGeometry(Math.max(sz.x, 0.05), Math.max(sz.y, 0.05), Math.max(sz.z, 0.05)), new T.MeshBasicMaterial({ visible: false }));
        hit.position.copy(c); hit.userData.noShadow = true; hit.userData.spotSkip = true; mover.add(hit);
      }
    }
    if ((d.appear && d.appear.style === 'fade') || d.exit === 'fade') fadable(node);
    return node;
  }
  function applyTransform(node, d) {
    const p = d.position || [0, 0, 0], r = d.rotation || [0, 0, 0], s = d.scale || [1, 1, 1];
    node.position.set(+p[0] || 0, +p[1] || 0, +p[2] || 0);
    node.rotation.set((+r[0] || 0) * DEG, (+r[1] || 0) * DEG, (+r[2] || 0) * DEG);
    node.scale.set(+s[0] || 1e-3, +s[1] || 1e-3, +s[2] || 1e-3);
  }
  const moving = (d) => !!((d.states && Object.keys(d.states).length) || d.link || d.spin || d.bob || d.appear || (d.until != null && d.until !== '') || d.hideInside || d.type === 'bars' || d.type === 'number' || d.type === 'arrow' || d.type === 'linechart' || d.type === 'donut');

  // Scene states: d.states[k] holds the numbers that differ in state k (the object's own numbers are
  // the first state). While the scene goes from state sa to sb, the object glides between the two looks.
  // A stop's tweak (node.userData.tw) then glides it to that stop's own numbers.
  const _kp = [0, 0, 0], _kr = [0, 0, 0], _ks = [1, 1, 1];
  const _A = { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, _B = { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] };
  function stateLook(d, k, out) {
    const st = d.states && d.states[k];
    const P = (st && st.position) || d.position || [0, 0, 0], R = (st && st.rotation) || d.rotation || [0, 0, 0], Sc = (st && st.scale) || d.scale || [1, 1, 1];
    for (let c = 0; c < 3; c++) { out.position[c] = +P[c] || 0; out.rotation[c] = +R[c] || 0; out.scale[c] = +Sc[c] || 1e-3; }
    return out;
  }
  const _L0 = { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, _L1 = { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] };
  function lookAt(d, x, out) {
    const i0 = Math.floor(x), f = x - i0;
    stateLook(d, i0, out);
    if (f > 1e-6) { stateLook(d, i0 + 1, _L1); for (const key of ['position', 'rotation', 'scale']) for (let c = 0; c < 3; c++) out[key][c] += (_L1[key][c] - out[key][c]) * f; }
    return out;
  }
  function placed(d, ctx, tw, k) {
    let s = ctx.s || 0, sa = ctx.sa, sb = ctx.sb;
    if (sa == null || sb == null || s < Math.min(sa, sb) - 1e-6 || s > Math.max(sa, sb) + 1e-6) sa = sb = s;
    if (d.states) {
      lookAt(d, Math.max(0, sa), _A);
      if (sb !== sa) { lookAt(d, Math.max(0, sb), _B); const f = k.smooth(Math.max(0, Math.min(1, (s - sa) / (sb - sa)))); for (const key of ['position', 'rotation', 'scale']) for (let c = 0; c < 3; c++) _A[key][c] += (_B[key][c] - _A[key][c]) * f; }
    } else stateLook(d, -1, _A);
    if (tw) {
      const e = k.smooth(Math.max(0, Math.min(1, tw.t)));
      for (const key of ['position', 'rotation', 'scale']) {
        const from = (tw.a && tw.a[key]) || null, to = (tw.b && tw.b[key]) || null;
        for (let c = 0; c < 3; c++) { const base = _A[key][c], x0 = from ? +from[c] || 0 : base, x1 = to ? +to[c] || 0 : base; _A[key][c] = x0 + (x1 - x0) * e; }
      }
      if (key3(_A)) tw.last = { position: _A.position.slice(), rotation: _A.rotation.slice(), scale: _A.scale.slice() };
    }
    for (let c = 0; c < 3; c++) { _kp[c] = _A.position[c]; _kr[c] = _A.rotation[c]; _ks[c] = _A.scale[c] || 1e-3; }
  }
  const key3 = (x) => !!x;
  // What one entrance or exit style does at amount a (0 = gone, 1 = fully in place).
  const backOut = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function look(style, a) {
    const r = { scale: 1, dx: 0, dy: 0, op: 1, rot: 0, hide: false };
    if (a >= 1) return r;
    switch (style) {
      case 'instant': r.hide = a <= 0; break;
      case 'fade': r.op = a; break;
      case 'pop': r.scale = Math.max(0, backOut(a)); break;
      case 'drop': r.dy = (1 - a) * 1.2; break;
      case 'rise': r.dy = -(1 - a) * 1.2; break;
      case 'slide-left': r.dx = -(1 - a) * 1.6; break;
      case 'slide-right': r.dx = (1 - a) * 1.6; break;
      case 'spin': r.scale = a; r.rot = (1 - a) * Math.PI * 2; break;
      case 'draw': r.hide = a <= 0.001; break;                       // arrows draw along their length; the rest just appear
      default: r.scale = a;                                            // grow
    }
    if (a <= 0 && style !== 'fade') r.hide = r.hide || style === 'grow' || style === 'pop' || style === 'spin' || style === 'instant';
    if (a <= 0.001) r.hide = true;
    return r;
  }

  // Called every frame while the scene is on stage. ctx = { t, s, inside, k }
  // Fading needs this object's own copy of its materials, so it does not fade others that share them.
  function fadable(node) {
    if (node.userData.fades) return;
    node.userData.mover.traverse((o) => {
      if (!o.material) return;
      const one = (m) => { const c = m.clone(); c.userData = Object.assign({}, m.userData, { shared: false, baseOpacity: m.opacity, baseTransparent: m.transparent, baseDepthWrite: m.depthWrite }); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
    node.userData.fades = true;
  }
  function animate(node, ctx) {
    const d = node.userData.def, m = node.userData.mover, k = ctx.k;
    if (d.states || node.userData.tw) {
      placed(d, ctx, node.userData.tw, k);
      node.position.fromArray(_kp); node.rotation.set(_kr[0] * DEG, _kr[1] * DEG, _kr[2] * DEG); node.scale.fromArray(_ks);
    }
    let inStyle = (d.appear && d.appear.style) || 'grow', outStyle = d.exit || inStyle;
    let a = 1, b = 1;
    // Shown or hidden by the stop (see the engine's cues): fade, grow, draw… in and out.
    const cue = node.userData.cue, cued = !!cue;
    if (cue && cue.ghost) { b = 0.28; outStyle = 'fade'; }      // the editor: hidden in this state, still there to pick
    else if (cue) {
      const amt = cue.amt <= 0 ? 0 : cue.amt >= 1 ? 1 : k.smooth(cue.amt);
      if (cue.to > 0.5) { a = amt; inStyle = cue.style || (d.appear && d.appear.style) || (d.type === 'arrow' || d.type === 'linechart' ? 'draw' : inStyle); }
      else { b = amt; outStyle = cue.style || d.exit || (d.appear && d.appear.style) || (d.type === 'arrow' || d.type === 'linechart' ? 'draw' : outStyle); }
    }
    if (d.appear && d.appear.from != null) {
      const from = +d.appear.from;
      a = inStyle === 'instant' ? (ctx.s > from - 1 + 0.001 ? 1 : 0) : k.smooth((ctx.s - (from - 1)) * 1.4 - 0.2);   // "instant" shows the moment you press Next
    }
    if (d.until != null && d.until !== '') {
      const until = +d.until;
      b = outStyle === 'instant' ? (ctx.s > until + 0.001 ? 0 : 1) : 1 - k.smooth((ctx.s - until) * 1.4 - 0.2);
    }
    const A = look(inStyle, a), B = look(outStyle, b);
    const content0 = m.children[0];
    if (node.userData.ring) { const u = (ctx.t * 0.7) % 1; node.userData.ring.scale.setScalar(0.9 + u * 0.35); node.userData.ring.material.opacity = 0.65 * (1 - u); }
    if (d.type === 'linechart' && content0 && content0.userData.draw) {
      const drawn = d.appear || cued ? k.smooth(Math.min(1, a * 1.1)) * b : 1;
      if (content0.userData.drawn !== drawn) { content0.userData.draw(drawn); content0.userData.drawn = drawn; }
    }
    if (d.type === 'donut' && content0 && content0.userData.grow) content0.userData.grow(d.appear || cued ? a * b : 1);
    if (d.type === 'arrow' && content0 && content0.userData.draw) {
      const drawn = (inStyle === 'draw' ? a : 1) * (outStyle === 'draw' ? b : 1);
      if (content0.userData.drawn !== drawn) { content0.userData.draw(drawn); content0.userData.drawn = drawn; }
    }
    if (d.type === 'number' && content0 && content0.userData.show) content0.userData.show((+d.value || 0) * (d.appear || cued ? k.smooth(Math.min(1, a * 1.15)) : 1));
    let shrink = 1;
    if (d.hideInside) shrink = 1 - k.smooth(ctx.inside * 1.6);
    const sx = node.scale.x || 1, sy = node.scale.y || 1;
    m.visible = !A.hide && !B.hide && shrink > 0.002;
    m.position.set((A.dx + B.dx) / sx, ((d.bob ? Math.sin(ctx.t * 1.8) * d.bob : 0) + A.dy + B.dy) / sy, 0);
    m.scale.setScalar(Math.max(0.001, A.scale * B.scale * shrink));
    m.rotation.y = (d.spin ? ctx.t * d.spin * DEG : 0) + A.rot - B.rot;
    if (!node.userData.fades && A.op * B.op < 0.999) fadable(node);
    if (node.userData.fades) {
      const op = A.op * B.op;
      m.traverse((o) => {
        if (!o.material) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => {
          mt.opacity = (mt.userData.baseOpacity ?? 1) * op;
          const fading = op < 0.999, see = fading || (mt.userData.baseOpacity ?? 1) < 1 || !!mt.userData.baseTransparent;
          if (mt.transparent !== see) { mt.transparent = see; mt.needsUpdate = true; }
          mt.depthWrite = fading ? false : (mt.userData.baseDepthWrite ?? !see);
        });
      });
    }
    if (d.type === 'bars') {
      const grow = d.appear || cued ? a * b : 1;
      const bars = m.children[0] && m.children[0].userData.bars;
      if (bars) bars.forEach((bar, i) => { const h = Math.max(0.001, bar.userData.h * k.smooth(grow * 1.3 - i * 0.06)); bar.scale.y = h; bar.position.y = 0.05 + h / 2; });
    }
  }

  const STYLES = [['draw', 'Draw in (arrows)'], ['instant', 'Just appear'], ['fade', 'Fade in'], ['grow', 'Grow'], ['pop', 'Pop'], ['drop', 'Drop in from above'], ['rise', 'Rise from below'], ['slide-left', 'Slide in from the left'], ['slide-right', 'Slide in from the right'], ['spin', 'Spin in']];
  const EXITS = [['draw', 'Draw out (arrows)'], ['instant', 'Just disappear'], ['fade', 'Fade out'], ['grow', 'Shrink away'], ['pop', 'Pop away'], ['drop', 'Fly up and away'], ['rise', 'Sink down'], ['slide-left', 'Slide out to the left'], ['slide-right', 'Slide out to the right'], ['spin', 'Spin away']];

  return { STYLES, EXITS, TYPES, POSES: Object.keys(SCI_POSES), SAMPLES, parseMolecule, build, animate, moving, applyTransform };
})();
