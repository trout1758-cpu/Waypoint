// Slide 12 — what isn't settled yet: four headers, one per stop. "The cells" inside the NK cell (it is NK-92, a line);
// "The setting" pulls all the way out, past every other view of the dish, so it is plainly a dish; "The tools" dives back
// in to every intervention at once; "The arrow" closes on a healthy and a damaged mitochondrion and the open loop
// (the receptors and the lysosome step out of that view, which is about the mitochondria and autophagy alone).
import { header, rowHead } from '../palette.mjs';
import { stop, cam, show } from '../stop.mjs';
import { LIM } from '../scenes/cell.mjs';
import { LIM_DISH } from '../scenes/dish.mjs';

export default function limits() {
  const card = (text) => [...header('lim', 'BEFORE THE CONCLUSION', "What isn't settled yet"), rowHead('lim-card', text, 4, 19, 40)];
  return [
    stop('cell', 'The cells', cam([0, -0.1, 0], -10, 8, 0.85), card('The cells'), { tweaks: show(LIM.cells), offset: [0.14, 0.05] }),
    stop('dish', 'The setting', cam([0, 0.3, -2.2], 22, 52, 1.55), card('The setting'), { tweaks: show(LIM_DISH), offset: [0.14, 0.04] }),
    stop('cell', 'The tools', cam([-0.6, -0.45, 0.3], 12, 6, 0.62), card('The tools'), { tweaks: show(LIM.tools), offset: [0.12, 0.05] }),
    stop('cell', 'The arrow', cam([0.95, -0.8, 0.45], 18, 6, 0.38), card('The arrow'), { tweaks: show(LIM.arrow, { 'c-lyso': { hidden: true }, 'c-tgfbR': { hidden: true }, 'c-cxcr4': { hidden: true } }), offset: [0.12, 0] }),
  ];
}
