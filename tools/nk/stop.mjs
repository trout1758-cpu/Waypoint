import { expand } from './assets.mjs';

// A stop, in the shape every section returns: { scene, name, camera, transition, overlay } plus motion/offset.
// The generator turns the transition into a fade wherever the stop changes root space (tissue, clinic, dish).
export const cam = (focus, azimuth, elevation, zoom) => ({ focus, azimuth, elevation, zoom });

export function stop(scene, name, camera, overlay = [], o = {}) {
  const st = { scene, name, camera, transition: { type: o.transition ?? 'auto' }, overlay };
  if (o.duration) st.transition.duration = o.duration;   // seconds; objects that move at this stop glide over most of it
  if (o.tweaks) st.tweaks = o.tweaks;
  if (o.motion) st.motion = o.motion;
  if (o.offset) st.offset = o.offset;
  return st;
}

// Tweaks that show these objects at a stop (a placeholder's label with its box); `more` adds per-object changes,
// e.g. { 'c-tgfbR': { hidden: true }, 'c-tgfb': { position } }. Tweaks hold for one stop only, so each stop lists all of its own.
export function show(ids, more = {}) {
  const tw = {};
  for (const id of expand(ids)) tw[id] = { hidden: false };
  for (const [id, t] of Object.entries(more)) {
    const onlyHidden = Object.keys(t).length === 1 && 'hidden' in t;
    for (const x of onlyHidden ? expand([id]) : [id]) tw[x] = { ...tw[x], ...t };
  }
  return tw;
}

// Where the 3D subject goes when figure panels fill the right half of the view.
export const LEFT = [-0.22, 0];
