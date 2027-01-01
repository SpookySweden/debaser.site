// Stills, today's holes above and the new ones below, round one meeting of the live map. node Temp/black-holes/shots.cjs <out> <universe> <minute of the meeting> <seconds:zoom> [...]
'use strict';
const { page, pairAt, png, w, h } = require('./kit.cjs');
const [out, N, AT, ...shots] = process.argv.slice(2);
const at = Number(AT) / 60;
const list = shots.map((s) => s.split(':').map(Number)).sort((a, b) => a[0] - b[0]);
const pages = [false, true].map((on) => page(on, Number(N), Number(AT) + (list[0][0] - 1) / 10));
const { map, state } = pages[1];
const { cycle } = state.cosmos;
const u = map.bodiesOf(cycle).unions.reduce((a, b) => (Math.abs(a.at - at) < Math.abs(b.at - at) ? a : b));
for (const [s, z] of list) {
  const sheet = new Uint32Array(w * (h * 2 + 4)).fill(0xff505050);
  for (let k = 20; k >= 0; k -= 1) {
    const f = u.at + (s - k / 30) / 600;
    const p = pairAt(map, cycle, u, f);
    pages.forEach((one) => one.go(f * 60, { x: p.x, y: p.y, z }));
  }
  pages.forEach(({ px, ground }, n) => { for (let i = 0; i < w * h; i += 1) sheet[n * w * (h + 4) + i] = px[i] || ground; });
  png(`${out}/${N}-${AT}-${s}-${z.toFixed(2)}.png`, sheet, w, h * 2 + 4, 2);
  console.log(`${N} ${s} s, zoom ${z}: ${map.LAST.shown.length} holes, half widths ${map.LAST.shown.map((o) => o.discs.map((d) => `${d.x.toFixed(0)},${d.y.toFixed(0)} r${d.r.toFixed(1)}`).join('+')).filter((t, q) => q < 12).join(' | ')}`);
}
