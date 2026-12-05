import { open } from './lib.mjs';
const t = await open({ width: 1280, height: 720, reduce: false, hash: '#stop-4' });
const P = t.page;
await t.settle(800);
await P.evaluate(() => { const d = window.deck.deck; d.stops[3].overlay = [{ id: 'm1', type: 'text', x: 10, y: 10, w: 30, h: 10, text: 'Glide me', size: 6 }]; d.stops[4].overlay = [{ id: 'm1', type: 'text', x: 60, y: 70, w: 30, h: 10, text: 'Glide me', size: 6, color: '#EE4E1B' }]; window.deck.setDeck(d, []); });
await P.waitForTimeout(300);
await P.keyboard.press('ArrowRight');
for (let k = 0; k < 6; k++) { await P.waitForTimeout(250); console.log(await P.evaluate(() => { const e = document.querySelector('#overlay .ov-el'); const cs = getComputedStyle(e); return [cs.left, cs.transitionProperty.slice(0, 30), cs.transitionDuration.slice(0, 20), e.parentElement.className]; })); }
await t.browser.close();
