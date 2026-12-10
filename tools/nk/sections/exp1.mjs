// Slides 5 and 6 — Experiment 1: is basal autophagy lower inside tumour NK cells?
// The two wells, a dive into the cell, the vesicles, then the human and mouse flux figures.
import { header, kicker, title, caption } from '../palette.mjs';
import { panel } from '../assets.mjs';
import { stop, cam, LEFT } from '../stop.mjs';
import { AT } from '../scenes/cell.mjs';

const K = () => kicker('e1', 'EXPERIMENT 1');

export default function exp1() {
  const data = () => [
    title('e1d', 'Autophagic Flux Determined by LC3-II Stain'),
    caption('e1-h-l', 'HUMAN · PATIENTS', 52, 19, 22, { style: 'label' }),
    panel('e1-h', 'fig_human_flux', 52, 23, 22, 44),
    caption('e1-cite', 'Experiment 1 · Fig. 3F, 3C · Portale et al. 2024', 30, 94, 66, { align: 'right' }),
  ];
  return [
    stop('dish', 'Experiment 1', cam([0, 0.4, 0], 0, 26, 0.75), header('e1', 'EXPERIMENT 1', 'Is basal autophagy actually lower inside tumor NK cells?')),
    stop('dish', 'Two wells', cam([0, 0.4, 0], 18, 34, 0.8), [K()]),
    stop('cell', 'CYTO-ID lights the vesicles', cam([0.2, -0.6, 0.2], 8, 8, 0.75), [K()]),
    stop('cell', 'Exit blocked: vesicles pile up', cam([0.95, -0.95, 0.25], 15, 10, 0.45), [K()]),
    stop('cell', 'Two cells compared', cam([0, 0, 0], -15, 8, 1.0), [K()]),
    stop('cell', 'Human flux', cam([0, -0.3, 0], 0, 6, 1.05), data(), { offset: LEFT }),
    stop('cell', 'Mouse flux', cam(AT.autophagosome, 10, 8, 0.7), [...data(),
      caption('e1-m-l', 'MOUSE · PTEN-NULL', 75, 19, 22, { style: 'label' }),
      panel('e1-m', 'fig_mouse_flux', 75, 23, 22, 44)], { offset: LEFT }),
  ];
}
