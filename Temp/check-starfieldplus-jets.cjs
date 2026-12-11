/*
 * OMEGA GRAND part 8 (ACTIVE HEARTS, app/lib/backdrops/starfieldplus/jets.ts): THINK's GRAND.md.
 *
 *   1. a giant's heart and a knot's seat throw jets, a spiral's and HOME's never;
 *   2. they lie along the way the heart's matter turns about, within two degrees, both ways from it, 1.3 of the galaxy's
 *      radius long, and start clear of the hole;
 *   3. white at the foot, the heart's gold by the middle, next to nothing at the tip;
 *   4. the beads move out; the same clock is the same picture, and a stopped one stands still;
 *   5. what is behind the hole is bent as the rest of the sky is.
 *
 * Planted bugs: node Temp/omega-grand/mutate-jets.cjs. Run: npm run checks -- --only check-starfieldplus-jets
 */
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const J = kit.of('starfieldplus', 'jets.ts');
const HOLE = kit.of('starfieldplus', 'grand.ts');
const { E, PL } = kit;

/* ---- 1. whose */
for (let seed = 1; seed < 400; seed += 1) {
  assert.ok(!J.hasJets(PL.heartOf('spiral', seed).r), `no jets in spiral ${seed}`);
  assert.ok(J.hasJets(PL.heartOf('giant', seed).r), `jets in giant ${seed}`);
}
assert.ok(!J.hasJets(PL.HOME_HEART.r) && !J.hasJets(0), 'none at HOME, none with no heart');
assert.ok(J.hasJets(PL.seatHeart(1).r) && J.hasJets(PL.seatHeart(1e9).r), "jets at a knot's seat, the smallest and the biggest");

/* ---- the picture: the heart in the middle, seen level from 9,000 off */
const N = 721;
const FOCAL = N / 2;
const OFF = 9000;
const [WHITE, GOLD, GROUND] = [E.pixel(255, 255, 255), E.pixel(255, 140, 0), E.pixel(0, 0, 0)];
/** Looking at the heart from `turn` round it. */
const cameraAt = (turn, off = OFF) => ({ x: -Math.sin(turn) * off, y: 0, z: -Math.cos(turn) * off, fx: Math.sin(turn), fy: 0, fz: Math.cos(turn), rx: Math.cos(turn), ry: 0, rz: -Math.sin(turn), ux: 0, uy: 1, uz: 0, focal: FOCAL });
const R = 26;
const RADIUS = 3000;
HOLE.grand.on = false;
function draw(camera, more = {}) {
  const pixels = new Uint32Array(N * N);
  const { r = R, ...rest } = more;
  const drawn = J.drawJets(pixels, N, N, camera, { radius: RADIUS, heart: { x: 0, y: 0, z: 0, r }, clock: 0, ground: GROUND, white: WHITE, gold: GOLD, light: 1, ...rest });
  return { pixels, drawn };
}
const cellsOf = (pixels) => {
  const out = [];
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== 0) out.push([(i % N) + 0.5 - N / 2, N / 2 - (Math.floor(i / N) + 0.5), pixels[i]]);
  return out;
};
const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const total = (c) => rgb(c).reduce((t, v) => t + v, 0);

assert.ok(draw(cameraAt(0), { r: 12 }).drawn === 0 && cellsOf(draw(cameraAt(0), { r: 12 }).pixels).length === 0, "a spiral's heart draws none");

/* ---- 2. where they lie: grand.ts's disc, taken from its own words, so a change of its plane turns this red */
const words = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'grand.ts'), 'utf8').replace(/\r\n/g, '\n');
const plane = /const TIP = ([\d.]+);\nconst PX = Math\.cos\(([\d.]+)\), PZ = Math\.sin\(\2\);\nconst QX = -Math\.sin\(\2\) \* Math\.cos\(TIP\), QY = Math\.sin\(TIP\), QZ = Math\.cos\(\2\) \* Math\.cos\(TIP\);/.exec(words);
assert.ok(plane, "grand.ts's disc is written as it was (else: work out its plane again here and in jets.ts)");
const [tip, round] = [Number(plane[1]), Number(plane[2])];
const P = [Math.cos(round), 0, Math.sin(round)];
const Q = [-Math.sin(round) * Math.cos(tip), Math.sin(tip), Math.cos(round) * Math.cos(tip)];
const normal = [P[1] * Q[2] - P[2] * Q[1], P[2] * Q[0] - P[0] * Q[2], P[0] * Q[1] - P[1] * Q[0]];
const A = J.JET_AXIS;
assert.ok(Math.abs(Math.hypot(A.x, A.y, A.z) - 1) < 1e-9, 'the axis is one long');
const off = (Math.acos(Math.min(1, Math.abs(A.x * normal[0] + A.y * normal[1] + A.z * normal[2]))) * 180) / Math.PI;
assert.ok(off < 2, `along the way the matter's disc turns about (${off.toFixed(2)} degrees off)`);
const perUnit = FOCAL / OFF;
const dark = HOLE.grandRadius(R) * perUnit;
for (const turn of [0, 0.8, 2, 4]) {
  const c = cameraAt(turn);
  const cells = cellsOf(draw(c).pixels);
  assert.ok(cells.length > 150, `they are seen (${cells.length} cells, from ${turn})`);
  // The axis as it is seen from here (`normal` either way up).
  const sign = normal[1] < 0 ? -1 : 1;
  const way = [(normal[0] * c.rx + normal[1] * c.ry + normal[2] * c.rz) * sign, (normal[0] * c.ux + normal[1] * c.uy + normal[2] * c.uz) * sign];
  const l = Math.hypot(...way);
  const ends = [0, 0];
  let wide = 0;
  const sum = [0, 0];
  for (const [x, y] of cells) {
    const along = (x * way[0] + y * way[1]) / l;
    const aside = Math.abs(x * way[1] - y * way[0]) / l;
    wide = Math.max(wide, aside);
    sum[0] += along * ((x * way[1] - y * way[0]) / l);
    sum[1] += along * along;
    assert.ok(Math.abs(along) > 1.3 * dark, `none touching the hole (${Math.abs(along).toFixed(1)} cells, its disc ${dark.toFixed(1)})`);
    ends[along > 0 ? 0 : 1] = Math.max(ends[along > 0 ? 0 : 1], Math.abs(along));
  }
  const lean = Math.abs(Math.atan(sum[0] / sum[1]) * 180) / Math.PI;
  assert.ok(lean < 2, `on the axis, as it is seen (${lean.toFixed(2)} degrees off, from ${turn})`);
  const long = 1.3 * RADIUS * perUnit * l;
  for (const end of ends) assert.ok(end > 0.85 * long && end < 1.12 * long, `both ways, 1.3 of the galaxy's radius long (${end.toFixed(0)} cells, not ${long.toFixed(0)}, from ${turn})`);
  assert.ok(wide < 8, `thin (${wide.toFixed(1)} cells)`);
}

/* ---- 3. the colours */
const still = cellsOf(draw(cameraAt(0)).pixels);
const longest = Math.max(...still.map(([, y]) => Math.abs(y)));
const part = (from, to, cells = still) => cells.filter(([, y]) => Math.abs(y) >= from * longest && Math.abs(y) < to * longest);
const mean = (cells, k) => cells.reduce((t, c) => t + rgb(c[2])[k], 0) / Math.max(1, cells.length);
const blueShare = (cells) => mean(cells, 2) / Math.max(1, mean(cells, 0));
assert.ok(blueShare(part(0, 0.15)) > 0.65, `white at the foot (${blueShare(part(0, 0.15)).toFixed(2)})`);
assert.ok(blueShare(part(0.5, 0.8)) < 0.08, `the heart's gold farther out (${blueShare(part(0.5, 0.8)).toFixed(2)})`);
const bright = (cells) => Math.max(...cells.map((c) => rgb(c[2])[0]));
assert.ok(bright(part(0.92, 1.01)) < 0.45 * bright(part(0.15, 0.4)), `next to nothing at the tip (${bright(part(0.92, 1.01))}, ${bright(part(0.15, 0.4))} nearer)`);

/* ---- 4. the beads */
const same = (a, b) => a.every((v, i) => v === b[i]);
assert.ok(same(draw(cameraAt(0), { clock: 3 }).pixels, draw(cameraAt(0), { clock: 3 }).pixels), 'the same clock, the same picture');
assert.ok(!same(draw(cameraAt(0), { clock: 3 }).pixels, draw(cameraAt(0), { clock: 4 }).pixels), 'a second on, another');
/** How light each stretch of the upper jet is, against its own mean over a whole bead's passing. */
const STRETCH = 50;
const profile = (clock) => {
  const of = new Float64Array(STRETCH);
  for (const [, y, c] of cellsOf(draw(cameraAt(0), { clock }).pixels)) if (y > 0) of[Math.min(STRETCH - 1, Math.floor((y / longest) * STRETCH))] += total(c);
  return of;
};
const pass = J.BEAD_EVERY / J.BEAD_SPEED;
const times = Array.from({ length: 24 }, (_, n) => profile((n / 24) * Math.abs(pass)));
const usual = Array.from({ length: STRETCH }, (_, k) => times.reduce((t, p) => t + p[k], 0) / times.length);
const swing = (p) => Array.from(p, (v, k) => (usual[k] > 0 ? v / usual[k] - 1 : 0));
const [first, next] = [swing(profile(0.4)), swing(profile(1.2))];
let [most, moved] = [-Infinity, 0];
for (let d = -3; d <= 3; d += 1) {
  let t = 0;
  for (let k = 8; k < 42; k += 1) t += first[k] * next[k + d];
  if (t > most) [most, moved] = [t, d];
}
// (0.8 of a second at 0.05 a second: 0.04 of it, two of the fifty stretches.)
assert.ok(moved === 2, `the beads move out, 0.05 of its length a second (${moved} stretches in 0.8 s, not 2)`);
assert.ok(Math.max(...first.slice(8, 40)) > 0.12 && Math.min(...first.slice(8, 40)) < -0.1, `and stand out from the rest of it (${Math.max(...first.slice(8, 40)).toFixed(2)}, ${Math.min(...first.slice(8, 40)).toFixed(2)})`);

/* ---- 5. bent */
{
  // From far above, a little aside: the jet going away is behind the hole, and is seen out round it.
  const a = [A.x, A.y, A.z];
  const aside = [-a[1], a[0], 0].map((v) => v / Math.hypot(a[0], a[1]));
  const at = [0, 1, 2].map((k) => a[k] * 2600 + aside[k] * 200);
  const d = Math.hypot(...at);
  const f = at.map((v) => -v / d);
  const r = [f[2], 0, -f[0]].map((v) => v / Math.hypot(f[0], f[2]));
  const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const c = { x: at[0], y: at[1], z: at[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: FOCAL };
  const plain = draw(c).pixels;
  HOLE.setGrand(c, 0, 0, 0, HOLE.grandRadius(R), N, N);
  assert.ok(HOLE.grand.on, 'a hole that bends the sky');
  const bent = draw(c).pixels;
  // Places along the jet going away, as the hole shows them.
  let [there, before] = [0, 0];
  const PLACES = [1200, 1500, 1800, 2100];
  for (const far of PLACES) {
    assert.ok(HOLE.bendPoint(c, -a[0] * far, -a[1] * far, -a[2] * far, N, N), 'the hole bends that place');
    const [px, py] = [Math.floor(HOLE.spot.x), Math.floor(HOLE.spot.y)];
    const lit = (pixels) => [-2, -1, 0, 1, 2].some((y) => [-2, -1, 0, 1, 2].some((x) => pixels[(py + y) * N + px + x] !== 0));
    if (lit(bent)) there += 1;
    if (lit(plain)) before += 1;
  }
  HOLE.grand.on = false;
  assert.ok(!same(plain, bent), 'the hole bends them');
  assert.ok(there === PLACES.length && before === 0, `what is behind it is seen where the hole bends it to (${there} of ${PLACES.length} places; ${before} unbent)`);
}

console.log('ok: active hearts (the jets)');
