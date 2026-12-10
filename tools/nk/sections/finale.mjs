// Slide 13 — back to the tissue exactly as the talk began, then dive into the assembled mechanism.
import { caption } from '../palette.mjs';
import { stop, cam } from '../stop.mjs';
import { WIDE } from './title.mjs';

export default function finale() {
  return [
    stop('tissue', 'The tissue again', WIDE, []),
    stop('model', 'The mechanism', cam([-0.35, -0.05, 0], -6, 5, 0.7), [
      caption('cite-end', 'Portale et al. 2024 · Nat Commun 15:10343 · doi.org/10.1038/s41467-024-54355-2', 20, 94, 76, { align: 'right' }),
    ]),
  ];
}
