// DISH — a root space: two culture wells side by side, where every experiment ran. Slides 5, 7, 9 and 12.
// The right well's NK cell is the one the camera dives into (the CELL scene sits exactly on it). Everything here
// shrinks away while the camera is inside the cell, so the well never walls in the close-ups.
import { COLORS, sceneLabel } from '../palette.mjs';
import { model } from '../assets.mjs';

export const WELL = { left: [-1.35, 0, 0], right: [1.35, 0, 0] };
export const DIVE_CELL = [1.35, 0.575, 0];   // centre of the right well's NK cell; cell.mjs places CELL here

// Experiment 3's opening: the molecules the tumour secretes, floating round the right well's NK cell (slide 9's
// computational screen), then only CXCL12, which came out on top. Hidden in the dish's own look; those stops show them.
const AROUND = [[0.45, 0.25, 0.3], [-0.4, 0.3, 0.35], [0.5, -0.2, 0.25], [-0.5, -0.1, 0.3], [0.1, 0.5, 0.25], [0.35, 0.35, -0.4],
  [-0.3, 0.45, -0.3], [0.55, 0.05, -0.25], [-0.55, 0.15, -0.2], [0.0, -0.3, 0.5], [-0.2, 0.2, 0.55], [0.3, -0.25, -0.45]];
const MUTED = ['#7D8A96', '#8A7F96', '#7F968A', '#96907F'];
const PICKED = [0, 3, 10];   // where the CXCL12 molecules float
const near = (v) => DIVE_CELL.map((c, i) => +(c + v[i]).toFixed(4));
const molecule = (id, name, at, color) => ({ id, type: 'sphere', name, color, rough: 0.6, position: near(at), rotation: [0, 0, 0],
  scale: [0.1, 0.1, 0.1], hideInside: true, states: { 0: { hidden: true } }, appear: { style: 'pop' } });
export const CANDIDATES = AROUND.map((_, i) => 'cand-' + (i + 1));
export const CHOSEN = [...PICKED.map((i) => 'cxcl12-' + (i + 1)), 'l-cxcl12', 'l-cxcr4'];
function secreted() {
  return [
    ...AROUND.map((v, i) => molecule('cand-' + (i + 1), 'secreted factor (candidate)', v, MUTED[i % MUTED.length])),
    ...PICKED.map((i) => molecule('cxcl12-' + (i + 1), 'CXCL12', AROUND[i], COLORS.cxcl12)),
    { ...sceneLabel('l-cxcl12', 'CXCL12', near([-0.2, 0.36, 0.55]), { size: 0.08 }), hideInside: true, states: { 0: { hidden: true } } },
    { ...sceneLabel('l-cxcr4', 'CXCR4', near([-0.38, 0.22, 0.1]), { size: 0.08 }), hideInside: true, states: { 0: { hidden: true } } },
  ];
}

// Experiment 1's paired design: each patient gives a normal and a tumour sample, so the wells get names and an arc
// pairs them. Hidden in the dish's own look; "Two wells" shows them.
const e1 = { states: { 0: { hidden: true } }, appear: { style: 'fade' }, exit: 'fade', hideInside: true };
export const E1_DISH = ['e1-well-normal', 'e1-well-tumor', 'e1-pair', 'e1-l-pair'];
function pairing() {
  return [
    { ...sceneLabel('e1-well-normal', 'Normal', [WELL.left[0], 0.2, 1.3], { size: 0.2 }), ...e1 },
    { ...sceneLabel('e1-well-tumor', 'Tumor', [WELL.right[0], 0.2, 1.3], { size: 0.2 }), ...e1 },
    { id: 'e1-pair', type: 'arrow', name: 'same patient', to: [WELL.right[0] - WELL.left[0], 0, 0], bend: 0.28, head: 0, width: 0.03, color: '#D5DEE4',
      position: [WELL.left[0], 1.0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], ...e1, appear: { style: 'draw' }, exit: 'draw' },
    { ...sceneLabel('e1-l-pair', 'same patient', [0, 1.62, 0], { size: 0.16 }), ...e1 },
  ];
}

// Experiment 2's killing assay: NK cells against PC3 targets. The right well's NK cell (metformin-treated: the one the
// camera dives into) has killed its neighbour, which lies in pieces, apoptotic bodies, where the live PC3 stood; the left
// well's untreated, tumour-conditioned NK cell sits among live targets. Hidden in the dish's own look; Experiment 2's
// dish stops show them (and hide the live PC3 that died).
const DEAD_AT = [1.7, 0.36, 0.3];
const BITS = [[0, 0, 0, 0.13], [0.11, 0.04, 0.07, 0.08], [-0.06, 0.07, 0.11, 0.07], [0.09, -0.01, -0.09, 0.09], [-0.11, 0.01, -0.05, 0.06], [0.02, 0.09, -0.02, 0.06]];
const dead = () => BITS.map(([x, y, z, d], i) => ({ id: 'e2-dead-' + (i + 1), type: 'sphere', name: 'killed PC3 (apoptotic body)', color: COLORS.tumour,
  opacity: 0.9, rough: 0.6, position: [DEAD_AT[0] + x, DEAD_AT[1] + y, DEAD_AT[2] + z], rotation: [0, 0, 0], scale: [d, d, d], ...e1, appear: { style: 'pop' }, exit: 'pop' }));
const DEAD = BITS.map((_, i) => 'e2-dead-' + (i + 1));
export const E2_DISH = {
  assay: [...DEAD, 'e2-l-target', 'e2-l-dead'],
  wells: [...DEAD, 'e2-pc3-l1', 'e2-pc3-l2', 'e2-well-l', 'e2-well-r'],
};
function killing() {
  const props = { ...e1 };
  return [
    ...dead(),
    ...model('e2-pc3-l1', 'pc3_cancer_cell', { position: [-0.95, 0.3, 0.4], rotation: [0, -20, 0], height: 0.3, size: [0.75, 0.3, 0.75], labelSize: 0.16, name: 'PC3 target', props }),
    ...model('e2-pc3-l2', 'pc3_cancer_cell', { position: [-1.8, 0.3, -0.4], rotation: [0, 110, 0], height: 0.26, size: [0.65, 0.26, 0.65], labelSize: 0.16, name: 'PC3 target', props }),
    { ...sceneLabel('e2-l-target', 'PC3 target', [0.8, 0.78, 0.35], { size: 0.13 }), ...e1 },
    { ...sceneLabel('e2-l-dead', 'killed', [2.05, 0.5, 0.5], { size: 0.13, color: '#FFD9DA' }), ...e1 },
    { ...sceneLabel('e2-well-l', 'Tumor-conditioned', [WELL.left[0], 0.2, 1.3], { size: 0.2 }), ...e1 },
    { ...sceneLabel('e2-well-r', '+ Metformin', [WELL.right[0], 0.2, 1.3], { size: 0.2 }), ...e1 },
  ];
}

// Before the conclusion, "The setting": the two wells turn out to be two of a 6-well plate's, and the label names what
// fills them. The plate's wells are spaced 39 mm apart, the wells 35 mm across: at height PLATE_H its pitch is the
// 2.7 between WELL.left and WELL.right. Turned a quarter, its two columns run back from the two wells, which fill its
// front row; the one well the file comes with filled (its front middle) lands behind the right well, a third in use.
const WELL_H = 1.127;                           // culture_well.glb is 1.95 times as wide as it is tall: 2.2 across
const WELL_SEE = 0.3;                           // walls and medium see-through, so the cells on the well floor show
const PLATE_H = 1.311;                          // culture_well_plate.glb: 2.06 units between wells at height 1
export const PLATE_AT = [0, -0.06, -2.7];       // its well floors level with the wells' (its rim skirt goes lower)
export const LIM_DISH = ['lim-l-medium', 'plate'];
const limits = () => [
  ...model('plate', 'culture_well_plate', { position: PLATE_AT, rotation: [0, 90, 0], height: PLATE_H, size: [8.8, PLATE_H, 5.9], name: '6-well plate',
    props: { hideInside: true, opacity: WELL_SEE, states: { 0: { hidden: true } }, appear: { style: 'fade' }, exit: 'fade' } }),
  { ...sceneLabel('lim-l-medium', 'tumor-conditioned medium', [0, 1.4, 1.2], { size: 0.42 }), hideInside: true, states: { 0: { hidden: true } }, appear: { style: 'fade' }, exit: 'fade' },
];

export default function dish() {
  return { id: 'dish', label: 'The dish', radius: 3, place: { x: 80, z: 0, yaw: 0 }, objects: [
    ...model('well-l', 'culture_well', { position: WELL.left, height: WELL_H, size: [2.2, WELL_H, 2.2], props: { hideInside: true, opacity: WELL_SEE } }),
    ...model('well-r', 'culture_well', { position: WELL.right, height: WELL_H, size: [2.2, WELL_H, 2.2], props: { hideInside: true, opacity: WELL_SEE } }),
    ...model('nk-l', 'nk_cell_stylized', { position: [-1.35, 0.35, 0], height: 0.45, tint: COLORS.nk, name: 'NK cell (left well)', props: { hideInside: true } }),
    ...model('nk-r', 'nk_cell_stylized', { position: [1.35, 0.35, 0], height: 0.45, tint: COLORS.nk, name: 'NK cell (right well)', props: { hideInside: true } }),
    ...model('pc3', 'pc3_cancer_cell', { position: [1.75, 0.3, 0.35], rotation: [0, -30, 0], height: 0.3, size: [0.75, 0.3, 0.75], labelSize: 0.16, name: 'PC3 cancer cell', props: { hideInside: true } }),
    ...model('pc3-2', 'pc3_cancer_cell', { position: [0.95, 0.3, -0.45], rotation: [0, 70, 0], height: 0.26, size: [0.65, 0.26, 0.65], labelSize: 0.16, name: 'PC3 cancer cell', props: { hideInside: true } }),
    ...secreted(),
    ...pairing(),
    ...killing(),
    ...limits(),
  ] };
}
