// SHATTERED WORLDS' pictures. node Temp/shattered-draw.cjs <row> <out.png> [world]: row = shattered | temperate | volcanic (six labelled views,
// one column), or `all <part> <parts>` (each from orbit). Joined by Temp/shattered-join.cjs.
const fs = require('fs');
const path = require('path');
const D = require('./eye-draw.cjs');
const { T } = D;
const FACE = D.load(path.join(D.ROOT, 'app/lib/backdrops/cyclical/map-words.ts')).FACE;
const HUE = D.load(path.join(D.SF, 'terrain/hue.ts'));
const W = 304, H = 200, S = 2, LAB = 34;
const pts = T.fibonacci(16000);
const word = (px, w, text, x, y, k) => { for (const ch of text) { const g = FACE[ch]; if (g) g.forEach((row, j) => [...row].forEach((v, i) => { if (v !== ' ' && v !== '.' && v !== '0') for (let a = 0; a < k; a += 1) for (let b = 0; b < k; b += 1) px[(y + j * k + b) * w + x + i * k + a] = 0xffffffff; })); x += 4 * k; } };
const panel = (img, text) => { const w = W * S, h = H * S + LAB; const out = new Uint32Array(w * h).fill(0xff101010); for (let y = 0; y < H * S; y += 1) for (let x = 0; x < w; x += 1) out[(y + LAB) * w + x] = img[(y >> 1) * W + (x >> 1)]; word(out, w, text, 8, 9, 4); return { out, w, h }; };
const worlds = [];
for (const e of D.bodies) for (const b of e.bodies) if (b.moon === -1 && b.kind === 'rocky') worlds.push([b.system, b.planet, D.P.worldBasics(b, e.suns[0]), b, e.suns[0]]);
const unit = D.unit;
function views(k, p, name) {
  const s = D.subject(k, p);
  const w = s.world;
  const day = [-0.1, 0.3, 1];
  // (The sun low on the left: 60 degrees round from where you look, so half the globe's walls are lit and half in shade.)
  const sun = [-0.9, 0.22, 0.37];
  // A place on the lit side to look at: the edge of a plate, parting if there is one, with a big drop beside it.
  let best = null, bs = -1;
  const pre = unit(day);
  for (let n = 0; n < 16000; n += 1) {
    const q = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    if (q[0] * pre[0] + q[1] * pre[1] + q[2] * pre[2] < 0.3) continue;
    // (In full sun, with land round it.)
    if (q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2] < 0.55) continue;
    const h = T.sample(w, ...q, 0.004, true);
    if (h < 0) continue;
    const sl = T.slopeOfOut(), e = D.P.OUT[4], kind = D.P.OUT[5];
    const lava = T.BIOME_NAMES[T.biomeAt(w, ...q, h, sl, 0.5)] === 'LAVA';
    let score = name === 'TEMPERATE' ? Math.min(h, 0.25) + Math.min(sl, 0.4) : (lava ? 1 : 0) + (kind < 0 ? 0.4 : 0) + Math.max(0, 0.5 - e * 8) + Math.min(h, 0.6);
    if (score > bs && name !== 'TEMPERATE') { let wet = 0; for (let k = 0; k < 8; k += 1) { const v = unit([q[0] + 0.05 * Math.cos(k * 0.785), q[1] + 0.05 * Math.sin(k * 0.785), q[2] + 0.03 * Math.sin(k * 2.1)]); if (T.sample(w, ...v, 0.01, false) < 0) wet += 1; } score -= wet * 0.2; }
    if (score > bs) { bs = score; best = q; }
  }
  // Look along the edge: across the slope of the edge there, found by trying headings and keeping the one with most lava ahead.
  let head = null, hs = -1;
  for (let a = 0; a < 16; a += 1) {
    const t1 = unit([best[2], 0, -best[0]]), t2 = [best[1] * t1[2] - best[2] * t1[1], best[2] * t1[0] - best[0] * t1[2], best[0] * t1[1] - best[1] * t1[0]];
    const c = Math.cos(a * Math.PI / 8), d = Math.sin(a * Math.PI / 8);
    const v = t1.map((x, i) => x * c + t2[i] * d);
    let m = 0;
    for (let n = 1; n < 20; n += 1) { const q = unit(best.map((x, i) => x + v[i] * n * 0.008)); const h = T.sample(w, ...q, 0.004, true); if (T.BIOME_NAMES[T.biomeAt(w, ...q, h, T.slopeOfOut(), 0.5)] === 'LAVA') m += 1; }
    if (m > hs) { hs = m; head = v; }
  }
  const N = name + ' ' + s.body.id.toUpperCase();
  const night = sun.map((c) => -c);
  return [
    [N + ' ORBIT BY DAY', { from: day, r: 92, sun }],
    [N + ' ORBIT BY NIGHT', { from: day, r: 92, sun: night, noCloud: false }],
    [N + ' MID AIR', { at: best, heading: head, away: 1.12, sun }],
    [N + ' ALONG THE EDGE', { at: best, heading: head, away: 1.02, sun }],
    [N + ' ON THE GROUND', { at: best, heading: head, away: 1.004, sun }],
    [N + ' ALONG IT BY NIGHT', { at: best, heading: head, away: 1.02, sun: night }],
  ].map(([t, v]) => panel(D.draw(s, v, W, H), t));
}
const join = (ps, across, name) => { const g = 10, w = ps[0].w, h = ps[0].h, rows = Math.ceil(ps.length / across), TW = across * (w + g), TH = rows * (h + g); const out = new Uint32Array(TW * TH).fill(0xff101010); ps.forEach((p, n) => { const x0 = (n % across) * (w + g), y0 = Math.floor(n / across) * (h + g); for (let y = 0; y < h; y += 1) out.set(p.out.subarray(y * w, y * w + w), (y0 + y) * TW + x0); }); fs.writeFileSync(name, D.png(TW, TH, out)); };
const [row, out, a, b] = process.argv.slice(2);
const kind = row;
if (row === 'clear') join([[11, 1], [12, 0], [30, 0], [37, 0], [221, 0], [237, 1]].map(([k, p]) => panel(D.draw(D.subject(k, p), { from: [-0.1, 0.3, 1], r: 96, sun: [-0.9, 0.22, 0.37], noCloud: true }, W, H), `S${k}P${p} NO CLOUD`)), 2, out);
else if (row === 'all') { const mine = worlds.filter((q) => q[2].kind === 'shattered').filter((_, n) => n % +b === +a); for (const q of mine) join([panel(D.draw(D.subject(q[0], q[1]), { from: [-0.1, 0.3, 1], r: 92, sun: [-0.9, 0.22, 0.37] }, W, H), 'SHATTERED ' + q[3].id.toUpperCase())], 1, `${out}-${q[3].id}.png`); } else {
  const q = a ? worlds.find((q) => q[3].id === a) : worlds.find((q) => q[2].kind === kind && (kind !== 'temperate' || (q[2].water < 0.6 && q[2].light > 0.8 && HUE.hueOf(D.P.hueWorldOf(q[3], q[4])).look === 'not')));
  join(views(q[0], q[1], kind.toUpperCase()), 1, out);
}
module.exports = { worlds };
