import { open } from '../lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
await t.page.waitForTimeout(1500);
await t.page.click('#btnEdit');
await t.page.waitForSelector('#ed .ed-left .item');
await t.page.waitForTimeout(1000);
console.log(await t.page.evaluate(() => { const d = window.deck, c = d.canvas, cam = d.camera; return JSON.stringify({ box: d.box, client: [c.clientWidth, c.clientHeight], buf: [c.width, c.height], view: cam.view && { fullW: cam.view.fullWidth, fullH: cam.view.fullHeight, ox: cam.view.offsetX, oy: cam.view.offsetY, w: cam.view.width, h: cam.view.height }, aspect: cam.aspect, rect: c.getBoundingClientRect() }); }));
await t.browser.close();
