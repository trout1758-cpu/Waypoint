/* ==========================================================================
   PRESETS — ready-made scene content, picked by name in the deck ("preset": "name").
   Each has build(k) returning a group, an optional radius and label, an optional number of
   states (animation steps), and an optional update(group, ctx) run every frame,
   where ctx = { t, dt, s, step, k, inside }:
     s      the scene's state, gliding smoothly between stops (0 → 1 → 2 …)
     step   the same state as a whole number
     inside 0..1, how far the camera has gone into a scene nested inside this one
   None ship at the moment: scenes are built from objects and model files. A deck that names a
   preset this build doesn't have still loads; that scene just shows its own objects.
   ========================================================================== */
const Presets = {};
