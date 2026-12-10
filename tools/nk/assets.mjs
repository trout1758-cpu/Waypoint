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

// A model file as scene objects: one `model` object, or a placeholder box plus its label.
// o: position, rotation (degrees), scale, height (the model's height in scene units), tint, name,
//    size [w, h, d] (the placeholder's box; defaults to a cube of `height`).
export function model(id, key, o = {}) {
  const position = o.position ?? [0, 0, 0], rotation = o.rotation ?? [0, 0, 0], scale = vec(o.scale, [1, 1, 1]);
  const height = o.height ?? 1, a = asset(key);
  if (a) {
    const obj = { id, type: 'model', name: o.name ?? key, src: a.src, height, position, rotation, scale };
    if (o.tint) obj.tint = o.tint;
    return [obj];
  }
  placeholders.add(id);
  const [w, h, d] = o.size ?? [height, height, height];
  return [
    { id, type: 'box', name: (o.name ?? key) + ' (placeholder)', color: '#55606B', opacity: 0.5,
      position: [position[0], position[1] + (h * scale[1]) / 2, position[2]], rotation, scale: [w * scale[0], h * scale[1], d * scale[2]] },
    { id: id + '~label', type: 'text', name: key + ' (missing)', text: key + '.glb', size: 0.2, fill: 'rgba(85,96,107,0.9)', color: '#FFFFFF',
      position: [position[0], position[1] + h * scale[1] + 0.25, position[2]], rotation: [0, 0, 0], scale: [1, 1, 1] },
  ];
}

export const isPlaceholder = (id) => placeholders.has(id);

// Object ids with each placeholder's label added, so hiding or moving one takes its label along.
export const expand = (ids) => ids.flatMap((id) => (placeholders.has(id) ? [id, id + '~label'] : [id]));

// The deck's assets[] list: exactly the files used, in the shape the editor writes.
export function assetList() {
  return [...used.values()].map((a) => (a.kind === 'image' ? { id: a.id, name: a.name, size: a.size, kind: 'image' } : { id: a.id, name: a.name, size: a.size }));
}
