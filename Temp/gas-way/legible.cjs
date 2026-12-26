// CAN ITS BELTS BE READ ALL THE WAY? The film's own ride (`moments.cjs`), at each quarter of a second of the ball (0 to 5 s in, 20 to 25 s out): the picture evened over 8 cells, its sunlight taken out
// again, against the grown map's own tones at the same places (level 0, as the whole ball shows them).
//   spread: how far light and dark lie apart (0 to 255), here / on the map / the share kept.  hue: the same for how red, green and blue share the light, in thousandths.
//   map: how alike the picture and the map are, place by place (1: the same), evened over some two and a half of the map's squares: what is smaller is the streets' own.  before: how alike it is to the picture a second before, at the same places, both evened over as much air.
//   node Temp/gas-way/legible.cjs [k p] [--root <another copy of the repo, to measure that>] [--short: means only]
setTimeout(() => process.exit(3), 170_000).unref();
const path = require('node:path'), args = process.argv.slice(2), at = args.indexOf('--root'), root = at < 0 ? path.join(__dirname, '../..') : path.resolve(args[at + 1]), short = args.includes('--short');
const [k = 7, p = 3] = args.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1)).map(Number);
const P = require(path.join(root, 'Temp/gas-way/page.cjs')), { kit, world, WAY, K } = P, DRAW = kit.of('starfieldplus', 'gas', 'draw.ts'), [W, H] = [600, 323], B = 8, TEXEL = (2 * Math.PI) / 1024;
WAY.GAS_WAY.on = true;
const w = P.open(W, H), state = world.follow(w, k, p), px = new Uint32Array(W * H);
P.ready(state, k, p);
// (The world as it was just drawn: again on a sheet of its own, without its ring and its moons.)
let last = null; const was = DRAW.drawGas; DRAW.drawGas = (a, b, c, v, look, skin, rows) => { if (rows > 16) last = { v: { ...v, frame: Array.from(v.frame) }, look, skin }; return was(a, b, c, v, look, skin, rows); };
const lum = (r, g, b) => r * 0.3 + g * 0.55 + b * 0.15, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const alike = (a, b) => { const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let ab = 0, aa = 0, bb = 0; for (let i = 0; i < n; i += 1) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2; } return ab / Math.sqrt(aa * bb + 1e-9); };
const spread = (a) => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
/** What is under a place of the picture: where on the ball, how far off, and how much light falls there. */
function under(it, sx, sy) {
  const d = [0, 1, 2].map((n) => it.at[n] + it.across[n] * sx + it.down[n] * sy), l = Math.hypot(...d); for (let n = 0; n < 3; n += 1) d[n] /= l;
  const b = dot(it.eye, d), ball = b * b - (dot(it.eye, it.eye) - 1); if (b >= 0 || ball <= 0) return null;
  const t = -b - Math.sqrt(ball), q = [0, 1, 2].map((n) => it.eye[n] + d[n] * t), slant = -dot(q, d), day = dot(q, it.sun);
  return { q, t, slant, light: day <= 0 ? 0 : 1.08 * (day + 0.1) ** 0.62 * (1 - 0.35 * (1 - slant) ** 3 * Math.min(1, it.height * 6)) };
}
/** Where a place on the ball stands in a picture (null: not in it, or behind). */
function seen(it, q) {
  const e = [0, 1, 2].map((n) => q[n] - it.eye[n]); if (dot(e, q) >= 0) return null;
  const x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], det = dot(it.at, x(it.across, it.down)), c = dot(e, x(it.across, it.down)) / det;
  return [dot(it.at, x(e, it.down)) / det / c, dot(it.at, x(it.across, e)) / det / c];
}
/** The mean of a picture's red, green and blue over a square round (`x`, `y`). */
function even(it, x, y, half) {
  const s = it.sums, x0 = Math.max(0, Math.round(x - half)), x1 = Math.min(W, Math.round(x + half)), y0 = Math.max(0, Math.round(y - half)), y1 = Math.min(H, Math.round(y + half)), n = (x1 - x0) * (y1 - y0);
  return [0, 1, 2].map((c) => (s[(y1 * (W + 1) + x1) * 3 + c] - s[(y0 * (W + 1) + x1) * 3 + c] - s[(y1 * (W + 1) + x0) * 3 + c] + s[(y0 * (W + 1) + x0) * 3 + c]) / n);
}
/** Level 0's colour over a square of the ball `wide` radii across round `q`. */
function mapped(it, q, wide) {
  const { w: mw, h: mh } = it.skin.air, cells = it.skin.levels[0].cells, x = (Math.atan2(q[0], q[2]) / (2 * Math.PI)) * mw, y = (0.5 - Math.asin(Math.max(-1, Math.min(1, q[1]))) / Math.PI) * mh, half = Math.max(0.5, (wide / (2 * Math.PI)) * mw / 2), sum = [0, 0, 0]; let n = 0;
  for (let b = -1; b <= 1; b += 0.5) for (let a = -1; a <= 1; a += 0.5) {
    const u = x + a * half - 0.5, v = Math.max(0, Math.min(mh - 1.01, y + b * half - 0.5)), i = Math.floor(u), j = Math.floor(v);
    // (Evenly between four squares: close by, one square is far wider than eight cells.)
    for (const [ii, jj, share] of [[i, j, (1 - u + i) * (1 - v + j)], [i + 1, j, (u - i) * (1 - v + j)], [i, j + 1, (1 - u + i) * (v - j)], [i + 1, j + 1, (u - i) * (v - j)]]) {
      const o = (jj * mw + ((ii % mw) + mw) % mw) * 4, tone = Math.min(63, (cells[o] + cells[o + 3] * 0.35) / 4) | 0, c = ((cells[o + 1] >> 4) * 64 + tone) * 3; for (let m = 0; m < 3; m += 1) sum[m] += it.ink[c + m] * share; n += share;
    }
  }
  return sum.map((v) => v / n);
}
function look() {
  const v = { ...last.v, ring: undefined, moons: undefined }, sheet = new Uint32Array(W * H).fill(0xff000000); was(sheet, W, H, v, last.look, last.skin, 0);
  const rays = DRAW.gasRays(W, H, v), sums = new Float64Array((W + 1) * (H + 1) * 3);
  for (let y = 0; y < H; y += 1) for (let c = 0; c < 3; c += 1) { let row = 0; for (let x = 0; x < W; x += 1) { row += (sheet[y * W + x] >>> (c * 8)) & 255; sums[((y + 1) * (W + 1) + x + 1) * 3 + c] = sums[(y * (W + 1) + x + 1) * 3 + c] + row; } }
  return { eye: [...rays.eye], at: [...rays.at], across: [...rays.across], down: [...rays.down], sun: [...rays.sun], height: v.height, focal: v.focal, sums, skin: last.skin, ink: DRAW.inksOf === undefined ? inks(last.look) : DRAW.inksOf(last.look), fine: DRAW.DONE.fine };
}
/** The colours by height and dust, asked of the drawer itself: a map of one tone, seen full on. (`inksOf` is its own; this is the same sum.) */
function inks(l) {
  const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { const c = clamp(v); return c * c * (3 - 2 * c); }, out = new Float32Array(64 * 16 * 3);
  for (let d = 0; d < 16; d += 1) for (let n = 0; n < 64; n += 1) for (let c = 0; c < 3; c += 1) {
    const dust = d / 15, v = 0.5 + (n / 63 - 0.5) * l.contrast, brown = l.belt[c] + (l.dust[c] - l.belt[c]) * dust, low = l.deep[c] + (brown - l.deep[c]) * clamp((dust - 0.12) * 1.8), ice = l.ice[c] + (l.dust[c] - l.ice[c]) * 1.1 * Math.max(0, dust - 0.62);
    let s = low + (brown - low) * ease((v - 0.16) / 0.26); s += (ice - s) * ease((v - 0.38) / 0.3); s += (l.fresh[c] - s) * ease((v - 0.72) / 0.24) * (1 - 0.8 * ease((dust - 0.6) / 0.3));
    out[(d * 64 + n) * 3 + c] = s * (0.8 + 0.2 * ease(v * 1.5)) * (1 - l.veil) + l.haze[c] * l.veil;
  }
  return out;
}
/** Each square of eight cells inside the disc: what it shows, and what the map has there. */
function measure(it, before) {
  const tone = [], ours = [], wideOurs = [], wideMap = [], red = [], redMap = [], blue = [], blueMap = [], here = [], there = [];
  for (let y = B; y < H - B / 2; y += B) for (let x = B; x < W - B / 2; x += B) {
    const u = under(it, x, y); if (u === null || u.slant < 0.3 || u.light < 0.3) continue;
    const c = even(it, x, y, B / 2), broad = Math.max(B / 2, Math.min(24, (1.25 * TEXEL * it.focal) / u.t)), m = mapped(it, u.q, (u.t / it.focal) * B), s = c[0] + c[1] + c[2] + 1e-6, sm = m[0] + m[1] + m[2];
    ours.push(lum(...c) / u.light); tone.push(lum(...m)); wideOurs.push(lum(...even(it, x, y, broad)) / u.light); wideMap.push(lum(...mapped(it, u.q, (u.t / it.focal) * broad * 2))); red.push((c[0] / s) * 1000); redMap.push((m[0] / sm) * 1000); blue.push((c[2] / s) * 1000); blueMap.push((m[2] / sm) * 1000);
    if (before === null) continue;
    const to = seen(before, u.q); if (to === null || to[0] < 5 || to[1] < 5 || to[0] > W - 5 || to[1] > H - 5) continue;
    const o = under(before, ...to); if (o === null || o.slant < 0.3 || o.light < 0.3) continue;
    // (Evened over the same stretch of air in both: eight cells of the one farther off.)
    const ratio = o.t / u.t, n0 = ratio >= 1 ? B / 2 * ratio : B / 2, n1 = ratio >= 1 ? B / 2 : B / 2 / ratio; here.push(lum(...even(it, x, y, n0)) / u.light); there.push(lum(...even(before, to[0], to[1], n1)) / o.light);
  }
  const hue = Math.hypot(spread(red), spread(blue)), hueMap = Math.hypot(spread(redMap), spread(blueMap));
  return { light: spread(ours), lightMap: spread(tone), hue, hueMap, map: alike(wideOurs, wideMap), next: here.length > 60 ? alike(here, there) : NaN };
}
for (let n = 0; n < 190; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
state.visit.zoom = 0.8; for (let n = 0; n < 60; n += 1) { world.run(w, state, 1); if (n > 40) P.draw(w, state, px); }
let next = 30, before = []; const rows = [];
if (!short) console.log('  s   zoom  height level   spread: here  map  kept   hue: here  map  kept    map  before');
for (let f = 0; f <= 750; f += 1) {
  const z = state.visit.zoom;
  if (f < 400 && f >= next && z > 0.0062) { P.act(w, state, 'zoom-in'); next = f + (z > 0.05 ? 9 : 16); }
  if (f >= 440 && f >= next && z < 0.78) { P.act(w, state, 'zoom-out'); next = f + (z > 0.03 ? 8 : 18); }
  world.run(w, state, 2);
  if (f > 151 && f < 555) { before = []; continue; }
  P.draw(w, state, px);
  if (f < 600 && f > 151) continue;
  if (Math.round(f / 7.5) !== f / 7.5 && Math.round(Math.floor(f / 7.5) * 7.5 + 0.01) !== f) continue;
  const it = look(), m = measure(it, before.length > 3 ? before[before.length - 4] : null); before.push(it); const s = f / 30, share = m.light / m.lightMap, hues = m.hue / m.hueMap; rows.push({ s, h: it.height, share, hues, ...m });
  if (!short) console.log(`${s.toFixed(2).padStart(5)} ${state.visit.shown.toFixed(3)} ${it.height.toFixed(3).padStart(7)} ${it.fine.toFixed(1).padStart(4)}   ${m.light.toFixed(1).padStart(10)} ${m.lightMap.toFixed(1).padStart(5)}  ${share.toFixed(2)}  ${m.hue.toFixed(0).padStart(9)} ${m.hueMap.toFixed(0).padStart(4)}  ${hues.toFixed(2)}   ${m.map.toFixed(2).padStart(5)}  ${m.next.toFixed(2).padStart(5)}`);
}
const mean = (list, what) => (list.reduce((s, r) => s + (Number.isNaN(r[what]) ? 0 : r[what]), 0) / list.filter((r) => !Number.isNaN(r[what])).length).toFixed(2);
for (const [name, list] of [['2 to 5 s', rows.filter((r) => r.s >= 2 && r.s <= 5)], ['20 to 24 s', rows.filter((r) => r.s >= 20 && r.s <= 24)]]) console.log(`${name}: spread kept ${mean(list, 'share')}, hue kept ${mean(list, 'hues')}, like the map ${mean(list, 'map')}, like a second before ${mean(list, 'next')} (least ${Math.min(...list.map((r) => (Number.isNaN(r.next) ? 1 : r.next))).toFixed(2)})`);
process.exit(0);
