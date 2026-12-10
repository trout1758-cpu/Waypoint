// Colours, text styles and the small builders for words: 2D overlay titles and labels that float in 3D.
// Colours come from the paper's own mechanism diagram (slide 13), where the deck ends up.

export const COLORS = {
  tumour: '#9B7FB5',   // tumour and cancer cells
  nk: '#E8EDEF',       // NK cells, their membrane and cytoplasm: off-white (the owner's call; keeps them apart from the purple tumour)
  tgfb: '#E0913C',     // TGF-β and its receptor
  cxcl12: '#ee1b65',   // CXCL12 and CXCR4 (the deck's accent)
  cebpb: '#5FA86B',    // C/EBP-β
  vesicle: '#BFD4DC',  // autophagosome, lysosome
  cut: '#E5484D',      // "cut here": where an experiment broke the chain
  supply: '#2BB3A8',   // the one test that supplied the signal instead of removing it
};

// Light text for a near-black stage.
export const TEXT_STYLES = [
  { id: 'title', name: 'Title', font: 'display', size: 5.2, bold: true, spacing: -0.03, line: 1.04, color: '#F2F5F7' },
  { id: 'heading', name: 'Heading', font: 'display', size: 3.2, bold: true, spacing: -0.02, line: 1.1, color: '#F2F5F7' },
  { id: 'body', name: 'Body', font: 'body', size: 2.1, color: '#B9C6CF', line: 1.5 },
  { id: 'label', name: 'Label', font: 'mono', size: 1.45, upper: true, spacing: 0.14, color: COLORS.cxcl12 },
  // Figure labels and citations, as the slides wrote them (no forced capitals).
  { id: 'caption', name: 'Caption', font: 'mono', size: 1.3, spacing: 0.04, color: '#B9C6CF', line: 1.35 },
];

// A line of small text: figure labels, citations. o: style (default caption), align, h.
export function caption(id, text, x, y, w, o = {}) {
  const it = { id, type: 'text', style: o.style ?? 'caption', x, y, w, h: o.h ?? 3, text, glow: true };
  if (o.align) it.align = o.align;
  return it;
}

// A slide title, top left. `n` makes the id, so the same role on the next stop glides rather than fades.
export function title(n, text, o = {}) {
  return { id: 'title-' + n, type: 'text', style: 'title', x: o.x ?? 4, y: o.y ?? 5, w: o.w ?? 62, h: o.h ?? 9, text, glow: true };
}

// A small label line above a title: "EXPERIMENT 1" over its question.
export function header(n, label, text, o = {}) {
  const x = o.x ?? 4, y = o.y ?? 5, w = o.w ?? 62;
  return [
    { id: 'label-' + n, type: 'text', style: 'label', x, y, w, h: 3.4, text: label, glow: true },
    { id: 'title-' + n, type: 'text', style: 'title', x, y: y + 3.4, w, h: o.h ?? 9, text, glow: true },
  ];
}

// A label floating in the 3D scene, always facing the camera.
export function sceneLabel(id, text, position, o = {}) {
  return {
    id, type: 'text', name: text, text, size: o.size ?? 0.24,
    fill: o.fill ?? 'rgba(11,15,20,0.78)', color: o.color ?? '#E8EEF2',
    position, rotation: [0, 0, 0], scale: [1, 1, 1],
  };
}

// Just the small label of a header, kept in the corner through a section ("EXPERIMENT 1"). Same id as header()'s
// label, so it stays put when the big title leaves.
export function kicker(n, label, o = {}) {
  return { id: 'label-' + n, type: 'text', style: 'label', x: o.x ?? 4, y: o.y ?? 5, w: o.w ?? 62, h: 3.4, text: label, glow: true };
}

// A heading over a group of figure panels ("1 · Metformin").
export function rowHead(id, text, x, y, w) {
  return { id, type: 'text', style: 'heading', size: 2.3, x, y, w, h: 3.4, text, glow: true };
}
