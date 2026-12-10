// A stop, in the shape every section returns: { scene, name, camera, transition, overlay } plus motion/offset.
// The generator turns the transition into a fade wherever the stop changes root space (tissue, clinic, dish).
export const cam = (focus, azimuth, elevation, zoom) => ({ focus, azimuth, elevation, zoom });

export function stop(scene, name, camera, overlay = [], o = {}) {
  const st = { scene, name, camera, transition: { type: o.transition ?? 'auto' }, overlay };
  if (o.motion) st.motion = o.motion;
  if (o.offset) st.offset = o.offset;
  return st;
}

// Where the 3D subject goes when figure panels fill the right half of the view.
export const LEFT = [-0.22, 0];
