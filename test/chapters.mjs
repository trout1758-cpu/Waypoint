// Chapters and skipped stops in the preview: Next passes over a skipped stop, ] and [ jump by chapter,
// double-click zooms toward a spot, G opens the Stops grid grouped by chapter.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1280, height: 800, reduce: true, hash: '#stop-2' });
const P = t.page;
await t.settle(800);
await P.evaluate(() => { const d = window.deck.deck; d.stops[1].chapter = 'The world'; d.stops[3].chapter = 'The lab'; d.stops[4].skip = true; d.stops[7].chapter = 'Mice'; window.deck.setDeck(d, []); });
const go = async (k) => { await P.keyboard.press(k); await t.settle(200); return (await t.state()).stop; };
const path = [await go('ArrowRight'), await go('ArrowRight'), await go('ArrowRight'), await go('ArrowLeft')];
console.log('next ×3, back', JSON.stringify(path));
check(JSON.stringify(path) === '[2,3,5,3]', 'Next should pass over the skipped stop 5 (index 4)');
const ch = [await go(']'), await go('['), await go('[')];
console.log('chapter ] [ [', JSON.stringify(ch));
check(JSON.stringify(ch) === '[7,3,1]', 'chapter jumps went to the wrong stops');
await P.keyboard.press(']'); await t.settle(300);
await P.mouse.dblclick(760, 400); await P.waitForTimeout(1300); await t.shot('chapters-peek');
await P.keyboard.press('g'); await P.waitForTimeout(300); await t.shot('chapters-grid');
check(await P.evaluate(() => /The lab/i.test(document.body.innerText) && /Mice/i.test(document.body.innerText)), 'the Stops grid does not show the chapter names');
console.log(errorsOf(t));
await t.browser.close();
