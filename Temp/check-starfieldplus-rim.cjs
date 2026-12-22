/*
 * A HUGE HOLE'S RIM (CYCLICAL OMEGA's supermassive hearts, R1207-02; `bendRim` in app/lib/backdrops/starfieldplus/lensing.ts).
 * The sky round a disc of any size, bent: the same as `bendSky` as far as `bendSky` goes, no jump where it takes over, no
 * seam, the disc and everything past its reach left alone, and less sky moved the bigger the hole.
 *   npx tsc app/lib/backdrops/starfieldplus/lensing.ts --outDir Temp/starfieldplus-rim-out --module commonjs --target es2020 --skipLibCheck
 * Alone (`node Temp/check-starfieldplus-rim.cjs [lensing.js]`, the mutation proofs): a compiled lensing.js.
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const LZ = require(path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-rim-out', 'lensing.js')));

let count = 0;
const ok = (yes, what) => {
  assert.ok(yes, what);
  count += 1;
};
const [W, H] = [640, 360];
const [CX, CY] = [320.3, 180.7];
// A sky whose every cell says where it is (its own number, from 1), so a bent picture says where each cell was read from.
const sky = (w = W, h = H) => Uint32Array.from({ length: w * h }, (_, i) => i + 1);
const from = (v, w = W) => ({ x: ((v - 1) % w) + 0.5, y: Math.floor((v - 1) / w) + 0.5 });
const away = (i, cx = CX, cy = CY, w = W) => Math.hypot((i % w) + 0.5 - cx, Math.floor(i / w) + 0.5 - cy);
const rim = (r, w = W, h = H, cx = CX, cy = CY) => {
  const px = sky(w, h);
  const moved = LZ.bendRim(px, w, h, cx, cy, r);
  return { px, moved };
};
// A screen big enough that nothing is cut off by its edges.
const [BW, BH] = [900, 900];
const big = (r) => rim(r, BW, BH, 450.3, 450.7);
const bigAway = (i) => away(i, 450.3, 450.7, BW);

// 1. As far as bendSky goes: the same cells, outside the disc.
for (const r of [0.3, 1, 2.5, 5, 9, 12.7, LZ.BIGGEST_DISC]) {
  const old = sky();
  LZ.bendSky(old, W, H, CX, CY, r * LZ.LENS.ring);
  const { px } = rim(r);
  let unlike = 0;
  for (let i = 0; i < px.length; i += 1) if (away(i) >= Math.max(r, 0.5) && px[i] !== old[i]) unlike += 1;
  ok(unlike === 0, `a disc ${r} cells in radius (ring ${(r * LZ.LENS.ring).toFixed(1)}): the same as bendSky outside it (${unlike} cells differ)`);
}

// 2. Nothing else touched: the disc, and everything past its reach; what is counted is what is in between.
const SIZES = [1, 8, 12.8, 13, 20, 30, 45, 67, 80, 108, 150];
for (const r of SIZES) {
  const { px, moved } = big(r);
  const reach = LZ.rimReach(r);
  let wrong = 0;
  let between = 0;
  for (let i = 0; i < px.length; i += 1) {
    const t = bigAway(i);
    if (t >= r && t < reach) between += t >= 0.5 ? 1 : 0;
    else if (px[i] !== i + 1) wrong += 1;
  }
  ok(wrong === 0, `a disc of ${r}: nothing inside it or past ${reach.toFixed(0)} cells moved (${wrong})`);
  ok(Math.abs(moved - between) <= 4, `a disc of ${r}: the cells moved are the band's (${moved} of ${between})`);
}

// 3. No seam: the outermost ring of cells read from within a cell of themselves, all the way round, at every size.
const worstSeam = { r: 0, off: 0 };
for (const r of SIZES.filter((size) => size >= 8)) {
  const { px } = big(r);
  const reach = LZ.rimReach(r);
  for (let i = 0; i < px.length; i += 1) {
    const t = bigAway(i);
    if (t < reach - 2 || t >= reach) continue;
    const s = px[i] === 0 ? { x: -99, y: -99 } : from(px[i], BW);
    const off = Math.hypot(s.x - ((i % BW) + 0.5), s.y - (Math.floor(i / BW) + 0.5));
    if (off > worstSeam.off) Object.assign(worstSeam, { r, off });
  }
}
ok(worstSeam.off <= 1.5, `no seam: at the band's edge a cell is read from no more than a cell and a half away (${worstSeam.off.toFixed(2)}, at a disc of ${worstSeam.r})`);

// 4. No jump: growing from 11 cells to 120 a quarter of a cell at a time, the picture never changes by more than a little
// at one step (each cell's reading place, how far it moves from one size to the next, over the band).
let worstStep = { r: 0, step: 0 };
let before = null;
for (let r = 11; r <= 120; r += 0.25) {
  const { px } = rim(r);
  if (before !== null) {
    let sum = 0;
    for (let i = 0; i < px.length; i += 1) {
      if (away(i) < r) continue;
      const a = px[i], b = before[i];
      if (a === b) continue;
      if (a === 0 || b === 0) sum += 8;
      else {
        const [p, q] = [from(a), from(b)];
        sum += Math.min(40, Math.hypot(p.x - q.x, p.y - q.y));
      }
    }
    const step = sum / (Math.PI * (LZ.rimReach(r) ** 2 - r * r));
    if (step > worstStep.step) worstStep = { r, step };
  }
  before = px;
}
ok(worstStep.step < 6, `no jump as it grows: a quarter cell bigger moves what a cell shows by at most ${worstStep.step.toFixed(2)} cells on average (at a disc of ${worstStep.r})`);

// 5. Arcs along the rim: at a huge hole's edge the sky is drawn out sideways at least five times as much as it was, and
// what is seen there is the sky behind the disc.
for (const r of [80, 108]) {
  const { px } = big(r);
  let least = Infinity;
  for (let a = 0; a < 72; a += 1) {
    const x = Math.floor(450.3 + Math.cos((a / 72) * 2 * Math.PI) * (r + 1.5));
    const y = Math.floor(450.7 + Math.sin((a / 72) * 2 * Math.PI) * (r + 1.5));
    const i = y * BW + x;
    const s = from(px[i], BW);
    least = Math.min(least, bigAway(i) / Math.hypot(s.x - 450.3, s.y - 450.7));
  }
  ok(least >= 5, `a disc of ${r}: at its edge the sky behind it is drawn out ${least.toFixed(1)} times along the rim`);
}

// 6. The cost. The bigger the hole, the less sky outside it is moved, and never as much as bendSky's biggest does.
const atCap = big(LZ.BIGGEST_DISC).moved;
const cells = Object.fromEntries([13, 20, 30, 45, 67, 108].map((r) => [r, big(r).moved]));
ok(cells[108] < 35000, `a disc of 108 (the biggest a heart is drawn) moves under 35,000 cells (${cells[108]})`);
ok(Object.values(cells).every((n) => n <= atCap), `no size moves more sky than bendSky's biggest (${JSON.stringify(cells)}; ${atCap})`);
const best = (go) => {
  let least = Infinity;
  for (let n = 0; n < 25; n += 1) {
    const px = sky();
    const t0 = process.hrtime.bigint();
    go(px);
    least = Math.min(least, Number(process.hrtime.bigint() - t0) / 1e6);
  }
  return least;
};
const oldMs = best((px) => LZ.bendSky(px, W, H, CX, CY, 64));
const rimMs = best((px) => LZ.bendRim(px, W, H, CX, CY, 108));
const handMs = best((px) => LZ.bendRim(px, W, H, CX, CY, 13));
ok(inTime(rimMs < oldMs), `at 108 it is quicker than bendSky's biggest (${rimMs.toFixed(2)} against ${oldMs.toFixed(2)} ms)`);

// 7. Off the screen, at its corner, and a hole too small to bend anything.
for (const [cx, cy, r] of [[-60, -60, 100], [W + 30, H / 2, 60], [0, 0, 20], [W / 2, H + 400, 90]]) {
  const px = sky();
  const moved = LZ.bendRim(px, W, H, cx, cy, r);
  let wrong = 0;
  for (let i = 0; i < px.length; i += 1) if ((away(i, cx, cy) < r || away(i, cx, cy) >= LZ.rimReach(r)) && px[i] !== i + 1) wrong += 1;
  ok(wrong === 0 && moved >= 0, `a hole at ${cx}, ${cy}: only its band on the screen moved (${wrong} others)`);
}
ok(rim(0.1).moved === 0 && rim(Number.NaN).moved === 0, 'a hole too small to see, or nowhere, bends nothing');

console.log(`ok: ${count} assertions (bendRim: cells moved at 108 ${cells[108]}, at 13 ${cells[13]}, bendSky's biggest ${atCap}; ms at 108 ${rimMs.toFixed(2)}, at 13 ${handMs.toFixed(2)}, bendSky ${oldMs.toFixed(2)}; biggest step ${worstStep.step.toFixed(2)} at ${worstStep.r}; seam ${worstSeam.off.toFixed(2)})`);
