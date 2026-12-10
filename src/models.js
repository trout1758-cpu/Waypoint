/* ==========================================================================
   MODELS — loads real 3D model files into scenes. Used through k.model() and k.play().

   Formats: .glb and .gltf (best; keeps materials, textures and animation), .json (a packed .gltf),
            .fbx, .obj (+ .mtl), .stl, .ply.
   · Files are read once and kept in a small memory cache, so a scene that unloads
     and comes back does not download or parse its model again.
   · Draco-compressed glTF needs lib/draco/draco_decoder.js beside the page.
     Meshopt-compressed glTF works as is. KTX2 textures are not supported.
   ========================================================================== */
const Models = (() => {
  const T = THREE, DEG = Math.PI / 180;
  const KINDS = { glb: 'gltf', gltf: 'gltf', json: 'gltf', fbx: 'fbx', obj: 'obj', stl: 'stl', ply: 'ply' };   // .json = a packed, self-contained .gltf
  const MAIN_ORDER = ['glb', 'gltf', 'fbx', 'obj', 'stl', 'ply', 'json'];
  const DRACO_PATH = 'lib/draco/';
  const LIMIT = 8;                       // parsed files kept in memory (dropped files are always kept)

  let renderer = null, envPromise = null, onError = (msg) => console.warn(msg);
  const cache = new Map(), local = new Map();
  const ext = (name) => (/\.([a-z0-9]+)(?:[?#].*)?$/i.exec(name) || [])[1]?.toLowerCase() || '';
  const base = (name) => decodeURIComponent(String(name).split(/[\\/]/).pop().split(/[?#]/)[0]).toLowerCase();
  const dirOf = (url) => url.slice(0, url.lastIndexOf('/') + 1);

  /* ---------- sources: a path next to the page, or files the viewer dropped in ---------- */
  function register(fileList) {
    const files = new Map();
    for (const f of fileList) files.set(base(f.name), f);
    const main = MAIN_ORDER.map((e) => [...files.values()].find((f) => ext(f.name) === e)).find(Boolean);
    if (!main) throw new Error('No model file found. Use .glb, .gltf, .fbx, .obj, .stl or .ply.');
    const key = 'local:' + (local.size + 1) + ':' + main.name;
    local.set(key, { files, main });
    return { key, name: main.name };
  }
  async function readMain(src) {
    const loc = local.get(src);
    if (loc) return { buf: await loc.main.arrayBuffer(), name: loc.main.name, path: '', files: loc.files };
    let res;
    try { res = await fetch(src); } catch (err) { throw new Error('Could not reach ' + src + '.'); }
    if (!res.ok) throw new Error(src + ' was not found (' + res.status + ').');
    return { buf: await res.arrayBuffer(), name: src, path: dirOf(src), files: null };
  }
  const decodeData = (uri) => {
    const b64 = uri.slice(uri.indexOf(',') + 1), bin = atob(b64), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  };
  // Side files (textures, .bin, .mtl) for dropped models become blob: URLs that images can read.
  function managerFor(files) {
    const m = new T.LoadingManager(), urls = [], st = { loaded: 0, total: 0, done: null };
    m.onStart = m.onProgress = (u, l, t) => { st.loaded = l; st.total = t; };
    m.onLoad = () => { st.loaded = st.total; if (st.done) st.done(); };
    m.onError = () => {};
    // Resolves once every texture the parser asked for has arrived (or after 15 s).
    m.settled = () => new Promise((done) => { if (st.loaded >= st.total) done(); else { st.done = done; setTimeout(done, 15000); } });
    if (files) m.setURLModifier((u) => {
      if (/^(blob|data):/.test(u)) return u;
      const f = files.get(base(u));
      if (!f) return u;
      const b = URL.createObjectURL(f); urls.push(b); return b;
    });
    m.release = () => urls.forEach((u) => URL.revokeObjectURL(u));
    return m;
  }

  function sniff(buf) {
    const head = new Uint8Array(buf, 0, Math.min(buf.byteLength, 64)), text = new TextDecoder().decode(head).trimStart();
    if (text.startsWith('glTF')) return 'gltf';
    if (text.startsWith('{')) return 'gltf';
    if (text.startsWith('Kaydara FBX') || text.startsWith('; FBX')) return 'fbx';
    if (text.startsWith('ply')) return 'ply';
    if (text.startsWith('solid') || buf.byteLength > 84) {
      const n = new DataView(buf).getUint32(80, true);
      if (text.startsWith('solid') || 84 + n * 50 === buf.byteLength) return 'stl';
    }
    return 'obj';
  }

  /* ---------- environment light so metal and glossy materials read properly ---------- */
  function envMap() {
    if (!envPromise) envPromise = import('three/addons/environments/RoomEnvironment.js').then(({ RoomEnvironment }) => {
      if (!renderer) return null;
      const pm = new T.PMREMGenerator(renderer), tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      pm.dispose(); tex.userData.shared = true;
      return tex;
    }).catch(() => null);
    return envPromise;
  }

  /* ---------- parsers ---------- */
  function gltfJson(buf) {
    const v = new DataView(buf);
    if (buf.byteLength > 20 && v.getUint32(0, true) === 0x46546C67) {      // 'glTF' binary
      const len = v.getUint32(12, true);
      return JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
    }
    return JSON.parse(new TextDecoder().decode(buf));
  }
  async function parseGltf({ buf, path, files }, manager) {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const loader = new GLTFLoader(manager), json = gltfJson(buf), used = json.extensionsUsed || [];
    if (used.includes('KHR_texture_basisu')) throw new Error('This file uses KTX2 textures, which are not supported here. Export it with PNG, JPEG or WebP textures.');
    if (used.includes('KHR_draco_mesh_compression')) {
      const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
      const d = new DRACOLoader(); d.setDecoderPath(DRACO_PATH); d.setDecoderConfig({ type: 'js' });
      loader.setDRACOLoader(d);
    }
    if (used.includes('EXT_meshopt_compression')) {
      const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
      loader.setMeshoptDecoder(MeshoptDecoder);
    }
    loader.register((parser) => {
      // Read images through <img> (allowed everywhere) instead of fetch(), and buffers from dropped files or data: URIs.
      parser.textureLoader = new T.TextureLoader(parser.options.manager);
      parser.textureLoader.setCrossOrigin('anonymous');
      const own = parser.loadBuffer.bind(parser);
      parser.loadBuffer = (i) => {
        const uri = (parser.json.buffers[i] || {}).uri;
        if (uri && uri.startsWith('data:')) return Promise.resolve(decodeData(uri));
        const f = uri && files && files.get(base(uri));
        if (f) return f.arrayBuffer();
        if (uri && files) return Promise.reject(new Error('This .gltf needs ' + uri + '. Drop it in together with the .gltf.'));
        return own(i);
      };
      return { name: 'waypoint_local_files' };
    });
    const isGlb = new DataView(buf).getUint32(0, true) === 0x46546C67;
    let gltf;
    try { gltf = await loader.parseAsync(isGlb ? buf : new TextDecoder().decode(buf), path); }
    catch (err) {
      if (used.includes('KHR_draco_mesh_compression')) throw new Error('This file is Draco-compressed and the decoder (' + DRACO_PATH + 'draco_decoder.js) did not load.');
      throw err;
    }
    return { root: gltf.scene || gltf.scenes[0], clips: gltf.animations || [] };
  }
  async function parseFbx({ buf, path }, manager) {
    const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
    const root = new FBXLoader(manager).parse(buf, path);
    return { root, clips: root.animations || [] };
  }
  async function parseObj({ buf, path, files }, manager, o) {
    const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
    const text = new TextDecoder().decode(buf), loader = new OBJLoader(manager);
    let mtl = null;
    const lib = (/^mtllib\s+(.+)$/m.exec(text) || [])[1];
    if (files) {
      const f = (lib && files.get(base(lib.trim()))) || [...files.values()].find((x) => ext(x.name) === 'mtl');
      if (f) mtl = await f.text();
    } else if (o.mtl || lib) {
      const res = await fetch(o.mtl || path + lib.trim()).catch(() => null);
      if (res && res.ok) mtl = await res.text();
    }
    if (mtl) {
      const { MTLLoader } = await import('three/addons/loaders/MTLLoader.js');
      const mats = new MTLLoader(manager).setResourcePath(path).parse(mtl, path);
      mats.preload(); loader.setMaterials(mats);
    }
    return { root: loader.parse(text), clips: [] };
  }
  function surface(geo, o, points) {
    if (!geo.attributes.normal && !points) geo.computeVertexNormals();
    const colors = !!geo.attributes.color;
    const mat = points
      ? new T.PointsMaterial({ size: o.pointSize ?? 0.01, vertexColors: colors, color: colors ? 0xffffff : (o.color || '#6C7F9B') })
      : new T.MeshStandardMaterial({ color: colors ? 0xffffff : (o.color || '#C5CDD8'), vertexColors: colors, roughness: 0.6, metalness: 0.05 });
    const root = new T.Group();
    root.add(points ? new T.Points(geo, mat) : new T.Mesh(geo, mat));
    return { root, clips: [] };
  }
  async function parseStl({ buf }, manager, o) {
    const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
    return surface(new STLLoader().parse(buf), o, false);
  }
  async function parsePly({ buf }, manager, o) {
    const { PLYLoader } = await import('three/addons/loaders/PLYLoader.js');
    const geo = new PLYLoader().parse(buf);
    return surface(geo, o, !geo.index);
  }
  const PARSERS = { gltf: parseGltf, fbx: parseFbx, obj: parseObj, stl: parseStl, ply: parsePly };

  /* ---------- cache ---------- */
  function get(src, o) {
    const hit = cache.get(src);
    if (hit) { cache.delete(src); cache.set(src, hit); return hit; }    // most recently used goes last
    const p = (async () => {
      const file = await readMain(src), kind = (o.format && KINDS[o.format]) || KINDS[ext(file.name)] || sniff(file.buf);
      if (!kind) throw new Error(file.name + ' is not a model format this page reads.');
      const manager = managerFor(file.files);
      const [model, env] = await Promise.all([PARSERS[kind](file, manager, o), envMap()]);
      // Textures load in the background; wait for them before the first picture is taken.
      await manager.settled();
      manager.release();
      model.root.updateMatrixWorld(true);
      model.root.traverse((m) => {
        if (m.isSkinnedMesh) m.frustumCulled = false;
        if (!m.isMesh || !m.material) return;
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => {
          if (env && mat.isMeshStandardMaterial && !mat.envMap) mat.envMap = env;
          for (const k in mat) { const t = mat[k]; if (t && t.isTexture) t.anisotropy = Math.max(t.anisotropy, 4); }
        });
      });
      model.box = new T.Box3().setFromObject(model.root);
      model.name = file.name;
      return model;
    })();
    cache.set(src, p);
    p.catch(() => cache.delete(src));
    for (const k of cache.keys()) { if (cache.size <= LIMIT) break; if (!local.has(k) && k !== src) cache.delete(k); }
    return p;
  }

  /* ---------- placing a model in a scene ---------- */
  let cloneFn = null;
  async function load(parent, src, o = {}) {
    const holder = new T.Group();
    if (o.at) holder.position.set(o.at[0], o.at[1], o.at[2]);
    if (o.rot) holder.rotation.set(o.rot[0] * DEG, o.rot[1] * DEG, o.rot[2] * DEG);
    if (parent) parent.add(holder);
    try {
      if (!cloneFn) cloneFn = (await import('three/addons/utils/SkeletonUtils.js')).clone;
      const model = await get(src, o), obj = cloneFn(model.root);
      // A clone shares the cached file's materials, so a tint recolours copies of them: other instances keep their colour.
      if (o.tint) {
        const tinted = (mat) => { const c = mat.clone(); if (c.color) c.color.set(o.tint); return c; };
        obj.traverse((m) => { if (m.isMesh && m.material) m.material = Array.isArray(m.material) ? m.material.map(tinted) : tinted(m.material); });
      }
      // `opacity` below 1 makes this instance see-through, the same way: copies of its materials blend at their own opacity
      // times it and stop hiding what is behind them. Transmission (glass, from Blender) is dropped so plain blending shows it.
      if (o.opacity != null && o.opacity < 1) {
        const faint = (mat) => { const c = mat.clone(); c.opacity = (mat.opacity ?? 1) * o.opacity; c.transparent = true; c.depthWrite = false; if (c.transmission) c.transmission = 0; return c; };
        obj.traverse((m) => { if (m.isMesh && m.material) m.material = Array.isArray(m.material) ? m.material.map(faint) : faint(m.material); });
      }
      const size = model.box.getSize(new T.Vector3()), mid = model.box.getCenter(new T.Vector3());
      let s = o.scale ?? 1;
      if (o.height) s *= o.height / (size.y || 1);
      else if (o.size) s *= o.size / (Math.max(size.x, size.y, size.z) || 1);
      if (o.maxHeight && size.y * s > o.maxHeight) s = o.maxHeight / size.y;
      if (o.ground !== false) obj.position.sub(new T.Vector3(mid.x, model.box.min.y, mid.z));    // centred, resting on y = 0
      const fit = new T.Group();
      fit.scale.setScalar(s); fit.add(obj); holder.add(fit);
      holder.userData.model = { name: model.name, clips: model.clips.map((c) => c.name) };
      if (model.clips.length) {
        const mixer = new T.AnimationMixer(obj), actions = {};
        model.clips.forEach((c) => { actions[c.name] = mixer.clipAction(c); });
        holder.userData.mixer = mixer; holder.userData.actions = actions;
        if (o.play !== false) play(holder, typeof o.play === 'string' || typeof o.play === 'number' ? o.play : 0, 0);
      }
    } catch (err) {
      const name = local.has(src) ? local.get(src).main.name : src, shown = String(name).split(/[\\/]/).pop();
      console.error('Model "' + name + '" failed to load:', err);
      onError('Could not load ' + shown + '. ' + (err && err.message ? err.message : ''));
      holder.add(Kit.label(null, { text: 'missing: ' + shown, at: [0, 1, 0], size: 0.28, fill: '#FFE7DE', color: '#9A2F0A' }));
    }
    return holder;
  }

  // Switch a loaded model to one of its animations, by name or number, with a short crossfade.
  function play(holder, which = 0, fade = 0.4) {
    const u = holder && holder.userData, acts = u && u.actions;
    if (!acts) return null;
    const names = Object.keys(acts), name = typeof which === 'number' ? names[which] : which;
    const next = acts[name];
    if (!next) { console.warn('No animation "' + which + '". This model has: ' + names.join(', ')); u.playing = name; return null; }
    if (u.playing === name) return next;
    const prev = u.playing && acts[u.playing];
    next.reset().setEffectiveWeight(1).play();
    if (prev && fade > 0) prev.crossFadeTo(next, fade, false); else if (prev) prev.stop();
    u.playing = name;
    return next;
  }

  return { load, play, register, entry: (src, o = {}) => get(src, o), use: (r) => { renderer = r; }, onError: (fn) => { onError = fn; }, formats: Object.keys(KINDS) };
})();
