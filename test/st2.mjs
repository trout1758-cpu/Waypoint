import { open } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1000);
await P.click('#btnEdit'); await P.waitForSelector('#ed .ed-left .item'); await P.waitForTimeout(800);
await P.click('#ed .tab >> text=Scenes'); await P.click('#ed .ed-left .item >> text=SN2 reaction'); await t.settle(800);
await t.shot('st2-scene');
const right = () => P.evaluate(() => document.querySelector('#ed .ed-right').innerText.slice(0, 1500));
console.log('SCENE PANEL\n', await right());
// pick state 2
await P.click('#ed .ed-right .item >> text=State 2'); await P.waitForTimeout(500);
await t.shot('st2-state2');
// stop with mechanism state 1
const idx = await P.evaluate(() => window.deck.deck.stops.findIndex((s) => s.scene === 'mechanism' && s.state === 1));
await P.click('#ed .tab >> text=Stops'); await P.click('#ed .ed-left .item >> nth=' + idx); await t.settle(800);
await t.shot('st2-stop');
console.log('STOP PANEL\n', await right());
// hide "attack" at this stop
await P.click('#ed .olist .row:has(a:text("attack")) input, #ed .olist .row >> nth=0 >> input'); await P.waitForTimeout(400);
console.log('tweaks', JSON.stringify(await P.evaluate((i) => window.deck.deck.stops[i].tweaks, idx)));
// pick an object for this stop
await P.click('#ed .olist .row >> nth=1 >> a'); await P.waitForTimeout(400);
await P.keyboard.press('ArrowRight'); await P.keyboard.press('ArrowRight'); await P.waitForTimeout(800);
console.log('tweaks after nudge', JSON.stringify(await P.evaluate((i) => window.deck.deck.stops[i].tweaks, idx)));
await t.shot('st2-stopobj');
console.log('STOPOBJ PANEL\n', await right());
await P.click('#ed button:has-text("Make this stop")'); await P.waitForTimeout(600);
console.log('after new state', JSON.stringify(await P.evaluate((i) => ({ st: window.deck.deck.stops[i].state, tw: window.deck.deck.stops[i].tweaks, states: window.deck.deck.scenes.find((s) => s.id === 'mechanism').states, objs: window.deck.deck.scenes.find((s) => s.id === 'mechanism').objects.map((o) => o.states) }), idx)));
await P.click('#ed button:has-text("Preview")'); await t.settle(1500);
await t.shot('st2-preview');
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
