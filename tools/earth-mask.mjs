// Rasterise Natural Earth land (via world-atlas, public domain data) into a 2-degree bitmask for the Earth preset.
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
const topo = JSON.parse(readFileSync('node_modules/world-atlas/land-110m.json', 'utf8'));
const land = feature(topo, topo.objects.land);
const polys = [];
for (const f of land.features) {
  const g = f.geometry;
  const list = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const p of list) polys.push(p);
}
const inRing = (x, y, ring) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const isLand = (lon, lat) => polys.some((p) => inRing(lon, lat, p[0]) && !p.slice(1).some((h) => inRing(lon, lat, h)));
const W = 180, H = 90, bits = new Uint8Array(Math.ceil((W * H) / 8));
let n = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const lon = -180 + (x + 0.5) * 2, lat = 90 - (y + 0.5) * 2;
  if (isLand(lon, lat)) { const i = y * W + x; bits[i >> 3] |= 1 << (i & 7); n++; }
}
const b64 = Buffer.from(bits).toString('base64');
writeFileSync('tools/earth-mask.txt', b64);
console.log('land cells', n, 'of', W * H, 'base64', b64.length);
// quick ascii preview
let s = '';
for (let y = 0; y < H; y += 3) { for (let x = 0; x < W; x += 2) { const i = y * W + x; s += bits[i >> 3] & (1 << (i & 7)) ? '#' : '.'; } s += '\n'; }
console.log(s);
