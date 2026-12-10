// MODEL — inside the tissue, on the NK cell at the tumour's edge: the whole mechanism assembled, tumour wall at
// left, the schematic NK cell at right. A 3D build of the paper's own diagram. Slide 13.
import { COLORS, sceneLabel } from '../palette.mjs';
import { model as file } from '../assets.mjs';
import { cellParts } from './cell.mjs';

export const CELL_AT = [1.1, 0, 0];   // the cell's centre in this scene

export default function model() {
  return { id: 'model', label: 'The mechanism', parent: 'tissue', radius: 3, place: { position: [0.46, 1.225, 0.35], rotation: [0, 0, 0], scale: 0.145 },
    objects: [
      ...file('m-wall', 'tumor_v3_lite', { position: [-3.0, -1.6, 0], height: 3.2, tint: COLORS.tumour, name: 'Tumour wall' }),
      sceneLabel('m-l-tumour', 'Tumor', [-3.0, 1.85, 0.4]),
      ...cellParts('m-', CELL_AT),
    ] };
}
