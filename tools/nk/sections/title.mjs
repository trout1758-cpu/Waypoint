// Slide 1 — the title, over the tumour with NK cells at its edge. Wide, slow drift.
import { caption } from '../palette.mjs';
import { stop, cam } from '../stop.mjs';

export const WIDE = cam([-0.5, 1.2, 0.2], 25, 10, 0.62);   // the finale comes back to this exact view

export default function title() {
  return [
    stop('tissue', 'Title', WIDE, [
      { id: 'title-main', type: 'text', style: 'title', size: 6.2, x: 5, y: 56, w: 62, h: 15, text: 'How Tumors Disable\nNatural Killer Cells', glow: true },
      caption('cite', 'Portale et al. 2024 · C/EBPβ-dependent autophagy inhibition hinders NK cell function in cancer · Nature Communications', 5, 73, 60, { h: 5.5 }),
      caption('authors', 'Hunter Bowers · Nathan Harris · Jaden Fullmer', 5, 80, 60, { style: 'body' }),
      caption('course', 'BIO 376 · Cell & Molecular Biology · doi.org/10.1038/s41467-024-54355-2', 5, 84.5, 60),
    ], { motion: { type: 'orbit', speed: 2 }, offset: [0.12, 0.06] }),
  ];
}
