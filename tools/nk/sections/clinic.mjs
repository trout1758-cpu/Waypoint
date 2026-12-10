// Slide 3 — NK cell therapies: the cycle as one tableau, read like the PowerPoint's chart, then a gentle push-in.
// Two stops only: this is background, not a place to spend transitions.
import { title } from '../palette.mjs';
import { stop, cam } from '../stop.mjs';

export default function clinic() {
  return [
    stop('clinic', 'Therapy cycle', cam([0, 0.2, 0], 0, 58, 0.72), [title('clinic', 'Natural Killer Cell Therapies')], { offset: [0.03, 0.04] }),
    stop('clinic', 'Therapy cycle, closer', cam([0, 0.2, 0], 10, 50, 0.64), [title('clinic', 'Natural Killer Cell Therapies')], { offset: [0.03, 0.02] }),
  ];
}
