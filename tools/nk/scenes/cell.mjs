// CELL — inside the dish: one NK cell at diagram scale, receptors, nucleus and autophagosomes in one scene,
// laid out like the paper's own mechanism figure. Slides 5 to 12.
export default function cell() {
  return { id: 'cell', label: 'NK cell', parent: 'dish', radius: 3, place: { position: [0, 0.5, 0], rotation: [0, 0, 0], scale: 0.15 }, objects: [] };
}
