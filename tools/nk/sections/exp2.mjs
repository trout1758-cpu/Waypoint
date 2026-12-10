// Slides 7 and 8 — Experiment 2: force autophagy back up and see whether killing returns.
// Metformin in the cell, the killing assay in the well, then the two rows of rescue figures.
import { header, kicker, title, caption, rowHead } from '../palette.mjs';
import { panel } from '../assets.mjs';
import { stop, cam, show, LEFT } from '../stop.mjs';
import { AT } from '../scenes/cell.mjs';

const K = () => kicker('e2', 'EXPERIMENT 2');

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
    stop('cell', 'Experiment 2', cam([0, 0, 0], 15, 8, 1.0), header('e2', 'EXPERIMENT 2', 'If autophagy is the cause, forcing it back up should restore the killing')),
    // The cell keeps its drugs hidden in its own look; each stop shows the ones it is about.
    stop('cell', 'Metformin switches autophagy on', cam([-0.6, -0.3, 0.7], 20, 12, 0.5), [K()], { tweaks: show(['metformin', 'ampk']) }),
    stop('dish', 'The killing assay', cam([1.35, 0.45, 0], 25, 30, 0.45), [K()]),
    stop('dish', 'The prediction', cam([0, 0.4, 0], 0, 24, 0.75), [K()]),
    stop('dish', 'Row 1: metformin', cam([0, 0.4, 0], -10, 28, 1.05), row1(), { offset: LEFT }),
    stop('cell', 'Beclin-1 at the phagophore', cam(AT.phagophore, 10, 10, 0.4), row1(), { offset: LEFT, tweaks: show(['beclin1']) }),
    stop('cell', 'Row 2: CRISPRa', cam(AT.phagophore, 20, 12, 0.55), [...row1(), ...row2()], { offset: LEFT, tweaks: show(['beclin1']) }),
  ];
}
