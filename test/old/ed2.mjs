import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
await t.page.waitForTimeout(1500);
await t.page.click('#btnEdit');
await t.page.waitForSelector('#ed .ed-left .item');
// stop 2 (Earth orbit): check panel, preview motion
await t.page.click('#ed .ed-left .item >> nth=1'); await t.settle(1200);
await t.page.check('#ed .ed-right input[type=checkbox]').catch((e) => console.log('no preview box', e.message));
await t.page.waitForTimeout(1500);
const az1 = (await t.state()).camera; await t.page.waitForTimeout(800); const az2 = (await t.state()).camera;
console.log('motion preview moves camera:', JSON.stringify(az1) !== JSON.stringify(az2));
await t.shot('ed-stop-earth');
// drag in the view to change angle, then "Use the current view"
await t.page.mouse.move(800, 450); await t.page.mouse.down(); await t.page.mouse.move(650, 400, { steps: 6 }); await t.page.mouse.up();
await t.page.click('#ed .ed-right >> text=Use the current view'); await t.page.waitForTimeout(400);
console.log('stop 2 camera now', JSON.stringify(await t.page.evaluate(() => window.deck.deck.stops[1].camera)));
// lab scene: hide surroundings
await t.page.click('#ed .tab >> text=Scenes'); await t.page.click('#ed .ed-left .item >> text=Lab'); await t.settle(1500);
await t.page.click('#ed .ed-tools >> text=Hide surroundings'); await t.page.waitForTimeout(500);
await t.shot('ed-lab-alone');
// nested placement by clicking a spot: select City, click a spot on Earth
await t.page.click('#ed .ed-left .item >> text=City'); await t.settle(1500);
await t.page.click('#ed .ed-right >> text=Click a spot on Earth'); await t.settle(1800);
await t.shot('ed-pick-before');
const before = await t.page.evaluate(() => JSON.stringify(window.deck.deck.scenes.find((s) => s.id === 'city').place));
await t.page.mouse.click(1000, 380); await t.page.waitForTimeout(1200);
const after = await t.page.evaluate(() => JSON.stringify(window.deck.deck.scenes.find((s) => s.id === 'city').place));
console.log('city place changed:', before !== after, after);
await t.shot('ed-pick-after');
// deck menu: download falls back to text window here
await t.page.click('#ed .ed-top >> text=Deck file'); await t.page.click('#ed .menu >> text=Download deck.json'); await t.page.waitForTimeout(500);
console.log('export window shown:', await t.page.isVisible('#ed .ed-modal textarea'));
await t.page.keyboard.press('Escape');
// present from stop 1
await t.page.click('#ed .ed-top >> text=Present'); await t.settle(1200);
console.log('editing after present:', await t.page.evaluate(() => window.deck.editing), JSON.stringify(await t.state()));
await t.shot('ed-presented');
console.log(t.logs.filter((l) => !/ReadPixels/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
