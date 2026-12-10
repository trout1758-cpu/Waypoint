// Slide 4 — the big question, tight and dark on an NK cell failing at the tumour's edge.
import { header } from '../palette.mjs';
import { stop, cam } from '../stop.mjs';
import { EDGE_CELL } from '../scenes/tissue.mjs';

export default function question() {
  return [
    stop('tissue', 'The Big Question', cam(EDGE_CELL, 70, 6, 0.3),
      header('q', 'The Big Question', 'What is the mechanism for observed suppression of NK cell therapies in solid tumors?', { w: 56, h: 14 }),
      { offset: [0.22, -0.03] }),
  ];
}
