// A sign set to face the camera, and the editor's list of keys (?).
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1280, height: 800, reduce: true, hash: '#stop-12' });
const P = t.page;
await t.settle(600);
await P.evaluate(() => { const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'mechanism'); sc.objects = [{ type: 'sign', text: 'Faces you', face: true, fill: '#FFFFFF', size: 0.3, position: [0, 0, -2], rotation: [0, 70, 0] }]; window.deck.setDeck(d, ['mechanism']); });
await P.waitForTimeout(800); await t.shot('face-face');
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(500);
await P.keyboard.press('?'); await P.waitForTimeout(300); await t.shot('face-keys');
console.log(errorsOf(t));
await t.browser.close();
