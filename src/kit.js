/* ==========================================================================
   KIT — small helpers for building scenes out of primitives.
   Every helper takes (parent, options) and returns the object it made.
   Common options: at [x,y,z] · rot [x,y,z] in degrees · color '#hex'
   Primitive shapes and materials are cached and reused across scenes.
   Custom shapes (lathe, tube, labels) are freed when their scene unloads.
   ========================================================================== */
const Kit = (() => {
  const T = THREE, DEG = Math.PI / 180;

  // Model colours. They stay the same in the light and dark page themes.
  const c = {
    white: '#F2F4F7', fog: '#C5CDD8', steel: '#6C7F9B', navy: '#2A3A56',
    flag: '#EE4E1B', sun: '#F2B632', teal: '#2A9D97', sky: '#79AEE3',
    leaf: '#5F9E6E', wood: '#D9BE9C', red: '#D8372B', carbon: '#3B4350', brom: '#8E3A2C',
  };

  const geos = new Map(), mats = new Map();
  const keep = (x) => { x.userData.shared = true; return x; };
  const geo = (key, make) => { if (!geos.has(key)) geos.set(key, keep(make())); return geos.get(key); };

  function mat(color = c.white, o = {}) {
    const key = [color, o.rough ?? 0.82, o.metal ?? 0, o.glow ?? 0, o.opacity ?? 1, o.flat ? 1 : 0, o.side || ''].join('|');
    if (!mats.has(key)) {
      const m = new T.MeshStandardMaterial({ color, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, flatShading: !!o.flat });
      if (o.glow) { m.emissive.set(color); m.emissiveIntensity = o.glow; }
      if ((o.opacity ?? 1) < 1) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
      if (o.side === 'double') m.side = T.DoubleSide;
      if (o.side === 'wall') m.shadowSide = T.DoubleSide;
      mats.set(key, keep(m));
    }
    return mats.get(key);
  }

  function place(obj, o) {
    if (o.at) obj.position.set(o.at[0], o.at[1], o.at[2]);
    if (o.rot) obj.rotation.set(o.rot[0] * DEG, o.rot[1] * DEG, o.rot[2] * DEG);
    if (o.shadow === false) obj.userData.noShadow = true;
    return obj;
  }
  function add(parent, geometry, o) {
    const m = place(new T.Mesh(geometry, mat(o.color, o)), o);
    if (parent) parent.add(m);
    return m;
  }

  const group = (parent, o = {}) => {
    const g = place(new T.Group(), o);
    if (o.scale) g.scale.setScalar(o.scale);
    if (parent) parent.add(g);
    return g;
  };
  const box = (p, o = {}) => {
    const m = add(p, geo('box', () => new T.BoxGeometry(1, 1, 1)), o), s = o.size || [1, 1, 1];
    m.scale.set(s[0], s[1], s[2]);
    return m;
  };
  const sphere = (p, o = {}) => {
    const r = o.r ?? 0.5;
    const m = add(p, r < 0.2 ? geo('sphereLo', () => new T.SphereGeometry(1, 20, 12)) : geo('sphere', () => new T.SphereGeometry(1, 40, 24)), o);
    m.scale.setScalar(r);
    if (o.squash) { m.scale.x *= o.squash[0]; m.scale.y *= o.squash[1]; m.scale.z *= o.squash[2]; }
    return m;
  };
  const cyl = (p, o = {}) => {
    const r = o.r ?? 0.5, ratio = +((o.rTop ?? r) / r).toFixed(3);
    const m = add(p, geo('cyl' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, 48)), o);
    m.scale.set(r, o.h ?? 1, r);
    return m;
  };
  const cone = (p, o = {}) => cyl(p, Object.assign({}, o, { rTop: 0 }));
  const capsule = (p, o = {}) => {            // len is the straight middle part; total height is len + 2r
    const r = o.r ?? 0.1, len = Math.max(0.001, o.len ?? 1);
    return add(p, geo('cap' + r + '|' + len, () => new T.CapsuleGeometry(r, len, 8, 20)), o);
  };
  const torus = (p, o = {}) => {
    const R = o.R ?? 1, r = o.r ?? 0.1;
    return add(p, geo('tor' + R + '|' + r, () => new T.TorusGeometry(R, r, 14, 96)), o);
  };
  const ico = (p, o = {}) => {
    const d = o.detail ?? 0;
    const m = add(p, geo('ico' + d, () => new T.IcosahedronGeometry(1, d)), Object.assign({ flat: true }, o));
    m.scale.setScalar(o.r ?? 0.5);
    return m;
  };
  const wall = (p, o = {}) => {               // one-sided panel: visible from the front, see-through from behind
    const m = add(p, geo('plane', () => new T.PlaneGeometry(1, 1)), Object.assign({ side: 'wall' }, o)), s = o.size || [1, 1];
    m.scale.set(s[0], s[1], 1);
    return m;
  };

  // Custom geometry (not cached; freed with the scene).
  const lathe = (p, o = {}) => add(p, new T.LatheGeometry(o.profile.map(([r, y]) => new T.Vector2(r, y)), o.seg ?? 48), Object.assign({ side: 'double' }, o));
  const tube = (p, o = {}) => add(p, new T.TubeGeometry(new T.CatmullRomCurve3(o.points.map((q) => new T.Vector3(q[0], q[1], q[2]))), o.seg ?? 48, o.r ?? 0.03, 10, false), o);

  // A cylinder between two points. Call setRod() again to move it.
  const _a = new T.Vector3(), _b = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  function setRod(m, from, to) {
    _a.set(from[0], from[1], from[2]); _b.set(to[0], to[1], to[2]);
    const len = Math.max(1e-4, _a.distanceTo(_b)), r = m.userData.r;
    m.position.copy(_a).add(_b).multiplyScalar(0.5);
    m.scale.set(r, len, r);
    m.quaternion.setFromUnitVectors(_up, _b.sub(_a).normalize());
    return m;
  }
  const rod = (p, o = {}) => {
    const m = add(p, geo('cyl1', () => new T.CylinderGeometry(1, 1, 1, 48)), o);
    m.userData.r = o.r ?? 0.05;
    return setRod(m, o.from || [0, 0, 0], o.to || [0, 1, 0]);
  };
  const dashRod = (p, o = {}) => {            // same as rod, drawn as short dashes
    const g = group(p), n = o.dashes ?? 4, seg = 1 / (2 * n - 1);
    for (let i = 0; i < n; i++) {
      const d = add(g, geo('cyl1', () => new T.CylinderGeometry(1, 1, 1, 48)), o);
      d.scale.set(1, seg, 1); d.position.y = -0.5 + seg * (2 * i + 0.5);
    }
    g.userData.r = o.r ?? 0.05;
    return setRod(g, o.from || [0, 0, 0], o.to || [0, 1, 0]);
  };

  // Many copies of one small shape in a single draw call (rain, particles).
  const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3();
  function swarm(p, o = {}) {
    const cap = o.shape === 'capsule';
    const g = cap ? geo('cap' + o.r + '|' + o.len, () => new T.CapsuleGeometry(o.r, o.len, 4, 10)) : geo('sphereLo', () => new T.SphereGeometry(1, 20, 12));
    const im = new T.InstancedMesh(g, mat(o.color, o), o.count);
    im.userData.unit = cap ? 1 : (o.r ?? 0.05);
    im.frustumCulled = false;
    for (let i = 0; i < o.count; i++) moveSwarm(im, i, 0, -99, 0, 0);
    if (p) p.add(im);
    return im;
  }
  function moveSwarm(im, i, x, y, z, s = 1) {
    const k = im.userData.unit * s;
    im.setMatrixAt(i, _m4.compose(_p.set(x, y, z), _q.identity(), _s.set(k, k, k)));
    im.instanceMatrix.needsUpdate = true;
  }

  // A text label that always faces the camera.
  function label(p, o = {}) {
    const px = 44, padX = 24, font = '600 ' + px + 'px "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    x.font = font;
    const w = Math.ceil(x.measureText(o.text).width) + padX * 2, h = Math.ceil(px * 1.7), r = h / 2 - 2;
    cv.width = w; cv.height = h;
    x.beginPath();
    x.moveTo(2 + r, 2); x.lineTo(w - 2 - r, 2); x.arc(w - 2 - r, 2 + r, r, -Math.PI / 2, Math.PI / 2);
    x.lineTo(2 + r, h - 2); x.arc(2 + r, 2 + r, r, Math.PI / 2, Math.PI * 1.5); x.closePath();
    x.fillStyle = o.fill || '#FFFFFF'; x.fill();
    x.lineWidth = 2; x.strokeStyle = 'rgba(19,35,58,.28)'; x.stroke();
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = o.color || '#13233A'; x.fillText(o.text, w / 2, h / 2 + px * 0.05);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: o.opacity ?? 1 }));
    const hgt = o.size ?? 0.34;
    s.scale.set(hgt * w / h, hgt, 1);
    place(s, o);
    if (p) p.add(s);
    return s;
  }

  // A jointed figure about 1.8 units tall, feet at y = 0, facing +Z.
  // Joints are in figure.userData.joints: hips spine head shL shR elL elR hipL hipR knL knR.
  const POSES = {
    stand:   { shL: [0, 0, -7], shR: [0, 0, 7], elL: [-8, 0, 0], elR: [-8, 0, 0] },
    wave:    { shL: [0, 0, -7], elL: [-8, 0, 0], shR: [0, 0, 138], elR: [0, 0, 30], head: [0, 0, -5] },
    think:   { shR: [-40, 0, -14], elR: [-125, 0, 0], shL: [-22, 0, 14], elL: [-80, 0, 28], head: [9, 0, 0] },
    sit:     { hips: 0.5, hipL: [-88, 0, -5], hipR: [-88, 0, 5], knL: [88, 0, 0], knR: [88, 0, 0], shL: [-28, 0, -6], shR: [-28, 0, 6], elL: [-42, 0, 0], elR: [-42, 0, 0] },
    display: { shL: [0, 0, -38], elL: [0, 0, 84], shR: [0, 0, 9], elR: [-10, 0, 0], hipL: [-5, 0, -3], hipR: [0, 0, 5], head: [0, 16, 0] },
  };
  function setPose(fig, pose) {
    const P = typeof pose === 'string' ? POSES[pose] : pose, J = fig.userData.joints;
    for (const k in P) {
      if (k === 'hips') J.hips.position.y = P.hips;
      else J[k].rotation.set(P[k][0] * DEG, P[k][1] * DEG, P[k][2] * DEG);
    }
    return fig;
  }
  function mannequin(p, o = {}) {
    const col = o.color || c.wood, jc = o.joint || col, J = {};
    const root = group(p, o);
    const limb = (parent, name, at, len, r) => {
      const piv = group(parent, { at });
      sphere(piv, { r: r * 1.12, color: jc });
      capsule(piv, { r, len: len - 2 * r, at: [0, -len / 2, 0], color: col });
      J[name] = piv;
      return piv;
    };
    const hips = J.hips = group(root, { at: [0, 0.93, 0] });
    sphere(hips, { r: 0.2, squash: [0.84, 0.54, 0.6], color: col });
    const spine = J.spine = group(hips, { at: [0, 0.05, 0] });
    cyl(spine, { r: 0.115, rTop: 0.185, h: 0.44, at: [0, 0.24, 0], color: col }).scale.z *= 0.68;
    cyl(spine, { r: 0.045, h: 0.12, at: [0, 0.5, 0], color: jc });
    const head = J.head = group(spine, { at: [0, 0.55, 0] });
    sphere(head, { r: 0.2, squash: [0.53, 0.67, 0.58], at: [0, 0.115, 0], color: col });
    for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
      const sh = limb(spine, 'sh' + n, [s * 0.235, 0.4, 0], 0.3, 0.045);
      const el = limb(sh, 'el' + n, [0, -0.3, 0], 0.27, 0.04);
      sphere(el, { r: 0.052, at: [0, -0.3, 0], color: jc });
      const hip = limb(hips, 'hip' + n, [s * 0.09, -0.05, 0], 0.43, 0.066);
      const kn = limb(hip, 'kn' + n, [0, -0.43, 0], 0.41, 0.054);
      box(kn, { size: [0.1, 0.06, 0.22], at: [0, -0.42, 0.055], color: jc });
    }
    root.userData.joints = J;
    return setPose(root, o.pose || 'stand');
  }

  // Small maths helpers for scene animation.
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const fract = (v) => v - Math.floor(v);
  const rand = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);            // repeatable 0..1 from a number
  const mix = (a, b, f) => '#' + new T.Color(a).lerp(new T.Color(b), f).getHexString();
  function track(x, keys) {                     // piecewise-linear lookup through [[x0,y0],[x1,y1],...]
    if (x <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (x <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    }
    return keys[keys.length - 1][1];
  }

  // Real model files. See MODELS. Both are thin pass-throughs so scenes only ever talk to k.
  const model = (parent, src, o) => Models.load(parent, src, o);
  const play = (holder, which, fade) => Models.play(holder, which, fade);

  return { THREE: T, c, mat, model, play, use: (r) => Models.use(r), onModelError: (fn) => Models.onError(fn),
           registerFiles: (files) => Models.register(files),
           acceptFiles: Models.formats.map((e) => '.' + e).concat(['.bin', '.mtl', '.png', '.jpg', '.jpeg', '.webp']).join(','), group, box, sphere, cyl, cone, capsule, torus, ico, wall, lathe, tube, rod, setRod, dashRod,
           swarm, moveSwarm, label, mannequin, setPose, clamp, smooth, fract, rand, mix, track };
})();
