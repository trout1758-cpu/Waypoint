// The command list in the editor (Ctrl+K): type a few words, Enter runs the best match.
// Copies a stop's view and pastes it into another stop, duplicates a stop, switches the theme, undoes.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1000);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(600);
await P.click('#ed .ed-left .item >> nth=11'); await t.settle(600);
const cmd = async (q) => { await P.keyboard.press('Control+k'); await P.keyboard.type(q); await P.keyboard.press('Enter'); await P.waitForTimeout(500); };
const deck = (fn) => P.evaluate(fn);

await cmd('copy this stop view');
await P.click('#ed .ed-left .item >> nth=1'); await t.settle(500);
await cmd('paste the copied view');
const pasted = await deck(() => [window.deck.deck.stops[1].scene, window.deck.deck.stops[11].scene]);
console.log('stop 2 scene after paste', JSON.stringify(pasted));
check(pasted[0] === pasted[1], 'pasting the copied view did not move stop 2 to stop 12’s scene');
await t.settle(400);
const showing = (await t.state()).scene;
console.log('view shows', showing);
check(showing === pasted[1], 'after pasting, the editor view still shows the old scene (' + showing + ')');
await t.shot('palette-pasted');

const n0 = await deck(() => window.deck.deck.stops.length);
await cmd('duplicate this stop');
const n1 = await deck(() => window.deck.deck.stops.length);
console.log('stops', n0, '→', n1);
check(n1 === n0 + 1, 'Duplicate this stop did not add a stop');

await cmd('theme dark'); await P.waitForTimeout(400);
const mode = await deck(() => window.deck.deck.theme && window.deck.deck.theme.mode);
check(mode === 'dark', 'Theme: Dark did not set the theme');
await t.shot('palette-dark');
await P.keyboard.press('Control+z'); await P.waitForTimeout(300);
check((await deck(() => window.deck.deck.theme && window.deck.deck.theme.mode)) !== 'dark', 'undo did not take back the theme');
console.log(errorsOf(t));
await t.browser.close();
