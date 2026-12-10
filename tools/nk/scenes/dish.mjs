// DISH — a root space: two culture wells side by side, where every experiment ran. Slides 5, 7, 9 and 12.
// The right well's NK cell is the one the camera dives into (the CELL scene sits exactly on it). Everything here
// shrinks away while the camera is inside the cell, so the well never walls in the close-ups.
import { COLORS } from '../palette.mjs';
import { model } from '../assets.mjs';

export const WELL = { left: [-1.35, 0, 0], right: [1.35, 0, 0] };
export const DIVE_CELL = [1.35, 0.575, 0];   // centre of the right well's NK cell; cell.mjs places CELL here

export default function dish() {
  return { id: 'dish', label: 'The dish', radius: 3, place: { x: 80, z: 0, yaw: 0 }, objects: [
    ...model('well-l', 'culture_well', { position: WELL.left, height: 0.8, size: [2.2, 0.8, 2.2], props: { hideInside: true } }),
    ...model('well-r', 'culture_well', { position: WELL.right, height: 0.8, size: [2.2, 0.8, 2.2], props: { hideInside: true } }),
    ...model('nk-l', 'nk_cell_stylized', { position: [-1.35, 0.35, 0], height: 0.45, tint: COLORS.nk, name: 'NK cell (left well)', props: { hideInside: true } }),
    ...model('nk-r', 'nk_cell_stylized', { position: [1.35, 0.35, 0], height: 0.45, tint: COLORS.nk, name: 'NK cell (right well)', props: { hideInside: true } }),
    ...model('pc3', 'pc3_cancer_cell', { position: [1.95, 0.3, 0.55], height: 0.5, size: [0.5, 0.5, 0.5], labelSize: 0.16, props: { hideInside: true } }),
  ] };
}
