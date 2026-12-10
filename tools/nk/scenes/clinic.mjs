// CLINIC — a root space: the NK cell therapy cycle as one tableau, read from a high three-quarter angle. Slide 3.
// The patient in the middle; the four stations of the cycle around them.
import { model } from '../assets.mjs';

export default function clinic() {
  const ring = 1.9;
  return { id: 'clinic', label: 'NK cell therapy', radius: 3, place: { x: 40, z: 0, yaw: 0 }, objects: [
    ...model('patient', 'patient_figure', { position: [0, 0, 0], height: 1.2, size: [0.6, 1.2, 0.4] }),
    ...model('blood', 'blood_bag', { position: [-ring, 0, 0], height: 0.7, size: [0.5, 0.7, 0.2] }),
    ...model('tubes', 'centrifuge_tubes', { position: [0, 0, -ring], height: 0.6, size: [0.5, 0.6, 0.3] }),
    ...model('flask', 'culture_flask', { position: [ring, 0, 0], height: 0.5, size: [0.6, 0.5, 0.35] }),
    ...model('iv', 'iv_bag', { position: [0, 0, ring], height: 0.9, size: [0.4, 0.9, 0.2] }),
  ] };
}
