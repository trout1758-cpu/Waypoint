/* ==========================================================================
   PRESETS — ready-made scene content, picked by name in the deck ("preset": "lab").
   Each has build(k) returning a group, and an optional update(group, ctx) run every frame,
   where ctx = { t, dt, s, step, k, inside }:
     s      the scene's state, gliding smoothly between stops (0 → 1 → 2 …)
     step   the same state as a whole number
     inside 0..1, how far the camera has gone into a scene nested inside this one
   ========================================================================== */
/* ---------- figures used by the scenes below (low-poly, flat-shaded) ---------- */

// One flat-shaded mesh from a raw geometry. Geometry made here is freed with its scene.
function lp(k, parent, geo, color, o = {}) {
  const T = k.THREE, D = Math.PI / 180, m = new T.Mesh(geo, k.mat(color, Object.assign({ flat: true, rough: 0.88 }, o)));
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2]);
  if (o.rot) m.rotation.set(o.rot[0] * D, o.rot[1] * D, o.rot[2] * D);
  if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
  parent.add(m);
  return m;
}
const LP = {
  prism: (k, rTop, rBot, h, sides = 6) => new k.THREE.CylinderGeometry(rTop, rBot, h, sides),
  gem: (k, r, detail = 1) => new k.THREE.IcosahedronGeometry(r, detail),
  octa: (k, r) => new k.THREE.OctahedronGeometry(r, 0),
  block: (k, w, h, d) => new k.THREE.BoxGeometry(w, h, d),
};

// A person in an open lab coat, about 1.75 tall, feet at y = 0, facing +Z.
// Joints in fig.userData.J: spine head shL shR elL elR. Turn them with pose().
// Options: shirt, trousers, hair, skin, glove, longHair, slim.
function scientist(k, parent, o = {}) {
  const T = k.THREE, fig = k.group(parent, o), J = {}, coat = '#EEF0F3', w = o.slim ? 0.92 : 1;
  const glove = o.glove || '#7B86D9', shirt = o.shirt || '#2A9D97';
  for (const s of [-1, 1]) {
    lp(k, fig, LP.prism(k, 0.072, 0.056, 0.86), o.trousers, { at: [s * 0.1, 0.48, 0] });
    lp(k, fig, LP.block(k, 0.1, 0.07, 0.25), '#22262D', { at: [s * 0.1, 0.035, 0.045] });
  }
  lp(k, fig, LP.prism(k, 0.17, 0.165, 0.16), o.trousers, { at: [0, 0.92, 0], scale: [1, 1, 0.66] });   // hips
  const spine = J.spine = k.group(fig, { at: [0, 0.95, 0] });
  lp(k, spine, LP.prism(k, 0.17, 0.15, 0.5), shirt, { at: [0, 0.22, 0], scale: [1, 1, 0.64] });       // shirt
  // Open coat: a tapered shell with a slice missing at the front, so the shirt and trousers show through.
  const gap = 0.75;
  const shell = new T.CylinderGeometry(0.205, 0.265, 1.02, 9, 1, true, gap / 2, Math.PI * 2 - gap);
  lp(k, spine, shell, coat, { at: [0, -0.04, 0], scale: [w, 1, 0.68], side: 'double' });
  lp(k, spine, LP.prism(k, 0.1, 0.205, 0.08, 9), coat, { at: [0, 0.505, 0], scale: [w, 1, 0.68] });    // shoulders
  for (const s of [-1, 1]) lp(k, spine, LP.block(k, 0.055, 0.3, 0.02), '#DDE2E8', { at: [s * 0.075, 0.33, 0.128], rot: [-10, 0, s * 16] });   // lapels
  lp(k, spine, LP.block(k, 0.07, 0.07, 0.012), '#3F7FD9', { at: [-0.12, 0.3, 0.125], rot: [0, -22, 0] });   // badge
  lp(k, spine, LP.block(k, 0.09, 0.09, 0.012), '#E2E6EB', { at: [0.13, -0.12, 0.155], rot: [0, 28, 0] });   // pocket
  lp(k, spine, LP.prism(k, 0.042, 0.048, 0.1), o.skin, { at: [0, 0.57, 0] });                           // neck
  const head = J.head = k.group(spine, { at: [0, 0.61, 0] });
  lp(k, head, LP.gem(k, 0.1), o.skin, { at: [0, 0.1, 0], scale: [0.86, 1.14, 0.95] });                  // faceless head
  if (o.longHair) {
    lp(k, head, LP.gem(k, 0.108), o.hair, { at: [0, 0.13, -0.035], scale: [0.93, 1.02, 0.88] });        // hair to the jaw
    lp(k, head, LP.gem(k, 0.1, 0), o.hair, { at: [0, 0.0, -0.06], scale: [1.05, 1.45, 0.62] });          // falls to the shoulders
    for (const s of [-1, 1]) lp(k, head, LP.gem(k, 0.06, 0), o.hair, { at: [s * 0.078, 0.02, 0.005], scale: [0.55, 1.75, 0.95] });   // locks framing the face
  } else lp(k, head, LP.gem(k, 0.104), o.hair, { at: [0, 0.165, -0.016], scale: [0.92, 0.6, 1] });     // short hair
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    const sh = J['sh' + n] = k.group(spine, { at: [s * 0.215 * w, 0.46, 0] });
    lp(k, sh, LP.gem(k, 0.062, 0), coat);
    lp(k, sh, LP.prism(k, 0.058, 0.05, 0.3), coat, { at: [0, -0.15, 0] });
    const el = J['el' + n] = k.group(sh, { at: [0, -0.3, 0] });
    lp(k, el, LP.gem(k, 0.05, 0), coat);
    lp(k, el, LP.prism(k, 0.05, 0.042, 0.25), coat, { at: [0, -0.125, 0] });
    lp(k, el, LP.gem(k, 0.044, 0), glove, { at: [0, -0.285, 0], scale: [0.8, 1.15, 0.6] });            // gloved hand
  }
  fig.userData.J = J;
  return fig;
}
function pose(fig, P) {
  const J = fig.userData.J, D = Math.PI / 180;
  for (const n in P) J[n].rotation.set(P[n][0] * D, P[n][1] * D, P[n][2] * D);
}

// A lab mouse about 1.3 long including the tail, facing +Z, built from a few large flat facets.
// patch: true adds a black patch on its back.
function mouse(k, parent, o = {}) {
  const T = k.THREE, m = k.group(parent, o), fur = o.fur || '#D9DDE3', pink = '#E5A3A0';
  const spin = (pts, seg) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);   // a shape turned around its long axis
  const body = k.group(m, { at: [0, 0.24, 0] });
  lp(k, body, spin([[0, -0.44], [0.16, -0.33], [0.25, -0.1], [0.25, 0.14], [0.16, 0.32], [0.07, 0.4]], 6), fur, { rot: [90, 0, 0], scale: [1, 1, 0.84] });
  if (o.patch) lp(k, body, LP.gem(k, 0.2, 0), '#1D2027', { at: [0.02, 0.14, -0.06], scale: [1.05, 0.5, 1.25] });
  const head = k.group(m, { at: [0, 0.28, 0.4], rot: [8, 0, 0] });
  lp(k, head, spin([[0, -0.12], [0.13, -0.06], [0.14, 0.04], [0.05, 0.22], [0.012, 0.25]], 5), fur, { rot: [90, 0, 0], scale: [1, 1, 0.86] });
  lp(k, head, LP.octa(k, 0.03), pink, { at: [0, 0, 0.26] });                                            // nose
  for (const s of [-1, 1]) {
    const ear = k.group(head, { at: [s * 0.11, 0.14, -0.04], rot: [-8, s * 28, s * -14] });
    lp(k, ear, LP.prism(k, 0.095, 0.095, 0.02, 5), fur, { rot: [90, 0, 0] });
    lp(k, ear, LP.prism(k, 0.062, 0.062, 0.008, 5), pink, { at: [0, 0, 0.013], rot: [90, 0, 0] });
  }
  for (const [x, z] of [[-0.12, 0.28], [0.12, 0.28], [-0.15, -0.18], [0.15, -0.18]]) {
    lp(k, m, LP.prism(k, 0.042, 0.034, 0.08, 4), fur, { at: [x, 0.06, z], rot: [0, 45, 0] });          // leg
    lp(k, m, LP.block(k, 0.07, 0.025, 0.1), pink, { at: [x, 0.0125, z + 0.025] });                     // paw
  }
  const tail = new T.CatmullRomCurve3([[0, 0.18, -0.42], [-0.04, 0.06, -0.62], [-0.2, 0.03, -0.82], [-0.44, 0.03, -0.9], [-0.6, 0.06, -0.84]].map((q) => new T.Vector3(q[0], q[1], q[2])));
  lp(k, m, new T.TubeGeometry(tail, 6, 0.022, 3, false), pink);
  m.body = body; m.head = head;
  return m;
}
/* ---------- Earth and City geometry shared with the deck ---------- */
const EARTH = { R: 2.4, center: [0, 2.9, 0], detail: 16 };
// Land on a 2-degree grid from Natural Earth (public domain, via world-atlas), one bit per cell.
const EARTH_MASK = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAfAP8DAAAAAAAAAAAAAAAAAAAAAADo//z//wcAAAAAAAACAAAAAAAAAAAAhvvw//8PAPABAAAAwAMAAAAAAAAAwADkw////wEABAAAAABgAAAAAAAAAADAUT8A/v8PAAAAAAwA/j8AuAEAAAAAcBHtDcD/fwAAAAAwAPz/fwMAABCAAQD5w/wD8P8FAAAMAIL7//////9/AP//////////////B/D/SAAAAAAAQID//////////////x8AKAAEAAAAAAAA8///////////////YCgAAAAAAAAAAADw/////wEs4AEAAHz+////////////gL////8HeAAcAADg5///////////9ADgAf7/f4AnAAAAAH78////////H0QAAAiA//8f8AcAAIBB4////////38ADwAQAOD//5//AQAAHAT/////////A3AAAAAA/v//+T8AAGDz//////////8DAQAAAMD/////AwAAsP//////////LwAAAAAA6P///2IAAAD+//////////8CAAAAAAD///8/CAAA4P//////////JwAAAAAA8P///wYAAAD+/unz/////z8AAAAAAAD///8HAAAA/pgPPP//////MQAAAAAA8P//PwAAAMBD9v7n/////wcBAAAAAAD///8AAAAAPkD7f/7///8hEAAAAAAA4P//DwAAAIDhAv/n////f8YAAAAAAAD8//8AAAAA+AdE//////8jDwAAAAAAgP//AwAAAMD/APD/////PxgAAAAAAADw/x8AAAAA/n/v//////8HAAAAAAAAAPwDAgAAAOD////7////fwAAAAAAAACgHyAAAACA//9/f/7///8DAAAAAAAAAPQBAAAAAPj//+cv+P//PwAAAAAAAAAAHjAAAADA/////g/+//8EAAAAAAAAAOBhCAAAAP7//99/4D//AAAAAAAAAAAAPAMEAADA////+Qf84BcAAAAAAAAAAAA/AAAAAPz//58fgAf+QAAAAAAAAAAAAA8AAADg////ewA4gA8EAAAAAAAAAADAAAAAAPz//38BgAP4QQAAAAAAAAAAAAgPAADA////zwAwgAwQAAAAAAAAAAAA9Q8AAPj///8HAAVIAAAAAAAAAAAAAID/AQAA////fwBAAAAQAAAAAAAAAAAA+P8AAGDh//8DAAA0GAAAAAAAAAAAAID/HwAAAPj/HwAAgMIBAAAAAAAAAAAA/P8BAACA//8AAAAYXgAAAAAAAAAAAMD/fwAAAPz/BwAAAOOBAQAAAAAAAAAA/P8/AACA/z8AAABgbtQBAAAAAAAAAOD//w8AAPD/AwAAAAQIeAAAAAAAAAAA/P//AQAA/z8AAACAA4APAQAAAAAAAID//w8AAPD/AwAAAAARsEAAAAAAAAAA+P9/AAAA/j8AAAAAAAAAAAAAAAAAAAD//wcAAPD/QwAAAACAIwAAAAAAAAAA8P9/AAAA/z8EAAAAAD8GIAAAAAAAAAD8/wMAAPD/cQAAAAD4ZwAAAAAAAAAAgP8/AAAA/w8HAAAAgP8HAAAAAAAAAAD4/wMAAOD/MAAAAAD//wEBAAAAAAAAgP8PAAAA/g8DAAAA+P8fAAAAAAAAAAD4PwAAAOB/EAAAAID//wMAAAAAAAAAgP8DAAAA/AMAAAAA+P9/AAAAAAAAAAD8HwAAAMA/AAAAAID//wcAAAAAAAAAwP8BAAAA+AEAAAAA8P9/AAAAAAAAAAD8DwAAAIAPAAAAAAAP/gMAAAAAAAAAwB8AAAAAAAAAAAAAEIAfAAEAAAAAAAD+AwAAAAAAAAAAAAAA8AEgAAAAAAAA4AcAAAAAAAAAAAAAAAAAAAYAAAAAAABeAAAAAAAAAAAAAAAAwAAwAAAAAAAAwAMAAAAAAAAAAAAAAAAIgAEAAAAAAAAeAAAAAAAAAAAAAAAAAAAMAAAAAAAA4AEAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAABAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAB4AEDwn/8HAAAAAAAAAAAwAAAAAACA/P/h/////w8AAAAAAAAAwAcAAAD4////z///////PwAAAAAAHALwAACA//////////////8HAADw/y///wMAAP7/////////////HwAA+P///38AAID///////////////8AAPL/////BwAO////////////////DwAA8P////8HEPD//////////////z8AAOD/////////////////////////HwDgPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
let earthBits = null;
function earthIsLand(lat, lon) {
  if (!earthBits) { const b = atob(EARTH_MASK); earthBits = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) earthBits[i] = b.charCodeAt(i); }
  const x = Math.min(179, Math.max(0, Math.floor((lon + 180) / 2))), y = Math.min(89, Math.max(0, Math.floor((90 - lat) / 2))), i = y * 180 + x;
  return (earthBits[i >> 3] >> (i & 7)) & 1;
}
// Latitude and longitude of a point on the globe. Longitude 0 faces +Z, the default camera side.
function earthLatLon(v) {
  const r = Math.hypot(v.x, v.y, v.z);
  return { lat: Math.asin(v.y / r) * 180 / Math.PI, lon: Math.atan2(v.x, v.z) * 180 / Math.PI };
}
const CITY = { lab: { x: 0, z: 0, w: 1.16, d: 1.04, h: 1.0 } };

const Presets = {
  lab: {
    label: "Lab bench with two scientists", radius: 2.2, states: 1,
    about: "One scientist pipettes into a dish, the other holds a dish up to the light. A microscope and six dishes on the bench.",
    build(k) {
      const g = k.group(), TOP = 0.92;
      // Bench: white cabinets, charcoal epoxy top, a low shelf at the back.
      k.box(g, { size: [2.5, TOP - 0.04, 0.72], at: [0, (TOP - 0.04) / 2, 0], color: '#EEF1F4' });
      for (const x of [-0.84, 0, 0.84]) k.box(g, { size: [0.78, 0.7, 0.01], at: [x, 0.45, 0.362], color: '#E2E7ED' });
      for (const x of [-0.84, 0, 0.84]) k.box(g, { size: [0.16, 0.025, 0.02], at: [x, 0.74, 0.372], color: k.c.steel });
      k.box(g, { size: [2.6, 0.04, 0.8], at: [0, TOP - 0.02, 0], color: '#AEB6C0', rough: 0.5 });          // resin bench top
      // Microscope.
      const scope = k.group(g, { at: [-0.72, TOP, -0.02], rot: [0, 30, 0] });
      k.box(scope, { size: [0.2, 0.04, 0.26], at: [0, 0.02, 0], color: '#E9ECF0' });
      k.box(scope, { size: [0.06, 0.34, 0.07], at: [0, 0.2, -0.1], rot: [-8, 0, 0], color: '#E9ECF0' });
      k.box(scope, { size: [0.16, 0.02, 0.14], at: [0, 0.13, 0.02], color: k.c.navy });
      k.cyl(scope, { r: 0.03, h: 0.2, at: [0, 0.35, -0.02], rot: [-30, 0, 0], color: k.c.navy });
      k.cyl(scope, { r: 0.018, h: 0.08, at: [0, 0.22, 0.02], color: k.c.steel });

      // Petri dishes. Colonies for every dish share one instanced draw call.
      const dishes = [[0.32, 0.12, 0], [0.08, 0.2, 1], [0.55, 0.22, 2], [-0.15, 0.08, 3], [0.3, -0.12, 4]];
      const per = 46, colonies = k.swarm(g, { r: 0.0021, count: (dishes.length + 1) * per, color: '#F7F1DC', rough: 0.5 });
      function placeDish(x, z, seed, d) {
        const y = TOP;
        k.cyl(g, { r: 0.05, h: 0.013, at: [x, y + 0.0065, z], color: '#DDE6EE', opacity: 0.38, rough: 0.12 });
        k.cyl(g, { r: 0.047, h: 0.007, at: [x, y + 0.0045, z], color: seed % 2 ? '#E7D28F' : '#D9A3A0', rough: 0.35 });   // agar
        if (d === 3) k.cyl(g, { r: 0.053, h: 0.011, at: [x - 0.115, y + 0.0055, z + 0.02], color: '#DDE6EE', opacity: 0.32, rough: 0.12 });   // a lid set aside
        for (let i = 0; i < per; i++) {
          const a = k.rand(seed * 97 + i) * Math.PI * 2, r = Math.sqrt(k.rand(seed * 31 + i * 7)) * 0.04;
          const show = i < per - seed * 8;                                // dishes differ in how many colonies they have
          k.moveSwarm(colonies, d * per + i, x + Math.cos(a) * r, y + 0.0078, z + Math.sin(a) * r, show ? 0.6 + k.rand(seed + i * 3.3) * 1.2 : 0);
        }
      }
      dishes.forEach(([x, z, seed], d) => placeDish(x, z, seed, d));

      // The two scientists stand behind the bench, facing the viewer.
      const a = scientist(k, g, { at: [-0.25, 0, -0.68], rot: [0, 8, 0], trousers: '#C9CDD3', shirt: '#2A9D97', hair: '#3A2A20', skin: '#E2B48F' });
      const b = scientist(k, g, { at: [0.62, 0, -0.66], rot: [0, -22, 0], trousers: '#262A31', shirt: '#3F6FB8', hair: '#2A1C16', skin: '#9A6B4C', longHair: true, slim: true });
      // A: leaning in, pipetting into a dish. B: holding a dish up to the light.
      pose(a, { spine: [14, 0, 0], head: [24, -8, 0], shR: [-38, 0, 12], elR: [-62, 0, 0], shL: [-30, 0, -10], elL: [-58, 0, 0] });
      // Put a pipette in A's right hand, held upright, and a dish right under its tip.
      g.updateMatrixWorld(true);
      const hand = a.userData.J.elR, at = hand.localToWorld(new k.THREE.Vector3(0, -0.285, 0)), q = hand.getWorldQuaternion(new k.THREE.Quaternion());
      const pip = k.group(hand, { at: [0, -0.285, 0] });
      pip.quaternion.copy(q.invert());                               // cancel the arm's turn so the pipette points straight down
      const reach = at.y - (TOP + 0.012);                            // from the grip to just above the agar
      k.cyl(pip, { r: 0.017, rTop: 0.02, h: 0.15, at: [0, 0.03, 0], color: '#F2F4F7' });              // body
      k.cyl(pip, { r: 0.008, h: 0.05, at: [0, 0.125, 0], color: k.c.steel });                         // plunger
      const button = k.cyl(pip, { r: 0.014, h: 0.012, at: [0, 0.155, 0], color: k.c.flag });
      k.cyl(pip, { r: 0.007, rTop: 0.011, h: reach - 0.09, at: [0, -0.045 - (reach - 0.09) / 2, 0], color: k.c.steel });   // shaft
      k.cone(pip, { r: 0.0055, h: 0.05, at: [0, -reach + 0.025, 0], rot: [180, 0, 0], color: '#F4E6B0', opacity: 0.8 });   // tip
      dishes.push([at.x, at.z, 5]);
      placeDish(at.x, at.z, 5, dishes.length - 1);
      pose(b, { shL: [-28, 0, -6], elL: [-40, 0, 0], shR: [-38, 0, 14], elR: [-95, 0, 0], head: [-6, -14, 0] });
      const held = k.group(b.userData.J.elR, { at: [0, -0.27, 0.045], rot: [80, 0, 0] });
      k.cyl(held, { r: 0.05, h: 0.013, color: '#DDE6EE', opacity: 0.38, rough: 0.12 });
      k.cyl(held, { r: 0.047, h: 0.007, at: [0, -0.002, 0], color: '#E7D28F', rough: 0.35 });
      g.userData = { a: a.userData.J, b: b.userData.J, button };
      return g;
    },
    update(g, { t }) {
      const { a, b, button } = g.userData;
      button.position.y = 0.155 - 0.02 * Math.max(0, Math.sin(t * 1.6)) ** 6;   // a press on the plunger every few seconds
      a.head.rotation.y = -0.14 + Math.sin(t * 0.5) * 0.05;
      b.head.rotation.x = -0.1 + Math.sin(t * 0.45 + 1) * 0.05;
      b.elR.rotation.z = Math.sin(t * 0.7) * 0.08;                  // tilting the held dish
    },
  },
  mice: {
    label: "Two mice with a bar chart", radius: 1.8, states: 2,
    about: "State 2 slides a bar chart in above both mice.",
    build(k) {
      const g = k.group();
      const mice = [mouse(k, g, { at: [-0.55, 0, 0.2], rot: [0, -35, 0] }), mouse(k, g, { at: [0.6, 0, 0.05], rot: [0, -35, 0], patch: true })];
      // One chart above both mice. Bar heights are in scene units: edit them to show your own values.
      const values = [0.36, 0.58, 0.47, 0.22, 0.3, 0.17];
      const chart = k.group(g, { at: [0, 1.0, -0.1] }), bars = [];
      k.box(chart, { size: [1.5, 0.05, 0.34], color: k.c.white });
      values.forEach((h, i) => {
        const bar = k.box(chart, { size: [0.16, 1, 0.16], at: [-0.575 + i * 0.23, 0.025, 0], color: i < 3 ? k.c.steel : k.c.flag });
        bar.userData.h = h; bars.push(bar);
      });
      g.userData = { mice, chart, bars };
      return g;
    },
    update(g, { t, s, k }) {
      const { mice, chart, bars } = g.userData;
      mice.forEach((M, i) => {                                       // breathing and sniffing
        M.body.scale.y = 1 + Math.sin(t * 5 + i) * 0.015;
        M.head.rotation.x = 0.14 + Math.sin(t * 9 + i * 2) * 0.03 * (Math.sin(t * 0.8 + i * 3) > 0.3 ? 1 : 0);
      });
      const e = k.smooth(s * 1.6);                                   // slide down into place, then the bars grow and hold
      chart.visible = e > 0.002;
      chart.position.y = 1.0 + (1 - e) * 1.1;
      chart.scale.setScalar(0.4 + 0.6 * e);
      bars.forEach((b, i) => { const h = Math.max(0.001, b.userData.h * k.smooth((s - 0.35) * 2.4 - i * 0.08)); b.scale.y = h; b.position.y = 0.025 + h / 2; });
    },
  },
  fox: {
    label: "Animated fox (model file)", radius: 1.95, states: 3,
    about: "States 1, 2 and 3 play the Survey, Walk and Run clips.",
    async build(k) {
      const g = k.group();
      k.torus(g, { R: 1.55, r: 0.03, rot: [90, 0, 0], at: [0, 0.02, 0], color: k.c.fog });
      for (const [x, z, h] of [[-0.35, -0.3, 0.5], [0.25, 0.35, 0.32], [0.45, -0.4, 0.22]])
        k.cone(g, { r: 0.18, h, at: [x, h / 2, z], color: k.c.leaf });
      // Fox: model PixelMannen (CC0), rig tomkranis, glTF conversion AsoboStudio and scurest (CC BY 4.0).
      const fox = await k.model(g, 'models/fox.json', { height: 0.8, play: 'Survey' });
      g.userData = { fox, a: 0.4, speed: 0 };
      return g;
    },
    update(g, { dt, step, k }) {
      const u = g.userData, R = 1.55;
      u.speed += ([0, 0.42, 1.45][step] - u.speed) * (1 - Math.exp(-dt * 2.2));   // radians per second
      u.a += u.speed * dt;
      k.play(u.fox, ['Survey', 'Walk', 'Run'][step], 0.5);
      u.fox.position.set(Math.sin(u.a) * R, 0, Math.cos(u.a) * R);
      u.fox.rotation.y = u.a + Math.PI / 2;
    },
  },
  watercycle: {
    label: "Water cycle", radius: 3, states: 1,
    about: "Rain, rising vapour and labels on a hill and lake.",
    build(k) {
      const g = k.group(), hill = [-0.9, -0.3], lake = [1.5, 0.85];
      const slope = [[0, 1.5], [0.3, 1.46], [0.75, 1.18], [1.2, 0.62], [1.6, 0.2], [1.9, 0]];        // hill outline: [distance from centre, height]
      k.lathe(g, { profile: slope, at: [hill[0], 0, hill[1]], color: k.c.leaf });
      [[1.25, 0.6], [1.35, 2.2], [1.1, 3.6], [1.5, 4.9]].forEach(([r, a]) =>                         // trees
        k.cone(g, { r: 0.17, h: 0.55, at: [hill[0] + Math.cos(a) * r, k.track(r, slope) + 0.22, hill[1] + Math.sin(a) * r], color: '#3F7A52' }));
      k.cyl(g, { r: 1.2, h: 0.05, at: [lake[0], 0.03, lake[1]], color: k.c.sky });
      k.sphere(g, { r: 0.42, at: [2.3, 3.75, -1.0], color: k.c.sun, glow: 0.45, shadow: false });
      const cloud = k.group(g, { at: [hill[0], 3.3, hill[1]] });
      [[0, 0, 0, 0.56], [-0.56, -0.08, 0.05, 0.4], [0.56, -0.1, 0, 0.43], [0.2, 0.2, -0.26, 0.4], [-0.2, 0.13, 0.28, 0.36]]
        .forEach(([x, y, z, r]) => k.sphere(cloud, { r, at: [x, y, z], color: k.c.white }));
      const rain = k.swarm(g, { shape: 'capsule', r: 0.022, len: 0.13, count: 44, color: k.c.sky });
      const vapor = k.swarm(g, { r: 0.075, count: 16, color: k.c.white, opacity: 0.75 });
      k.label(g, { text: 'evaporation', at: [2.55, 1.7, 0.85], size: 0.3 });
      k.label(g, { text: 'condensation', at: [0.75, 4.25, -0.3], size: 0.3 });
      k.label(g, { text: 'precipitation', at: [-2.45, 2.25, 0.5], size: 0.3 });
      g.userData = { cloud, rain, vapor, hill, lake, slope };
      return g;
    },
    update(g, { t, k }) {
      const { cloud, rain, vapor, hill, lake, slope } = g.userData;
      cloud.position.y = 3.3 + Math.sin(t * 0.7) * 0.05;
      for (let i = 0; i < rain.count; i++) {
        const a = k.rand(i) * 6.283, r = Math.sqrt(k.rand(i + 50)) * 0.85, p = k.fract(t * 0.95 + k.rand(i + 99));
        k.moveSwarm(rain, i, hill[0] + Math.cos(a) * r, 2.9 + (k.track(r, slope) - 2.9) * p, hill[1] + Math.sin(a) * r, p > 0.96 ? 0 : 1);
      }
      for (let i = 0; i < vapor.count; i++) {
        const a = k.rand(i + 7) * 6.283, r = Math.sqrt(k.rand(i + 23)) * 0.9, p = k.fract(t * 0.11 + i / vapor.count), q = p * p;
        const x0 = lake[0] + Math.cos(a) * r, z0 = lake[1] + Math.sin(a) * r;
        k.moveSwarm(vapor, i, x0 + (hill[0] + 0.7 - x0) * q + Math.sin(t * 1.3 + i) * 0.06, 0.1 + 3.1 * Math.pow(p, 0.8), z0 + (hill[1] - z0) * q, Math.sin(Math.PI * p));
      }
    },
  },
  airplane: {
    label: "Model aircraft", radius: 3.1, states: 3,
    about: "States 2 and 3 show labels on the propeller and the tail.",
    build(k) {
      const g = k.group(), props = [];
      k.cyl(g, { r: 0.75, h: 0.08, at: [0, 0.04, 0], color: k.c.navy });                           // display stand
      k.rod(g, { from: [0, 0.08, 0], to: [0, 1.6, 0], r: 0.045, color: k.c.steel });
      const p = k.group(g, { at: [0, 1.9, 0] });                                                   // the aircraft; nose points +X
      k.capsule(p, { r: 0.34, len: 2.5, rot: [0, 0, -90], color: k.c.white });
      k.sphere(p, { r: 0.3, squash: [1.5, 0.62, 0.8], at: [0.95, 0.2, 0], color: k.c.navy });
      k.box(p, { size: [0.95, 0.07, 4.6], at: [0.2, -0.05, 0], color: k.c.white });
      for (const z of [-2.15, 2.15]) k.box(p, { size: [0.96, 0.075, 0.36], at: [0.2, -0.05, z], color: k.c.flag });
      k.box(p, { size: [0.62, 0.9, 0.07], at: [-1.32, 0.52, 0], rot: [0, 0, 24], color: k.c.flag });
      k.box(p, { size: [0.55, 0.06, 1.7], at: [-1.38, 0.12, 0], color: k.c.white });
      for (const z of [-1.1, 1.1]) {
        k.capsule(p, { r: 0.17, len: 0.55, rot: [0, 0, -90], at: [0.62, -0.16, z], color: k.c.steel });
        const hub = k.group(p, { at: [1.1, -0.16, z] });
        k.cone(hub, { r: 0.085, h: 0.2, rot: [0, 0, -90], at: [0.06, 0, 0], color: k.c.navy });
        for (let i = 0; i < 3; i++) k.box(k.group(hub, { rot: [i * 120, 0, 0] }), { size: [0.03, 0.62, 0.1], at: [0, 0.34, 0], rot: [0, 14, 0], color: k.c.navy });
        props.push(hub);
      }
      const tagProp = k.label(p, { text: 'propeller', at: [1.2, 0.62, 1.1], size: 0.2, opacity: 0 });
      const tagTail = k.label(p, { text: 'tail fin', at: [-1.5, 1.32, 0], size: 0.2, opacity: 0 });
      g.userData = { p, props, tagProp, tagTail };
      return g;
    },
    update(g, { t, s, k }) {
      const u = g.userData;
      u.p.position.y = 1.9 + Math.sin(t * 0.8) * 0.04;
      u.p.rotation.set(Math.sin(t * 0.45) * 0.07, 0, Math.sin(t * 0.6) * 0.035);
      u.props.forEach((h) => { h.rotation.x = t * 13; });
      u.tagProp.material.opacity = k.clamp(1 - Math.abs(s - 1) * 2.5, 0, 1);
      u.tagTail.material.opacity = k.clamp(1 - Math.abs(s - 2) * 2.5, 0, 1);
    },
  },
  mechanism: {
    label: "SN2 reaction", radius: 3.9, states: 4,
    about: "States 1 to 4 move from reactants to products.",
    build(k) {
      const g = k.group(), m = k.group(g, { at: [0, 1.75, 0] });
      const bond = (r) => k.rod(m, { r, color: k.c.fog });
      const B = { CH: [bond(0.07), bond(0.07), bond(0.07)], OH: bond(0.07), CBr: bond(0.085), CO: bond(0.085),
                  CBrPart: k.dashRod(m, { r: 0.06, color: k.c.fog }), COPart: k.dashRod(m, { r: 0.06, color: k.c.fog }) };
      const A = { C: k.sphere(m, { r: 0.4, color: k.c.carbon }), Br: k.sphere(m, { r: 0.6, color: k.c.brom }),
                  O: k.sphere(m, { r: 0.42, color: k.c.red }), Ho: k.sphere(m, { r: 0.24, color: k.c.white }),
                  H: [0, 1, 2].map(() => k.sphere(m, { r: 0.25, color: k.c.white })) };
      const tag = (text) => k.label(m, { text, size: 0.46, opacity: 0 });
      const L = { hydroxide: tag('HO−'), bromomethane: tag('CH₃Br'), dO: tag('δ−'), dBr: tag('δ−'), methanol: tag('CH₃OH'), bromide: tag('Br−') };
      g.userData = { m, A, B, L };
      return g;
    },
    update(g, { t, s, k }) {
      const { m, A, B, L } = g.userData;
      const q = k.track(s, [[0, 0], [1, 0.3], [2, 0.5], [3, 1]]);                  // reaction progress, 0 → 1
      const xO = k.track(q, [[0, -3.3], [0.3, -2.15], [0.5, -1.62], [0.66, -1.3], [1, -1.3]]);
      const xBr = k.track(q, [[0, 1.65], [0.3, 1.7], [0.5, 2.0], [1, 3.4]]);
      const lean = k.track(q, [[0, -0.33], [0.3, -0.3], [0.5, 0], [0.7, 0.3], [1, 0.33]]);   // which side the hydrogens tilt toward
      const O = [xO, Math.sin(t * 2.1) * 0.02, 0], Br = [xBr, 0, 0], C = [0, 0, 0], Ho = [xO - 0.52, 0.46, 0];
      m.position.y = 1.75 + Math.sin(t * 0.9) * 0.03;
      A.O.position.set(O[0], O[1], O[2]); A.Br.position.set(xBr, 0, 0); A.Ho.position.set(Ho[0], Ho[1], Ho[2]);
      k.setRod(B.OH, O, Ho);
      A.H.forEach((h, i) => {
        const a = (90 + i * 120) * Math.PI / 180, rad = 0.95 * Math.sqrt(1 - lean * lean), P = [0.95 * lean, rad * Math.sin(a), rad * Math.cos(a)];
        h.position.set(P[0], P[1], P[2]); k.setRod(B.CH[i], C, P);
      });
      const part = q > 0.42 && q < 0.58;
      B.CBr.visible = q <= 0.42; B.CBrPart.visible = part; B.COPart.visible = part; B.CO.visible = q >= 0.58;
      k.setRod(B.CBr, C, Br); k.setRod(B.CBrPart, C, Br); k.setRod(B.CO, C, O); k.setRod(B.COPart, C, O);
      const before = 1 - k.smooth((q - 0.34) / 0.1), during = k.smooth((q - 0.4) / 0.06) * (1 - k.smooth((q - 0.54) / 0.06)), after = k.smooth((q - 0.6) / 0.12);
      const show = (lab, alpha, x, y) => { lab.material.opacity = alpha; lab.visible = alpha > 0.01; lab.position.set(x, y, 0); };
      show(L.hydroxide, before, xO - 0.25, -1.05); show(L.bromomethane, before, 0.8, -1.2);
      show(L.dO, during, xO, 0.9); show(L.dBr, during, xBr, 1.08);
      show(L.methanol, after, -0.65, -1.2); show(L.bromide, after, xBr, -1.08);
    },
  },
  pendulums: {
    label: "Pendulum wave", radius: 3, states: 1,
    about: "Eleven pendulums drifting in and out of step.",
    build(k) {
      const g = k.group(), pend = [], n = 11;
      k.box(g, { size: [5.4, 0.09, 0.09], at: [0, 3.4, 0], color: k.c.navy });
      for (const x of [-2.62, 2.62]) for (const z of [-0.85, 0.85]) k.rod(g, { from: [x, 0, z], to: [x, 3.4, 0], r: 0.045, color: k.c.navy });
      for (let i = 0; i < n; i++) {
        const swings = 15 + i, len = 2.7 * Math.pow(15 / swings, 2);              // swings per 30 s; shorter string, faster swing
        const piv = k.group(g, { at: [-2.1 + i * 0.42, 3.4, 0] });
        k.cyl(piv, { r: 0.011, h: len, at: [0, -len / 2, 0], color: k.c.steel });
        k.sphere(piv, { r: 0.17, at: [0, -len, 0], color: k.mix(k.c.flag, k.c.sun, i / (n - 1)) });
        piv.userData.rate = swings * 6.2832 / 30;
        pend.push(piv);
      }
      g.userData.pend = pend;
      return g;
    },
    update(g, { t }) { for (const p of g.userData.pend) p.rotation.x = 0.42 * Math.cos(p.userData.rate * t); },
  },
  earth: {
    label: 'Low-poly Earth', radius: 3, states: 1,
    about: 'A faceted globe with real coastlines and drifting clouds, floating above its plinth. Nest a scene inside it to zoom down to one place.',
    build(k) {
      const T = k.THREE, g = k.group(), R = EARTH.R, C = EARTH.center;
      const geo = new T.IcosahedronGeometry(R, EARTH.detail), pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
      const c = new T.Color(), v = new T.Vector3();
      for (let f = 0; f < pos.count; f += 3) {
        v.set(0, 0, 0);
        for (let j = 0; j < 3; j++) v.x += pos.getX(f + j) / 3, v.y += pos.getY(f + j) / 3, v.z += pos.getZ(f + j) / 3;
        const { lat, lon } = earthLatLon(v), alat = Math.abs(lat), r = k.rand(f * 0.37), land = earthIsLand(lat, lon);
        if (land) {
          if (alat > 64 || lat < -58) c.set('#EEF2F5');
          else if (alat > 50) c.set(r > 0.5 ? '#6F9A77' : '#86A88A');
          else if (alat > 14 && alat < 34 && r > 0.25) c.set(r > 0.7 ? '#D7BE86' : '#C9AA72');
          else c.set(r > 0.55 ? '#5F9E6E' : '#4F8C5F');
        } else c.set(alat > 70 ? '#DCE8F0' : r > 0.5 ? '#3B78B3' : '#3570AA');
        c.offsetHSL(0, 0, (k.rand(f * 1.7) - 0.5) * 0.035);
        for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (f + j) * 3);
      }
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      const globe = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }));
      globe.position.set(C[0], C[1], C[2]);
      g.add(globe);
      // Clouds: small faceted clusters drifting round the globe. They cast no shadow.
      const clouds = k.group(g, { at: C });
      for (let i = 0; i < 16; i++) {
        const u = k.rand(i * 3.1) * 2 - 1, a = k.rand(i * 7.7) * Math.PI * 2, s = Math.sqrt(1 - u * u);
        const dir = new T.Vector3(s * Math.cos(a), u * 0.85, s * Math.sin(a)).normalize();
        const puff = k.group(clouds);
        puff.position.copy(dir).multiplyScalar(R + 0.2);
        puff.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
        for (let j = 0; j < 3; j++) k.ico(puff, { r: 0.1 + k.rand(i + j * 9) * 0.08, at: [(j - 1) * 0.13, 0, (k.rand(i * j + 2) - 0.5) * 0.1], color: '#F7F9FB', shadow: false });
      }
      g.userData = { clouds };
      return g;
    },
    update(g, { t, inside, k }) {
      const c = g.userData.clouds;
      c.rotation.y = t * 0.035;
      const keep = 1 - k.smooth(inside * 1.6);                         // clouds clear away when the camera dives below them
      c.visible = keep > 0.01;
      c.scale.setScalar(Math.max(0.001, keep));
    },
  },

  city: {
    label: 'City with an opening building', radius: 4.2, states: 1,
    about: 'Streets, blocks, a park and moving cars. The orange-trimmed building in the middle folds open when the camera dives into a scene nested inside it.',
    build(k) {
      const g = k.group(), L = CITY.lab, cell = 1.6;
      lp(k, g, LP.prism(k, 4.3, 4.4, 0.14, 10), '#C3CCC0', { at: [0, -0.07, 0] });                 // ground
      for (const p of [-2.4, -0.8, 0.8, 2.4]) {                                                       // streets
        const len = 2 * Math.sqrt(Math.max(0, 4.25 * 4.25 - p * p));
        k.box(g, { size: [0.34, 0.012, len], at: [p, 0.006, 0], color: '#5A6372' });
        k.box(g, { size: [len, 0.012, 0.34], at: [0, 0.007, p], color: '#5A6372' });
      }
      const palette = ['#EEF1F4', '#DCE2E9', '#C7D0DB', '#F4F5F7', '#A9B8CA', '#8797AE'];
      for (const bx of [-3.2, -1.6, 0, 1.6, 3.2]) for (const bz of [-3.2, -1.6, 0, 1.6, 3.2]) {
        if (Math.hypot(bx, bz) > 3.6) continue;
        if (bx === 0 && bz === 0) continue;                                                           // the opening building
        if (bx === 0 && bz === 1.6) {                                                                 // park in front of it
          k.box(g, { size: [1.2, 0.03, 1.2], at: [bx, 0.015, bz], color: '#7FB27F' });
          for (let i = 0; i < 7; i++) {
            const x = bx + (k.rand(i * 5.1) - 0.5) * 0.95, z = bz + (k.rand(i * 2.3) - 0.5) * 0.95, h = 0.18 + k.rand(i) * 0.12;
            k.cyl(g, { r: 0.02, h: h * 0.5, at: [x, 0.03 + h * 0.25, z], color: '#8B6B4E' });
            k.ico(g, { r: h * 0.55, at: [x, 0.03 + h * 0.75, z], color: i % 2 ? '#4F8C5F' : '#5F9E6E' });
          }
          continue;
        }
        const low = bx === 0 || (Math.abs(bx) === 1.6 && bz > 0);                                     // keep the view to the building open
        const n = 1 + Math.floor(k.rand(bx * 3 + bz * 7) * 3);
        for (let i = 0; i < n; i++) {
          const w = 1.2 / n - 0.06, seed = bx * 11 + bz * 5 + i, h = low ? 0.25 + k.rand(seed) * 0.3 : 0.45 + Math.pow(k.rand(seed), 1.6) * 1.9;
          const x = bx - 0.6 + (i + 0.5) * (1.2 / n);
          lp(k, g, LP.block(k, w, h, 1.1), palette[Math.floor(k.rand(seed * 1.3) * palette.length)], { at: [x, h / 2, bz] });
          if (h > 1) lp(k, g, LP.block(k, w * 0.5, 0.12, 0.4), '#9FAABA', { at: [x, h + 0.06, bz] });
        }
      }
      // The opening building: four walls hinged at the bottom and a roof that lifts off.
      const lab = k.group(g, { at: [L.x, 0, L.z] }), walls = [];
      k.box(lab, { size: [L.w, 0.02, L.d], at: [0, 0.01, 0], color: '#E4E8EE' });                     // floor
      const wall = (w, along, at, axis, dirn) => {
        const hinge = k.group(lab, { at });
        k.box(hinge, { size: along === 'x' ? [w, L.h, 0.05] : [0.05, L.h, w], at: [0, L.h / 2, 0], color: '#F4F5F7' });
        k.box(hinge, { size: along === 'x' ? [w + 0.01, 0.08, 0.06] : [0.06, 0.08, w + 0.01], at: [0, L.h - 0.06, 0], color: k.c.flag });
        hinge.userData = { axis, dirn };
        walls.push(hinge);
      };
      wall(L.w, 'x', [0, 0, L.d / 2], 'x', 1);
      wall(L.w, 'x', [0, 0, -L.d / 2], 'x', -1);
      wall(L.d, 'z', [L.w / 2, 0, 0], 'z', -1);
      wall(L.d, 'z', [-L.w / 2, 0, 0], 'z', 1);
      const roof = k.group(lab, { at: [0, L.h, 0] });
      lp(k, roof, LP.block(k, L.w + 0.08, 0.08, L.d + 0.08), '#D5DBE3', { at: [0, 0.04, 0] });
      lp(k, roof, LP.block(k, 0.3, 0.14, 0.24), '#9FAABA', { at: [0.25, 0.15, -0.15] });
      // Cars: little blocks driving round the streets.
      const cars = [];
      for (let i = 0; i < 10; i++) cars.push(k.box(g, { size: [0.1, 0.07, 0.2], color: ['#EE4E1B', '#F2B632', '#2A9D97', '#3F6FB8', '#F4F5F7'][i % 5] }));
      g.userData = { walls, roof, cars };
      return g;
    },
    update(g, { t, inside, k }) {
      const { walls, roof, cars } = g.userData, e = k.smooth(inside * 1.4);
      walls.forEach((w) => { const a = e * Math.PI / 2 * 0.98 * w.userData.dirn; if (w.userData.axis === 'x') w.rotation.x = a; else w.rotation.z = a; });
      roof.position.y = CITY.lab.h + e * 1.6;
      roof.scale.setScalar(Math.max(0.001, 1 - e));
      roof.visible = e < 0.99;
      cars.forEach((c, i) => {                                         // alternate cars run along x-streets and z-streets
        const lane = [-2.4, -0.8, 0.8, 2.4][i % 4], dir = i % 2 ? 1 : -1, half = Math.sqrt(4.2 * 4.2 - lane * lane) - 0.2;
        const p = (k.fract(t * 0.05 * (1 + (i % 3) * 0.3) + k.rand(i)) * 2 - 1) * half * dir, off = 0.08 * dir;
        if (i < 5) { c.position.set(lane + off, 0.05, p); c.rotation.y = 0; }
        else { c.position.set(p, 0.05, lane + off); c.rotation.y = Math.PI / 2; }
      });
    },
  },
};
