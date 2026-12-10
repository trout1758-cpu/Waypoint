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

const scenes = [tissue(), model(), clinic(), dish(), cell()];
const stops = [];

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
console.log('wrote decks/nk.json:', scenes.length, 'scenes,', stops.length, 'stops,', deck.assets.length, 'assets');
