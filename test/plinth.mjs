// Plinths are opt-in: a scene stands on a disc only when it says `plinth: true`. A scene that says nothing gets
// none, in the preview and in the editor's "Stand on a plinth" checkbox. `node test/plinth.mjs`
import { open, check, errorsOf } from './lib.mjs';

const place = (x) => ({ x, z: 0, yaw: 0 });
const deck = {
  version: 2, name: 'Plinths', title: 'Plinths', theme: { grid: false, route: false },
  scenes: [
    { id: 'bare', label: 'Bare', radius: 2, place: place(0), objects: [{ id: 'a', type: 'box', position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }] },
    { id: 'raised', label: 'Raised', radius: 2, plinth: true, place: place(12), objects: [{ id: 'b', type: 'sphere', position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }] },
    { id: 'flat', label: 'Flat', radius: 2, plinth: false, place: place(24), objects: [{ id: 'c', type: 'cone', position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }] },
  ],
  stops: ['bare', 'raised', 'flat'].map((scene) => ({ scene, camera: { focus: [0, 0.5, 0], azimuth: 20, elevation: 20, zoom: 1 } })),
};

const t = await open({ width: 1440, height: 900, reduce: true, before: (page) => page.route('https://deck.test/deck.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(deck) })) });
const P = t.page;
await t.settle(1200);
// The plinths are one instanced mesh; userData.recs lists the scenes standing on one.
const standing = () => P.evaluate(() => {
  let m = null; window.deck.scene.traverse((o) => { if (o.isInstancedMesh && o.userData.recs) m = o; });
  return m ? m.userData.recs.slice(0, m.count).map((r) => r.id) : null;
});
const s0 = await standing();
console.log('preview: plinths under', JSON.stringify(s0));
check(JSON.stringify(s0) === '["raised"]', 'only the scene with plinth: true should stand on a plinth, got ' + JSON.stringify(s0));
await t.shot('plinth-preview');

// The editor shows the same rule, and switching the box on and off writes plinth: true or nothing.
await P.click('#btnEdit');
await P.waitForSelector('#ed .ed-left .item');
await P.click('#ed .tab >> text=Scenes');
await P.click('#ed .ed-left .item >> text=Bare'); await t.settle(600);
// The checkbox sits in one of the panel's folding sections: open it by its heading.
const section = await P.evaluate(() => {
  const l = [...document.querySelectorAll('#ed .ed-right label.f')].find((x) => x.textContent.includes('Stand on a plinth'));
  const d = l && l.closest('details');
  return d && !d.open ? d.querySelector('summary').textContent : null;
});
if (section) { await P.click(`#ed .ed-right summary >> text="${section}"`); await P.waitForTimeout(300); }
const box = P.locator('#ed .ed-right label.f:has-text("Stand on a plinth") input');
check(await box.count() === 1, 'the scene panel should have a "Stand on a plinth" checkbox');
check(!(await box.isChecked()), 'a scene that says nothing about plinths should show the box unticked');
await box.check(); await P.waitForTimeout(400);
const on = await P.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'bare').plinth);
check(on === true, 'ticking the box should store plinth: true, got ' + JSON.stringify(on));
await box.uncheck(); await P.waitForTimeout(400);
const off = await P.evaluate(() => 'plinth' in window.deck.deck.scenes.find((s) => s.id === 'bare'));
check(!off, 'unticking the box should remove the plinth setting, so the scene is back to the default');
await P.click('#ed .ed-left .item >> text=Raised'); await t.settle(600);
check(await box.isChecked(), 'a scene with plinth: true should show the box ticked');
console.log(errorsOf(t));
await t.browser.close();
