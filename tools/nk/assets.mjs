// Names → asset files, through tools/nk/manifest.json (written by tools/ingest-assets.mjs).
// A model that has not been rendered yet becomes a placeholder: a see-through box the size the model will
// take, and a floating label `<id>~label` naming the missing file. Re-run the ingest and the generator once
// the render lands, and the placeholder becomes the model.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MANIFEST = fileURLToPath(new URL('./manifest.json', import.meta.url));
const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};

const used = new Map();          // manifest key → entry, for every asset the deck uses
const placeholders = new Set();  // object ids standing in for models not rendered yet
const vec = (v, d) => (v == null ? d : Array.isArray(v) ? v : [v, v, v]);

// The asset's URL, or null if it is not in the manifest. Marks it as used.
export function asset(key) {
  const a = manifest[key];
  if (!a) return null;
  used.set(key, a);
  return { src: '/_blob/' + a.id };
}

// A picture's URL for an overlay image item. Throws for a missing picture: figures are never optional.
export function picture(key) {
  const a = asset(key);
  if (!a) throw new Error('picture ' + key + ' is not in the manifest; run tools/ingest-assets.mjs');
  return a.src;
}

// A figure from the paper as an overlay picture, whole (never cropped), at x, y, w, h in % of the view.
export function panel(id, key, x, y, w, h) {
  return { id, type: 'image', src: picture(key), x, y, w, h, fit: 'contain', radius: 0.6, shadow: true };
}

// A model file as scene objects: one `model` object, or a placeholder box plus its label.
// o: position (where its base rests), rotation (degrees), scale, height (the model's height in scene units),
//    tint, name, size [w, h, d] (the placeholder's box; defaults to a cube of `height`),
//    props (extra fields for the object, e.g. hideInside; a placeholder's label gets hideInside too).
export function model(id, key, o = {}) {
  const position = o.position ?? [0, 0, 0], rotation = o.rotation ?? [0, 0, 0], scale = vec(o.scale, [1, 1, 1]);
  const height = o.height ?? 1, props = o.props ?? {}, a = asset(key);
  if (a) {
    const obj = { id, type: 'model', name: o.name ?? key, src: a.src, height, position, rotation, scale, ...props };
    if (o.tint) obj.tint = o.tint;
    return [obj];
  }
  placeholders.add(id);
  const [w, h, d] = o.size ?? [height, height, height];
  // A model rests its base on `position` and turns about it, so the box's centre is half its height up the turned axis.
  const up = turn([0, (h * scale[1]) / 2, 0], rotation), at = (k) => position.map((p, i) => +(p + up[i] * k).toFixed(4));
  const tag = { id: id + '~label', type: 'text', name: key + ' (missing)', text: key + '.glb', size: o.labelSize ?? 0.2, fill: 'rgba(85,96,107,0.9)', color: '#FFFFFF',
    position: at(2).map((v, i) => (i === 1 ? +(v + (o.labelSize ?? 0.2)).toFixed(4) : v)), rotation: [0, 0, 0], scale: [1, 1, 1] };
  if (props.hideInside) tag.hideInside = true;
  if (props.states) tag.states = props.states;   // hidden in the scene's own look: the label hides with its box
  return [
    { id, type: 'box', name: (o.name ?? key) + ' (placeholder)', color: '#55606B', opacity: 0.5,
      position: at(1), rotation, scale: [w * scale[0], h * scale[1], d * scale[2]], ...props },
    tag,
  ];
}

// A vector turned by Euler angles in degrees, three.js order XYZ (z first, then y, then x).
function turn([x, y, z], [rx, ry, rz]) {
  const r = Math.PI / 180, c = (a) => Math.cos(a * r), s = (a) => Math.sin(a * r);
  [x, y] = [x * c(rz) - y * s(rz), x * s(rz) + y * c(rz)];
  [x, z] = [x * c(ry) + z * s(ry), -x * s(ry) + z * c(ry)];
  [y, z] = [y * c(rx) - z * s(rx), y * s(rx) + z * c(rx)];
  return [x, y, z];
}

export const isPlaceholder = (id) => placeholders.has(id);

// Object ids with each placeholder's label added, so hiding or moving one takes its label along.
export const expand = (ids) => ids.flatMap((id) => (placeholders.has(id) ? [id, id + '~label'] : [id]));

// The deck's assets[] list: exactly the files used, in the shape the editor writes.
export function assetList() {
  return [...used.values()].map((a) => (a.kind === 'image' ? { id: a.id, name: a.name, size: a.size, kind: 'image' } : { id: a.id, name: a.name, size: a.size }));
}
