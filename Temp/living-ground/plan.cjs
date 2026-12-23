// A grown piece from straight above in false colours, for finding faults: node Temp/living-ground/plan.cjs <scene> [size]
const sharp = require('sharp');
const G = require('./grid.cjs');
const { scenes } = require('./scenes.cjs');
const D = require('./draw.cjs');
const [name, size] = process.argv.slice(2);
const N = Number(size ?? 1024);
(async () => {
  const { L, worldOf } = D.bench();
  const sc = scenes[name];
  const { w } = worldOf(L, sc.world.kind, sc.world.nth);
  const place = D.placeOf(L, w, sc.place);
  const m = sc.grow(D.baseOf(L, w, place, N, G), N, {});
  const pal = [[150, 190, 110], [40, 110, 50], [90, 160, 80], [220, 200, 140], [150, 130, 120], [240, 240, 240], [200, 90, 60], [250, 180, 180], [90, 90, 160], [240, 200, 60], [120, 60, 120], [60, 60, 60], [255, 120, 0]];
  const out = Buffer.alloc(N * N * 3);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const i = y * N + x, o = ((N - 1 - y) * N + x) * 3;
    const l = G.clamp(1 + ((m.h[y * N + Math.min(N - 1, x + 1)] - m.h[i]) - (m.h[Math.min(N - 1, y + 1) * N + x] - m.h[i])) * 45, 0.45, 1.5);
    let c = m.wet[i] > 0.5 ? [30, 80 + 90 * G.clamp(1 + (m.h[i] - (m.deep ? m.deep[i] : 0)) * 6, 0, 1), 170] : pal[m.cover[i]].map((v) => v * l);
    for (const line of m.lines) if (line.fields[0][i] > 0 && m.wet[i] < 0.5) c = [40, 120, 220];
    for (let k = 0; k < 3; k += 1) out[o + k] = G.clamp(c[k], 0, 255);
  }
  await sharp(out, { raw: { width: N, height: N, channels: 3 } }).resize(800).png().toFile(`Temp/living-ground/out/plan-${name}.png`);
})();
