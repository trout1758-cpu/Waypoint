// Slides 9, 10 and 11 — Experiment 3: what the tumour secretes, and how it reaches the autophagy genes.
// The dish, then the chain inside one cell built link by link (and cut twice), then the three figure beats over the
// finished mechanism. What shows at each stop is listed in full there: tweaks hold for one stop only.
import { header, kicker, title, caption, rowHead } from '../palette.mjs';
import { panel } from '../assets.mjs';
import { stop, cam, show } from '../stop.mjs';
import { AT, DOCK } from '../scenes/cell.mjs';
import { CANDIDATES, CHOSEN } from '../scenes/dish.mjs';

const K = () => kicker('e3', 'EXPERIMENT 3');
const K2 = () => kicker('e3b', 'EXPERIMENT 3 · HOW THEY TESTED IT');
// Which link of the chain this stop is about. Written in capitals here: the label style's own capitals turn β into Β.
const link = (text) => ({ ...caption('e3-link', text, 4, 87, 50, { style: 'label' }), upper: false });
const LINK1 = '1 · THE TUMOR RELEASES TGF-β', LINK2 = '2 · CXCL12 DOCKS INTO CXCR4', LINK3 = '3 · AND SO, INSIDE THE CELL';

// The cell's pieces, by name (ids carry the cell's c- prefix).
const c = (...ids) => ids.map((id) => 'c-' + id);
const TGFB_BOUND = { 'c-tgfb': DOCK.tgfb, 'c-tgfbR': { hidden: true } };
const CXCL12_BOUND = { 'c-cxcl12': DOCK.cxcl12, 'c-cxcr4': { hidden: true } };
// Mitochondria belong to Experiment 1's story: out of the way here.
const NO_MITO = { 'c-mito1': { hidden: true }, 'c-mito2': { hidden: true } };
const ARRIVES = c('tgfb', 'tgfb-f1', 'l-tgfb', 'l-tgfbR');
const BOUND = [...ARRIVES, ...c('tgfbR-bound', 'a-tgfb')];
const MORE = c('cxcr4-x1', 'cxcr4-x2', 'cxcr4-x3', 'a-signal', 'l-cxcr4');
const FREE = c('cxcl12', 'cxcl12-f1', 'l-cxcl12');
const DOCKED = [...FREE, ...c('cxcr4-bound', 'a-cxcl12')];
const INWARD = c('a-inward');
const GENES = c('cebpb', 'inh-bar', 'inh-cap', 'l-cebpb', 'l-genes');
const DIES = c('a-genes', 'apgx-a', 'apgx-b');
const MECHANISM = [...BOUND, ...MORE, ...DOCKED, ...INWARD, ...GENES, ...DIES];
const BOTH_BOUND = { ...TGFB_BOUND, ...CXCL12_BOUND, ...NO_MITO };
// Close on the nucleus and the autophagosome, the receptors' names only crowd the frame.
const INSIDE = (ids) => ids.filter((id) => !c('l-tgfb', 'l-tgfbR', 'l-cxcl12', 'l-cxcr4').includes(id));
// On the CXCL12 link, TGF-β's names sit at the frame's edge: leave them out there.
const LINK_2 = (ids) => ids.filter((id) => !c('l-tgfb', 'l-tgfbR').includes(id));
// Plerixafor in CXCR4: CXCL12 can't dock, no signal goes in, the genes are read and the autophagosome is made again.
const RESTORED = [...BOUND, ...MORE, ...FREE, 'plerix', 'l-plerix', ...c('a-cxcl12', 'cut2-a', 'cut2-b', 'a-genes', 'l-genes')];

export default function exp3() {
  const beat = (head, panels) => [
    title('e3d', 'The CXCL12–CXCR4 Axis Is Both Sufficient and Necessary'),
    rowHead('e3-beat', head, 52, 16, 45),
    ...panels,
    caption('e3-cite', 'Experiment 3 · Fig. 6B, 5I–J, 5G–H · Portale et al. 2024', 30, 94, 66, { align: 'right' }),
  ];
  const WHOLE = cam([-1.4, -0.1, 0], -8, 6, 0.6), BEAT = (az) => cam([-1.0, -0.1, 0], az, 6, 1.35), BEAT_AT = [-0.235, 0];
  return [
    // The dish: the tumour's secreted factors around the cell, then only the one that matters.
    stop('dish', 'Experiment 3', cam([1.35, 0.7, 0], -12, 18, 0.3), header('e3', 'EXPERIMENT 3', 'So what is the tumor actually secreting — and how does it reach the autophagy genes?'),
      { tweaks: show(CANDIDATES) }),
    stop('dish', 'Narrowing to CXCL12–CXCR4', cam([1.35, 0.62, 0], -20, 16, 0.25), [K()], { tweaks: show(CHOSEN) }),

    // Inside the cell: link 1. TGF-β arrives, binds, and the receptor gathers into its complex.
    stop('cell', 'TGF-β arrives', cam([-2.2, 0.9, 0], -12, 6, 0.6), [...header('e3b', 'EXPERIMENT 3 · HOW THEY TESTED IT', 'Break the chain at each link, and see what comes back'), link(LINK1)],
      { tweaks: show(ARRIVES, NO_MITO) }),
    stop('cell', 'TGF-β binds', cam([-2.2, 0.8, 0], -8, 6, 0.55), [K2(), link(LINK1)],
      { duration: 2, tweaks: show(BOUND, { ...TGFB_BOUND, ...NO_MITO }) }),
    stop('cell', 'CXCR4 multiplies', cam([-2.2, 0, 0], -15, 6, 0.62), [K2(), link(LINK1)],
      { tweaks: show([...BOUND, ...MORE, ...FREE], { ...TGFB_BOUND, ...NO_MITO }) }),
    // Cut 1: block the TGF-β receptor's kinase and CXCR4 never rises.
    stop('cell', 'Cut 1: LY2109761', cam([-2.1, 0.1, 0], -10, 6, 0.6), [K2(), link(LINK1)],
      { tweaks: show([...BOUND, 'ly', 'l-ly', ...c('a-signal', 'cut1-a', 'cut1-b', 'l-fig6b', 'l-cxcr4'), ...FREE], { ...TGFB_BOUND, ...NO_MITO }) }),

    // Link 2: CXCL12 docks; adding it alone is enough. Cut 2: Plerixafor plugs CXCR4 and CXCL12 is off again.
    stop('cell', 'CXCL12 docks', cam([-2.35, -0.35, 0], -10, 4, 0.52), [K2(), link(LINK2)],
      { duration: 2, tweaks: show(LINK_2([...BOUND, ...MORE, ...DOCKED, ...c('add-a', 'add-b', 'l-fig5ij')]), BOTH_BOUND) }),
    stop('cell', 'Cut 2: Plerixafor', cam([-2.3, -0.35, 0], -4, 4, 0.52), [K2(), link(LINK2)],
      { tweaks: show(LINK_2([...BOUND, ...MORE, ...FREE, 'plerix', 'l-plerix', ...c('a-cxcl12', 'cut2-a', 'cut2-b', 'l-fig5gh')]), { ...TGFB_BOUND, ...NO_MITO }) }),

    // Link 3: the signal goes in, C/EBP-β shuts the autophagy genes, and the autophagosome is never made.
    stop('cell', 'The signal goes inward', WHOLE, [K2(), link(LINK3)],
      { duration: 2.2, tweaks: show([...BOUND, ...MORE, ...DOCKED, ...INWARD], BOTH_BOUND) }),
    stop('cell', 'C/EBP-β on the genes', cam([0.45, 0.45, 0.2], 6, 6, 0.26), [K2(), link(LINK3)],
      { tweaks: show(INSIDE([...BOUND, ...MORE, ...DOCKED, ...INWARD, ...GENES]), BOTH_BOUND) }),
    stop('cell', 'The autophagosome dies', cam([-0.4, -0.3, 0], 10, 6, 0.5), [K2(), link(LINK3)],
      { tweaks: show(INSIDE(MECHANISM), BOTH_BOUND) }),

    // The three figure beats, over the finished mechanism. Beat 2 marks what was added, beat 3 what was blocked.
    stop('cell', 'Beat 1: TGF-β raises CXCR4', BEAT(-4), beat('1 · TGF-β Raises CXCR4', [
      panel('e3-mfi', 'fig_cxcr4_mfi', 56, 20.5, 34, 50),
      caption('e3-mfi-l', 'CXCR4 (MFI)', 56, 71.5, 34, { align: 'center' }),
    ]), { offset: BEAT_AT, tweaks: show(MECHANISM, BOTH_BOUND) }),
    stop('cell', 'Beat 2: CXCL12 alone is enough', BEAT(-2), beat('2 · CXCL12 Alone Is Enough', [
      panel('e3-c12f', 'fig_cxcl12_flux', 52, 22, 22, 34),
      panel('e3-c12k', 'fig_cxcl12_killing', 75, 22, 22, 34),
    ]), { offset: BEAT_AT, tweaks: show([...MECHANISM, ...c('add-a', 'add-b')], BOTH_BOUND) }),
    stop('cell', 'Beat 3: blocking CXCR4 restores both', BEAT(0), beat('3 · Blocking CXCR4 Restores Both', [
      panel('e3-plf', 'fig_plerix_flux', 52, 21, 22, 48),
      panel('e3-plk', 'fig_plerix_killing', 75, 21, 22, 48),
    ]), { offset: BEAT_AT, tweaks: show(RESTORED, { ...TGFB_BOUND, ...NO_MITO }) }),
  ];
}
