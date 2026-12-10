// Slides 9, 10 and 11 — Experiment 3: what the tumour secretes, and how it reaches the autophagy genes.
// The dish, then the whole chain inside one cell, then the three figure beats.
import { header, kicker, title, caption, rowHead } from '../palette.mjs';
import { panel } from '../assets.mjs';
import { stop, cam, LEFT } from '../stop.mjs';
import { AT } from '../scenes/cell.mjs';

const K = () => kicker('e3', 'EXPERIMENT 3');
const K2 = () => kicker('e3b', 'EXPERIMENT 3 · HOW THEY TESTED IT');
const link = (text) => caption('e3-link', text, 4, 84, 50, { style: 'label' });
const fig = (text) => caption('e3-fig', text, 4, 87.5, 50);
const LINK1 = '1 · THE TUMOR RELEASES TGF-Β', LINK2 = '2 · CXCL12 DOCKS INTO CXCR4', LINK3 = '3 · AND SO, INSIDE THE CELL';

export default function exp3() {
  const beat = (head, panels) => [
    title('e3d', 'The CXCL12–CXCR4 Axis Is Both Sufficient and Necessary'),
    rowHead('e3-beat', head, 52, 16, 45),
    ...panels,
    caption('e3-cite', 'Experiment 3 · Fig. 6B, 5I–J, 5G–H · Portale et al. 2024', 30, 94, 66, { align: 'right' }),
  ];
  return [
    stop('dish', 'Experiment 3', cam([0, 0.4, 0], -12, 22, 0.75), header('e3', 'EXPERIMENT 3', 'So what is the tumor actually secreting — and how does it reach the autophagy genes?')),
    stop('dish', 'Narrowing to CXCL12–CXCR4', cam([1.35, 0.55, 0], -20, 28, 0.45), [K()]),
    stop('cell', 'TGF-β binds', cam(AT.tgfbR, -35, 8, 0.38), [...header('e3b', 'EXPERIMENT 3 · HOW THEY TESTED IT', 'Break the chain at each link, and see what comes back'), link(LINK1)]),
    stop('cell', 'CXCR4 multiplies', cam([-1.35, -0.1, 0], -45, 5, 0.6), [K2(), link(LINK1)]),
    stop('cell', 'Cut 1: LY2109761', cam(AT.tgfbR, -20, 10, 0.4), [K2(), link(LINK1), fig('Fig. 6B')]),
    stop('cell', 'CXCL12 docks', cam(AT.cxcr4, -30, -2, 0.4), [K2(), link(LINK2), fig('Fig. 5I–J')]),
    stop('cell', 'Cut 2: Plerixafor', cam(AT.cxcr4, -12, 4, 0.4), [K2(), link(LINK2), fig('Fig. 5G–H, 5K–L')]),
    stop('cell', 'The signal goes inward', cam([-0.4, 0.1, 0], 0, 5, 0.8), [K2(), link(LINK3)]),
    stop('cell', 'C/EBP-β on the genes', cam(AT.nucleus, 15, 10, 0.42), [K2(), link(LINK3)]),
    stop('cell', 'The autophagosome dies', cam(AT.autophagosome, 15, 10, 0.4), [K2(), link(LINK3)]),
    stop('cell', 'Beat 1: TGF-β raises CXCR4', cam([0, -0.2, 0], -25, 6, 1.15), beat('1 · TGF-β Raises CXCR4', [
      panel('e3-mfi', 'fig_cxcr4_mfi', 56, 20.5, 34, 50),
      caption('e3-mfi-l', 'CXCR4 (MFI)', 56, 71.5, 34, { align: 'center' }),
    ]), { offset: LEFT }),
    stop('cell', 'Beat 2: CXCL12 alone is enough', cam([0, -0.2, 0], -20, 4, 1.15), beat('2 · CXCL12 Alone Is Enough', [
      panel('e3-c12f', 'fig_cxcl12_flux', 52, 22, 22, 34),
      panel('e3-c12k', 'fig_cxcl12_killing', 75, 22, 22, 34),
    ]), { offset: LEFT }),
    stop('cell', 'Beat 3: blocking CXCR4 restores both', cam([0, -0.2, 0], -10, 6, 1.15), beat('3 · Blocking CXCR4 Restores Both', [
      panel('e3-plf', 'fig_plerix_flux', 52, 21, 22, 48),
      panel('e3-plk', 'fig_plerix_killing', 75, 21, 22, 48),
    ]), { offset: LEFT }),
  ];
}
