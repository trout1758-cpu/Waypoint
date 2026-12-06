// Writes decks/demo.json, the example deck: `npm run make-demo`.
// Everything in it is built from the editor's own objects (shapes, charts, labels), so it shows what you
// can make yourself. Scene and object ids are fixed: the checks in test/ rely on them.
import { writeFileSync } from 'node:fs';

// Root scenes stand on the same spiral the engine uses for scenes with no place of their own.
const s = 15, b = (s * 1.3) / (2 * Math.PI); let th = (s * 0.62) / b; const pos = [];
for (let i = 0; i < 4; i++) { const r = b * th; pos.push([+(r * Math.cos(th)).toFixed(2), +(-r * Math.sin(th)).toFixed(2)]); th += s / Math.hypot(r, b); }
const v = (focus, azimuth, elevation, zoom) => ({ focus, azimuth, elevation, zoom });

// The words on a stop: a small label, a title and a line of body text in the lower left, laid out the way
// the editor lays out a new text block. The 3D view shifts right (offset) to keep the words on clear floor.
// Ids are per stop and per role, so the same role on the next stop glides into place rather than fading.
function words(n, label, title, body) {
  const x = 4, w = 34, tSize = 5.6, perLine = (w * 1.7) / (tSize * 0.62);
  const tLines = Math.max(1, Math.ceil(title.length / perLine)), bLines = body ? Math.max(1, Math.ceil(body.length / ((w * 1.7) / 1.05))) : 0;
  const hLabel = 3.4, hTitle = tLines * tSize * 1.08 + tSize * 0.8, hBody = body ? bLines * 2.1 * 1.5 + 2.1 * 0.8 : 0;
  let y = +(84 - hLabel - hTitle - hBody).toFixed(2);
  const out = [{ id: 'label-' + n, type: 'text', style: 'label', x, y, w, h: hLabel, text: label, glow: true }];
  y = +(y + hLabel).toFixed(2);
  out.push({ id: 'title-' + n, type: 'text', style: 'title', x, y, w, h: +hTitle.toFixed(2), text: title, glow: true });
  y = +(y + hTitle).toFixed(2);
  if (body) out.push({ id: 'body-' + n, type: 'text', style: 'body', x, y, w, h: +hBody.toFixed(2), text: body, glow: true });
  return { name: title, overlay: out, offset: [0.15, -0.02] };
}
const hidden = (...ks) => Object.fromEntries(ks.map((k) => [k, { hidden: true }]));
const shape = (id, type, name, position, size, color, more = {}) => ({ id, type, name, position, rotation: [0, 0, 0], scale: [size, size, size], color, lowPoly: true, ...more });

const deck = {
  version: 2,
  name: 'Waypoint example',
  title: 'Shapes, charts and states',
  intro: 'Each place is a scene built from simple objects. Scenes can sit inside each other, and each stop can show a scene in a different state.',
  spacing: 15,
  overview: { azimuth: 205, elevation: 44, zoom: 1 },
  assets: [],
  scenes: [
    { id: 'shapes', label: 'Shapes', radius: 3, place: { x: pos[0][0], z: pos[0][1] }, objects: [
      shape('pedestal', 'box', 'Pedestal', [0, 0.8, 0], 1.6, '#C5CDD8'),
      shape('ball', 'sphere', 'Sphere', [-2, 0.4, 1], 0.8, '#2B7BD8'),
      shape('cone', 'cone', 'Cone', [2, 0.5, 1], 1, '#EE4E1B'),
      shape('ring', 'torus', 'Ring', [-1.9, 0.75, -1.3], 1.4, '#F2B632', { rotation: [90, 0, 0] }),
      shape('gem', 'gem', 'Gem', [2.1, 0.9, -1.1], 0.9, '#2A9D97', { spin: 25, bob: 0.08 }),
      shape('drum', 'cylinder', 'Cylinder', [0, 0.35, 2.1], 0.7, '#6C7F9B'),
    ] },
    { id: 'inside', label: 'On the pedestal', parent: 'shapes', radius: 2.2, place: { position: [0, 1.6, 0], rotation: [0, 0, 0], scale: 0.32 }, objects: [
      { id: 'platform', type: 'cylinder', name: 'Platform', position: [0, 0.15, 0], rotation: [0, 0, 0], scale: [2.4, 0.3, 2.4], color: '#E4E8EE' },
      shape('tower1', 'pyramid', 'Pyramid', [-1.5, 0.5, -0.6], 1, '#6C7F9B'),
      shape('tower2', 'capsule', 'Capsule', [1.5, 0.75, -0.5], 1, '#2B7BD8'),
      { id: 'sign', type: 'sign', name: 'Sign', text: 'A scene\ninside a scene', size: 0.22, font: 'display', color: '#13233A', fill: '#FFFFFF', position: [0, 0.05, 1.7], rotation: [-60, 0, 0], scale: [1, 1, 1] },
    ] },
    { id: 'core', label: 'On the platform', parent: 'inside', radius: 1.6, place: { position: [0, 0.3, 0], rotation: [0, 0, 0], scale: 0.45 }, objects: [
      ...[0, 1, 2, 3, 4, 5].map((k) => shape('block' + k, 'box', 'Block ' + (k + 1), [Math.cos(k * Math.PI / 3) * 1.1, 0.25, Math.sin(k * Math.PI / 3) * 1.1], 0.5, ['#EE4E1B', '#F2B632', '#2A9D97', '#2B7BD8', '#6C7F9B', '#C5CDD8'][k])),
      shape('centre', 'gem', 'Centre', [0, 0.55, 0], 0.7, '#13233A', { spin: 30 }),
    ] },
    { id: 'growth', label: 'Growth', radius: 2.6, place: { x: pos[1][0], z: pos[1][1] }, states: [{ name: 'Empty' }, { name: 'Bars' }, { name: 'Trend' }], objects: [
      { id: 'bars', type: 'bars', name: 'Bar chart', values: [0.5, 0.8, 1.1, 1.6, 2.1], colors: ['#9AA6B6', '#EE4E1B'], barWidth: 0.34, gap: 0.14, position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], appear: { style: 'grow' }, states: hidden(0) },
      { id: 'trend', type: 'linechart', name: 'Trend', values: [0.7, 1.0, 1.3, 1.8, 2.3], labels: '2021, 2022, 2023, 2024, 2025', width: 2.4, color: '#13233A', thickness: 0.035, position: [0, 0.2, 0.5], rotation: [0, 0, 0], scale: [1, 1, 1], appear: { style: 'draw' }, states: hidden(0, 1) },
      { id: 'total', type: 'number', name: 'Total', value: 320, suffix: '%', size: 0.42, color: '#13233A', fill: '#FFFFFF', position: [1.7, 2.3, 0], rotation: [0, 0, 0], scale: [1, 1, 1], appear: { style: 'fade' }, states: hidden(0, 1) },
    ] },
    { id: 'split', label: 'Shares', radius: 2.2, place: { x: pos[2][0], z: pos[2][1] }, states: [{ name: 'Before' }, { name: 'After' }], objects: [
      { id: 'donut', type: 'donut', name: 'Donut chart', values: [45, 30, 25], colors: ['#EE4E1B', '#2B7BD8', '#9AA6B6'], radius: 1, hole: 0.45, height: 0.22, lift: true, position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      { id: 'share', type: 'callout', name: 'Biggest share', text: 'largest share: 45%', lift: 0.8, lean: 0.35, size: 0.2, position: [0.5, 0.3, 0.3], rotation: [0, 0, 0], scale: [1, 1, 1], appear: { style: 'pop' }, states: hidden(0),
        link: { title: 'Largest share', note: 'Click a callout like this one in the preview to open a note.' } },
    ] },
    { id: 'steps', label: 'Steps', radius: 3, place: { x: pos[3][0], z: pos[3][1] }, states: [{ name: 'Apart' }, { name: 'Arrows' }, { name: 'Together' }, { name: 'Stacked' }], objects: [
      { ...shape('a', 'box', 'Block A', [-1.8, 0.3, 0], 0.6, '#EE4E1B'), states: { 2: { position: [-0.6, 0.3, 0] }, 3: { position: [0, 0.3, 0] } } },
      { ...shape('b', 'box', 'Block B', [0, 0.3, 0], 0.6, '#2B7BD8'), states: { 3: { position: [0, 0.9, 0], rotation: [0, 20, 0] } } },
      { ...shape('c', 'box', 'Block C', [1.8, 0.3, 0], 0.6, '#2A9D97'), states: { 2: { position: [0.6, 0.3, 0] }, 3: { position: [0, 1.5, 0], rotation: [0, 40, 0] } } },
      { id: 'push', type: 'arrow', name: 'Push', to: [1.1, 0, 0], bend: 0.35, width: 0.05, color: '#EE4E1B', position: [-1.7, 0.9, 0], rotation: [0, 0, 0], scale: [1, 1, 1], appear: { style: 'draw' }, exit: 'fade', states: hidden(0, 2, 3) },
      { id: 'pull', type: 'arrow', name: 'Pull', to: [-1.1, 0, 0], bend: 0.35, width: 0.05, color: '#2A9D97', position: [1.7, 0.9, 0], rotation: [0, 0, 0], scale: [1, 1, 1], appear: { style: 'draw' }, exit: 'fade', states: hidden(0, 2, 3) },
      { id: 'note', type: 'callout', name: 'Note', text: 'touching now', lift: 0.8, lean: -0.3, size: 0.2, position: [0, 0.6, 0], rotation: [0, 0, 0], scale: [1, 1, 1], appear: { style: 'pop' }, exit: 'fade', states: hidden(0, 1, 3),
        link: { title: 'Touching', note: 'Objects can carry a note that opens when you click them in the preview.' } },
    ] },
  ],
  stops: [
    { overview: true },
    { scene: 'shapes', chapter: 'Scenes', ...words(2, 'Scenes', 'Start with simple shapes', 'Each place is a scene. The camera circles this one until you press Next. A stop can orbit, sweep, pan, or hold still.'),
      camera: v([0, 1, 0], 0, 18, 1.05), motion: { type: 'orbit', speed: 7 } },
    { scene: 'inside', ...words(3, 'Inside', 'A scene inside a scene', 'This scene sits on top of the pedestal, shrunk to fit. Next dives into it rather than flying across the floor.'),
      camera: v([0, 0.5, 0], 15, 40, 0.72), motion: { type: 'sweep', angle: 30, period: 14 } },
    { scene: 'core', chapter: 'Deeper', ...words(4, 'Deeper', 'And one more level down', 'Scenes nest as deep as you like. This ring of blocks sits on the platform of the scene above.'),
      camera: v([0, 0.4, 0], 20, 22, 0.85) },
    { scene: 'core', ...words(5, 'Deeper', 'Same scene, new angle', 'A second stop in the same scene just moves the camera.'),
      camera: v([0, 0.4, 0], -40, 14, 0.6) },
    { scene: 'core', ...words(6, 'Deeper', 'Straight down from above', 'Any angle works, including looking straight down.'),
      camera: v([0, 0.3, 0], 0, 89, 0.7) },
    { scene: 'inside', ...words(7, 'Back out', 'Come back out', 'A stop can return to any scene it has been to. This one climbs back out and slowly circles.'),
      camera: v([0, 0.5, 0], -60, 26, 0.85), motion: { type: 'orbit', speed: -5 } },
    { scene: 'growth', chapter: 'Data', state: 1, ...words(8, 'Data', 'A chart that grows in', 'The scene is in its “Bars” state here, so the bar chart grows in on arrival. Change the values in the scene panel.'),
      camera: v([0, 1, 0], 0, 16, 1) },
    { scene: 'growth', state: 2, ...words(9, 'Data', 'Add the trend', 'The next state draws a line chart over the bars and counts up the total.'),
      camera: v([0, 1.1, 0], -20, 10, 0.95) },
    { scene: 'split', state: 0, ...words(10, 'Shares', 'A donut for parts of a whole', 'Charts are objects like any other: move, turn and size them, and show them at the stops you choose.'),
      camera: v([0, 0.4, 0], 14, 30, 1.05), motion: { type: 'orbit', speed: -9 } },
    { scene: 'split', state: 1, ...words(11, 'Shares', 'Point at what matters', 'A callout pops in at this state. Click it to open its note.'),
      camera: v([0, 0.4, 0], -30, 36, 0.95), motion: { type: 'pan', distance: 0.8, period: 9 } },
    { scene: 'steps', chapter: 'States', ...words(12, 'States', 'A state for every stop', 'This scene stores one arrangement per state, and Next plays the change between them.'),
      camera: v([0, 0.6, 0], 0, 16, 1) },
    { scene: 'steps', state: 1, ...words(13, 'States', 'Arrows draw themselves in', 'In the “Arrows” state two arrows appear. Each object picks how it comes in and goes out.'),
      camera: v([0, 0.6, 0], -15, 14, 0.85) },
    { scene: 'steps', state: 2, ...words(14, 'States', 'Objects glide to new places', 'The outer blocks move in. Positions belong to the state, so every stop that uses it agrees.'),
      camera: v([0, 0.6, 0], 16, 12, 0.7), motion: { type: 'sweep', angle: 24, period: 10 } },
    { scene: 'steps', state: 3, ...words(15, 'States', 'And end up somewhere new', 'The last state stacks the blocks. Going back plays every step in reverse.'),
      camera: v([0, 0.9, 0], 0, 14, 0.85) },
    { scene: 'shapes', chapter: 'Wrap-up', ...words(16, 'Wrap-up', 'End where you started', 'Back to the first scene, from the other side. Next returns to the start.'),
      camera: v([0, 1, 0], 200, 24, 1.15), motion: { type: 'orbit', speed: 5 } },
  ],
};
writeFileSync(new URL('../decks/demo.json', import.meta.url), JSON.stringify(deck, null, 2) + '\n');
console.log('stops', deck.stops.length, 'roots', pos);
