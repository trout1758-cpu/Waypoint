// CELL — inside the dish: one NK cell at diagram scale, laid out like the paper's own mechanism figure (slide 13):
// receptors on the left membrane facing the tumour side, nucleus upper right, autophagosome below it. Slides 5 to 12.
// The camera at azimuth 0 looks at it as the figure does; +z comes toward that camera (the cutaways open that way).
//
// Two layers. The cell's furniture (membrane, unbound receptors, nucleus, autophagy machinery) is always there.
// Experiment 3's mechanism (ligands, bound receptors, extra CXCR4, arrows, marks, C/EBP-β, labels) is hidden in the
// cell's own look (states[0].hidden), and each stop shows what it needs with tweaks, so none of it leaks into
// Experiments 1 and 2. Receptors stand along the membrane's outward normal, ligand-binding end outside, in their own
// colours as the paper's figure draws them (TGF-β receptor blue and green, CXCR4 lavender) so a docked ligand stands
// out from its receptor.
import * as T from 'three';
import { COLORS, sceneLabel } from '../palette.mjs';
import { model, asset } from '../assets.mjs';

export const R = 1.9;   // the cell's radius, in this scene's units
const DEG = Math.PI / 180, r4 = (v) => +v.toFixed(4) || 0;
const add = (a, b) => a.map((v, i) => r4(v + b[i]));

// A point θ degrees round the cell (0 = +x, 90 = up), tilted φ toward the viewer, `d` outside the membrane (<0: inside).
export const onCell = (θ, d = 0, φ = 0) =>
  [Math.cos(φ * DEG) * Math.cos(θ * DEG), Math.cos(φ * DEG) * Math.sin(θ * DEG), Math.sin(φ * DEG)].map((v) => r4(v * (R + d)));
// The rotation (degrees, XYZ) that stands a model's +y along the membrane's outward normal at θ, φ.
export function facing(θ, φ = 0) {
  const n = new T.Vector3(...onCell(θ, 0, φ)).normalize();
  const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n), 'XYZ');
  return [e.x, e.y, e.z].map((v) => r4(v / DEG));
}
export const LATER = { 0: { hidden: true } };   // hidden in the cell's own look; Experiment 3's stops show it
const later = (o) => ({ ...o, states: LATER });

// Where the receptors stand (degrees round the cell), and how deep their base sits inside the membrane.
export const TGFBR = 155, CXCR4 = 202;
const EXTRA = [[187, -16], [218, 14], [234, -10]];   // the CXCR4 that TGF-β adds: θ, φ
const IN_TGFBR = 0.42, IN_CXCR4 = 0.36;
// The TGF-β receptor files are heavy (~210k triangles each); lighter copies are requested and used once they arrive.
const TGFBR_FILE = (state) => (asset('TGFb_receptor_' + state + '_lite') ? 'TGFb_receptor_' + state + '_lite' : 'TGFb_receptor_' + state + '_surface');

// Fixed points the sections aim cameras at.
export const AT = {
  tgfbR: onCell(TGFBR, 0.1),
  cxcr4: onCell(CXCR4, 0.1),
  nucleus: [0.45, 0.45, 0],
  autophagosome: [0.35, -1.0, 0.15],
  phagophore: [-0.35, -1.15, 0.35],
  lysosome: [1.15, -0.7, 0.2],
};
// The ligands: where each waits outside, and where it sits once bound. A stop moves it with a tweak (absolute).
export const AWAY = { tgfb: { position: onCell(167, 1.35), rotation: facing(167) }, cxcl12: { position: onCell(193, 1.3), rotation: facing(193) } };
export const DOCK = { tgfb: { position: onCell(TGFBR, 0.5), rotation: facing(TGFBR) }, cxcl12: { position: onCell(CXCR4, 0.3), rotation: facing(CXCR4) } };

// The arrows of the figure: from, to (in the figure's plane) and bend (share of length, to the left of travel).
const ARROWS = {
  'a-tgfb': [onCell(174, 1.75), onCell(159, 1.02), 0.22, 'TGF-β → its receptor'],
  'a-cxcl12': [onCell(192, 1.75), onCell(200, 0.95), -0.22, 'CXCL12 → CXCR4'],
  'a-signal': [onCell(150, -0.6), onCell(196, -0.55), 0.16, 'TGF-β receptor → more CXCR4'],
  'a-inward': [onCell(207, -0.5), [-0.32, 0.25, 0], -0.22, 'CXCR4 → C/EBP-β'],
  'a-genes': [[0.95, 0.05, 0.2], [0.42, -0.6, 0.2], -0.22, 'autophagy genes → autophagosome'],
};
// The point halfway along an arrow's curve: where a cut mark sits on it.
function midway(key) {
  const [a, b, bend] = ARROWS[key], d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d), left = [-d[1] / len, d[0] / len];
  return [r4((a[0] + b[0]) / 2 + left[0] * bend * len), r4((a[1] + b[1]) / 2 + left[1] * bend * len), r4((a[2] + b[2]) / 2 + 0.12)];
}
function arrow(id, key, o) {
  const [a, b, bend, name] = ARROWS[key], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return later({ id, type: 'arrow', name, to: [r4(Math.hypot(d[0], d[1])), 0, r4(d[2])], bend, width: 0.035, color: '#D5DEE4', head: 1,
    position: add(a, o), rotation: [0, 0, r4(Math.atan2(d[1], d[0]) / DEG)], scale: [1, 1, 1], appear: { style: 'draw' } });
}
// One stroke of a mark, from a capsule: the cut ✖, the added +, the ⊣ of the inhibition.
const stroke = (id, at, len, turn, color, w = 0.07) => later({ id, type: 'capsule', name: id, color, rough: 0.5,
  position: at, rotation: [0, 0, turn], scale: [w * 2, len, w * 2], appear: { style: 'pop' } });
const cross = (id, at, len, color) => [stroke(id + '-a', at, len, 45, color), stroke(id + '-b', at, len, -45, color)];
const plus = (id, at, len, color) => [stroke(id + '-a', at, len, 0, color), stroke(id + '-b', at, len, 90, color)];
const LABEL = 0.16;
const label = (id, text, at, o = {}) => later(sceneLabel(id, text, at, { size: LABEL, ...o }));
const figRef = (id, text, at) => label(id, text, at, { size: 0.12, color: '#B9C6CF', fill: 'rgba(11,15,20,0.85)' });

// Where the marks and free molecules sit.
const CUT1 = midway('a-signal'), CUT2 = midway('a-cxcl12');
const FREE_TGFB = onCell(170, 2.1), FREE_CXCL12 = onCell(196, 1.95);
const ADD = add(onCell(193, 2.65), [0, 0, 0.1]);
const GENE = [0.45, 0.4, 0.2];   // the middle of the C/EBP-β-on-DNA model, inside the nucleus cutaway

// The cell, shared by CELL and by the final MODEL. `p` prefixes ids; `o` offsets everything.
export function cellParts(p, o = [0, 0, 0]) {
  const at = (v) => add(v, o), on = (θ, d, φ) => at(onCell(θ, d, φ)), apg = AT.autophagosome;
  const fades = { appear: { style: 'fade' }, exit: 'fade' };
  return [
    // Furniture: always there.
    { id: p + 'body', type: 'sphere', name: 'NK cell membrane', color: COLORS.nk, opacity: 0.14, position: o, rotation: [0, 0, 0], scale: [R * 2, R * 2, R * 2] },
    ...model(p + 'tgfbR', TGFBR_FILE('unbound'), { position: on(TGFBR, -IN_TGFBR), rotation: facing(TGFBR), height: 1.0, name: 'TGF-β receptor', props: fades }),
    ...model(p + 'cxcr4', 'CXCR4_unbound_surface', { position: on(CXCR4, -IN_CXCR4), rotation: facing(CXCR4), height: 0.8, name: 'CXCR4', props: fades }),
    ...model(p + 'nucleus', 'nucleus_cutaway', { position: at([AT.nucleus[0], AT.nucleus[1] - 0.6, AT.nucleus[2]]), height: 1.2, size: [1.6, 1.2, 1.2], tint: '#6F8FAE', name: 'nucleus' }),
    ...model(p + 'apg', 'autophagosome_cutaway', { position: at([apg[0], apg[1] - 0.33, apg[2]]), height: 0.66, tint: COLORS.vesicle, name: 'autophagosome' }),
    ...model(p + 'phago', 'phagophore', { position: at([AT.phagophore[0], AT.phagophore[1] - 0.21, AT.phagophore[2]]), height: 0.42, tint: COLORS.vesicle, name: 'phagophore' }),
    ...model(p + 'lyso', 'lysosome', { position: at([AT.lysosome[0], AT.lysosome[1] - 0.19, AT.lysosome[2]]), height: 0.38, size: [0.38, 0.38, 0.38], labelSize: 0.14, name: 'lysosome' }),
    // Mitochondria at the back, clear of the arrows.
    ...model(p + 'mito1', 'mitochondrion_healthy_2', { position: at([1.35, -0.05, -0.45]), rotation: [0, 0, 70], height: 0.26, size: [0.6, 0.26, 0.3], labelSize: 0.12 }),
    ...model(p + 'mito2', 'mitochondrion_healthy_1', { position: at([-0.25, 1.05, -0.7]), height: 0.26, size: [0.6, 0.26, 0.3], labelSize: 0.12 }),
    sceneLabel(p + 'l-apg', 'autophagosome', at([apg[0], apg[1] - 0.55, apg[2] + 0.35]), { size: LABEL }),

    // Experiment 3's layer: hidden until a stop shows it.
    ...model(p + 'tgfbR-bound', TGFBR_FILE('bound'), { position: on(TGFBR, -IN_TGFBR), rotation: facing(TGFBR), height: 1.0, name: 'TGF-β receptor (bound)', props: { states: LATER, ...fades } }),
    ...model(p + 'cxcr4-bound', 'CXCR4_bound_surface', { position: on(CXCR4, -IN_CXCR4), rotation: facing(CXCR4), height: 1.08, name: 'CXCR4 (bound)', props: { states: LATER, ...fades } }),
    ...EXTRA.flatMap(([θ, φ], i) => model(p + 'cxcr4-x' + (i + 1), 'CXCR4_unbound_surface', { position: on(θ, -IN_CXCR4, φ), rotation: facing(θ, φ), height: 0.8, name: 'CXCR4 (added)', props: { states: LATER } })),
    ...model(p + 'tgfb', 'TGF-beta_dimer_surface', { position: at(AWAY.tgfb.position), rotation: AWAY.tgfb.rotation, height: 0.3, tint: COLORS.tgfb, name: 'TGF-β', props: { states: LATER } }),
    ...model(p + 'tgfb-f1', 'TGF-beta_dimer_surface', { position: at(FREE_TGFB), rotation: [20, 30, 140], height: 0.3, tint: COLORS.tgfb, name: 'TGF-β (free)', props: { states: LATER } }),
    ...model(p + 'cxcl12', 'CXCL12_surface', { position: at(AWAY.cxcl12.position), rotation: AWAY.cxcl12.rotation, height: 0.42, tint: COLORS.cxcl12, name: 'CXCL12', props: { states: LATER } }),
    ...model(p + 'cxcl12-f1', 'CXCL12_surface', { position: at(FREE_CXCL12), rotation: [10, -20, 115], height: 0.42, tint: COLORS.cxcl12, name: 'CXCL12 (free)', props: { states: LATER } }),
    ...model(p + 'cebpb', 'cebpb_on_dna', { position: at([GENE[0], GENE[1] - 0.24, GENE[2]]), height: 0.48, size: [1.3, 0.48, 0.3], labelSize: 0.13, name: 'C/EBP-β on the autophagy genes', props: { states: LATER } }),
    ...Object.keys(ARROWS).map((k) => arrow(p + k, k, o)),
    // C/EBP-β ⊣ the genes: a short stem from the dimer, capped against the DNA to its right.
    stroke(p + 'inh-bar', at([GENE[0] + 0.24, GENE[1] + 0.26, GENE[2] + 0.22]), 0.22, 90, COLORS.cut, 0.045),
    stroke(p + 'inh-cap', at([GENE[0] + 0.35, GENE[1] + 0.26, GENE[2] + 0.22]), 0.18, 0, COLORS.cut, 0.045),
    ...cross(p + 'cut1', at(CUT1), 0.3, COLORS.cut),
    ...cross(p + 'cut2', at(CUT2), 0.3, COLORS.cut),
    ...plus(p + 'add', at(ADD), 0.26, COLORS.supply),
    ...cross(p + 'apgx', at([apg[0], apg[1], apg[2] + 0.45]), 0.42, COLORS.cut),
    label(p + 'l-tgfb', 'TGF-β', add(at(FREE_TGFB), [-0.1, 0.5, 0])),
    label(p + 'l-tgfbR', 'TGF-β R', on(146, 0.95)),
    label(p + 'l-cxcl12', 'CXCL12', add(at(FREE_CXCL12), [-0.15, -0.28, 0.1])),
    label(p + 'l-cxcr4', 'CXCR4', on(209, 0.98)),
    label(p + 'l-cebpb', 'C/EBP-β', at([GENE[0] - 0.05, GENE[1] + 0.5, GENE[2] + 0.25]), { color: '#BFE6C5', size: 0.13 }),
    label(p + 'l-genes', 'Autophagy genes', at([GENE[0], GENE[1] - 0.36, GENE[2] + 0.3]), { size: 0.13 }),
    figRef(p + 'l-fig6b', 'Fig. 6B', add(at(CUT1), [0.05, -0.32, 0.1])),
    figRef(p + 'l-fig5ij', 'Fig. 5I–J', add(at(ADD), [0, -0.3, 0])),
    figRef(p + 'l-fig5gh', 'Fig. 5G–H, 5K–L', add(at(CUT2), [0, -0.32, 0])),
  ];
}

// Experiment 1. The dye CYTO-ID collects in autophagic vesicles and makes them glow (green halos). Block their exit,
// the lysosome, and they pile up; the normal cell beside this tumour cell piles up more. Like Experiment 3's layer it is
// hidden in the cell's own look and Experiment 1's stops show what each needs. Ids: c-e1-… in this (tumour) cell,
// k-… for the normal cell, e1-… for the two cells' labels.
export const CYTO = '#7CF29A';
export const NORMAL_AT = [-5, 0, 0];   // the normal cell's centre: left of this one, as the normal well is left of the tumour well
const VH = 0.36;                       // a small autophagosome's height
// Small autophagosome centres (cell coordinates), in the order they appear. With the exit open the tumour cell holds
// the big one and the first OPEN of these; blocked, the rest pile up. The normal cell, blocked, holds all of its longer list.
const OPEN = 1;
const PILE = [[0.95, -1.25, 0.35], [0.75, -0.45, 0.45], [1.2, -1.1, -0.05], [0.75, -1.5, -0.1]];
const PILE_NORMAL = [...PILE, [-0.1, -0.55, 0.5], [0.15, -1.55, -0.1], [-0.75, -0.6, 0.3], [1.4, -0.2, 0.25], [-0.9, -1.15, -0.1]];
const pops = { appear: { style: 'pop' }, exit: 'pop' };
const halo = (id, centre, d) => later({ id, type: 'sphere', name: 'CYTO-ID', color: CYTO, glow: 0.9, opacity: 0.28, rough: 1,
  position: centre, rotation: [0, 0, 0], scale: [d, d, d], appear: { style: 'fade' }, exit: 'fade' });
function e1Layer(p, o, pile) {
  const at = (v) => add(v, o), apg = AT.autophagosome, lyso = AT.lysosome;
  return [
    halo(p + 'e1-h0', at(apg), 0.86),
    ...pile.flatMap((c, i) => [
      ...model(p + 'e1-v' + (i + 1), 'autophagosome_cutaway', { position: at([c[0], c[1] - VH / 2, c[2]]), rotation: [0, ((i * 37) % 50) - 25, 0], height: VH,
        tint: COLORS.vesicle, name: 'autophagosome', props: { states: LATER, ...pops } }),
      halo(p + 'e1-h' + (i + 1), at(c), VH * 1.45),
    ]),
    ...cross(p + 'e1-block', at([lyso[0], lyso[1], lyso[2] + 0.3]), 0.36, COLORS.cut),
  ];
}
function normalCell() {
  const fade = { appear: { style: 'fade' }, exit: 'fade' };
  const furniture = cellParts('k-', NORMAL_AT).filter((o) => !o.states && o.id !== 'k-l-apg').map((o) => ({ ...o, ...fade, states: LATER }));
  return [...furniture, ...e1Layer('k-', NORMAL_AT, PILE_NORMAL)];
}
const E1_LABELS = [
  label('c-e1-l-cyto', 'CYTO-ID', [-0.3, -0.6, 0.7], { color: '#BDF7CC' }),
  label('c-e1-l-lyso', 'lysosome', [1.75, -0.8, 0.5]),
  label('c-e1-l-phago', 'phagophore', [-0.45, -1.55, 0.6]),
  label('c-e1-l-block', 'blocker', [1.65, -0.4, 0.55], { color: '#FFD9DA' }),
  label('e1-l-normal', 'Normal', [NORMAL_AT[0], -2.4, 0.3], { size: 0.42 }),
  label('e1-l-tumor', 'Tumor', [0, -2.4, 0.3], { size: 0.42 }),
];
const ids = (list) => list.flatMap((o) => o.id ? [o.id] : []);
const TUMOUR_E1 = e1Layer('c-', [0, 0, 0], PILE);
const vesicle = (n) => ['c-e1-h0', ...Array.from({ length: n }, (_, i) => ['c-e1-v' + (i + 1), 'c-e1-h' + (i + 1)]).flat()];
// What Experiment 1's stops show.
export const E1 = {
  lit: [...vesicle(OPEN), 'c-e1-l-cyto', 'c-e1-l-lyso', 'c-e1-l-phago'],
  blocked: [...vesicle(PILE.length), 'c-e1-block-a', 'c-e1-block-b', 'c-e1-l-cyto', 'c-e1-l-lyso', 'c-e1-l-block'],
  // Both cells, both blocked, with their labels; the tumour cell's own small labels give way to the cells' names.
  both: [...vesicle(PILE.length), 'c-e1-block-a', 'c-e1-block-b', ...ids(normalCell()), 'e1-l-normal', 'e1-l-tumor'],
};

// The experiments' drugs and switches. Hidden in the cell's own look; their stops show them.
function tools() {
  const hidden = { states: LATER };
  return [
    // LY2109761 blocks the receptor's kinase, which is inside the cell (the bulky end of the model), in front of it.
    ...model('ly', 'ly2109761', { position: add(onCell(TGFBR, -0.45), [0.1, -0.2, 0.45]), rotation: [0, 0, 0], height: 0.4, size: [0.6, 0.4, 0.2], labelSize: 0.13, props: hidden }),
    later(sceneLabel('l-ly', 'LY2109761', add(onCell(TGFBR, -0.45), [0.75, 0.05, 0.5]), { size: 0.12, color: '#FFD9DA' })),
    // Plerixafor plugs CXCR4's pocket, outside.
    ...model('plerix', 'plerixafor', { position: add(onCell(CXCR4, 0.42), [0, 0, 0.15]), rotation: facing(CXCR4), height: 0.3, size: [0.45, 0.3, 0.2], labelSize: 0.13, props: hidden }),
    later(sceneLabel('l-plerix', 'Plerixafor', add(onCell(CXCR4, 0.42), [-0.25, 0.42, 0.3]), { size: 0.12, color: '#FFD9DA' })),
    ...model('metformin', 'metformin', { position: [-0.95, 0.35, 0.9], height: 0.16, size: [0.25, 0.16, 0.18], labelSize: 0.14, props: hidden }),
    ...model('ampk', 'ampk', { position: [-0.65, -0.45, 0.9], height: 0.35, size: [0.4, 0.35, 0.3], labelSize: 0.14, props: hidden }),
    ...model('beclin1', 'beclin1', { position: [0.05, -0.95, 0.85], height: 0.28, size: [0.3, 0.28, 0.2], labelSize: 0.14, props: hidden }),
  ];
}

export default function cell() {
  return { id: 'cell', label: 'NK cell', parent: 'dish', radius: 3, place: { position: [1.35, 0.575, 0], rotation: [0, 0, 0], scale: 0.12 },
    objects: [...cellParts('c-'), ...TUMOUR_E1, ...normalCell(), ...E1_LABELS, ...tools()] };
}
