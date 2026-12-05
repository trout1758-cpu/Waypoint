import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('/opt/npm-tools/node_modules/sharp');
const root = '/home/claude/w2/';
const [,, tag = 'f', w = '800', h = '500', pairs = '1-2'] = process.argv;
const W = +w, H = +h;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message + '\n' + e.stack));
await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => { const rel = new URL(r.request().url()).pathname.replace('/npm/three@0.160.0/', ''); r.fulfill({ contentType: 'application/javascript', body: readFileSync(root + 'node_modules/three/' + rel) }); });
await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
const types = { html: 'text/html', js: 'application/javascript', json: 'application/json' };
await page.route('https://deck.test/**', (r) => { const rel = new URL(r.request().url()).pathname.slice(1) || 'index.html'; try { r.fulfill({ contentType: types[rel.split('.').pop()] || 'application/octet-stream', body: readFileSync(root + 'dist/' + rel) }); } catch (e) { r.fulfill({ status: 404, body: '' }); } });
await page.clock.install({ time: 0 });
await page.goto('https://deck.test/index.html');
await page.clock.pauseAt(600000);
for (let i = 0; i < 60; i++) await page.clock.runFor(100);
const step = async (ms) => { for (let k = 0; k < ms / 25; k++) await page.clock.runFor(25); };
for (const pr of pairs.split(',')) {
  const [a, b] = pr.split('-').map(Number);
  await page.evaluate((x) => window.deck.goTo(x + 1), a);
  await step(5000);
  await page.evaluate((x) => window.deck.goTo(x + 1), b);
  const dur = await page.evaluate(() => 0);
  const tiles = [], frames = 16;
  for (let i = 0; i < frames; i++) {
    await step(250);
    const buf = await page.screenshot();
    tiles.push({ input: await sharp(buf).resize(360, Math.round(360 * H / W)).toBuffer(), left: (i % 4) * 360, top: Math.floor(i / 4) * Math.round(360 * H / W) });
  }
  await sharp({ create: { width: 1440, height: 4 * Math.round(360 * H / W), channels: 3, background: '#888' } }).composite(tiles).png().toFile(root + 'test/out/film-' + tag + '-' + a + '-' + b + '.png');
  await page.screenshot({ path: root + 'test/out/film-' + tag + '-' + a + '-' + b + '-end.png' });
  console.log(pr, JSON.stringify(await page.evaluate(() => window.deck.state())));
}
console.log(logs.join('\n') || 'no errors');
await browser.close();
