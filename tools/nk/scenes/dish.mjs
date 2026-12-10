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

export default function dish() {
  return { id: 'dish', label: 'The dish', radius: 3, place: { x: 80, z: 0, yaw: 0 }, objects: [
    ...model('well-l', 'culture_well', { position: WELL.left, height: 0.8, size: [2.2, 0.8, 2.2], props: { hideInside: true } }),
    ...model('well-r', 'culture_well', { position: WELL.right, height: 0.8, size: [2.2, 0.8, 2.2], props: { hideInside: true } }),
    ...model('nk-l', 'nk_cell_stylized', { position: [-1.35, 0.35, 0], height: 0.45, tint: COLORS.nk, name: 'NK cell (left well)', props: { hideInside: true } }),
    ...model('nk-r', 'nk_cell_stylized', { position: [1.35, 0.35, 0], height: 0.45, tint: COLORS.nk, name: 'NK cell (right well)', props: { hideInside: true } }),
    ...model('pc3', 'pc3_cancer_cell', { position: [1.95, 0.3, 0.55], height: 0.5, size: [0.5, 0.5, 0.5], labelSize: 0.16, props: { hideInside: true } }),
    ...secreted(),
  ] };
}
