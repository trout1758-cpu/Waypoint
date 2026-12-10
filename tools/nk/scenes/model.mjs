// MODEL — inside the tissue: the whole mechanism assembled, tumour wall at left, NK cell at right. Slide 13.
export default function model() {
  return { id: 'model', label: 'The mechanism', parent: 'tissue', radius: 3, place: { position: [0, 1, 0], rotation: [0, 0, 0], scale: 0.2 }, objects: [] };
}
