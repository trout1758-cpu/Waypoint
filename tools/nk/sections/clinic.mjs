// Slide 3 — NK cell therapies: the cycle as one tableau, then a gentle push-in.
import { title } from '../palette.mjs';
import { stop, cam } from '../stop.mjs';

export default function clinic() {
  return [
    stop('clinic', 'Therapy cycle', cam([0, 0.45, 0], 0, 38, 0.72), [title('clinic', 'Natural Killer Cell Therapies')]),
    stop('clinic', 'Therapy cycle, closer', cam([0, 0.45, 0], 12, 32, 0.58), [title('clinic', 'Natural Killer Cell Therapies')]),
  ];
}
