// tools/nk/assets.mjs: models resolve through the manifest, missing ones become a labelled placeholder of the
// right size, and the deck's assets[] lists exactly what was used. `node test/nkassets.mjs` (no browser)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { check } from './lib.mjs';
import { model, picture, expand, isPlaceholder, assetList } from '../tools/nk/assets.mjs';

const manifest = JSON.parse(readFileSync(fileURLToPath(new URL('../tools/nk/manifest.json', import.meta.url)), 'utf8'));

// A model that exists: one model object pointing at its blob, tint passed through.
const real = model('rx', 'CXCR4_bound_surface', { position: [1, 0, 2], height: 0.8, tint: '#ee1b65' });
check(real.length === 1 && real[0].type === 'model', 'an existing model should be one model object');
check(real[0].src === '/_blob/' + manifest.CXCR4_bound_surface.id, 'model src is ' + real[0].src);
check(real[0].height === 0.8 && real[0].tint === '#ee1b65', 'height and tint should pass through');
check(!isPlaceholder('rx'), 'an existing model is not a placeholder');

// A model not rendered yet: a half-clear box filling the model's space, resting on its position, plus a label above.
const ph = model('lyso', 'lysosome_never_rendered', { position: [0, 1, 0], height: 2, size: [1, 2, 3] });
check(ph.length === 2, 'a missing model should be a box and a label, got ' + ph.length + ' objects');
const [box, tag] = ph;
check(box.id === 'lyso' && box.type === 'box' && box.opacity === 0.5 && box.color === '#55606B', 'placeholder box: ' + JSON.stringify(box));
check(JSON.stringify(box.scale) === '[1,2,3]', 'placeholder box should take the given size, got ' + JSON.stringify(box.scale));
check(box.position[1] === 2, 'placeholder box should rest on the model position (centre at y = 1 + 2/2), got ' + box.position[1]);
check(tag.id === 'lyso~label' && tag.type === 'text' && tag.text === 'lysosome_never_rendered.glb', 'placeholder label: ' + JSON.stringify(tag));
check(tag.position[1] > box.position[1] + 1, 'the label should float above the box');
check(isPlaceholder('lyso'), 'lyso should be marked as a placeholder');

// Hiding a placeholder hides its label too.
check(JSON.stringify(expand(['rx', 'lyso'])) === JSON.stringify(['rx', 'lyso', 'lyso~label']), 'expand gave ' + JSON.stringify(expand(['rx', 'lyso'])));

// Figures are never optional.
let threw = false;
try { picture('fig_that_does_not_exist'); } catch (e) { threw = true; }
check(threw, 'a missing figure should throw');
check(picture('fig_cxcr4_mfi') === '/_blob/' + manifest.fig_cxcr4_mfi.id, 'figure src for fig_cxcr4_mfi');

// assets[] lists exactly what was used: the model and the figure, not the placeholder; images carry kind.
const list = assetList();
check(list.length === 2, 'assetList should hold the 2 used assets, got ' + list.length);
check(list.some((a) => a.id === manifest.CXCR4_bound_surface.id && !a.kind), 'the model should be listed without a kind');
check(list.some((a) => a.id === manifest.fig_cxcr4_mfi.id && a.kind === 'image'), 'the figure should be listed as kind image');
console.log('assets helper: model, placeholder, expand, picture and assetList behave');
