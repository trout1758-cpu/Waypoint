// TISSUE — a root space: the prostate tumour with NK cells at its edge. Slides 1, 4 and 13.
// The NK cell touching the tumour's right flank is where the final MODEL sits, nested.
import { COLORS } from '../palette.mjs';
import { model } from '../assets.mjs';

export const EDGE_CELL = [0.62, 1.225, 0.35];   // centre of the NK cell at the tumour's edge

export default function tissue() {
  return { id: 'tissue', label: 'Tissue', radius: 4, place: { x: 0, z: 0, yaw: 0 }, objects: [
    ...model('tumour', 'tumor_v3_lite', { position: [-0.8, 0, 0], height: 2.4, tint: COLORS.tumour, name: 'Prostate tumour', props: { hideInside: true } }),
    ...model('nk-edge', 'nk_cell_stylized', { position: [0.62, 0.95, 0.35], height: 0.55, tint: COLORS.nk, name: 'NK cell at the edge', props: { hideInside: true } }),
    ...model('nk-2', 'nk_cell_stylized', { position: [-0.1, 0.05, 1.35], height: 0.45, tint: COLORS.nk, name: 'NK cell' }),
    ...model('nk-3', 'nk_cell_stylized', { position: [-2.3, 1.6, 0.6], height: 0.4, tint: COLORS.nk, name: 'NK cell' }),
  ] };
}
