/* ==========================================================================
   ENGINE — plays a deck. You should not need to edit this.

   · Scenes are places. A scene with no parent has its own spot on the floor plan (on a plinth if it asks for one).
     A scene with a parent sits inside that parent, shrunk by its "scale", so the camera
     can swoop down into it and back out again.
   · Stops are the presentation, in order. Each stop points at a scene and sets the camera,
     the caption, the scene's state and an optional camera motion (orbit, sweep, pan, dolly).
     Any stop can point at any scene, so you can come back to a place later.
   · Only scenes near the current stop are built. Far scenes are freed and replaced by a
     small picture in their spot.
   ========================================================================== */
const Waypoint = (() => {
  const DEG = Math.PI / 180, TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const ease = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
  const pad2 = (n) => String(n).padStart(2, '0');
  const $ = (id) => document.getElementById(id);
  const MOTIONS = ['none', 'orbit', 'sweep', 'pan', 'dolly'];
  // How the camera gets to a stop. Stored on the stop it arrives at: stop.transition = { type, duration }.
  const TRANSITIONS = ['auto', 'swoop', 'direct', 'fade', 'pop', 'turn', 'cut'];
  const FX_LENGTH = { fade: 1.1, pop: 1.3, turn: 1.1 };
  const backOut = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const backIn = (t) => { const c = 1.7; return (c + 1) * t * t * t - c * t * t; };

  function spiral(n, s, taken) {
    const b = (s * 1.3) / TAU, out = [];
    let th = (s * 0.62) / b;
    while (out.length < n) {
      const r = b * th, p = [r * Math.cos(th), -r * Math.sin(th)];
      if (!taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < s * 0.8)) out.push(p);
      th += s / Math.hypot(r, b);
    }
    return out;
  }

  function start(deckIn, kit, opts = {}) {
    const T = THREE, Y = new T.Vector3(0, 1, 0);
    const stage = $('stage'), canvas = $('view'), panel = $('panel');
    const GROUND = -0.3, SNAP = 256, LIGHT_EL = 52 * DEG;
    const motionPref = window.matchMedia('(prefers-reduced-motion: reduce)');

    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (err) { const f = $('fail'); f.textContent = 'This presentation needs WebGL, and this browser or device has it turned off.'; f.hidden = false; return null; }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (kit.use) kit.use(renderer);

    const scene = new T.Scene();
    scene.fog = new T.Fog(0xffffff, 10, 100);
    const camera = new T.PerspectiveCamera(36, 1, 0.3, 3000);
    const hemi = new T.HemisphereLight(0xffffff, 0xc3cedc, 1.75);
    const key = new T.DirectionalLight(0xffffff, 2.45);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    scene.add(hemi, key, key.target);
    const helpers = new T.Group();                                         // editor-only marks
    scene.add(helpers);

    /* ---------- the floor: grid and shadow catcher are fixed; plinths, route and numerals follow the deck ---------- */
    const dummy = new T.Object3D(), G = 6000;
    const flat = (w, h) => { const g = new T.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); return g; };
    function gridTexture() {
      const n = 5, px = 640, cell = px / n, cv = document.createElement('canvas');
      cv.width = cv.height = px;
      const x = cv.getContext('2d');
      x.fillStyle = '#fff';
      for (let i = 0; i <= n; i++) {
        const major = i === 0 || i === n, w = major ? 3 : 1.5;
        x.globalAlpha = major ? 1 : 0.45;
        x.fillRect(i * cell - w / 2, 0, w, px); x.fillRect(0, i * cell - w / 2, px, w);
      }
      const t = new T.CanvasTexture(cv);
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; t.repeat.set(G / n, G / n);
      return t;
    }
    const gridMat = new T.MeshBasicMaterial({ map: gridTexture(), transparent: true, depthWrite: false });
    const grid = new T.Mesh(flat(G, G), gridMat);
    grid.position.y = GROUND; grid.renderOrder = -3;
    const shadowMat = new T.ShadowMaterial({ opacity: 0.18, depthWrite: false });
    const floor = new T.Mesh(flat(G, G), shadowMat);
    floor.position.y = GROUND; floor.renderOrder = -1; floor.receiveShadow = true;
    scene.add(grid, floor);
    const routeMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const plinthMat = new T.MeshStandardMaterial({ roughness: 0.9 });
    const plinthGeo = new T.CylinderGeometry(1, 1, 1, 72), dashGeo = flat(0.8, 0.15), numeralGeo = flat(2.4, 1.2);
    let plinths = null, route = null, numerals = [], routeHidden = false;

    /* ---------- deck → places and stops ---------- */
    let deck = null, S = new Map(), order = [], roots = [], routeRoots = [], stops = [], spacing = 15, worldR = 10;
    const planCenter = new T.Vector3();
    const isAncestor = (a, b) => { for (let p = b && b.parent; p; p = p.parent) if (p === a) return true; return false; };
    const chain = (r) => { const out = []; for (let p = r; p; p = p.parent) out.unshift(p); return out; };
    const common = (a, b) => { const ca = chain(a); for (let p = b; p; p = p.parent) if (ca.includes(p)) return p; return null; };
    const presetOf = (def) => (def.preset && Presets[def.preset]) || null;

    function normalStop(d) {
      const rec = d && !d.overview && d.scene ? S.get(d.scene) : null;
      const view = Object.assign({ focus: rec ? [0, Math.min(1.15, rec.radius * 0.4), 0] : [0, 0, 0], azimuth: 0, elevation: 15, zoom: 1 }, d && d.camera);
      return { def: d || {}, overview: !rec, rec, transition: (d && d.transition) || null, state: Math.max(0, Math.round(+(d && d.state) || 0)), view, motion: d && d.motion && d.motion.type && d.motion.type !== 'none' ? d.motion : null };
    }

    function layout(withFloor = true) {
      spacing = deck.spacing ?? 15;
      const old = S;
      S = new Map(); order = [];
      for (const def of deck.scenes) {
        if (!def || !def.id || S.has(def.id)) continue;
        const was = old.get(def.id);
        const rec = was && was.def === def ? was : Object.assign(was || { state: 'cold', group: null, sprite: null, token: 0, t: 0, s: 0, step: 0, mixers: [], nodes: [], warming: false, animated: false }, { def });
        rec.id = def.id; rec.children = []; rec.parent = null;
        S.set(def.id, rec); order.push(rec);
      }
      for (const [id, r] of old) if (!S.has(id)) dropScene(r);              // scenes that were deleted
      for (const r of order) {
        let p = r.def.parent ? S.get(r.def.parent) : null;
        for (let q = p; q; q = q.def.parent ? S.get(q.def.parent) : null) if (q === r) { p = null; break; }   // ignore loops
        r.parent = p || null;
        if (p) p.children.push(r);
      }
      for (const r of order) {
        r.depth = chain(r).length - 1;
        r.radius = +(r.def.radius ?? (presetOf(r.def) || {}).radius ?? 3) || 3;
        r.plinthR = r.radius * 1.06;
      }
      roots = order.filter((r) => !r.parent);
      stops = (deck.stops && deck.stops.length ? deck.stops : [{ overview: true }]).map(normalStop);
      const seen = new Set();                                               // the floor route follows the order roots are first visited
      routeRoots = [];
      for (const st of stops) if (st.rec) { const r = chain(st.rec)[0]; if (!seen.has(r)) { seen.add(r); routeRoots.push(r); } }
      for (const r of roots) if (!seen.has(r)) routeRoots.push(r);
      const missing = roots.filter((r) => !(r.def.place && Number.isFinite(+r.def.place.x) && Number.isFinite(+r.def.place.z)));
      const taken = roots.filter((r) => !missing.includes(r)).map((r) => [+r.def.place.x, +r.def.place.z]);
      const auto = spiral(missing.length, spacing, taken);
      missing.forEach((r, i) => { r.planX = auto[i][0]; r.planZ = auto[i][1]; });
      roots.forEach((r) => { if (!missing.includes(r)) { r.planX = +r.def.place.x; r.planZ = +r.def.place.z; } });
      const skew = (deck.skew ?? 24) * DEG;
      routeRoots.forEach((r, i) => {
        if (r.def.place && r.def.place.yaw != null && r.def.place.yaw !== '') { r.yaw = +r.def.place.yaw * DEG; return; }
        let tx = 0, tz = -1, side = 1;
        if (routeRoots.length > 1) {
          const a = i < routeRoots.length - 1 ? r : routeRoots[i - 1], b = i < routeRoots.length - 1 ? routeRoots[i + 1] : r;
          tx = b.planX - a.planX; tz = b.planZ - a.planZ;
          const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
          if (i > 0 && i < routeRoots.length - 1) {
            const px = r.planX - routeRoots[i - 1].planX, pz = r.planZ - routeRoots[i - 1].planZ;
            if (px * tz - pz * tx > 0.02 * Math.hypot(px, pz)) side = -1;
          }
        }
        r.yaw = Math.atan2(-tx, -tz) + skew * side;
      });
      const E = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3();
      const place = (r) => {
        const pl = r.def.place || {};
        if (!r.parent) {
          r.matrix = new T.Matrix4().compose(new T.Vector3(r.planX, 0, r.planZ), q.setFromAxisAngle(Y, r.yaw), v.set(1, 1, 1));
          r.sigma = 1;
        } else {
          const p = pl.position || [0, 0, 0], rot = pl.rotation || [0, 0, 0], s = Math.max(1e-4, +(pl.scale ?? 0.1) || 0.1);
          E.set((+rot[0] || 0) * DEG, (+rot[1] || 0) * DEG, (+rot[2] || 0) * DEG);
          r.matrix = r.parent.matrix.clone().multiply(new T.Matrix4().compose(new T.Vector3(+p[0] || 0, +p[1] || 0, +p[2] || 0), new T.Quaternion().setFromEuler(E), v.set(s, s, s)));
          r.sigma = r.parent.sigma * s;
        }
        r.origin = new T.Vector3(); r.quat = new T.Quaternion(); const sc = new T.Vector3();
        r.matrix.decompose(r.origin, r.quat, sc);
        r.inverse = r.matrix.clone().invert();
        if (r.group) { r.group.position.copy(r.origin); r.group.quaternion.copy(r.quat); r.group.scale.setScalar(r.sigma); }
        r.children.forEach(place);
      };
      roots.forEach(place);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      roots.forEach((r) => { x0 = Math.min(x0, r.planX - r.plinthR); x1 = Math.max(x1, r.planX + r.plinthR); z0 = Math.min(z0, r.planZ - r.plinthR); z1 = Math.max(z1, r.planZ + r.plinthR); });
      if (!roots.length) { x0 = z0 = -5; x1 = z1 = 5; }
      planCenter.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
      worldR = roots.reduce((m, r) => Math.max(m, Math.hypot(r.planX - planCenter.x, r.planZ - planCenter.z) + r.plinthR), 4) + 2;
      if (withFloor) { drawFloor(); drawPins(); }
    }

    function drawFloor() {
      if (plinths) { scene.remove(plinths); plinths.dispose(); }
      if (route) { scene.remove(route); route.dispose(); route = null; }
      const standing = roots.filter((r) => r.def.plinth === true);   // plinths are opt-in
      plinths = new T.InstancedMesh(plinthGeo, plinthMat, Math.max(1, standing.length));
      plinths.count = standing.length;
      standing.forEach((r, i) => {
        dummy.position.set(r.planX, GROUND / 2, r.planZ); dummy.rotation.set(0, 0, 0); dummy.scale.set(r.plinthR, -GROUND, r.plinthR); dummy.updateMatrix();
        plinths.setMatrixAt(i, dummy.matrix);
      });
      plinths.userData.recs = standing;
      plinths.castShadow = plinths.receiveShadow = true; plinths.frustumCulled = false;
      scene.add(plinths);
      if (routeRoots.length > 1) {
        const curve = new T.CatmullRomCurve3(routeRoots.map((r) => new T.Vector3(r.planX, GROUND, r.planZ)), false, 'centripetal');
        const count = Math.floor(curve.getLength() / 1.5);
        route = new T.InstancedMesh(dashGeo, routeMat, Math.max(1, count)); route.visible = !routeHidden;
        let k = 0;
        for (let i = 0; i < count; i++) {
          const u = (i + 0.5) / count, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
          if (roots.some((r) => Math.hypot(p.x - r.planX, p.z - r.planZ) < r.plinthR + 0.8)) continue;
          dummy.position.copy(p); dummy.rotation.set(0, Math.atan2(-tan.z, tan.x), 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          route.setMatrixAt(k++, dummy.matrix);
        }
        route.count = k; route.renderOrder = -2; route.frustumCulled = false;
        scene.add(route);
      }
      numerals.forEach((m) => { m.material.map.dispose(); m.material.dispose(); scene.remove(m); });
      numerals = [];
      routeRoots.forEach((r, i) => {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
        const x = cv.getContext('2d');
        x.font = '600 96px "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
        x.fillText(pad2(i + 1), 128, 70);
        const tex = new T.CanvasTexture(cv); tex.anisotropy = aniso;
        const m = new T.Mesh(numeralGeo, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: routeMat.color }));
        const st = stops.find((s) => s.rec && chain(s.rec)[0] === r), face = r.yaw + (st && st.rec === r ? st.view.azimuth * DEG : 0), out = r.plinthR + 1.2;
        m.position.set(r.planX + Math.sin(face) * out, GROUND, r.planZ + Math.cos(face) * out);
        m.rotation.y = face; m.renderOrder = -2;
        scene.add(m); numerals.push(m);
      });
      dirty = true;
    }

    /* ---------- page theme → 3D colours ---------- */
    const snapHemi = new T.HemisphereLight(0xffffff, 0xc3cedc, hemi.intensity);
    function readTheme() {
      const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
      const bg = new T.Color(v('--bg') || '#E6EAEF');
      scene.background = bg; scene.fog.color.copy(bg); mood.base.copy(bg); if (!mood.at) mood.c.copy(bg);
      gridMat.color.set(v('--grid') || '#13233A'); gridMat.opacity = parseFloat(v('--grid-alpha')) || 0.14;
      routeMat.color.set(v('--route') || '#13233A'); routeMat.opacity = parseFloat(v('--route-alpha')) || 0.4;
      numerals.forEach((m) => m.material.color.copy(routeMat.color));
      plinthMat.color.set(v('--plinth') || '#FCFDFE');
      shadowMat.opacity = parseFloat(v('--shadow')) || 0.18;
      hemi.groundColor.set(v('--bounce') || '#C3CEDC'); snapHemi.groundColor.copy(hemi.groundColor);
    }
    let themeWas = '';
    const themeKey = () => { const cs = getComputedStyle(document.documentElement); return ['--bg', '--plinth', '--grid', '--route', '--bounce'].map((n) => cs.getPropertyValue(n).trim()).join(); };
    function themeChanged() {
      const now = themeKey();
      if (now === themeWas) return;
      themeWas = now;
      readTheme();
      roots.forEach(dropSprite);
      warm(); dirty = true;
    }

    /* ---------- building, freeing and stand-in pictures ---------- */
    function disposeTree(root) {
      root.traverse((o) => {
        if (o.isSprite) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); return; }
        if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
        const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        list.forEach((m) => {
          if (m.userData.shared) return;
          for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.userData.shared) t.dispose(); }
          m.dispose();
        });
        if (o.isInstancedMesh) o.dispose();
        if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
      });
      if (root.userData.mixers) root.userData.mixers.forEach((mx) => mx.stopAllAction());
    }
    const mixersIn = (root) => { const out = []; root.traverse((o) => { if (o.userData.mixer) out.push(o.userData.mixer); }); root.userData.mixers = out; return out; };

    async function buildContent(rec) {
      const g = new T.Group(), pre = presetOf(rec.def);
      let pg = null;
      if (pre) { pg = await pre.build(kit, rec.def.options || {}); g.add(pg); }
      const nodes = await Promise.all((rec.def.objects || []).map((d, i) => Objects.build(kit, d, i, rec.id)));
      nodes.forEach((n) => g.add(n));
      g.userData.preset = pg; g.userData.nodes = nodes;
      return g;
    }
    function runUpdate(rec, group, ctx) {
      const pre = presetOf(rec.def), pg = group.userData.preset;
      if (pre && pre.update && pg) pre.update(pg, ctx);
      for (const n of group.userData.nodes || []) Objects.animate(n, ctx);
    }
    /* ---------- spotlight: ghost everything in a scene except the objects a stop names ---------- */
    const SPOT_DIM = 0.14;
    function spotKeep(rec, list) {
      const ids = [].concat(list || []), nodes = (rec.group && rec.group.userData.nodes) || [];
      return new Set(nodes.filter((n) => { const d = n.userData.def; return ids.includes(d.id) || ids.includes(d.name) || ids.includes(n.userData.index); }));
    }
    // Mood: a stop may tint the sky and fog; it eases in and out with the flight.
    const mood = { c: new T.Color(), base: new T.Color(), to: 0, at: 0, target: new T.Color() };
    function aimMood(index) {
      const m = stops[index] && stops[index].def.mood;
      if (typeof m === 'string' && /^#[0-9a-f]{6}$/i.test(m)) { mood.target.set(m); mood.to = 1; } else mood.to = 0;
    }
    function tickMood(dt, instant) {
      if (!instant && Math.abs(mood.at - mood.to) < 0.002 && !mood.moving) return;
      const was = mood.at;
      mood.at = instant ? mood.to : mood.at + (mood.to - mood.at) * (1 - Math.exp(-dt * 2.2));
      if (Math.abs(mood.at - mood.to) < 0.002) mood.at = mood.to;
      if (mood.to) mood.c.lerp(mood.target, instant ? 1 : 1 - Math.exp(-dt * 2.2));
      scene.background.copy(mood.base).lerp(mood.c, mood.at); scene.fog.color.copy(scene.background);
      mood.moving = mood.at !== was || mood.at > 0;
      // Let the caption scrim follow the tinted sky.
      if (mood.at > 0.001) { const b = scene.background; stage.style.setProperty('--bg-rgb', [b.r, b.g, b.b].map((x) => Math.round(T.MathUtils.clamp(x, 0, 1) * 255)).join(' ')); stage.style.setProperty('--bg', '#' + b.getHexString()); }
      else if (stage.style.getPropertyValue('--bg')) { stage.style.removeProperty('--bg-rgb'); stage.style.removeProperty('--bg'); }
      if (mood.at !== was) dirty = true;
    }
    function aimSpot(index) {
      const st = stops[index], want = st && st.rec && st.def.spotlight && [].concat(st.def.spotlight).length ? st.rec : null;
      for (const r of order) { r.spotTo = r === want ? 1 : 0; if (r === want) r.spotList = st.def.spotlight; }
    }
    function applySpot(rec, dt, instant) {
      if (!rec.group) return;
      const to = rec.spotTo || 0, was = rec.spot || 0;
      if (!to && !was) return;
      const amt = instant ? to : was + (to - was) * (1 - Math.exp(-dt * 4));
      rec.spot = Math.abs(amt - to) < 0.003 ? to : amt;
      const keep = spotKeep(rec, rec.spotList), f = 1 - (1 - SPOT_DIM) * rec.spot;
      const kept = (o) => { for (let p = o; p && p !== rec.group; p = p.parent) if (keep.has(p)) return true; return false; };
      const fadeDriven = (o) => { for (let p = o; p && p !== rec.group; p = p.parent) if (p.userData.fades) return true; return false; };
      rec.group.traverse((o) => {
        if (!o.material || o.userData.spotSkip) return;
        if (rec.spot <= 0) {                                              // all the way back: original materials
          if (o.userData.spotOrig) { [].concat(o.material).forEach((m) => m.dispose()); o.material = o.userData.spotOrig; delete o.userData.spotOrig; o.castShadow = o.userData.spotCast; }
          return;
        }
        if (kept(o)) return;
        if (!o.userData.spotOrig) {
          o.userData.spotOrig = o.material;
          const one = (m) => { const c = m.clone(); c.userData = Object.assign({}, m.userData, { shared: false, spotBase: m.opacity, spotT: m.transparent }); return c; };
          o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
          o.userData.spotFade = fadeDriven(o); o.userData.spotCast = o.castShadow;
        }
        o.castShadow = o.userData.spotCast && f > 0.6;
        [].concat(o.material).forEach((m) => {
          m.opacity = (o.userData.spotFade ? m.opacity : m.userData.spotBase) * f;
          const see = f < 0.999 || m.userData.spotT;
          if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; }
          if (f < 0.999) m.depthWrite = false;
        });
      });
      dirty = true;
    }
    const poster = (rec, group, step) => runUpdate(rec, group, { t: rec.t, dt: 0, s: step, step, k: kit, inside: 0 });

    const snap = { scene: new T.Scene(), cam: new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100), px: new Uint8Array(SNAP * SNAP * 4),
                   rt: new T.WebGLRenderTarget(SNAP, SNAP, { colorSpace: T.SRGBColorSpace, depthBuffer: true }) };
    const snapKey = new T.DirectionalLight(0xffffff, key.intensity);
    snapKey.position.set(Math.cos(LIGHT_EL) * Math.sin(-50 * DEG), Math.sin(LIGHT_EL), Math.cos(LIGHT_EL) * Math.cos(-50 * DEG));
    snap.scene.add(snapHemi, snapKey);
    const dec = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const enc = (v) => Math.round(255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055, 0, 1));
    function solidify(src) {
      const n = SNAP * SNAP, out = new Uint8Array(src);
      let r = 0, g = 0, b = 0, cnt = 0, filled = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const a = out[i * 4 + 3];
        if (!a) continue;
        if (a < 255) { const f = 255 / a; out[i * 4] = enc(dec(out[i * 4]) * f); out[i * 4 + 1] = enc(dec(out[i * 4 + 1]) * f); out[i * 4 + 2] = enc(dec(out[i * 4 + 2]) * f); }
        r += out[i * 4]; g += out[i * 4 + 1]; b += out[i * 4 + 2]; cnt++; filled[i] = 1;
      }
      if (!cnt) return null;
      for (let pass = 0; pass < 3; pass++) {
        const next = filled.slice();
        for (let y = 0; y < SNAP; y++) for (let x = 0; x < SNAP; x++) {
          const i = y * SNAP + x;
          if (filled[i]) continue;
          const j = x > 0 && filled[i - 1] ? i - 1 : x < SNAP - 1 && filled[i + 1] ? i + 1 : y > 0 && filled[i - SNAP] ? i - SNAP : y < SNAP - 1 && filled[i + SNAP] ? i + SNAP : -1;
          if (j < 0) continue;
          out[i * 4] = out[j * 4]; out[i * 4 + 1] = out[j * 4 + 1]; out[i * 4 + 2] = out[j * 4 + 2]; next[i] = 1;
        }
        filled = next;
      }
      r = Math.round(r / cnt); g = Math.round(g / cnt); b = Math.round(b / cnt);
      for (let i = 0; i < n; i++) if (!filled[i]) { out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; }
      return out;
    }
    const _box = new T.Box3(), _ctr = new T.Vector3(), _size = new T.Vector3();
    function capture(rec, group) {
      group.position.set(0, 0, 0); group.quaternion.identity(); group.scale.setScalar(1); group.updateMatrixWorld(true);
      _box.setFromObject(group);
      if (_box.isEmpty()) return;
      _box.getCenter(_ctr);
      const rad = _box.getSize(_size).length() * 0.5 * 1.03, el = 20 * DEG, cam = snap.cam;
      cam.left = -rad; cam.right = rad; cam.top = rad; cam.bottom = -rad; cam.near = 0.1; cam.far = rad * 4;
      cam.position.set(_ctr.x, _ctr.y + Math.sin(el) * rad * 2, _ctr.z + Math.cos(el) * rad * 2);
      cam.lookAt(_ctr); cam.updateProjectionMatrix();
      snap.scene.add(group);
      renderer.setRenderTarget(snap.rt); renderer.clear(); renderer.render(snap.scene, cam);
      renderer.readRenderTargetPixels(snap.rt, 0, 0, SNAP, SNAP, snap.px);
      renderer.setRenderTarget(null);
      snap.scene.remove(group);
      const data = solidify(snap.px);
      if (!data) return;
      const tex = new T.DataTexture(data, SNAP, SNAP, T.RGBAFormat, T.UnsignedByteType);
      tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: false, alphaTest: 0.5, alphaToCoverage: true }));
      sp.scale.set(rad * 2, rad * 2, 1);
      sp.position.copy(_ctr).applyMatrix4(rec.matrix);
      sp.visible = false;
      scene.add(sp); rec.sprite = sp;
    }
    function dropSprite(rec) {
      if (!rec.sprite) return;
      scene.remove(rec.sprite); rec.sprite.material.map.dispose(); rec.sprite.material.dispose(); rec.sprite = null;
    }
    function mount(rec, group) {
      group.traverse((o) => {
        if (!o.isMesh) return;
        const see = o.material.transparent;
        o.castShadow = !see && !o.userData.noShadow; o.receiveShadow = !see;
      });
      group.position.copy(rec.origin); group.quaternion.copy(rec.quat); group.scale.setScalar(rec.sigma);
      if (flight && flight.kind === 'fx' && flight.type === 'pop' && flight.toRec === rec && !flight.jumped) group.scale.setScalar(rec.sigma * 0.001);
      scene.add(group);
      rec.mixers = mixersIn(group);
      const pre = presetOf(rec.def);
      rec.group = group; rec.state = 'live';
      cueNodes(rec, cur, -1);
      rec.animated = !!(pre && pre.update) || rec.mixers.length > 0 || (rec.def.objects || []).some((d) => Objects.moving(d) || (d.id && (cuedIds.has(d.id) || tweakedIds.has(d.id))));
      tweakNodes(rec, cur, -1);
      if (rec.sprite) rec.sprite.visible = false;
      poster(rec, group, rec.s);
      if (hooks.mounted) hooks.mounted(rec);
      dirty = true;
    }
    function load(rec) {
      if (rec.state !== 'cold') return;
      rec.state = 'loading';
      const token = ++rec.token;
      buildContent(rec).then((g) => { if (token !== rec.token) disposeTree(g); else mount(rec, g); },
        (err) => { console.error('Scene "' + rec.id + '" failed to build:', err); if (token === rec.token) rec.state = 'error'; });
    }
    function unload(rec, keepPicture = true) {
      if (rec.state === 'loading') { rec.token++; rec.state = 'cold'; return; }
      if (rec.state === 'error') { rec.state = 'cold'; return; }
      if (rec.state !== 'live') return;
      const g = rec.group;
      scene.remove(g);
      if (keepPicture && !rec.parent && !rec.sprite && rec.def.preview !== false) { poster(rec, g, 0); capture(rec, g); }
      disposeTree(g);
      rec.group = null; rec.state = 'cold'; rec.mixers = [];
      if (rec.sprite) rec.sprite.visible = true;
      dirty = true;
    }
    function dropScene(rec) { unload(rec, false); dropSprite(rec); }
    // Rebuild one scene's content after an edit; keeps the camera where it is.
    function reloadScene(rec) {
      const wasLive = rec.state === 'live' || rec.state === 'loading';
      unload(rec, false); dropSprite(rec);
      if (wasLive) load(rec);
      warm();
    }

    function wanted() {
      const want = new Set(), add = (r) => { for (let p = r; p; p = p.parent) want.add(p); };
      const around = editing ? [cur] : [cur - 1, cur, cur + 1];
      for (const i of around) if (stops[i] && stops[i].rec) add(stops[i].rec);
      if (stops[cur] && stops[cur].overview && stops[cur + 1] && stops[cur + 1].rec) add(stops[cur + 1].rec);
      if (flight) { (flight.plan || [flight.fromRec, flight.toRec]).forEach((r) => r && add(r)); }
      if (editing && editFocus) { add(editFocus); editFocus.children.forEach((c) => want.add(c)); }
      return want;
    }
    function syncWindow(unloadToo) {
      const want = wanted();
      for (const r of order) if (want.has(r)) load(r);
      if (unloadToo) [...order].reverse().forEach((r) => { if (!want.has(r)) unload(r); });   // children before parents
    }
    let warmTimer = 0;
    function warm() {
      clearTimeout(warmTimer);
      warmTimer = setTimeout(() => {
        if (flight || pointers.size || document.hidden) { warm(); return; }
        const r = roots.find((x) => !x.sprite && x.state === 'cold' && !x.warming && x.def.preview !== false);
        if (!r) return;
        r.warming = true;
        const token = r.token;
        buildContent(r).then((g) => {
          if (!r.sprite && r.state === 'cold' && token === r.token && S.get(r.id) === r) { poster(r, g, 0); capture(r, g); if (r.sprite) r.sprite.visible = true; dirty = true; }
          disposeTree(g);
        }).catch((err) => { console.error(err); r.def.preview = false; }).then(() => { r.warming = false; warm(); });
      }, 80);
    }

    /* ---------- camera ---------- */
    let W = 1, H = 1, box = { cx: 0, cy: 0, w: 0.6, h: 0.75, fov: 36 };
    let cur = 0, flight = null, dirty = true, spin = 0, editing = false, editFocus = null, hooks = {}, previewMotion = false, surround = true;
    // Events for add-ons (presenter tools, live follow): fly, land, deck, edit.
    const bus = {};
    // The 2D layer over the view (see overlay.js); made here if the page has none.
    let overlayEl = document.getElementById('overlay');
    if (!overlayEl) { overlayEl = document.createElement('div'); overlayEl.id = 'overlay'; overlayEl.className = 'overlay'; const pins = document.getElementById('pins'); stage.insertBefore(overlayEl, pins ? pins.nextSibling : null); }
    // In the editor, a stop can be framed exactly as it will be presented.
    let editPreview = false;
    const emit = (name, ...a) => (bus[name] || []).slice().forEach((fn) => { try { fn(...a); } catch (err) { console.error(err); } });
    // Where the caption sits moves the subject: shift.x/y ease toward the stop's layout.
    const shift = { x: 0, y: 0, tx: 0, ty: 0 };
    // Screen offset of the subject (fractions of the view) for each caption position; tall = phones.
    const CAPTION_SHIFT = { left: [0.15, -0.02], right: [-0.15, -0.02], center: [0, 0], bottom: [0, -0.13], top: [0, 0.1], hidden: [0, 0] };
    const CAPTION_SHIFT_TALL = { left: [0, -0.14], right: [0, -0.14], center: [0, 0], bottom: [0, -0.14], top: [0, 0.12], hidden: [0, 0] };
    function offsetOf(i) { const o = stops[i] && stops[i].def.offset; return Array.isArray(o) ? [+o[0] || 0, +o[1] || 0] : [0, 0]; }
    function captionOf(i) {
      const st = stops[i], c = (st && st.def.caption) || {};
      return { position: CAPTION_SHIFT[c.position] ? c.position : 'left', size: ['s', 'm', 'l', 'xl'].includes(c.size) ? c.size : 'm', align: c.align === 'center' ? 'center' : 'start' };
    }
    function aimShift(i) {
      const tall = W < 720 || W / H < 0.9, pos = captionOf(i).position;
      const [x, y] = editing && !editPreview ? [0, 0] : tall ? [0, 0] : offsetOf(i);
      shift.tx = x; shift.ty = y;
    }
    // The resting camera, in the frame of one scene (or the world for the overview).
    const rig = { rec: null, focus: new T.Vector3(), az: 0, el: 0.5, dist: 50, zoom: 1, lightAz: 0, h: 30, motion: null, mt: 0 };
    // What the camera shows this frame, in world space.
    const view = { T: new T.Vector3(), V: new T.Vector3(0, 10, 30), U: new T.Vector3(0, 1, 0), sigma: 1, h: 30, L: new T.Vector3(0, 1, 0), kick: 0 };

    function fit(radius) {
      const th = Math.tan(box.fov * DEG / 2);
      return radius / Math.min(th * box.h, th * camera.aspect * box.w);
    }
    // A stop as camera settings in its own scene's frame.
    function poseOf(i) {
      const st = stops[i];
      if (!st || !st.rec) {
        const v = Object.assign({ azimuth: 205, elevation: 44, zoom: 1 }, deck.overview);
        return { rec: null, focus: planCenter.clone(), az: v.azimuth * DEG, el: v.elevation * DEG, dist: fit(worldR) * 0.86 * v.zoom, lightAz: v.azimuth * DEG - 50 * DEG, h: worldR + 8 };
      }
      const r = st.rec, v = st.view;
      return { rec: r, focus: new T.Vector3(+v.focus[0] || 0, +v.focus[1] || 0, +v.focus[2] || 0), az: (+v.azimuth || 0) * DEG, el: clamp(+v.elevation || 0, -85, 89.5) * DEG,
               dist: fit(r.radius) * (+v.zoom || 1), lightAz: -50 * DEG, h: r.parent ? r.radius * 2.4 : spacing + r.plinthR + 3 };
    }
    const sph = (az, el, out = new T.Vector3()) => out.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    // Local camera settings → world view.
    function toWorld(p, out = {}) {
      const r = p.rec, q = r ? r.quat : null, s = r ? r.sigma : 1;
      out.T = (out.T || new T.Vector3()).copy(p.focus); if (r) out.T.applyMatrix4(r.matrix);
      out.V = sph(p.az, p.el, out.V || new T.Vector3()); if (q) out.V.applyQuaternion(q); out.V.multiplyScalar(p.dist * s);
      out.U = (out.U || new T.Vector3()).copy(Y); if (q) out.U.applyQuaternion(q);
      out.L = sph(p.lightAz, LIGHT_EL, out.L || new T.Vector3()); if (q) out.L.applyQuaternion(q);
      out.sigma = s; out.h = p.h * s; out.kick = 0;
      return out;
    }
    const _p = { focus: new T.Vector3() };
    function restingView() {
      const m = rig.motion, ramp = smooth(rig.mt / 1.6), ph = m ? TAU * rig.mt / Math.max(1, +m.period || 10) : 0;
      _p.rec = rig.rec; _p.focus.copy(rig.focus); _p.az = rig.az; _p.el = rig.el; _p.dist = rig.dist * rig.zoom; _p.lightAz = rig.lightAz; _p.h = rig.h;
      if (m && m.type === 'sweep') _p.az += (+m.angle || 30) / 2 * DEG * Math.sin(ph) * ramp;
      if (m && m.type === 'pan') { const d = (+m.distance || 1) / 2 * Math.sin(ph) * ramp; _p.focus.x += Math.cos(rig.az) * d; _p.focus.z -= Math.sin(rig.az) * d; }
      if (m && m.type === 'dolly') _p.dist *= 1 + (+m.amount || 0.2) * Math.sin(ph) * ramp;
      return toWorld(_p, view);
    }
    function setRig(p, motion) {
      rig.rec = p.rec; rig.focus.copy(p.focus); rig.az = wrap(p.az); rig.el = p.el; rig.dist = p.dist; rig.zoom = 1;
      rig.lightAz = p.lightAz; rig.h = p.h; rig.motion = motion || null; rig.mt = 0;
    }

    const prevUp = new T.Vector3(0, 1, 0), _f = new T.Vector3(), _u = new T.Vector3();
    function applyCamera() {
      const d = Math.max(1e-6, view.V.length()), s = view.sigma;
      camera.position.copy(view.T).add(view.V);
      // Keep "up" at right angles to the view; if they line up, hold the previous up so the picture never flips.
      _f.copy(view.V).multiplyScalar(-1 / d);
      _u.copy(view.U).addScaledVector(_f, -view.U.dot(_f));
      const ok = _u.length();
      const keep = _f.clone(); const pu = prevUp.clone().addScaledVector(keep, -prevUp.dot(keep));
      if (ok < 0.35 && pu.lengthSq() > 1e-6) _u.normalize().multiplyScalar(ok / 0.35).addScaledVector(pu.normalize(), 1 - ok / 0.35);
      if (_u.lengthSq() < 1e-8) _u.copy(pu.lengthSq() > 1e-6 ? pu : Y);
      _u.normalize(); prevUp.copy(_u);
      camera.up.copy(_u);
      camera.lookAt(view.T);
      camera.fov = box.fov + view.kick;
      const fogFar = d * 4.4 + 46 * s;
      camera.near = Math.max(1e-6, d * 0.03); camera.far = fogFar * 1.3 + d * 2;
      camera.setViewOffset(W, H, -shift.x * W, -shift.y * H, W, H);
      scene.fog.near = d * 1.15 + 4 * s; scene.fog.far = fogFar;
      const paint = routeMat.opacity * 0.85 * (1 - smooth((d - 40) / 45)) * (s < 0.5 ? 0 : 1);
      numerals.forEach((m) => { m.material.opacity = paint; m.visible = editing && paint > 0.01 && !routeHidden; });
      const h = view.h, sc = key.shadow.camera;
      key.target.position.copy(view.T);
      key.position.copy(view.T).addScaledVector(view.L, h * 3);
      key.target.updateMatrixWorld();
      sc.left = -h; sc.right = h; sc.top = h; sc.bottom = -h; sc.near = h * 0.02; sc.far = h * 5.5;
      sc.updateProjectionMatrix();
      key.shadow.normalBias = (h / 1024) * 2.2;
    }

    /* ---------- flights ---------- */
    const slerpDir = (a, b, t, out) => {
      const an = a.clone().normalize(), bn = b.clone().normalize(), dot = clamp(an.dot(bn), -1, 1);
      if (dot > 0.9999) return out.copy(an).lerp(bn, t).normalize();
      if (dot < -0.9999) { const ax = Math.abs(an.y) < 0.9 ? Y : new T.Vector3(1, 0, 0); const perp = new T.Vector3().crossVectors(an, ax).normalize(); return out.copy(an).applyAxisAngle(perp, Math.PI * t); }
      const q = new T.Quaternion().setFromUnitVectors(an, bn), id = new T.Quaternion();
      return out.copy(an).applyQuaternion(id.slerp(q, t));
    };
    const snapView = () => ({ T: view.T.clone(), V: view.V.clone(), U: view.U.clone(), L: view.L.clone(), sigma: view.sigma, h: view.h });

    // The top scene of a nested stack, seen from the side the camera is coming from.
    function rootView(r, fromPoint) {
      const focus = new T.Vector3(0, Math.min(1.15, r.radius * 0.4), 0), local = fromPoint.clone().applyMatrix4(r.inverse).sub(focus);
      const len = local.length() || 1;
      return { rec: r, focus, az: Math.atan2(local.x, local.z), el: clamp(Math.asin(clamp(local.y / len, -1, 1)), 8 * DEG, 40 * DEG),
               dist: fit(r.radius) * 1.1, lightAz: -50 * DEG, h: spacing + r.plinthR + 3 };
    }
    // Plan one leg of a flight from the current view to pose toP in scene toRec.
    function leg(f, fromRec, toRec, toP, allowLocal) {
      const from = snapView(), to = toWorld(toP, {});
      Object.assign(f, { from, to, toP, t: 0, fromRec, toRec, progress: 0, tween: null });
      if (f.type === 'direct') {
        // One straight, smooth move: no climbing, no aiming first.
        f.kind = 'travel'; f.lift = 0; f.rise = 0; f.kick = 0; f.pan = 0;
        const travel = from.T.distanceTo(to.T), d0 = from.V.length(), d1 = to.V.length();
        f.dur = clamp(0.9 + (travel / Math.max(d0, d1, 1e-6)) * 0.7 + Math.abs(Math.log(d1 / d0)) * 0.35, 0.8, 3);
      } else if (allowLocal && fromRec && toRec && fromRec === toRec && rig.rec === toRec) {
        // Same scene: glide the camera settings within the scene's own frame.
        f.kind = 'local';
        f.a = { focus: _p.focus.clone(), az: _p.az, el: _p.el, dist: _p.dist };
        f.b = { focus: toP.focus, az: f.a.az + wrap(toP.az - f.a.az), el: toP.el, dist: toP.dist };
        const travel = f.a.focus.distanceTo(f.b.focus) / Math.max(1e-6, toP.dist), zr = Math.abs(Math.log(f.b.dist / f.a.dist));
        f.dur = clamp(0.8 + travel * 0.9 + zr * 0.42 + Math.abs(f.b.az - f.a.az) * 0.25, 0.8, 2.6);
      } else if (fromRec && toRec && (isAncestor(fromRec, toRec) || isAncestor(toRec, fromRec) || common(fromRec, toRec))) {
        // Into, out of, or across a nested scene: swing round a pivot while changing scale.
        f.kind = 'swoop';
        f.dive = isAncestor(fromRec, toRec); f.rise = isAncestor(toRec, fromRec);
        const anc = common(fromRec, toRec);
        f.pivot = f.dive ? from.T.clone() : f.rise ? to.T.clone() : new T.Vector3(0, anc.radius * 0.4, 0).applyMatrix4(anc.matrix);
        f.a0 = from.T.clone().add(from.V).sub(f.pivot); f.a1 = to.T.clone().add(to.V).sub(f.pivot);
        const r0 = f.a0.length(), r1 = f.a1.length(), ang = f.a0.angleTo(f.a1);
        f.lift = 1;
        if (!f.dive && !f.rise) { const mid = fit(anc.radius) * anc.sigma; f.lift = Math.max(1, mid / Math.sqrt(r0 * r1)); }
        f.dur = clamp(1.3 + Math.abs(Math.log(r0 / Math.max(1e-9, r1))) * 0.34 + ang * 0.45, 1.4, 4.2);
      } else {
        // Across the floor: aim, travel, settle.
        f.kind = 'travel';
        const travel = from.T.distanceTo(to.T), d0 = from.V.length(), d1 = to.V.length(), zr = Math.log(d1 / d0);
        const hop = 1 - smooth(Math.abs(zr) / 1.1), far = clamp(travel / spacing, 0, 1);
        f.lift = travel * 0.26 * hop * Math.min(from.sigma, to.sigma);
        f.rise = 8 * DEG * hop * far; f.kick = 6 * far;
        f.pan = clamp(-zr / 1.6, -1, 1);
        f.dur = clamp(0.8 + (travel / Math.max(d0, d1, 1e-6)) * 0.9 + Math.abs(zr) * 0.42, 0.8, 3.2);
        if (f.type === 'swoop') {                                          // pull well up and away, then come down
          f.lift = Math.max(f.lift, (travel * 0.55 + (d0 + d1) * 0.7) * Math.min(from.sigma, to.sigma));
          f.rise = 22 * DEG; f.kick = Math.max(f.kick, 5); f.pan = 0;
          f.dur = Math.max(f.dur, 2.2);
        }
      }
      if (f.type === 'swoop' && f.kind === 'swoop') { f.lift = Math.max(f.lift, 2.4); f.dur = Math.max(f.dur, 2.4); }
      if (f.legs > 1) f.dur *= 0.8;
      if (f.length > 0) f.dur = f.length / f.legs;
      if (f.still) f.dur = 0.001;
    }
    // The transition used to reach stop index: its own, or when stepping back, the one of the stop being left.
    function transitionFor(index) {
      const src = index === cur - 1 && stops[cur] ? stops[cur] : stops[index];
      const t = (src && src.def.transition) || {};
      return { type: TRANSITIONS.includes(t.type) ? t.type : 'auto', duration: +t.duration > 0 ? +t.duration : 0 };
    }
    const fxEl = $('fx');
    function fxReset() {
      if (fxEl) fxEl.style.opacity = 0;
      if (flight && flight.kind === 'fx') [flight.fromRec, flight.toRec].forEach((r) => { if (r && r.group) r.group.scale.setScalar(r.sigma); });
    }
    function fly(index, o = {}) {
      index = clamp(index, 0, stops.length - 1);
      fxReset();
      const toP = poseOf(index), toRec = stops[index].rec;
      const fromRec = flight ? flight.finalRec : editing ? rig.rec : stops[cur] && stops[cur].rec;
      const tr = o.transition || (o.auto ? { type: 'auto' } : transitionFor(index));
      const f = { index, still: motionPref.matches || o.instant || tr.type === 'cut', finalRec: toRec, queue: [], type: tr.type, length: tr.duration || 0 };
      if (!f.still && FX_LENGTH[tr.type]) {
        // Fade, pop and turn: an effect around a cut, not a camera path.
        Object.assign(f, { kind: 'fx', from: snapView(), to: toWorld(toP, {}), toP, t: 0, fromRec, toRec, progress: 0, legs: 1, plan: [fromRec, toRec], jumped: false });
        f.dur = f.length || FX_LENGTH[tr.type];
        f.state = stops[index].state;
      } else {
        // Leaving one nested stack for another: climb out to its top, cross the floor, then dive in.
        const ra = fromRec ? chain(fromRec)[0] : null, rb = toRec ? chain(toRec)[0] : null;
        const camAt = view.T.clone().add(view.V);
        if (ra !== rb && tr.type !== 'direct' && !f.still) {
          if (fromRec && fromRec.parent) f.queue.push({ rec: ra, pose: rootView(ra, camAt) });
          if (toRec && toRec.parent) f.queue.push({ rec: rb, pose: rootView(rb, (ra ? ra.origin : camAt)) });
        }
        f.queue.push({ rec: toRec, pose: toP, last: true });
        f.legs = f.queue.length; f.plan = [fromRec, ...f.queue.map((q) => q.rec)];
        const first = f.queue.shift();
        leg(f, fromRec, first.rec, first.pose, first.last && !flight && tr.type === 'auto');
        if (fromRec === toRec && f.kind === 'local') f.tween = { rec: toRec, from: toRec.s, to: stops[index].state };
        if (fromRec === toRec && toRec && (f.kind === 'travel' || f.kind === 'swoop') && !f.still) f.tween = { rec: toRec, from: toRec.s, to: stops[index].state };
        if (toRec && !f.tween) { toRec.step = stops[index].state; toRec.s = toRec.sa = toRec.sb = toRec.step; if (toRec.group) poster(toRec, toRec.group, toRec.s); }
        if (f.tween) { toRec.step = f.tween.to; toRec.sa = f.tween.from; toRec.sb = f.tween.to; }
      }
      f.total = f.dur * f.legs;
      flight = f; spin = 0; cur = index;
      syncWindow(false);
      if (f.still && !o.instant) { stage.classList.add('cut'); setTimeout(() => stage.classList.remove('cut'), 160); }
      if (!o.quiet) showPanel(index, f.kind === 'fx' ? f.dur * 0.9 : f.total);
      else if (!editing) { clearTimeout(panelTimer); fillPanel(index); panel.classList.remove('out'); stage.dataset.mode = stops[index].overview ? 'overview' : 'scene'; }
      // The stop's 2D layer: shared items glide over the flight, new ones arrive with the caption.
      if (!editing) {
        const instant = o.instant || o.quiet || motionPref.matches, span = f.kind === 'fx' ? f.dur * 0.9 : (f.total || 0);
        Overlay.show(overlayEl, stops[index].def.overlay, instant ? { instant: true } : { morph: Math.max(0.5, span * 0.85), enterDelay: Math.max(0.18, span * 0.52) });
      }
      aimShift(index);
      aimSpot(index); aimMood(index);
      { const span = f.kind === 'fx' ? f.dur * 0.9 : (f.total || 0), inst = o.instant || editing || motionPref.matches;
        for (const r of order) if (r.group) { cueNodes(r, index, inst ? -1 : Math.max(0, span * 0.45)); tweakNodes(r, index, inst ? -1 : Math.max(0.6, span * 0.8)); } }
      if (o.instant || editing) { shift.x = shift.tx; shift.y = shift.ty; tickMood(0, true); }
      updateChrome();
      if (!editing) emit('fly', index, f.total || f.dur || 0);
      $('hint').classList.remove('show');
      if (hooks.stop) hooks.stop(index);
      dirty = true;
    }
    const setScale = (r, a) => { if (r && r.group) r.group.scale.setScalar(r.sigma * Math.max(0.001, a)); };
    function jump(f) {
      f.jumped = true;
      view.T.copy(f.to.T); view.V.copy(f.to.V); view.U.copy(f.to.U); view.L.copy(f.to.L); view.sigma = f.to.sigma; view.h = f.to.h; view.kick = 0;
      if (f.toRec) { f.toRec.step = f.state; f.toRec.s = f.toRec.sa = f.toRec.sb = f.state; if (f.toRec.group) poster(f.toRec, f.toRec.group, f.state); }
      setScale(f.fromRec, 1);
    }
    function tickFx(f, u) {
      f.progress = u < 0.5 ? 0 : 1;
      if (f.type === 'fade') {
        fxEl.style.opacity = u < 0.5 ? smooth(u * 2.2) : smooth((1 - u) * 2.2);
        if (u >= 0.5 && !f.jumped) jump(f);
      } else if (f.type === 'pop') {
        if (!f.jumped) { setScale(f.fromRec, 1 - backIn(clamp(u / 0.42, 0, 1))); if (u >= 0.45) { jump(f); setScale(f.toRec, 0.001); } }
        else setScale(f.toRec, backOut(clamp((u - 0.5) / 0.5, 0, 1)));
      } else if (f.type === 'turn') {
        if (!f.jumped) {
          // Stand still and whip round to face where the next stop is.
          const P = f.from.T.clone().add(f.from.V), d0 = f.from.T.clone().sub(P), d1 = f.to.T.clone().sub(P), e = ease(clamp(u / 0.55, 0, 1));
          slerpDir(d0, d1, e, _tmp);
          view.T.copy(P).addScaledVector(_tmp, d0.length()); view.V.copy(P).sub(view.T);
          slerpDir(f.from.U, Y, e, view.U);
          view.kick = 14 * Math.sin(Math.PI * clamp(u / 0.55, 0, 1));
          if (u >= 0.55) jump(f);
        } else {
          const e = smooth((u - 0.55) / 0.45);
          view.V.copy(f.to.V).multiplyScalar(1 + 0.14 * (1 - e)); view.kick = 6 * (1 - e);
        }
        fxEl.style.opacity = Math.max(0, 1 - Math.abs(u - 0.56) / 0.1) * 0.85;
      }
    }
    const _tmp = new T.Vector3(), _tmp2 = new T.Vector3();
    function tickFlight(dt) {
      const f = flight;
      f.t += dt;
      const u = clamp(f.t / f.dur, 0, 1), e = ease(u);
      f.progress = e;
      if (f.kind === 'fx') tickFx(f, u);
      else if (f.kind === 'local') {
        _p.rec = f.toRec; _p.focus.lerpVectors(f.a.focus, f.b.focus, e); _p.az = lerp(f.a.az, f.b.az, e); _p.el = lerp(f.a.el, f.b.el, e);
        _p.dist = Math.exp(lerp(Math.log(f.a.dist), Math.log(f.b.dist), e)); _p.lightAz = f.toP.lightAz; _p.h = f.toP.h;
        toWorld(_p, view);
        if (f.tween) f.tween.rec.s = lerp(f.tween.from, f.tween.to, e);
      } else if (f.kind === 'swoop') {
        const early = (k) => ease(clamp(u * k, 0, 1)), late = (k) => ease(clamp(u * k - (k - 1), 0, 1));
        const eDir = f.dive ? early(1.35) : f.rise ? late(1.35) : e, eR = f.dive ? late(1.3) : f.rise ? early(1.3) : e;
        f.progress = f.dive ? eR : f.rise ? eR : e;
        const r = Math.exp(lerp(Math.log(f.a0.length()), Math.log(f.a1.length()), eR)) * (1 + (f.lift - 1) * Math.sin(Math.PI * e));
        slerpDir(f.a0, f.a1, eDir, _tmp);
        const P = _tmp2.copy(f.pivot).addScaledVector(_tmp, r);
        view.T.lerpVectors(f.from.T, f.to.T, eR);
        view.V.copy(P).sub(view.T);
        slerpDir(f.from.U, f.to.U, eDir, view.U);
        slerpDir(f.from.L, f.to.L, eDir, view.L);
        view.sigma = Math.exp(lerp(Math.log(f.from.sigma), Math.log(f.to.sigma), eR));
        view.h = Math.exp(lerp(Math.log(f.from.h), Math.log(f.to.h), eR));
        view.kick = 3 * Math.sin(Math.PI * u);
        if (f.tween) f.tween.rec.s = lerp(f.tween.from, f.tween.to, e);
      } else {
        const lead = 1.12 + 0.75 * Math.abs(f.pan);
        const eT = ease(clamp(f.pan >= 0 ? u * lead : u * lead - (lead - 1), 0, 1)), arc = Math.sin(Math.PI * e);
        view.T.lerpVectors(f.from.T, f.to.T, eT);
        const len = Math.exp(lerp(Math.log(f.from.V.length()), Math.log(f.to.V.length()), e)) + f.lift * arc;
        slerpDir(f.from.V, f.to.V, e, view.V);
        slerpDir(f.from.U, f.to.U, e, view.U);
        view.V.addScaledVector(view.U, Math.sin(f.rise * arc)).normalize().multiplyScalar(len);
        slerpDir(f.from.L, f.to.L, e, view.L);
        view.sigma = Math.exp(lerp(Math.log(f.from.sigma), Math.log(f.to.sigma), e));
        view.h = Math.exp(lerp(Math.log(f.from.h), Math.log(f.to.h), e));
        view.kick = f.kick * Math.sin(Math.PI * u);
        if (f.tween) f.tween.rec.s = lerp(f.tween.from, f.tween.to, e);
      }
      if (u >= 1) {
        if (f.queue && f.queue.length) { const nx = f.queue.shift(); leg(f, f.toRec, nx.rec, nx.pose, false); }
        else land();
      }
    }
    function land() {
      const f = flight;
      if (f.kind === 'fx') { if (!f.jumped) jump(f); fxReset(); setScale(f.toRec, 1); }
      flight = null;
      setRig(f.toP, f.landHook ? null : stops[f.index].motion);
      if (f.landHook) { restingView(); syncWindow(true); if (hooks.landed) hooks.landed(cur); return; }
      if (f.tween) f.tween.rec.s = f.tween.to;
      restingView();
      syncWindow(true);
      warm();
      setHash();
      if (!hinted && stops[cur].rec && !editing) {
        $('hint').classList.add('show');
        setTimeout(() => $('hint').classList.remove('show'), 5200);
      }
      if (hooks.landed) hooks.landed(cur);
      if (!editing) emit('land', cur);
    }
    // Stops marked skip are left out of Next and Previous (the grid and numbers still reach them).
    const skipped = (i) => !!(stops[i] && stops[i].def.skip);
    function nextIndex(from) { for (let i = from + 1; i < stops.length; i++) if (!skipped(i)) return i; for (let i = 0; i <= from; i++) if (!skipped(i)) return i; return from; }
    function prevIndex(from) { for (let i = from - 1; i >= 0; i--) if (!skipped(i)) return i; return -1; }
    const next = () => fly(cur >= stops.length - 1 ? nextIndex(-1) : nextIndex(cur));
    const prev = () => { const p = prevIndex(cur); if (p >= 0) fly(p); };
    const chapterOf = (i) => { for (let k = i; k >= 0; k--) if (stops[k] && stops[k].def.chapter) return { name: stops[k].def.chapter, at: k }; return null; };
    function chapterJump(dir) {
      const here = chapterOf(cur), starts = stops.map((s2, k) => (s2.def.chapter ? k : -1)).filter((k) => k >= 0);
      if (!starts.length) return;
      if (dir > 0) { const n = starts.find((k) => k > cur); if (n != null) fly(n); }
      else { const base = here && here.at === cur ? cur - 1 : cur; const p = [...starts].reverse().find((k) => k <= base && k !== cur); fly(p != null ? p : 0); }
    }

    // How far the camera currently sits inside some scene nested in rec (0..1).
    function insideOf(rec) {
      const a = flight ? flight.fromRec : stops[cur] && stops[cur].rec, b = flight ? flight.toRec : a;
      const ins = (x) => (x && isAncestor(rec, x) ? 1 : 0);
      if (editing && editFocus) return ins(editFocus);
      return flight ? lerp(ins(a), ins(b), flight.progress || 0) : ins(b);
    }
    // How far the camera currently sits in rec itself or in a scene nested in it (0..1); onlyInside objects show by it.
    function withinOf(rec) {
      const a = flight ? flight.fromRec : stops[cur] && stops[cur].rec, b = flight ? flight.toRec : a;
      const ins = (x) => (x && (x === rec || isAncestor(rec, x)) ? 1 : 0);
      if (editing && editFocus) return ins(editFocus);
      return flight ? lerp(ins(a), ins(b), flight.progress || 0) : ins(b);
    }

    /* ---------- caption, counter, labels ---------- */
    let panelTimer = 0;
    const labelOf = (r) => r.def.label || (presetOf(r.def) || {}).label || r.id;
    function fillPanel(index) {
      const st = stops[index], kick = $('kicker'), num = document.createElement('span'), tag = document.createElement('span');
      num.className = 'num';
      if (st.overview) {
        num.textContent = routeRoots.length + (routeRoots.length === 1 ? ' place' : ' places');
        tag.textContent = st.def.kicker || 'Overview';
        $('title').textContent = st.def.title || deck.title || ''; $('body').textContent = st.def.body || deck.intro || '';
      } else {
        num.textContent = pad2(index + 1); tag.textContent = st.def.kicker || labelOf(st.rec);
        $('title').textContent = st.def.title || ''; $('body').textContent = st.def.body || '';
      }
      kick.replaceChildren(num, tag);
      const cap = captionOf(index);
      stage.dataset.cap = cap.position; panel.dataset.size = cap.size; panel.dataset.align = cap.align;
      panel.classList.toggle('empty', !$('title').textContent && !$('body').textContent);
    }
    function showPanel(index, dur) {
      clearTimeout(panelTimer);
      const overview = stops[index].overview;
      panel.classList.add('out');
      if (!overview) stage.dataset.mode = 'scene';
      panelTimer = setTimeout(() => { fillPanel(index); panel.classList.remove('out'); if (overview) stage.dataset.mode = 'overview'; }, motionPref.matches ? 0 : Math.max(180, dur * 520));
    }
    function updateChrome() {
      const last = cur === stops.length - 1;
      $('btnPrev').disabled = prevIndex(cur) < 0;
      const lastShown = nextIndex(cur) <= cur;
      $('nextLabel').textContent = cur === 0 && stops[0].overview ? 'Start' : last || lastShown ? 'Back to start' : 'Next';
      // Chapter marks on the progress line.
      const prog = $('bar').parentElement, marks = stops.map((s2, k) => (s2.def.chapter && k > 0 ? k : -1)).filter((k) => k > 0).join();
      if (prog.dataset.marks !== marks) {
        prog.dataset.marks = marks; prog.querySelectorAll('b').forEach((b) => b.remove());
        marks.split(',').filter(Boolean).forEach((k) => { const b = document.createElement('b'); b.style.left = (+k / Math.max(1, stops.length - 1) * 100) + '%'; b.title = stops[+k].def.chapter; prog.appendChild(b); });
      }
      $('count').textContent = pad2(cur + 1) + ' / ' + pad2(stops.length);
      $('bar').style.width = (stops.length > 1 ? cur / (stops.length - 1) * 100 : 0) + '%';
    }
    let pinsList = [];
    function drawPins() {
      const box = $('pins');
      box.replaceChildren();
      pinsList = routeRoots.map((r, i) => {
        const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span');
        b.type = 'button'; b.className = 'pin';
        n.textContent = pad2(i + 1); t.textContent = labelOf(r);
        b.setAttribute('aria-label', 'Go to ' + labelOf(r));
        b.append(n, t);
        b.addEventListener('click', () => { const j = stops.findIndex((s) => s.rec && chain(s.rec)[0] === r); if (j >= 0) fly(j); });
        box.appendChild(b);
        return { b, r };
      });
      sizePins();
    }
    const _v = new T.Vector3();
    let pinSize = 'full';
    function sizePins() {
      const o = poseOf(stops.findIndex((s) => s.overview) >= 0 ? stops.findIndex((s) => s.overview) : -1);
      const gap = spacing * (H / 2) / (o.dist * Math.tan(box.fov * DEG / 2)) * Math.sin(o.el);
      pinSize = gap < 38 ? 'mini' : gap < 84 || W < 720 ? 'compact' : 'full';
      $('pins').dataset.size = pinSize;
    }
    function placePins() {
      const mini = pinSize === 'mini', anchor = mini ? ') translate(-50%,-50%)' : ') translate(-50%,-100%)';
      pinsList.forEach(({ b, r }) => {
        _v.set(r.planX, mini ? 1.2 : Math.min(3.9, r.radius * 1.3), r.planZ).project(camera);
        b.style.transform = 'translate(' + ((_v.x * 0.5 + 0.5) * W).toFixed(1) + 'px,' + ((-_v.y * 0.5 + 0.5) * H).toFixed(1) + 'px' + anchor;
        b.style.visibility = _v.z < 1 ? 'visible' : 'hidden';
      });
    }
    let readoutWas = '';
    function drawReadout() {
      const st = stops[cur], deg = (a) => String(Math.round(((a / DEG) % 360 + 360) % 360) % 360).padStart(3, '0');
      const r = editing ? rig.rec : st && st.rec;
      const ch = !editing && chapterOf(cur);
      const text = (ch ? ch.name + ' · ' : '') + (!r ? 'Plan · view ' + deg(rig.az) : chain(r).map(labelOf).join(' › ') + ' · view ' + deg(rig.az));
      if (text !== readoutWas) { $('readout').textContent = text; readoutWas = text; }
    }

    const nameOf = (i) => (i === 0 ? 'start' : 'stop-' + (i + 1));
    function indexOf(hash) { const m = /^#?stop-(\d+)$/.exec(hash || ''); return m ? clamp(+m[1] - 1, 0, stops.length - 1) : 0; }
    function setHash() { if (editing) return; try { const h = '#' + nameOf(cur); if (location.hash !== h) location.replace(h); } catch (err) { /* sandboxed */ } }
    window.addEventListener('hashchange', () => { if (editing || /^#edit$/.test(location.hash)) return; const i = indexOf(location.hash); if (i !== cur) fly(i); });

    /* ---------- input ---------- */
    const pointers = new Map(), ZMIN = 0.45, ZMAX = 1.7;
    let drag = null, pinch = null, lastMove = 0, hinted = false;
    canvas.addEventListener('pointerdown', (e) => {
      if (hooks.blockPointer && hooks.blockPointer(e)) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      spin = 0;
      if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, t0: performance.now(), moved: 0, pan: editing && (e.button === 2 || e.button === 1 || e.shiftKey) };
      else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = null; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: rig.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
    });
    canvas.addEventListener('contextmenu', (e) => { if (editing) e.preventDefault(); });
    canvas.addEventListener('pointermove', (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        if (!flight) {
          rig.zoom = clamp(pinch.zoom * pinch.d / (Math.hypot(a.x - b.x, a.y - b.y) || 1), editing ? 0.02 : ZMIN, editing ? 20 : ZMAX);
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;                // editor: two fingers also slide the view
          if (editing) panBy(mx - pinch.mx, my - pinch.my);
          pinch.mx = mx; pinch.my = my; dirty = true;
        }
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX; drag.y = e.clientY;
      if (flight || drag.moved < 5) return;
      if (drag.pan) { panBy(dx, dy); return; }                            // editor: slide the focus point
      const da = -dx / W * Math.PI * 1.2;
      rig.az += da;
      if (editing) rig.el = clamp(rig.el + dy / H * Math.PI * 0.8, -80 * DEG, 89.5 * DEG);
      else spin = clamp(lerp(spin, da / Math.max(0.008, (now - lastMove) / 1000), 0.6), -7, 7);
      lastMove = now; dirty = true;
      if (!hinted) { hinted = true; $('hint').classList.remove('show'); }
    });
    function panBy(dx, dy) {                                              // slide the focus point with the screen
      const d = rig.dist * rig.zoom * 2 * Math.tan(box.fov * DEG / 2) / H;
      rig.focus.x -= (Math.cos(rig.az) * dx - Math.sin(rig.el) * Math.sin(rig.az) * dy) * d;
      rig.focus.z -= (-Math.sin(rig.az) * dx - Math.sin(rig.el) * Math.cos(rig.az) * dy) * d;
      rig.focus.y += Math.cos(rig.el) * dy * d;
      dirty = true;
    }
    const release = (e) => {
      if (!pointers.delete(e.pointerId)) return;
      if (pointers.size < 2) pinch = null;
      if (drag && pointers.size === 0) {
        const now = performance.now();
        if (e.type === 'pointerup' && drag.moved < 6 && now - drag.t0 < 450) tap(e.clientX, e.clientY, e);
        if (now - lastMove > 90 || editing) spin = 0;
        drag = null;
      } else if (pointers.size === 1) { const q = [...pointers.values()][0]; drag = { x: q.x, y: q.y, t0: 0, moved: 99 }; }
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (flight) return;
      rig.zoom = clamp(rig.zoom * Math.exp(e.deltaY * 0.0012), editing ? 0.02 : ZMIN, editing ? 20 : ZMAX); dirty = true;
    }, { passive: false });
    // Double-click a spot to glide in on it; double-click empty space (or R) to go back.
    let peek = null;
    canvas.addEventListener('dblclick', (e) => {
      if (editing || flight) return;
      const groups = [...onStage()].filter((r) => r.state === 'live' && r.group).map((r) => r.group);
      const hit = rayAt(e.clientX, e.clientY).intersectObjects(groups, true).find((h) => h.object.visible);
      if (!hit) { peek = null; fly(cur, { transition: { type: 'direct', duration: 0.9 } }); return; }
      const local = hit.point.clone();
      if (rig.rec) local.applyMatrix4(rig.rec.matrix.clone().invert());
      peek = { t: 0, f0: rig.focus.clone(), f1: local, z0: rig.zoom, z1: Math.max(0.18, rig.zoom * 0.45) };
      spin = 0; dirty = true;
    });
    function tickPeek(dt) {
      if (!peek) return;
      peek.t = Math.min(1, peek.t + dt / 0.9);
      const u = smooth(peek.t);
      rig.focus.lerpVectors(peek.f0, peek.f1, u); rig.zoom = lerp(peek.z0, peek.z1, u);
      if (peek.t >= 1) peek = null;
      dirty = true;
    }

    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function rayAt(x, y) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray;
    }
    // Objects with a link: { stop: n } flies there, { url } opens a page, { note } shows a card.
    function linkAt(x, y) {
      const groups = [];
      for (const r of onStage()) if (r.state === 'live' && r.group && (r.def.objects || []).some((d) => d.link)) groups.push(r.group);
      if (!groups.length) return null;
      for (const h of rayAt(x, y).intersectObjects(groups, true)) {
        for (let o = h.object; o; o = o.parent) if (o.userData && o.userData.isObject) { const d = o.userData.def; if (d.link && o.userData.mover.visible) return d; break; }
        break;
      }
      return null;
    }
    function follow(d) {
      const l = d.link;
      if (+l.stop >= 1) fly(clamp(+l.stop - 1, 0, stops.length - 1));
      else if (typeof l.url === 'string' && /^https:\/\//.test(l.url)) { try { window.open(l.url, '_blank', 'noopener'); } catch (err) { toast(l.url, 6000); } }
      if (l.note) emit('note', d);
      emit('link', d);
    }
    let hoverAt = 0;
    canvas.addEventListener('pointermove', (e) => {
      if (editing || e.pointerType === 'touch' || pointers.size) return;
      const now = performance.now(); if (now - hoverAt < 90) return; hoverAt = now;
      canvas.style.cursor = linkAt(e.clientX, e.clientY) ? 'pointer' : '';
    });
    const floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    function tap(x, y, e) {
      if (editing) { if (hooks.tap) hooks.tap(x, y, e); return; }
      const ln = linkAt(x, y);
      if (ln) { follow(ln); return; }
      // The place clicked: its plinth if it stands on one, else its spot on the ground (plinths are opt-in).
      const ray = rayAt(x, y), hit = ray.intersectObject(plinths, false)[0], g = ray.ray.intersectPlane(floorPlane, new T.Vector3());
      const r = hit ? plinths.userData.recs[hit.instanceId] : g && roots.find((q) => Math.hypot(g.x - q.planX, g.z - q.planZ) < q.plinthR);
      if (!r) return;
      if (stops[cur].rec && chain(stops[cur].rec)[0] === r) return;
      const j = stops.findIndex((s) => s.rec && chain(s.rec)[0] === r);
      if (j >= 0) fly(j);
    }

    // Stats show in the preview only, when the editor's File menu asks for them.
    let statsWanted = false;
    function setStats(on) { statsWanted = !!on; syncStats(); }
    function syncStats() { const el = $('stats'), on = statsWanted && !editing; el.hidden = !on; if (on) drawStats(); }
    function toggleFull() {
      try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* not allowed */ }
    }
    $('btnNext').addEventListener('click', next);
    $('btnPrev').addEventListener('click', prev);
    $('btnFull').addEventListener('click', toggleFull);
    if (!document.fullscreenEnabled) $('btnFull').hidden = true;
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (editing) return;
      const onButton = e.target instanceof Element && e.target.closest('button');
      switch (e.key) {
        case 'ArrowRight': case 'PageDown': if (e.shiftKey) spin = -1.8; else next(); break;
        case 'ArrowLeft': case 'PageUp': if (e.shiftKey) spin = 1.8; else prev(); break;
        case ' ': case 'Enter': if (onButton) return; if (e.shiftKey) prev(); else next(); break;
        case 'Home': fly(0); break;
        case 'End': fly(stops.length - 1); break;
        case 'r': case 'R': peek = null; fly(cur); break;
        case ']': chapterJump(1); break;
        case '[': chapterJump(-1); break;
        case 'f': case 'F': toggleFull(); break;
        default: return;
      }
      e.preventDefault();
    });

    /* ---------- messages ---------- */
    let toastTimer = 0;
    function toast(text, ms = 4200) {
      const el = $('toast');
      el.textContent = text; el.classList.add('show');
      clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
    }
    if (kit.onModelError) kit.onModelError((msg) => toast(msg, 7000));

    /* ---------- layout of the page ---------- */
    function resize() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W || !H) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      const tall = W < 720 || W / H < 0.9;
      box = editing && !editPreview ? { cx: 0, cy: 0, w: 0.8, h: 0.8, fov: 40 } : tall ? { cx: 0, cy: -0.14, w: 0.84, h: 0.5, fov: 60 } : { cx: 0.15, cy: -0.02, w: 0.56, h: 0.74, fov: 36 };
      if (!flight && !editing) { const p = poseOf(cur); rig.dist = p.dist; }
      if (typeof stops !== 'undefined' && stops.length) { aimShift(cur); shift.x = shift.tx; shift.y = shift.ty; }
      sizePins();
      dirty = true;
    }
    new ResizeObserver(resize).observe(canvas);

    /* ---------- main loop ---------- */
    let last = performance.now(), frames = 0, fps = 0, fpsAt = last, info = { calls: 0, tris: 0 }, loadingShown = false;
    // Preview-only readout: what the deck holds, what this frame costs, and a rough sense of the
    // computer the exported file will need (from the heaviest moment seen while previewing).
    const peakSeen = { tris: 0, calls: 0, tex: 0 };
    let deckBytes = 0, deckBytesAt = null;
    function drawStats() {
      const tex = renderer.info.memory.textures;
      if (fps > 0) { peakSeen.tris = Math.max(peakSeen.tris, info.tris); peakSeen.calls = Math.max(peakSeen.calls, info.calls); }
      peakSeen.tex = Math.max(peakSeen.tex, tex);
      if (deckBytesAt !== deck) { try { deckBytes = new Blob([JSON.stringify(deck)]).size; } catch (err) { deckBytes = 0; } deckBytesAt = deck; }
      const objs = (deck.scenes || []).reduce((n, sc) => n + (sc.objects || []).length, 0);
      const models = (deck.scenes || []).reduce((n, sc) => n + (sc.objects || []).filter((o) => o.type === 'model' || o.type === 'image').length, 0);
      const els = (deck.stops || []).reduce((n, st) => n + (st.overlay || []).length, 0);
      const k = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n));
      const kb = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
      const t = peakSeen.tris, c = peakSeen.calls;
      const need = t < 300e3 && c < 200 ? 'any recent phone, tablet or laptop' : t < 1.2e6 && c < 600 ? 'a typical laptop (older phones may stutter)' : 'a computer with a good graphics card';
      const row = (a, b) => a.padEnd(15) + b;
      $('stats').textContent = [
        'IN THIS DECK',
        row('scenes', String((deck.scenes || []).length)), row('stops', String(stops.length)), row('3D objects', objs + (models ? '  (' + models + ' files)' : '')),
        row('on-screen', els + ' elements'), row('deck data', kb(deckBytes)),
        '', 'RIGHT NOW',
        row('drawing', fps > 0 ? fps + ' fps' : 'still'), row('triangles', k(info.tris)), row('draw calls', String(info.calls)), row('textures', String(tex)),
        row('scenes loaded', order.filter((r) => r.state === 'live').length + ' of ' + order.length),
        '', 'HEAVIEST SO FAR',
        row('triangles', k(t)), row('draw calls', String(c)),
        row('runs well on', ''), '  ' + need,
      ].join('\n');
    }
    function onStage() {
      const set = new Set(), add = (r) => { for (let p = r; p; p = p.parent) set.add(p); };
      // A scene nested in the one on stage draws inside it while loaded, so it animates too (its onlyInside words hide).
      const kids = (r) => { for (const c of (r && r.children) || []) { set.add(c); kids(c); } };
      if (editing) { add(rig.rec); if (editFocus) { add(editFocus); editFocus.children.forEach((c) => set.add(c)); } }
      else { const here = stops[cur] && stops[cur].rec; add(here); kids(here); if (flight) { add(flight.fromRec); add(flight.toRec); kids(flight.fromRec); kids(flight.toRec); } }
      return set;
    }
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (flight) { tickFlight(dt); dirty = true; peek = null; }
      else {
        tickPeek(dt);
        const moving = rig.motion && (editing ? previewMotion : !motionPref.matches);   // a preview in the editor plays even with reduced motion
        if (moving) {
          rig.mt += dt;
          if (rig.motion.type === 'orbit') rig.az += (+rig.motion.speed || 6) * DEG * dt * smooth(rig.mt / 1.6);
          dirty = true;
        } else if (rig.mt) { rig.mt = 0; dirty = true; }
        if (!pointers.size && Math.abs(spin) > 0.002) { rig.az += spin * dt; spin *= Math.exp(-dt * 4.2); dirty = true; }
        if (dirty) restingView();
      }
      if (Math.abs(shift.tx - shift.x) + Math.abs(shift.ty - shift.y) > 1e-4) {
        const k = 1 - Math.exp(-dt * 3.2);
        shift.x += (shift.tx - shift.x) * k; shift.y += (shift.ty - shift.y) * k; dirty = true;
      }
      for (const r of onStage()) {
        if (r.state !== 'live' || !(r.animated || stateful.has(r.id))) continue;
        tickCues(r, dt);
        r.t += dt;
        runUpdate(r, r.group, { t: r.t, dt, s: r.s, sa: r.sa, sb: r.sb, step: r.step, k: kit, inside: insideOf(r), within: withinOf(r) });
        for (const mx of r.mixers) mx.update(dt);
        dirty = true;
      }
      for (const r of order) if (r.spot || r.spotTo) applySpot(r, dt, false);
      tickMood(dt, false);
      const c = stops[cur] && stops[cur].rec, waiting = !!(c && c.state === 'loading');
      if (waiting !== loadingShown) { loadingShown = waiting; $('loading').classList.toggle('show', waiting); }
      if (dirty) {
        dirty = false;
        for (const r of order) {
          if (r.group) r.group.visible = !editing || surround || !rig.rec || !isAncestor(r, rig.rec);
        }
        applyCamera();
        renderer.render(scene, camera);
        info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
        frames++;
        if (!editing && (flight || stage.dataset.mode === 'overview')) placePins();
        drawReadout();
        if (hooks.rendered) hooks.rendered();
        if (bus.frame) emit('frame', canvas);
      }
      if (now - fpsAt >= 500) { fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; if (!$('stats').hidden) drawStats(); }
    }

    /* ---------- go ---------- */
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { dirty = true; });
    document.addEventListener('visibilitychange', () => { dirty = true; });
    new MutationObserver(themeChanged).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    if (scheme.addEventListener) scheme.addEventListener('change', themeChanged); else if (scheme.addListener) scheme.addListener(themeChanged);

    // deck.theme: { mode: 'auto' | 'light' | 'dark', accent: '#hex', background: '#hex', font: 'name' }
    const FONT_PAIRS = {
      bricolage: null,
      inter: ['Inter:wght@400..800', '"Inter", system-ui, sans-serif'],
      grotesk: ['Space+Grotesk:wght@400..700', '"Space Grotesk", system-ui, sans-serif'],
      serif: ['Fraunces:opsz,wght@9..144,400..800', '"Fraunces", Georgia, serif'],
      playfair: ['Playfair+Display:wght@400..800', '"Playfair Display", Georgia, serif'],
      rounded: ['Nunito:wght@400..800', '"Nunito", system-ui, sans-serif'],
    };
    const hexOk = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
    function applyTheme(th = {}) {
      const r = document.documentElement, st = r.style;
      if (th.mode === 'light' || th.mode === 'dark') r.dataset.theme = th.mode; else delete r.dataset.theme;
      const set = (n, v) => { if (v) st.setProperty(n, v); else st.removeProperty(n); };
      set('--accent', hexOk(th.accent) ? th.accent : '');
      set('--accent-ink', hexOk(th.accent) ? 'color-mix(in srgb, ' + th.accent + ' 78%, var(--ink))' : '');
      if (hexOk(th.background)) {
        const c = new T.Color(th.background), lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
        set('--bg', th.background); set('--bg-rgb', [c.r, c.g, c.b].map((x) => Math.round(x * 255)).join(' '));
        if (!th.mode || th.mode === 'auto') r.dataset.theme = lum > 0.45 ? 'light' : 'dark';
      } else { set('--bg', ''); set('--bg-rgb', ''); }
      grid.visible = th.grid !== false;
      routeHidden = th.route === false; if (route) route.visible = !routeHidden; numerals.forEach((m) => { m.userData.hide = routeHidden; });
      const pair = FONT_PAIRS[th.font];
      if (pair) {
        const id = 'wp-font-' + th.font;
        if (!document.getElementById(id)) { const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + pair[0] + '&display=swap'; document.head.appendChild(l); }
        set('--font-display', pair[1]); set('--font-body', pair[1]);
      } else { set('--font-display', ''); set('--font-body', ''); }
    }
    /* ---------- older decks: captions become text on the screen, state-based appearing becomes per-stop show/hide ---------- */
    const CAP_OFFSET = { left: [0.15, -0.02], right: [-0.15, -0.02], bottom: [0, -0.13], top: [0, 0.1] };
    function migrate(d) {
      if (!d || !Array.isArray(d.stops)) return d;
      if (!Array.isArray(d.textStyles)) d.textStyles = JSON.parse(JSON.stringify(Overlay.DEFAULT_STYLES));
      const rid = () => 'o' + Math.random().toString(36).slice(2, 8);
      // Captions (kicker / title / body in one of six places) → text boxes with styles.
      d.stops.forEach((st) => {
        if (st.kicker == null && st.title == null && st.body == null && !st.caption) return;
        const c = st.caption || {}, pos = c.position || 'left', size = { s: 0.72, m: 1, l: 1.3, xl: 1.7 }[c.size] || 1;
        if (st.title && !st.name) st.name = st.title;
        if (pos !== 'hidden') {
          const box = { left: [4, 36, 'end'], right: [60, 36, 'end'], bottom: [4, 92, 'end'], top: [4, 50, 12], center: [18, 64, 'mid'] }[pos] || [4, 36, 'end'];
          const [x, w] = box, align = pos === 'center' || c.align === 'center' ? 'center' : undefined;
          const tSize = 5.6 * size, perLine = Math.max(8, (w * 1.7) / (tSize * 0.56)), tLines = Math.max(1, Math.ceil(String(st.title || '').length / perLine));
          const bLines = Math.max(1, Math.ceil(String(st.body || '').length / ((w * 1.7) / (2.1 * 0.5))));
          const hKick = 3.4, hTitle = tLines * tSize * 1.08 + tSize * 0.8, hBody = st.body ? bLines * 2.1 * 1.5 + 2.1 * 0.8 : 0, total = hKick + hTitle + hBody;
          let y = box[2] === 'end' ? 84 - total : box[2] === 'mid' ? 50 - total / 2 : box[2];
          const items = [];
          const label = st.kicker != null ? st.kicker : '';
          if (label) { items.push({ id: rid(), type: 'text', style: 'label', x, y, w, h: hKick, text: label, align, glow: true }); }
          y += hKick;
          if (st.title) items.push({ id: rid(), type: 'text', style: 'title', x, y, w, h: hTitle, text: st.title, align, glow: true, size: size !== 1 ? +(5.6 * size).toFixed(2) : undefined });
          y += hTitle;
          if (st.body) items.push({ id: rid(), type: 'text', style: 'body', x, y, w, h: hBody, text: st.body, align, glow: true });
          st.overlay = items.concat(st.overlay || []);
          if (CAP_OFFSET[pos] && !st.offset) st.offset = CAP_OFFSET[pos].slice();
        }
        delete st.kicker; delete st.title; delete st.body; delete st.caption;
      });
      // Objects that appeared or left at a "state" → shown or hidden from a given stop.
      (d.scenes || []).forEach((sc) => (sc.objects || []).forEach((o) => {
        const from = o.appear && o.appear.from != null ? +o.appear.from : null, until = o.until != null && o.until !== '' ? +o.until : null;
        if (from == null && until == null) return;
        if (!o.id) o.id = rid();
        const style = (o.appear && o.appear.style) || 'grow', out = o.exit || style;
        const vis = (s) => (from == null || s >= from) && (until == null || s <= until);
        let prev = vis(0), any = false;
        d.stops.forEach((st) => {
          if (st.scene !== sc.id) return;
          const v = vis(+st.state || 0);
          if (v !== prev || (!any && !v)) { st.cues = Object.assign({}, st.cues, { [o.id]: { show: v, style: v ? style : out } }); any = true; }
          prev = v;
        });
        delete o.appear; delete o.until; delete o.exit;
      }));
      // Keyframes that built up from state to state → each state's own numbers.
      (d.scenes || []).forEach((sc) => {
        const pre = presetOf(sc);
        (sc.objects || []).forEach((o) => {
          if (!Array.isArray(o.keys)) return;
          const keys = o.keys.filter((k) => k && k.at > 0).sort((a, b) => a.at - b.at);
          delete o.keys;
          if (!keys.length) return;
          const last = Math.max(keys[keys.length - 1].at, ((pre && pre.states) || 1) - 1);
          const cur = { position: (o.position || [0, 0, 0]).slice(), rotation: (o.rotation || [0, 0, 0]).slice(), scale: (o.scale || [1, 1, 1]).slice() };
          o.states = o.states || {};
          for (let k = 1; k <= last; k++) {
            const key = keys.find((x) => x.at === k);
            if (key) ['position', 'rotation', 'scale'].forEach((f) => { if (key[f]) cur[f] = key[f].slice(); });
            const v = {};
            ['position', 'rotation', 'scale'].forEach((f) => { const base = o[f] || (f === 'scale' ? [1, 1, 1] : [0, 0, 0]); if (cur[f].some((x, c) => Math.abs((+x || 0) - (+base[c] || 0)) > 1e-6)) v[f] = cur[f].slice(); });
            if (Object.keys(v).length) o.states[k] = Object.assign(o.states[k] || {}, v);
          }
          if (!Object.keys(o.states).length) delete o.states;
        });
      });
      // Shown/hidden switches that carried from stop to stop → hidden in a state, plus single-stop exceptions.
      if (d.stops.some((st) => st.cues)) {
        const oldVis = (i, scId, id) => {
          let first = null;
          for (const st of d.stops) if (st.scene === scId && st.cues && st.cues[id]) { first = st.cues[id]; break; }
          let out = { show: first ? !first.show : true, style: null };
          for (let j = 0; j <= i; j++) { const st = d.stops[j]; if (st.scene === scId && st.cues && st.cues[id]) out = { show: !!st.cues[id].show, style: st.cues[id].style || null }; }
          return out;
        };
        (d.scenes || []).forEach((sc) => (sc.objects || []).forEach((o) => {
          if (!o.id || !d.stops.some((st) => st.cues && st.cues[o.id])) return;
          const at = [], tally = {};
          d.stops.forEach((st, i) => {
            if (st.scene !== sc.id) return;
            const k = Math.max(0, Math.round(+st.state || 0)), v = oldVis(i, sc.id, o.id);
            at.push({ st, k, v }); (tally[k] = tally[k] || [0, 0])[v.show ? 0 : 1]++;
            const c = st.cues && st.cues[o.id];
            if (c && c.style) { if (c.show && !o.appear) o.appear = { style: c.style }; if (!c.show && !o.exit) o.exit = c.style; }
          });
          Object.entries(tally).forEach(([k, [shown, hidden]]) => { if (hidden > shown) { o.states = o.states || {}; o.states[k] = Object.assign({}, o.states[k], { hidden: true }); } });
          at.forEach(({ st, k, v }) => {
            const inState = !(o.states && o.states[k] && o.states[k].hidden);
            if (v.show !== inState) st.tweaks = Object.assign({}, st.tweaks, { [o.id]: Object.assign({}, st.tweaks && st.tweaks[o.id], { hidden: !v.show }) });
          });
        }));
        d.stops.forEach((st) => { delete st.cues; });
      }
      return d;
    }
    /* Scene states and per-stop tweaks.
       A scene has states (templates): in each, every object is shown or hidden and sits somewhere
       (o.states[k] = { hidden, position, rotation, scale }; the first state is the object's own numbers).
       A stop picks a state, and may tweak single objects for that stop only (st.tweaks[id] =
       { hidden, style, position, rotation, scale }). A scene keeps the look of its latest stop while the
       talk is elsewhere; before its first stop it looks the way that first stop will. */
    let cueCache = new Map(), cuedIds = new Set(), tweakedIds = new Set(), objIndex = new Map(), stateful = new Set();
    function indexCues() {
      cueCache = new Map(); cuedIds = new Set(); tweakedIds = new Set(); objIndex = new Map(); stateful = new Set();
      (deck.scenes || []).forEach((sc) => (sc.objects || []).forEach((o) => {
        if (o.states) stateful.add(sc.id);
        if (!o.id) return;
        objIndex.set(sc.id + '|' + o.id, o);
        if (o.states && Object.values(o.states).some((v) => v && v.hidden)) cuedIds.add(o.id);
      }));
      (deck.stops || []).forEach((st) => Object.entries(st.tweaks || {}).forEach(([id, t]) => {
        if (!t) return;
        if (st.scene) stateful.add(st.scene);
        if (t.hidden != null) cuedIds.add(id);
        if (t.position || t.rotation || t.scale) tweakedIds.add(id);
      }));
    }
    function stateCount(sceneId) {
      const sc = (deck.scenes || []).find((x) => x.id === sceneId); if (!sc) return 1;
      const pre = presetOf(sc);
      let n = Math.max(1, (pre && pre.states) || 1, (sc.states || []).length);
      (sc.objects || []).forEach((o) => Object.keys(o.states || {}).forEach((k) => { n = Math.max(n, +k + 1); }));
      (deck.stops || []).forEach((st) => { if (st.scene === sceneId) n = Math.max(n, (+st.state || 0) + 1); });
      return n;
    }
    function stopFor(i, sceneId) {
      const list = deck.stops || [];
      for (let j = Math.min(i, list.length - 1); j >= 0; j--) if (list[j].scene === sceneId) return list[j];
      for (let j = Math.max(0, i + 1); j < list.length; j++) if (list[j].scene === sceneId) return list[j];
      return null;
    }
    function stateHidden(sceneId, id, k) { const o = objIndex.get(sceneId + '|' + id); return !!(o && o.states && o.states[k] && o.states[k].hidden); }
    function visFor(i, sceneId, id) {
      const key = i + '|' + sceneId + '|' + id;
      if (cueCache.has(key)) return cueCache.get(key);
      const st = stopFor(i, sceneId), k = st ? Math.max(0, Math.round(+st.state || 0)) : 0;
      const tw = st && st.tweaks && st.tweaks[id], inState = !stateHidden(sceneId, id, k);
      const out = { show: tw && tw.hidden != null ? !tw.hidden : inState, inState, state: k, tweaked: !!(tw && tw.hidden != null), style: (tw && tw.style) || null };
      cueCache.set(key, out);
      return out;
    }
    function tweakFor(i, sceneId, id) {
      const st = stopFor(i, sceneId), t = st && st.tweaks && st.tweaks[id];
      return t && (t.position || t.rotation || t.scale) ? t : null;
    }
    let cueAll = false;     // the editor is working on a scene: show its state; ghost what that state hides
    function cueNodes(rec, index, wait) {
      for (const n of (rec.group && rec.group.userData.nodes) || []) {
        const id = n.userData.def.id;
        if (!id || !cuedIds.has(id)) { delete n.userData.cue; continue; }
        if (cueAll) {
          const show = !stateHidden(rec.id, id, Math.max(0, Math.round(rec.step || 0)));
          n.userData.cue = { amt: show ? 1 : 0, to: show ? 1 : 0, style: null, wait: 0, ghost: !show };
          continue;
        }
        const v = visFor(index, rec.id, id), to = v.show ? 1 : 0;
        const c = n.userData.cue && !n.userData.cue.ghost ? n.userData.cue : (n.userData.cue = { amt: to, to, style: v.style, wait: 0 });
        if (c.to !== to) { c.to = to; c.style = v.style; c.wait = wait; }
        if (wait < 0) { c.amt = to; c.wait = 0; c.style = v.style; }
      }
    }
    // Per-stop moves: each node glides from wherever it is to the stop's numbers (or back to the scene's own).
    function tweakNodes(rec, index, dur) {
      for (const n of (rec.group && rec.group.userData.nodes) || []) {
        const id = n.userData.def.id;
        const want = id && !cueAll ? tweakFor(index, rec.id, id) : null, tw = n.userData.tw;
        if (!tw && !want) continue;
        if (!tw) { n.userData.tw = { a: null, b: want, t: dur > 0 ? 0 : 1, dur: Math.max(0.3, dur), last: null }; rec.animated = true; continue; }
        if (tw.b !== want) { tw.a = tw.last ? { position: tw.last.position.slice(), rotation: tw.last.rotation.slice(), scale: tw.last.scale.slice() } : null; tw.b = want; tw.t = dur > 0 ? 0 : 1; tw.dur = Math.max(0.3, dur); }
        else if (dur < 0) tw.t = 1;
      }
      dirty = true;
    }
    function tickCues(rec, dt) {
      for (const n of (rec.group && rec.group.userData.nodes) || []) {
        const c = n.userData.cue; if (!c || c.amt === c.to) continue;
        if (c.wait > 0) { c.wait -= dt; continue; }
        c.amt = c.to > c.amt ? Math.min(c.to, c.amt + dt / 0.75) : Math.max(c.to, c.amt - dt / 0.6);
        dirty = true;
      }
      for (const n of (rec.group && rec.group.userData.nodes) || []) {
        const tw = n.userData.tw; if (!tw || tw.t >= 1) continue;
        tw.t = Math.min(1, tw.t + dt / tw.dur); dirty = true;
      }
    }
    function useDeck(d, keepPlace) {
      deck = migrate(d);
      Overlay.setStyles(deck.textStyles);
      indexCues();
      applyTheme(deck.theme);
      if (deck.name) $('brand').textContent = deck.name;
      layout();
      if (!keepPlace) { cur = clamp(indexOf(location.hash), 0, stops.length - 1); }
      cur = clamp(cur, 0, stops.length - 1);
    }
    useDeck(deckIn);
    readTheme();
    themeWas = themeKey();
    resize();
    const p0 = poseOf(cur);
    setRig(p0, stops[cur].motion);
    restingView();
    if (stops[cur].rec) { stops[cur].rec.step = stops[cur].rec.s = stops[cur].rec.sa = stops[cur].rec.sb = stops[cur].state; stage.dataset.mode = 'scene'; }
    fillPanel(cur);
    Overlay.show(overlayEl, stops[cur] && stops[cur].def.overlay, { instant: true });
    aimShift(cur); shift.x = shift.tx; shift.y = shift.ty;
    updateChrome();
    requestAnimationFrame(frame);
    const fontsReady = document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load('600 40px "IBM Plex Mono"'), new Promise((r) => setTimeout(r, 1200))]).catch(() => {})
      : Promise.resolve();
    fontsReady.then(() => { drawFloor(); readTheme(); syncWindow(true); warm(); dirty = true; });

    /* ---------- what the editor uses ---------- */
    const api = {
      next, prev, chapterOf, chapterJump, skipped, goTo: (n) => fly(n - 1), overview: () => { const i = stops.findIndex((s) => s.overview); fly(i >= 0 ? i : 0); },
      state: () => ({ stop: cur, name: nameOf(cur), flying: !!flight, loaded: order.filter((r) => r.state === 'live').map((r) => r.id),
                      standIns: roots.filter((r) => r.sprite).length, calls: info.calls, triangles: info.tris,
                      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, fps,
                      camera: camera.position.toArray().map((v) => +v.toFixed(4)), scene: rig.rec ? rig.rec.id : null }),
      THREE: T, scene, camera, renderer, canvas, helpers, kit, toast, presets: Presets, objects: Objects, motions: MOTIONS, transitions: TRANSITIONS,
      transitionFor: (i) => { const t = (stops[i] && stops[i].def.transition) || {}; return { type: TRANSITIONS.includes(t.type) ? t.type : 'auto', duration: +t.duration > 0 ? +t.duration : 0 }; },
      get deck() { return deck; },
      get current() { return cur; },
      get stops() { return stops; },
      get flying() { return !!flight; },
      rec: (id) => S.get(id) || null,
      recs: () => order.slice(),
      chain: (id) => { const r = S.get(id); return r ? chain(r).map((x) => x.id) : []; },
      labelOf: (id) => { const r = S.get(id); return r ? labelOf(r) : id; },
      isAncestor: (a, b) => isAncestor(S.get(a), S.get(b)),
      // Re-read the deck after an edit. scenes: ids whose content changed, or 'all'.
      update({ scenes = [], keepView = true, floor = true } = {}) {
        const ids = scenes === 'all' ? order.map((r) => r.id) : scenes;
        layout(floor);
        ids.forEach((id) => { const r = S.get(id); if (r) reloadScene(r); });
        cur = clamp(cur, 0, stops.length - 1);
        if (rig.rec && !S.get(rig.rec.id)) rig.rec = null;
        if (editFocus && !S.get(editFocus.id)) editFocus = null;
        syncWindow(true); warm();
        applyTheme(deck.theme);
        Overlay.setStyles(deck.textStyles); indexCues();
        for (const r of order) if (r.group) { cueNodes(r, cur, -1); tweakNodes(r, cur, -1); }
        if (!editing) { fillPanel(cur); aimShift(cur); Overlay.show(overlayEl, stops[cur] && stops[cur].def.overlay, { instant: true }); }
        updateChrome();
        emit('deck');
        if (!keepView) { setRig(poseOf(cur), stops[cur].motion); }
        restingView(); dirty = true;
      },
      // Swap in a whole new deck object (undo, import), rebuilding only scenes whose definition changed.
      setDeck(d, changed = 'all') { deck = migrate(d); api.update({ scenes: changed }); },
      on(name, fn) { (bus[name] = bus[name] || []).push(fn); return () => { bus[name] = bus[name].filter((f) => f !== fn); }; },
      emit,
      captionOf,
      replaceDeck(d) { order.forEach(dropScene); deck = migrate(d); Overlay.setStyles(deck.textStyles); indexCues(); S = new Map(); layout(); cur = clamp(cur, 0, stops.length - 1); syncWindow(true); warm(); setRig(poseOf(cur), stops[cur].motion); restingView(); fillPanel(cur); aimShift(cur); updateChrome(); emit('deck'); dirty = true; },
      setEditing(on, h = {}) {
        editing = on; hooks = on ? h : {};
        if (!on) editPreview = false;
        stage.classList.toggle('editing', on);
        if (!on) { editFocus = null; previewMotion = false; helpers.clear(); }
        resize(); syncWindow(true); dirty = true;
        if (!on) { fillPanel(cur); updateChrome(); setHash(); fly(cur, { quiet: true }); }
        syncStats();
        emit('edit', on);
      },
      setStats,
      flyTo: (i, o) => fly(i, o),
      overlayEl,
      visFor: (i, sceneId, id) => visFor(i, sceneId, id),
      showAllObjects(on) { cueAll = !!on; for (const r of order) if (r.group) { cueNodes(r, cur, -1); tweakNodes(r, cur, -1); } dirty = true; },
      stateCount: (id) => stateCount(id),
      migrate: (d) => migrate(d),
      stopFor: (i, id) => stopFor(i, id),
      // Editor: frame stops the way the presentation will (caption room, lens), or freely.
      setEditPreview(on) { if (editPreview === !!on) return; editPreview = !!on; resize(); },
      // Editor: look at a scene from its default angle, in its own frame.
      viewScene(id, o = {}) {
        const r = S.get(id);
        if (!r) return;
        editFocus = r;
        if (o.stay && rig.rec === r) { syncWindow(true); return; }
        const from = snapView(), first = stops.findIndex((st) => st.rec === r);
        if (first >= 0) { const p = poseOf(first); p.dist *= 1.15; setRig(p, null); }      // the scene's own first stop, a little wider
        else setRig({ rec: r, focus: new T.Vector3(0, Math.min(1.15, r.radius * 0.4), 0), az: 25 * DEG, el: 22 * DEG, dist: fit(r.radius) * 1.15, lightAz: -50 * DEG, h: r.parent ? r.radius * 2.4 : spacing + r.plinthR + 3 }, null);
        syncWindow(true);
        restingView(); dirty = true;
        if (!o.instant) { // a short glide from the old view
          const to = snapView();
          flight = { kind: 'travel', from, to, toP: { rec: r, focus: rig.focus.clone(), az: rig.az, el: rig.el, dist: rig.dist, lightAz: rig.lightAz, h: rig.h }, t: 0, dur: 0.9, fromRec: null, toRec: r, finalRec: r, plan: [r], queue: [], index: cur, lift: 0, rise: 0, kick: 0, pan: 0 };
          flight.landHook = true;
        }
      },
      setSurroundings(show) { surround = show; dirty = true; },
      setEditFocus(id) { editFocus = id ? S.get(id) : null; syncWindow(true); dirty = true; },
      // The current camera as stop settings, in the frame of the scene it is looking at.
      cameraSettings() {
        const r = rig.rec, d = rig.dist * rig.zoom, base = r ? fit(r.radius) : fit(worldR) * 0.86;
        const az = ((rig.az / DEG) % 360 + 540) % 360 - 180;
        return { scene: r ? r.id : null, camera: { focus: rig.focus.toArray().map((v) => +v.toFixed(3)), azimuth: +az.toFixed(1), elevation: +(rig.el / DEG).toFixed(1), zoom: +(d / base).toFixed(3) } };
      },
      setMotionPreview(on) { previewMotion = on; rig.mt = 0; dirty = true; },
      setSceneState(id, s) { const r = S.get(id); if (!r) return; r.s = r.sa = r.sb = s; r.step = Math.round(s); if (r.group) { poster(r, r.group, s); cueNodes(r, cur, -1); tweakNodes(r, cur, -1); } dirty = true; },
      pick(x, y, filter) {
        const groups = order.filter((r) => r.state === 'live' && (!filter || filter(r))).map((r) => r.group);
        const hits = rayAt(x, y).intersectObjects(groups, true);
        for (const h of hits) {
          for (let o = h.object; o; o = o.parent) {
            if (o.userData && o.userData.isObject) return { sceneId: o.userData.sceneId, index: o.userData.index, node: o, point: h.point, face: h.face, object: h.object };
            if (groups.includes(o)) { const r = order.find((x) => x.group === o); return { sceneId: r.id, index: -1, node: null, point: h.point, face: h.face, object: h.object }; }
          }
        }
        return null;
      },
      raycast: (x, y) => rayAt(x, y),
      nodeOf(id, i) { const r = S.get(id); return r && r.group ? (r.group.userData.nodes || [])[i] || null : null; },
      render() { dirty = true; },
      poseInScene(id) { return poseOf(cur); },
      get box() { return box; },
      get worldR() { return worldR; },
      get editing() { return editing; },
      plan: (id) => { const r = S.get(id); return r ? { x: r.planX, z: r.planZ, yaw: r.yaw / DEG } : null; },
      matrixOf: (id) => { const r = S.get(id); return r ? { matrix: r.matrix.clone(), sigma: r.sigma, origin: r.origin.clone(), quat: r.quat.clone() } : null; },
      groupOf: (id) => { const r = S.get(id); return r ? r.group : null; },
      // Editor: centre the view on a point in a scene's own frame, close enough to see something of this radius.
      frame(id, point, radius) {
        const r = S.get(id); if (!r) return;
        if (rig.rec !== r) api.viewScene(id, { instant: true });
        flight = null; editFocus = r;
        rig.focus.set(+point[0] || 0, +point[1] || 0, +point[2] || 0); rig.dist = fit(Math.max(0.05, radius)) * 1.5; rig.zoom = 1;
        syncWindow(true); restingView(); dirty = true;
      },
      applyTheme,
      FONT_PAIRS: Object.keys(FONT_PAIRS),
      viewOverview() { editFocus = null; setRig(poseOf(-1), null); syncWindow(true); restingView(); dirty = true; },
      fit: (radius) => fit(radius),
    };
    return api;
  }

  return { start, MOTIONS };
})();
