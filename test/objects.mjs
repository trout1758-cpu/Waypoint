// Many 3D object types in one scene (sign, number, callout, arrow, molecules, picture), and their entrances.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true, hash: '#stop-12' });
const P = t.page;
await t.settle(1200);
await P.evaluate(async () => {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 200; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 320, 200); g.addColorStop(0, '#2B7BD8'); g.addColorStop(1, '#EE4E1B'); x.fillStyle = g; x.fillRect(0, 0, 320, 200);
  x.fillStyle = '#fff'; x.font = 'bold 40px sans-serif'; x.fillText('PICTURE', 70, 115);
  const d = window.deck.deck, sc = d.scenes.find((s) => s.id === 'mechanism');
  sc.objects = [
    { type: 'sign', text: 'SN2 reaction\nOne step, inverted', size: 0.32, color: '#13233A', fill: '#FFFFFF', position: [-2.6, 0, -2.4], rotation: [0, 20, 0] },
    { type: 'number', value: 1250, suffix: ' kJ', size: 0.4, color: '#13233A', fill: '#FFFFFF', position: [2.4, 2.2, 0], appear: { from: 1, style: 'fade' } },
    { type: 'callout', text: 'leaving group', lift: 0.9, lean: 0.3, position: [1.6, 1.2, 0] },
    { type: 'arrow', to: [-2.2, 0, 0], bend: 0.4, width: 0.06, color: '#EE4E1B', position: [1.1, 2.0, 0.4], appear: { from: 1, style: 'draw' } },
    { type: 'molecule', sample: 'benzene', fit: 1.4, position: [-2.6, 0.3, 1.6] },
    { type: 'molecule', sample: 'ethanol', look: 'space', fit: 1.0, position: [2.6, 0.3, 1.8] },
    { type: 'image', src: cv.toDataURL(), width: 1.4, position: [2.6, 0.3, -2.2], rotation: [0, -25, 0] },
  ];
  window.deck.setDeck(d, ['mechanism']);
});
await P.waitForTimeout(2500);
await t.shot('objects-objects');
await P.keyboard.press('ArrowRight'); await P.waitForTimeout(700); await t.shot('objects-mid');
await t.settle(1500); await t.shot('objects-after');
console.log(errorsOf(t));
await t.browser.close();
