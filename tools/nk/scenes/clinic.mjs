// CLINIC — a root space: the NK cell therapy cycle, laid out like the PowerPoint's own chart (slide 3) and read from a
// high three-quarter angle. The patient stands at the near side of a ring; the cycle runs clockwise from them, as the
// chart draws it: ISOLATION (the blood bag, joined to the arm by a red line), PURIFICATION (a rack of spun tubes, the
// NK cells sorted out above it from the blood's other cells, which branch away), EXPANSION (the culture flask) and REINFUSION (the IV bag, a blue line
// back into the other arm), then back to the patient.
import { COLORS, sceneLabel } from '../palette.mjs';
import { model } from '../assets.mjs';

const DEG = Math.PI / 180, r4 = (v) => +v.toFixed(4) || 0;
const R = 1.8;
// A point on the ring at a clock angle: 0° the far side, clockwise as the camera sees it from the front and above.
const ring = (a, r = R, y = 0) => [r4(r * Math.sin(a * DEG)), y, r4(-r * Math.cos(a * DEG))];
const AT = { patient: 180, isolation: 240, purification: 0, expansion: 80, reinfusion: 140 };
const LINE = '#D5DEE4', RBC = '#C8423B', LYMPH = '#8F86C9';

// An arrow lying on the floor along the ring, from clock angle a to b, bowed outward to follow the circle.
function ringArrow(id, a, b, name) {
  const p = ring(a, R, 0.03), q = ring(b, R, 0.03), dx = q[0] - p[0], dz = q[2] - p[2], len = Math.hypot(dx, dz);
  const span = (((b - a) % 360) + 360) % 360, bow = (1 - Math.cos(span / 2 * DEG)) / (2 * Math.sin(span / 2 * DEG));
  return { id, type: 'arrow', name, to: [r4(len), 0, 0], bend: r4(bow), width: 0.05, color: LINE, head: 1,
    position: p, rotation: [-90, 0, r4(Math.atan2(-dz, dx) / DEG)], scale: [1, 1, 1] };
}
// A line in the air from p to q that sags (the tubing), drawn in the vertical plane between them.
function tube(id, p, q, color, name) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
  return { id, type: 'arrow', name, to: [r4(Math.hypot(dx, dz)), r4(dy), 0], bend: -0.22, width: 0.014, color, head: 0,
    position: p, rotation: [0, r4(Math.atan2(-dz, dx) / DEG), 0], scale: [1, 1, 1] };
}
const cell = (id, name, at, color, d, flat = 1) => ({ id, type: 'sphere', name, color, rough: 0.6, position: at, rotation: [0, 0, 0], scale: [d, d * flat, d] });
const label = (id, text, a, y = 0.15, out = 0.8) => sceneLabel(id, text, ring(a, R + out, y), { size: 0.3 });

function branch(id, p, q) {
  const dx = q[0] - p[0], dz = q[2] - p[2];
  return { id, type: 'arrow', name: 'removed', to: [r4(Math.hypot(dx, dz)), 0, 0], bend: 0.18, width: 0.035, color: LINE, head: 1,
    position: p, rotation: [-90, 0, r4(Math.atan2(-dz, dx) / DEG)], scale: [1, 1, 1] };
}
function purification() {
  const c = ring(AT.purification, R, 0.62), near = (v) => c.map((x, i) => r4(x + v[i]));
  return [
    ...model('tubes', 'centrifuge_tubes', { position: ring(AT.purification, R, 0), height: 0.42, size: [0.65, 0.42, 0.22], name: 'Centrifuge tubes' }),
    ...[[-0.12, 0, 0.05], [0.18, 0.06, -0.08], [0.02, 0.02, 0.22]].flatMap((v, i) => model('pur-nk-' + (i + 1), 'nk_cell_stylized', { position: near([v[0], v[1] - 0.12, v[2]]), height: 0.24, tint: COLORS.nk, name: 'NK cell' })),
    cell('pur-rbc-1', 'red blood cell', near([-0.34, 0.08, -0.12]), RBC, 0.2, 0.4),
    cell('pur-rbc-2', 'red blood cell', near([0.36, -0.02, 0.14]), RBC, 0.2, 0.4),
    cell('pur-ly-1', 'other white cell', near([-0.28, -0.05, 0.25]), LYMPH, 0.17),
    // What purification removes, forking off the next arrow and carried away outside the ring.
    branch('pur-branch', ring(30, R, 0.03), ring(42, R + 0.62, 0.03)),
    cell('pur-out-1', 'red blood cell (removed)', ring(46, R + 0.82, 0.2), RBC, 0.18, 0.4),
    cell('pur-out-2', 'red blood cell (removed)', ring(51, R + 0.7, 0.16), RBC, 0.18, 0.4),
    cell('pur-out-3', 'other white cell (removed)', ring(44, R + 1.05, 0.2), LYMPH, 0.15),
  ];
}

export default function clinic() {
  const patient = ring(AT.patient), arm = (side) => [r4(patient[0] + side * 0.34), 0.68, r4(patient[2] + 0.02)];
  const bag = ring(AT.isolation), iv = ring(AT.reinfusion);
  return { id: 'clinic', label: 'NK cell therapy', radius: 3, place: { x: 40, z: 0, yaw: 0 }, objects: [
    ...model('patient', 'patient_figure', { position: patient, height: 1.3, size: [0.5, 1.3, 0.3], name: 'Patient' }),
    ...model('blood', 'blood_bag', { position: bag, rotation: [0, 35, 0], height: 1.0, size: [0.4, 1.0, 0.15], name: 'Blood bag' }),
    ...purification(),
    ...model('flask', 'culture_flask', { position: ring(AT.expansion), rotation: [0, -70, 0], height: 0.13, size: [0.6, 0.13, 0.35], name: 'Culture flask' }),
    ...model('iv', 'iv_bag', { position: iv, rotation: [0, -35, 0], height: 1.1, size: [0.35, 1.1, 0.15], name: 'IV bag' }),
    tube('tube-in', arm(-1), [r4(bag[0] + 0.05), 0.75, r4(bag[2])], RBC, 'blood line'),
    tube('tube-out', [r4(iv[0] - 0.02), 0.08, r4(iv[2])], arm(1), '#7E93D6', 'infusion line'),
    ringArrow('a-isolate', AT.patient + 16, AT.isolation - 16, 'patient → isolation'),
    ringArrow('a-purify', AT.isolation + 18, 360 + AT.purification - 22, 'isolation → purification'),
    ringArrow('a-expand', AT.purification + 22, AT.expansion - 18, 'purification → expansion'),
    ringArrow('a-infuse', AT.expansion + 16, AT.reinfusion - 14, 'expansion → reinfusion'),
    ringArrow('a-return', AT.reinfusion + 13, AT.patient - 14, 'reinfusion → patient'),
    label('l-isolation', 'ISOLATION', AT.isolation),
    label('l-purification', 'PURIFICATION', AT.purification, 1.0, 0.35),   // above the sorted cells
    label('l-expansion', 'EXPANSION', AT.expansion),
    label('l-reinfusion', 'REINFUSION', AT.reinfusion),
  ] };
}
