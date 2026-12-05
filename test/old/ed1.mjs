import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
await t.page.waitForTimeout(1500);
const vis = await t.page.evaluate(() => !document.getElementById('btnEdit').hidden);
console.log('edit button visible:', vis);
await t.page.click('#btnEdit');
await t.page.waitForSelector('#ed .ed-left .item');
await t.page.waitForTimeout(1200);
await t.shot('ed-open');
// select stop 3 (city), then 4 (lab)
await t.page.click('#ed .ed-left .item >> nth=3'); await t.settle(1500);
await t.shot('ed-stop4');
// scenes tab, select lab scene, add a box
await t.page.click('#ed .tab >> text=Scenes'); await t.page.waitForTimeout(300);
await t.page.click('#ed .ed-left .item >> text=Lab'); await t.settle(1500);
await t.page.click('#ed .ed-right >> text=+ Add object'); await t.page.waitForTimeout(200);
await t.page.click('#ed .menu >> text=Scientist'); await t.settle(1500);
await t.shot('ed-added');
const deckNow = await t.page.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'lab').objects);
console.log('lab objects', JSON.stringify(deckNow));
// edit position x via inspector
const px = t.page.locator('#ed .ed-right .vec input').first();
await px.fill('0.8'); await px.dispatchEvent('change'); await t.page.waitForTimeout(800);
console.log('after move', JSON.stringify(await t.page.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'lab').objects[0].position)));
// undo twice
await t.page.click('#ed .ed-top >> text=Undo'); await t.page.waitForTimeout(500);
await t.page.click('#ed .ed-top >> text=Undo'); await t.page.waitForTimeout(800);
console.log('after undo', JSON.stringify(await t.page.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'lab').objects)));
console.log('status', await t.page.textContent('#ed .ed-status'));
console.log('local saved', await t.page.evaluate(() => { try { return (localStorage.getItem('waypoint-deck') || '').length; } catch (e) { return 'n/a'; } }));
await t.shot('ed-undo');
console.log(t.logs.filter((l) => !/ReadPixels/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
