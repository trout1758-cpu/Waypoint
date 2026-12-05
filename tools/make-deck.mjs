import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
const DEG = Math.PI / 180, R = 2.4, C = new THREE.Vector3(0, 2.9, 0);
// The face of the low-poly globe nearest a latitude/longitude, as a place for a nested scene.
function spot(lat, lon) {
  const want = new THREE.Vector3(Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG));
  const g = new THREE.IcosahedronGeometry(R, 16), p = g.attributes.position;
  let best = null, bd = -2;
  for (let f = 0; f < p.count; f += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(p, f), b = new THREE.Vector3().fromBufferAttribute(p, f + 1), c = new THREE.Vector3().fromBufferAttribute(p, f + 2);
    const m = a.clone().add(b).add(c).divideScalar(3), d = m.clone().normalize().dot(want);
    if (d > bd) { bd = d; best = { m, n: new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(), a, b, c }; }
  }
  if (best.n.dot(best.m) < 0) best.n.negate();
  const inr = Math.min(...[best.a, best.b, best.c].map((v, i, arr) => { const w = arr[(i + 1) % 3], line = new THREE.Line3(v, w), q = new THREE.Vector3(); line.closestPointToPoint(best.m, true, q); return q.distanceTo(best.m); }));
  // Turn the scene's up to the face normal, keeping its +Z pointing as close to world up as it can (so "north" is up the screen).
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), best.n);
  const z = new THREE.Vector3(0, 0, 1).applyQuaternion(q), wantZ = new THREE.Vector3(0, -1, 0).projectOnPlane(best.n).normalize();
  const twist = Math.atan2(new THREE.Vector3().crossVectors(z, wantZ).dot(best.n), z.dot(wantZ));
  q.premultiply(new THREE.Quaternion().setFromAxisAngle(best.n, twist));
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  return { position: best.m.clone().add(C).toArray().map((v) => +v.toFixed(4)), rotation: [e.x, e.y, e.z].map((v) => +(v / DEG).toFixed(2)), inradius: inr };
}
const city = spot(40, -100);
const cityScale = +(city.inradius * 1.05 / 4.4).toFixed(4);
console.log('city', city, 'scale', cityScale);
// Root stations on the same spiral the engine uses.
const s = 15, b = (s * 1.3) / (2 * Math.PI); let th = (s * 0.62) / b; const pos = [];
for (let i = 0; i < 4; i++) { const r = b * th; pos.push([+(r * Math.cos(th)).toFixed(2), +(-r * Math.sin(th)).toFixed(2)]); th += s / Math.hypot(r, b); }
const v = (focus, azimuth, elevation, zoom) => ({ focus, azimuth, elevation, zoom });
const deck = {
  version: 2,
  name: 'Waypoint demo',
  title: 'One world, many places',
  intro: 'Each place is a scene. Some stand on the floor plan, and some sit inside others, so the camera can dive in and climb back out. Press Start, or pick any number to go straight there.',
  spacing: 15,
  overview: { azimuth: 205, elevation: 44, zoom: 1 },
  assets: [],
  scenes: [
    { id: 'earth', label: 'Earth', preset: 'earth', radius: 3, place: { x: pos[0][0], z: pos[0][1] }, objects: [] },
    { id: 'city', label: 'City', preset: 'city', parent: 'earth', radius: 4.2, place: { position: city.position, rotation: city.rotation, scale: cityScale }, objects: [] },
    { id: 'lab', label: 'Lab', preset: 'lab', parent: 'city', radius: 2.2, place: { position: [0, 0.02, 0.1], rotation: [0, 0, 0], scale: 0.4 }, objects: [] },
    { id: 'mice', label: 'Two mice', preset: 'mice', radius: 1.8, place: { x: pos[1][0], z: pos[1][1] }, objects: [] },
    { id: 'fox', label: 'Fox', preset: 'fox', radius: 1.95, place: { x: pos[2][0], z: pos[2][1] }, objects: [] },
    { id: 'mechanism', label: 'SN2 reaction', preset: 'mechanism', radius: 3.9, place: { x: pos[3][0], z: pos[3][1] }, objects: [
      // Curly arrows: the lone pair on oxygen attacks carbon, and the C–Br bond's electrons move onto bromine.
      { id: 'attack', type: 'arrow', name: 'Lone pair attacks C', to: [1.45, -0.05, 0], bend: 0.32, width: 0.045, color: '#EE4E1B', position: [-1.85, 2.25, 0], appear: { from: 1, style: 'draw' }, until: 1, exit: 'fade' },
      { id: 'leave', type: 'arrow', name: 'C–Br bond breaks', to: [0.95, 0.1, 0], bend: 0.42, width: 0.045, color: '#EE4E1B', position: [0.8, 2.05, 0], appear: { from: 1, style: 'draw' }, until: 1, exit: 'fade' },
      { id: 'note', type: 'callout', name: 'Pentavalent carbon', text: 'five partial bonds', lift: 0.95, lean: -0.35, size: 0.2, position: [0, 2.15, 0], appear: { from: 2, style: 'pop' }, until: 2, exit: 'fade',
        link: { title: 'Transition state', note: 'Not an intermediate: it lasts about one bond vibration. Energy is highest here.' } },
    ] },
  ],
  stops: [
    { overview: true },
    { scene: 'earth', chapter: 'The world', kicker: 'Big picture', title: 'Start with the whole world',
      notes: 'Let it spin for a moment. Mention that G shows every stop and ? lists the shortcuts.',
      body: 'The camera circles the planet on its own and keeps going until you press Next. Any stop can orbit like this, sweep back and forth, pan, or hold still.',
      camera: v([0, 2.9, 0], 0, 12, 1.05), motion: { type: 'orbit', speed: 7 } },
    { scene: 'city', kicker: 'Zoom in', title: 'Swoop down into one place',
      body: 'The city is a scene placed inside the Earth scene, shrunk to fit on its surface. So Next swings round the globe and dives into it, instead of flying across the floor.',
      camera: v([0, 0.3, 0.3], 15, 38, 0.85), motion: { type: 'sweep', angle: 40, period: 14 } },
    { scene: 'lab', chapter: 'In the lab', kicker: 'In the lab', title: 'Two researchers at the bench',
      notes: 'Double-click anything to glide in on it; R puts the view back.',
      body: 'Placeholder caption. Scenes nest as deep as you like: this lab sits inside the city, and the building folds open as the camera goes in.',
      camera: v([0, 1.0, -0.2], 18, 13, 0.78) },
    { scene: 'lab', kicker: 'In the lab', title: 'Looking closer', caption: { position: 'right' },
      body: 'Placeholder caption. A second stop in the same scene just moves the camera.',
      camera: v([0.1, 1.15, -0.25], -24, 10, 0.55) },
    { scene: 'lab', kicker: 'In the lab', title: 'Straight down into one dish', caption: { position: 'bottom' },
      body: 'Placeholder caption. A top-down view of a single plate, close enough to see individual colonies.',
      camera: v([0.32, 0.93, 0.12], 0, 89, 0.036) },
    { scene: 'city', kicker: 'Back out', title: 'Come back to a place you have been',
      body: 'A stop can return to any scene. This one climbs back out of the lab to the city and takes a new angle, slowly circling.',
      camera: v([0, 0.4, 0], -60, 26, 0.72), motion: { type: 'orbit', speed: -5 } },
    { scene: 'mice', chapter: 'Results', kicker: 'Two mice', title: 'Two mice, side by side',
      body: 'Placeholder caption. From the city the camera travels across the floor to the next station.',
      camera: v([0, 0.4, 0], 0, 22, 0.72) },
    { scene: 'mice', kicker: 'Two mice', title: 'A measurement for each', state: 1,
      body: 'Placeholder caption. A bar chart slides in above both mice and settles. Swap the bar heights for your own values.',
      camera: v([0, 0.82, 0], 0, 9, 0.86) },
    { scene: 'fox', kicker: 'Animated model', title: 'A model that brings its own motion', state: 1,
      body: 'This fox is a model file with three animation clips. This stop plays the walk while the camera orbits the other way. Fox by PixelMannen, rigged by tomkranis, glTF by AsoboStudio and scurest, under CC BY 4.0.',
      camera: v([0, 0.55, 0], 14, 16, 1.05), motion: { type: 'orbit', speed: -9 } },
    { scene: 'fox', kicker: 'Animated model', title: 'And pick up the pace', state: 2,
      body: 'Same scene, next state: the run clip, with the camera panning side to side instead.',
      camera: v([0, 0.55, 0], -30, 24, 0.95), motion: { type: 'pan', distance: 1.2, period: 9 } },
    { scene: 'mechanism', chapter: 'Chemistry', kicker: 'Mechanism', title: 'A state for every stop',
      body: 'Hydroxide on the left, bromomethane on the right. This scene stores one arrangement per state, and Next plays the change between them.',
      camera: v([0, 1.75, 0], 0, 12, 1) },
    { scene: 'mechanism', kicker: 'Mechanism', title: 'Backside attack', state: 1,
      notes: 'The curly arrows draw themselves in: an arrow object with the "Draw in" entrance.',
      body: 'The nucleophile approaches carbon from the side opposite bromine, in line with the C–Br bond.',
      camera: v([-0.5, 1.75, 0], -18, 12, 0.8) },
    { scene: 'mechanism', kicker: 'Mechanism', title: 'Transition state', state: 2,
      notes: 'The callout is clickable (the pulsing ring): it opens a note card.',
      body: 'Carbon is briefly bonded to five atoms. Its bonds to oxygen and bromine are both partial, and the three hydrogens sit flat in one plane.',
      camera: v([0, 1.75, 0], 16, 9, 0.6), motion: { type: 'sweep', angle: 24, period: 10 } },
    { scene: 'mechanism', kicker: 'Mechanism', title: 'Inversion', state: 3,
      body: 'The C–O bond completes and bromide leaves. The hydrogens have flipped to the far side, like an umbrella turning inside out.',
      camera: v([0.5, 1.75, 0], 0, 12, 0.95) },
    { scene: 'earth', chapter: 'Wrap-up', kicker: 'Big picture', title: 'End where you started', caption: { position: 'center', size: 'l' },
      body: 'Back to the whole world, from the other side. Press Next to return to the start.',
      camera: v([0, 2.9, 0], 200, 20, 1.2), motion: { type: 'orbit', speed: 5 } },
  ],
};
writeFileSync('decks/demo.json', JSON.stringify(deck, null, 2) + '\n');
console.log('stops', deck.stops.length, 'roots', pos);
