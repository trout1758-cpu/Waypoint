// Slide 12 — what isn't settled yet: four headers, one per stop, back in the dish.
import { header, rowHead } from '../palette.mjs';
import { stop, cam } from '../stop.mjs';

export default function limits() {
  const card = (text) => [...header('lim', 'BEFORE THE CONCLUSION', "What isn't settled yet"), rowHead('lim-card', text, 4, 19, 40)];
  return [
    stop('dish', 'The cells', cam([1.35, 0.55, 0], 25, 18, 0.32), card('The cells')),
    stop('dish', 'The setting', cam([0, 0.4, 0], 0, 36, 1.0), card('The setting')),
    stop('dish', 'The tools', cam([0, 0.4, 0], -25, 24, 0.75), card('The tools')),
    stop('dish', 'The arrow', cam([1.35, 0.5, 0], 30, 15, 0.4), card('The arrow')),
  ];
}
