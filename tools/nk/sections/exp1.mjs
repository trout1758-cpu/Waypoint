// Slides 5 and 6 — Experiment 1: is basal autophagy lower inside tumour NK cells?
// The two wells (one patient, two samples), a dive into the tumour well's NK cell, where the dye CYTO-ID lights its
// autophagosomes; the exit blocked, they pile up; a normal cell beside it piles up more; then the human and mouse flux
// figures beside the two cells.
import { header, kicker, title, caption } from '../palette.mjs';
import { panel } from '../assets.mjs';
import { stop, cam, show, LEFT } from '../stop.mjs';
import { E1 } from '../scenes/cell.mjs';
import { E1_DISH } from '../scenes/dish.mjs';

const K = () => kicker('e1', 'EXPERIMENT 1');
// Both cells, both blocked. The tumour cell's own small labels give way to the two cells' names.
const BOTH = show(E1.both, { 'c-l-apg': { hidden: true } });

export default function exp1() {
  const data = () => [
    title('e1d', 'Autophagic Flux Determined by LC3-II Stain'),
    caption('e1-h-l', 'HUMAN · PATIENTS', 52, 19, 22, { style: 'label' }),
    panel('e1-h', 'fig_human_flux', 52, 23, 22, 44),
    caption('e1-cite', 'Experiment 1 · Fig. 3F, 3C · Portale et al. 2024', 30, 94, 66, { align: 'right' }),
  ];
  return [
    stop('dish', 'Experiment 1', cam([0, 0.4, 0], 0, 26, 0.75), header('e1', 'EXPERIMENT 1', 'Is basal autophagy actually lower inside tumor NK cells?')),
    stop('dish', 'Two wells', cam([0, 0.6, 0], 12, 22, 0.8), [K()], { tweaks: show(E1_DISH) }),
    stop('cell', 'CYTO-ID lights the vesicles', cam([0.6, -0.85, 0.2], 6, 10, 0.5), [K()], { tweaks: show(E1.lit) }),
    stop('cell', 'Exit blocked: vesicles pile up', cam([0.85, -0.95, 0.25], 15, 10, 0.5), [K()], { tweaks: show(E1.blocked, { 'c-l-apg': { hidden: true } }) }),
    stop('cell', 'Two cells compared', cam([-2.5, -0.4, 0], 0, 5, 1.05), [K()], { tweaks: BOTH }),
    stop('cell', 'Human flux', cam([-1.45, 0.3, 0], 0, 0, 2.0), data(), { offset: [-0.19, 0], tweaks: BOTH }),
    stop('cell', 'Mouse flux', cam([-1.45, 0.3, 0], 0, 0, 2.0), [...data(),
      caption('e1-m-l', 'MOUSE · PTEN-NULL', 75, 19, 22, { style: 'label' }),
      panel('e1-m', 'fig_mouse_flux', 75, 23, 22, 44)], { offset: [-0.19, 0], tweaks: BOTH }),
  ];
}
