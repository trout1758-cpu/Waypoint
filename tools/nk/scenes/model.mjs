// MODEL — inside the tissue, on the NK cell at the tumour's edge: the whole mechanism assembled, tumour wall at
// left, the schematic NK cell at right. A 3D build of the paper's own diagram. Slide 13.
//
// It is Experiment 3's cell (cellParts) with every link of the chain showing at once: both ligands docked, CXCR4
// multiplied, C/EBP-β on the autophagy genes, the autophagosome crossed out. Left out: the experiments' own marks (the
// two cuts, the added CXCL12, the figure references) and the receptors before binding. The tumour is the signal
// source here, so more ligand crosses the gap from it.
import { COLORS, sceneLabel } from '../palette.mjs';
import { model as file } from '../assets.mjs';
import { cellParts, DOCK } from './cell.mjs';

export const CELL_AT = [1.1, 0, 0];   // the cell's centre in this scene
const r4 = (v) => +v.toFixed(4) || 0, add = (a, b) => a.map((v, i) => r4(v + b[i]));

// What the final picture leaves out of the cell.
const MARKS = /^m-(cut1|cut2|add)-[ab]$|^m-l-fig/;
const BEFORE = new Set(['m-tgfbR', 'm-cxcr4', 'm-mito1', 'm-mito2']);   // unbound receptors; mitochondria are Experiment 1's

// Free ligand in the gap between the tumour and the cell, along the two arrows (this scene's coordinates).
const GAP = {
  tgfb: [[-2.3, 0.28, 0.3, [10, 60, 40]], [-1.75, 0.45, -0.3, [-30, 20, 30]]],
  cxcl12: [[-1.9, -0.66, 0.2, [0, 40, 80]], [-1.95, -1.5, -0.2, [20, -60, 160]]],
};
// The free ligands' names sit above and below their arrows, as in the figure.
const MOVE = { 'm-l-tgfb': [-2.3, 1.38, 0.3], 'm-l-cxcl12': [-2.45, -1.88, 0.3] };

function mechanism() {
  return cellParts('m-', CELL_AT)
    .filter((o) => !MARKS.test(o.id) && !BEFORE.has(o.id.replace(/~label$/, '')))
    .map((o) => {
      const { states, ...shown } = o;   // everything shows: no stop has to switch it on
      if (MOVE[o.id]) return { ...shown, position: MOVE[o.id] };
      if (o.id === 'm-tgfb' || o.id === 'm-cxcl12') {
        const dock = DOCK[o.id.slice(2)];
        return { ...shown, position: add(dock.position, CELL_AT), rotation: dock.rotation };
      }
      return shown;
    });
}

export default function model() {
  return { id: 'model', label: 'The mechanism', parent: 'tissue', radius: 3, place: { position: [0.46, 1.225, 0.35], rotation: [0, 0, 0], scale: 0.145 },
    objects: [
      // A tumour mass larger than the frame, its flank facing the cell across the gap, as the figure's wall of cells.
      ...file('m-wall', 'tumor_v3_lite', { position: [-5.4, -2.6, -0.6], height: 5.2, tint: COLORS.tumour, name: 'Tumour wall' }),
      sceneLabel('m-l-tumour', 'Tumor', [-3.45, -0.1, 1.5], { size: 0.26 }),
      ...mechanism(),
      ...GAP.tgfb.flatMap(([x, y, z, rot], i) => file('m-tgfb-g' + (i + 1), 'TGF-beta_dimer_surface', { position: [x, y, z], rotation: rot, height: 0.3, tint: COLORS.tgfb, name: 'TGF-β (free)' })),
      ...GAP.cxcl12.flatMap(([x, y, z, rot], i) => file('m-cxcl12-g' + (i + 1), 'CXCL12_surface', { position: [x, y, z], rotation: rot, height: 0.42, tint: COLORS.cxcl12, name: 'CXCL12 (free)' })),
    ] };
}
