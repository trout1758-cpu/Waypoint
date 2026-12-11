// Typing in the editor's boxes: nothing applies (and no scene rebuilds) until Enter or clicking away, and the box keeps
// the cursor the whole time. Multi-line boxes: Enter applies, Shift+Enter starts a new line. Tabbing through a
// position's x, y, z keeps every number typed and the cursor.
import { open, check, errorsOf } from './lib.mjs';
const t = await open({ width: 1440, height: 900, reduce: true });
const P = t.page;
await P.waitForTimeout(1500);
await P.click('#btnEdit');
await P.waitForSelector('#ed .ed-left .item');

// The sign in “On the pedestal” (scene 'inside', object 3).
await P.click('#ed .tab >> text=Scenes');
await P.click('#ed .ed-left .item >> text=On the pedestal'); await t.settle(1200);
await P.click('#ed .ed-right .item >> text="Sign"'); await t.settle(1000);
const unfold = () => P.evaluate(() => document.querySelectorAll('#ed .ed-right details').forEach((d) => { d.open = true; }));   // the panel's sections
await unfold();
const sign = () => P.evaluate(() => window.deck.deck.scenes.find((s) => s.id === 'inside').objects[3]);
// Count scene rebuilds the editor asks for.
await P.evaluate(() => { const u = window.deck.update; window.__updates = 0; window.deck.update = function (...a) { window.__updates++; return u.apply(this, a); }; });
const updates = () => P.evaluate(() => window.__updates);
const focused = () => P.evaluate(() => { const a = document.activeElement; return a && a.closest('.ed-right') ? a.tagName.toLowerCase() + ':' + a.value : 'none'; });

const before = (await sign()).text;
const box = P.locator('#ed .ed-right textarea').first();
await box.click(); await P.keyboard.press('Control+A');
await P.keyboard.type('Hello', { delay: 40 });
await P.waitForTimeout(600);
console.log('after typing: focus', JSON.stringify(await focused()), '| deck', JSON.stringify((await sign()).text), '| rebuilds', await updates());
check((await focused()) === 'textarea:Hello', 'typing lost the cursor: focus is ' + (await focused()));
check((await sign()).text === before, 'typing applied before Enter: the sign already says ' + JSON.stringify((await sign()).text));
check((await updates()) === 0, 'typing rebuilt the scene ' + (await updates()) + ' time(s) before Enter');

await P.keyboard.press('Shift+Enter');
await P.keyboard.type('World', { delay: 40 });
check((await focused()) === 'textarea:Hello\nWorld', 'Shift+Enter should start a new line in the box: ' + JSON.stringify(await focused()));
check((await sign()).text === before, 'Shift+Enter applied the text');

await P.keyboard.press('Enter');
await P.waitForTimeout(1500);   // the scene rebuilds with the new text
console.log('after Enter: focus', JSON.stringify(await focused()), '| deck', JSON.stringify((await sign()).text), '| rebuilds', await updates());
check((await sign()).text === 'Hello\nWorld', 'Enter did not apply the text: the sign says ' + JSON.stringify((await sign()).text));
check((await focused()) === 'textarea:Hello\nWorld', 'after Enter the box lost the cursor or its text: ' + JSON.stringify(await focused()));
check((await updates()) >= 1, 'Enter applied the text but did not rebuild the scene');

// Clicking away keeps it, and one Undo takes the whole edit back.
await P.click('#ed .ed-right h2'); await P.waitForTimeout(800);
check((await sign()).text === 'Hello\nWorld', 'clicking away changed the text again: ' + JSON.stringify((await sign()).text));
await t.shot('typing-sign');
await P.keyboard.press('Control+Z'); await P.waitForTimeout(800);
check((await sign()).text === before, 'one Undo should bring the old text back, the sign says ' + JSON.stringify((await sign()).text));
await P.keyboard.press('Control+Shift+Z'); await P.waitForTimeout(800);
await unfold();

// Position: type x, Tab, type y, Tab — both numbers land and the cursor ends in z.
const pos = P.locator('#ed .ed-right label.f', { has: P.locator('span', { hasText: /^Position$/ }) }).first().locator('.vec input');
await pos.nth(0).click(); await P.keyboard.press('Control+A'); await P.keyboard.type('1.5', { delay: 40 });
await P.keyboard.press('Tab'); await P.waitForTimeout(150);
await P.keyboard.press('Control+A'); await P.keyboard.type('0.75', { delay: 40 });
await P.waitForTimeout(1500);   // the x change has rebuilt the scene by now
check((await focused()) === 'input:0.75', 'while typing y the cursor or the number was lost: ' + JSON.stringify(await focused()));
await P.keyboard.press('Tab'); await P.waitForTimeout(1200);
const p = (await sign()).position;
console.log('position', JSON.stringify(p), '| focus', JSON.stringify(await focused()));
check(Math.abs(p[0] - 1.5) < 1e-9 && Math.abs(p[1] - 0.75) < 1e-9, 'tabbing through x and y should keep both numbers, position is ' + JSON.stringify(p));
check(/^input:/.test(await focused()), 'after tabbing to z the cursor left the box: ' + JSON.stringify(await focused()));

console.log(errorsOf(t));
await t.browser.close();
