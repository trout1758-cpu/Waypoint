// Slides 7 and 8 — Experiment 2: force autophagy back up and see whether killing returns.
// Metformin in the cell (AMPK lights, new phagophores and autophagosomes), out to the well where the treated cell has
// killed its target, the two wells side by side (untreated vs metformin), row 1's figures; then back into the cell where
// CRISPRa's extra Beclin-1 gathers at the phagophores, and row 2.
import { header, kicker, title, caption, rowHead } from '../palette.mjs';
import { panel } from '../assets.mjs';
import { stop, cam, show, LEFT } from '../stop.mjs';
import { AT, E2 } from '../scenes/cell.mjs';
import { E2_DISH } from '../scenes/dish.mjs';

const K = () => kicker('e2', 'EXPERIMENT 2');
// The live PC3 beside the right well's NK cell is the one it killed: from the assay on, its pieces show in its place.
const KILLED = { pc3: { hidden: true } };
const WELLS = show(E2_DISH.wells, KILLED);

export default function exp2() {
  const row1 = () => [
    title('e2d', 'Autophagic Restoration by Independent Means'),
    rowHead('e2-r1', '1 · Metformin', 52, 13, 45),
    caption('e2-r1a-l', 'Mouse NK · Pten-null', 52, 17, 22),
    caption('e2-r1b-l', 'Human NK · PC3', 75, 17, 22),
    panel('e2-r1a', 'fig_met_mouse', 52, 20.5, 22, 24),
    panel('e2-r1b', 'fig_met_human', 75, 20.5, 22, 24),
  ];
  const row2 = () => [
    rowHead('e2-r2', '2 · CRISPRa Gene Splice', 52, 49, 45),
    caption('e2-r2a-l', 'Human NK · protein', 52, 53, 22),
    caption('e2-r2b-l', 'Human NK · killing', 75, 53, 22),
    panel('e2-r2a', 'fig_becn1_protein', 52, 56.5, 22, 33),
    panel('e2-r2b', 'fig_becn1_killing', 75, 56.5, 22, 33),
    caption('e2-cite', 'Experiment 2 · Fig. 3I–J, 3M–O · Portale et al. 2024', 30, 94, 66, { align: 'right' }),
  ];
  return [
    stop('cell', 'Experiment 2', cam([0, -0.1, 0], 10, 8, 1.0), header('e2', 'EXPERIMENT 2', 'If autophagy is the cause, forcing it back up should restore the killing')),
    // The cell keeps its drugs hidden in its own look; each stop shows the ones it is about.
    stop('cell', 'Metformin switches autophagy on', cam([-0.75, -1.0, 0.55], 20, 6, 0.55), [K()], { tweaks: show(E2.metformin) }),
    stop('dish', 'The killing assay', cam([1.4, 0.4, 0], 20, 16, 0.3), [K()], { tweaks: show(E2_DISH.assay, KILLED) }),
    stop('dish', 'The prediction', cam([0, 0.4, 0], 0, 24, 0.75), [K()], { tweaks: WELLS }),
    stop('dish', 'Row 1: metformin', cam([0.7, 0.75, 0], -10, 24, 1.05), row1(), { offset: [-0.185, 0], tweaks: WELLS }),
    // Close in on the phagophores to explain CRISPRa; the figures step aside and come back with row 2.
    stop('cell', 'Beclin-1 at the phagophore', cam([-0.5, -1.2, 0.45], 10, 10, 0.34), [title('e2d', 'Autophagic Restoration by Independent Means')], { tweaks: show(E2.beclin, { 'c-l-apg': { hidden: true } }) }),
    stop('cell', 'Row 2: CRISPRa', cam([0.5, 0.6, 0], 18, 8, 1.25), [...row1(), ...row2()], { offset: LEFT, tweaks: show(E2.rescued) }),
  ];
}
