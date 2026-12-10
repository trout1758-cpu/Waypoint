// CELL — inside the dish: one NK cell at diagram scale, receptors, nucleus and autophagosomes in one scene,
// laid out like the paper's own mechanism figure (slide 13): receptors on the left membrane facing the tumour,
// nucleus upper right, autophagosome below it. Slides 5 to 12. Camera at azimuth 0 looks at it as the figure does.
import { COLORS, sceneLabel } from '../palette.mjs';
import { model } from '../assets.mjs';

export const R = 1.9;   // the cell's radius, in this scene's units

// Where things sit, relative to the cell's centre. Sections aim cameras at these.
export const AT = {
  tgfbR: [-1.27, 0.89, 0],      // TGF-β receptor base, on the membrane at 145°
  cxcr4: [-1.27, -0.89, 0],     // CXCR4 base, on the membrane at 215°
  tgfb: [-2.45, 1.45, 0],       // TGF-β arriving
  cxcl12: [-2.45, -1.3, 0],     // CXCL12 arriving
  nucleus: [0.55, 0.5, 0],      // nucleus centre
  cebpb: [0.45, 0.45, 0.35],    // C/EBP-β on the genes
  autophagosome: [0.75, -1.1, 0.2],
  phagophore: [-0.2, -1.0, 0.45],
  lysosome: [1.3, -0.75, 0.3],
};
const add = (a, b) => a.map((v, i) => +(v + b[i]).toFixed(4));
const below = (p, h) => [p[0], +(p[1] - h / 2).toFixed(4), p[2]];   // a model's base, from where its middle should be

// The cell itself, shared by CELL and by the final MODEL: membrane, receptors, ligands, nucleus, C/EBP-β,
// autophagy machinery and mitochondria. `p` prefixes ids; `o` offsets everything.
export function cellParts(p, o = [0, 0, 0]) {
  const at = (k) => add(AT[k], o);
  return [
    { id: p + 'body', type: 'sphere', name: 'NK cell membrane', color: COLORS.nk, opacity: 0.16, position: o, rotation: [0, 0, 0], scale: [R * 2, R * 2, R * 2] },
    ...model(p + 'tgfbR', 'TGFb_receptor_unbound_surface', { position: at('tgfbR'), rotation: [0, 0, 55], height: 0.95, tint: COLORS.tgfb, name: 'TGF-β receptor' }),
    ...model(p + 'cxcr4', 'CXCR4_unbound_surface', { position: at('cxcr4'), rotation: [0, 0, 125], height: 0.8, tint: COLORS.cxcl12, name: 'CXCR4' }),
    ...model(p + 'tgfb', 'TGF-beta_dimer_surface', { position: below(at('tgfb'), 0.32), height: 0.32, tint: COLORS.tgfb, name: 'TGF-β' }),
    ...model(p + 'cxcl12', 'CXCL12_surface', { position: below(at('cxcl12'), 0.32), height: 0.32, tint: COLORS.cxcl12, name: 'CXCL12' }),
    ...model(p + 'nucleus', 'nucleus_cutaway', { position: below(at('nucleus'), 1.5), height: 1.5, size: [1.9, 1.5, 1.5] }),
    ...model(p + 'cebpb', 'cebpb_on_dna', { position: below(at('cebpb'), 0.45), height: 0.45, size: [0.8, 0.45, 0.4], labelSize: 0.14 }),
    ...model(p + 'apg', 'autophagosome_cutaway', { position: below(at('autophagosome'), 0.7), height: 0.7, tint: COLORS.vesicle, name: 'autophagosome' }),
    ...model(p + 'phago', 'phagophore', { position: below(at('phagophore'), 0.5), height: 0.5, tint: COLORS.vesicle, name: 'phagophore' }),
    ...model(p + 'lyso', 'lysosome', { position: below(at('lysosome'), 0.4), height: 0.4, size: [0.4, 0.4, 0.4], labelSize: 0.14 }),
    ...model(p + 'mito1', 'mitochondrion_healthy', { position: add([-0.55, -0.35, 0.7], o), height: 0.3, size: [0.75, 0.3, 0.35], labelSize: 0.14 }),
    ...model(p + 'mito2', 'mitochondrion_healthy', { position: add([1.35, 0.1, -0.7], o), height: 0.3, size: [0.75, 0.3, 0.35], labelSize: 0.14 }),
    // Labels, as the paper's figure names them.
    sceneLabel(p + 'l-tgfb', 'TGF-β', add(at('tgfb'), [0, 0.35, 0])),
    sceneLabel(p + 'l-tgfbR', 'TGF-β R', add(at('tgfbR'), [-0.35, 0.75, 0])),
    sceneLabel(p + 'l-cxcl12', 'CXCL12', add(at('cxcl12'), [0, -0.35, 0])),
    sceneLabel(p + 'l-cxcr4', 'CXCR4', add(at('cxcr4'), [-0.35, -0.75, 0])),
    sceneLabel(p + 'l-apg', 'autophagosome', add(at('autophagosome'), [0, -0.55, 0.3])),
  ];
}

// The experiments' extra pieces: the drugs and switches each one used. Placeholders until rendered.
function tools() {
  return [
    ...model('ly', 'ly2109761', { position: [-2.25, 0.62, 0.35], height: 0.22, size: [0.3, 0.22, 0.2], labelSize: 0.14 }),
    ...model('plerix', 'plerixafor', { position: [-2.25, -0.75, 0.35], height: 0.22, size: [0.3, 0.22, 0.2], labelSize: 0.14 }),
    ...model('metformin', 'metformin', { position: [-0.95, 0.35, 0.9], height: 0.18, size: [0.25, 0.18, 0.18], labelSize: 0.14 }),
    ...model('ampk', 'ampk', { position: [-0.65, -0.45, 0.9], height: 0.35, size: [0.4, 0.35, 0.3], labelSize: 0.14 }),
    ...model('beclin1', 'beclin1', { position: [0.05, -0.95, 0.85], height: 0.28, size: [0.3, 0.28, 0.2], labelSize: 0.14 }),
  ];
}

export default function cell() {
  return { id: 'cell', label: 'NK cell', parent: 'dish', radius: 3, place: { position: [1.35, 0.575, 0], rotation: [0, 0, 0], scale: 0.12 },
    objects: [...cellParts('c-'), ...tools()] };
}
