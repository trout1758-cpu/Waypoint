import { open } from './lib.mjs';
import { readFileSync } from 'node:fs';
const userDeck = readFileSync('/home/claude/checkpoint-2026-12-04/deck.json', 'utf8');
const t = await open({ width: 1280, height: 800, reduce: false, before: async (page) => {
  await page.addInitScript((deckText) => {
    const doc = (p) => ({ get: async () => p === 'deck/main' ? { exists: true, data: () => ({ json: deckText, savedAt: '2026-12-04' }) } : { exists: false, data: () => null }, set: async () => {}, onSnapshot: (cb) => { setTimeout(() => cb({ exists: false, data: () => null }), 10); return () => {}; } });
    window.claude = { use: (n) => new Promise((r) => setTimeout(() => r({ db: { doc }, user: { canEdit: async () => true, id: async () => 'u1' }, assets: null, downloads: null }[n] || null), 30)) };
  }, userDeck);
} }).catch((e) => { console.log('OPEN FAILED', e.message); process.exit(1); });
const P = t.page;
await t.settle(1000);
console.log('stop', (await t.state()).stop, 'count', await P.evaluate(() => window.deck.stops.length));
for (let k = 0; k < 6; k++) { await P.keyboard.press('ArrowRight'); await t.settle(400); }
await t.shot('u1-a');
await P.click('#btnEdit'); await P.waitForTimeout(1500); await t.shot('u1-edit');
console.log(t.logs.filter((l) => !/ReadPixels|GPU stall/.test(l)).join('\n') || 'no console errors');
await t.browser.close();
