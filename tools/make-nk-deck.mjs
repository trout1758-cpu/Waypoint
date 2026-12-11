// Writes decks/nk.json, the NK cell deck: `npm run make-nk`, then `npm run nk:install` to open it in Waypoint.
// The deck is generated: edit the modules under tools/nk/, not the JSON. Scene ids are fixed; test/nk.mjs relies on them.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEXT_STYLES } from './nk/palette.mjs';
import { assetList } from './nk/assets.mjs';
import tissue from './nk/scenes/tissue.mjs';
import model from './nk/scenes/model.mjs';
import clinic from './nk/scenes/clinic.mjs';
import dish from './nk/scenes/dish.mjs';
import cell from './nk/scenes/cell.mjs';
import title from './nk/sections/title.mjs';
import clinicStops from './nk/sections/clinic.mjs';
import question from './nk/sections/question.mjs';
import exp1 from './nk/sections/exp1.mjs';
import exp2 from './nk/sections/exp2.mjs';
import exp3 from './nk/sections/exp3.mjs';
import limits from './nk/sections/limits.mjs';
import finale from './nk/sections/finale.mjs';

const scenes = [tissue(), model(), clinic(), dish(), cell()];
// A nested scene (the cell in the dish, the mechanism in the tissue) draws inside its parent whenever it is loaded:
// its words show only while the camera is inside it, so none show, tiny, at the parent's stops.
for (const sc of scenes) if (sc.parent) for (const o of sc.objects) if (o.type === 'text') o.onlyInside = true;
const stops = [title(), clinicStops(), question(), exp1(), exp2(), exp3(), limits(), finale()].flat();

// Changing space (tissue, clinic, dish) is a teleport: the view fades out and back in, never a flight across.
const root = (id) => { let s = scenes.find((x) => x.id === id); while (s && s.parent) s = scenes.find((x) => x.id === s.parent); return s && s.id; };
stops.forEach((st, i) => { if (i > 0 && root(st.scene) !== root(stops[i - 1].scene)) st.transition = { type: 'fade' }; });

const deck = {
  version: 2,
  name: 'How Tumors Disable Natural Killer Cells',
  title: 'How Tumors Disable Natural Killer Cells',
  theme: { mode: 'dark', accent: '#ee1b65', background: '#0B0F14', grid: false, route: false },
  textStyles: TEXT_STYLES,
  assets: assetList(),   // after scenes and stops are built: it lists what they used
  scenes,
  stops,
};
writeFileSync(fileURLToPath(new URL('../decks/nk.json', import.meta.url)), JSON.stringify(deck, null, 1) + '\n');
console.log('wrote decks/nk.json:', scenes.length, 'scenes,', stops.length, 'stops,', deck.assets.length, 'assets,', Buffer.byteLength(JSON.stringify(deck)), 'bytes');
