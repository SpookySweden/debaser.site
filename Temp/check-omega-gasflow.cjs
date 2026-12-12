/**
 * LIVING SKY part 7's check (`LIVING-SKY.md`, "Proof" of PART 7): the gas moves and keeps your wake (`starfieldplus/gasflow.ts`).
 * Pure arithmetic, no browser. `GASFLOW_SRC` points it at a planted copy (`Temp/LIVING-SKY/mutate-gasflow.cjs`: every plant must go red).
 * The noise here is a stand-in (smooth 1-D value noise along `along`); what is proved is the flow's own arithmetic.
 *  1. The two reads' weights sum to 1 at every time and key; each shift stays within one turn's slide (0 to 40 x 0.02 x size).
 *  2. Streaming: two pictures 5 s apart, camera still: the pattern has moved along `along` by the speed's cells (best match within
 *     one cell: 20 units of 5 x 0.02 x 1000 = 100), the right way (along, not against); and between pictures 1/30 s apart no more
 *     than 6% of the cells change by over 0.2 of the noise's range (never jumping), over a whole turn and more.
 *  3. No pulse: the whole cloud's contrast (its spread) swings under 20% of its mean over a turn and under half of what it does
 *     with every sample on one phase (key 0). (A smooth key cannot make it 0: the design's "no pulse" is "much less".)
 *  4. Motion off: no shift, one read, no wake kept.
 *  5. The wake: fly 600 units (100 a second, a place kept each second, 6 at most) and stop: samples within 80 of the path flown
 *     in the last 3 s are under half their light (1 - clear) at a 400 hollow; after 8 s back within 10% (clear 0 everywhere).
 *     It never keeps more than 6, and a place older than 6 s is gone.
 *  6. Pure: the same arguments, the same answer.
 */
const { GASFLOW: F } = require('./LIVING-SKY/wisps-load.cjs');
let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };
const hash = (i) => { let h = Math.imul(i | 0, 374761393) ^ 0x9e3779b9; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x) => { const u = x / 60, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f); return hash(i) + (hash(i + 1) - hash(i)) * s; };
const SIZE = 1000, TURN = 40, SPEED = 0.02;

/* ---- 1. weights and shifts. */
{
  const out = F.newFlow();
  let worstSum = 0, over = 0;
  for (let t = 0; t < 130; t += 0.37) for (let k = 0; k < 1; k += 0.07) {
    F.flowAt(t, k, SIZE, true, out);
    worstSum = Math.max(worstSum, Math.abs(out.weightA + out.weightB - 1));
    if (out.shiftA < -1e-9 || out.shiftA > TURN * SPEED * SIZE + 1e-9 || out.shiftB < -1e-9 || out.shiftB > TURN * SPEED * SIZE + 1e-9) over += 1;
  }
  must(worstSum < 1e-9, `the two weights sum to 1 (worst ${worstSum})`);
  must(over === 0, 'each shift stays within one turn of sliding');
}

/* ---- 2. streaming, and never jumping. */
// The key is a coarse noise of the sample's place: a wavelength of 1,000 units (half the cloud), as the doc asks.
const CELLS = 400, CELL = 20, keyOf = (i) => { const u = (i * CELL) / 1000 + 40, a = Math.floor(u), q = u - a; return hash(a + 9000) + (hash(a + 9001) - hash(a + 9000)) * q * q * (3 - 2 * q); };
const field = (t, keyed = true) => {
  const out = F.newFlow(), v = new Float64Array(CELLS);
  for (let i = 0; i < CELLS; i += 1) {
    const x = i * CELL;
    F.flowAt(t, keyed ? keyOf(i) : 0, SIZE, true, out);
    v[i] = out.weightA * noise(x - out.shiftA) + out.weightB * noise(x - out.shiftB);
  }
  return v;
};
{
  const a = field(7), b = field(12);
  let best = -1e9, bestShift = 0;
  for (let s = -300; s <= 300; s += CELL) {
    // b(x) ~ a(x - s): correlate over the cells both have.
    let sum = 0, n = 0, ma = 0, mb = 0;
    const from = Math.max(0, s / CELL), to = Math.min(CELLS, CELLS + s / CELL);
    for (let i = from; i < to; i += 1) { ma += a[i - s / CELL]; mb += b[i]; n += 1; }
    ma /= n; mb /= n;
    let va = 0, vb = 0;
    for (let i = from; i < to; i += 1) { const p = a[i - s / CELL] - ma, q = b[i] - mb; sum += p * q; va += p * p; vb += q * q; }
    const r = sum / Math.sqrt(va * vb);
    if (r > best) { best = r; bestShift = s; }
  }
  must(Math.abs(bestShift - 5 * SPEED * SIZE) <= CELL && best > 0.6, `5 s on the pattern has moved ${bestShift} units along (expect ${5 * SPEED * SIZE} within one cell), match ${best.toFixed(2)}`);
  let worst = 0, prev = field(0);
  for (let t = 1 / 30; t < 100; t += 1 / 30) {
    const now = field(t);
    let jump = 0;
    for (let i = 0; i < CELLS; i += 1) if (Math.abs(now[i] - prev[i]) > 0.2) jump += 1;
    worst = Math.max(worst, jump / CELLS);
    prev = now;
  }
  must(worst <= 0.06, `no picture-to-picture change in over 6% of the cells (worst ${(worst * 100).toFixed(1)}%)`);
}

/* ---- 3. no pulse. */
{
  const spread = (t, keyed) => { const v = field(t, keyed); let m = 0; for (const q of v) m += q; m /= v.length; let s = 0; for (const q of v) s += (q - m) ** 2; return Math.sqrt(s / v.length); };
  const swing = (keyed) => { let lo = 1e9, hi = 0, sum = 0, n = 0; for (let t = 0; t < 40; t += 0.5) { const s = spread(t, keyed); lo = Math.min(lo, s); hi = Math.max(hi, s); sum += s; n += 1; } return (hi - lo) / (sum / n); };
  const a = swing(true), b = swing(false);
  must(a <= 0.2 && a < b * 0.5, `with each sample's own (smooth) number the contrast swings ${(a * 100).toFixed(1)}% over a turn, under 20% and under half the ${(b * 100).toFixed(0)}% of one phase`);
}

/* ---- 4. motion off. */
{
  const o = F.flowAt(33, 0.3, SIZE, false);
  must(o.shiftA === 0 && o.shiftB === 0 && o.weightA === 1 && o.weightB === 0, 'motion off: no shift, one read');
  const w = F.newWake();
  F.stepWake(w, 0, 0, 0, 1, true);
  F.stepWake(w, 100, 0, 0, 1, false);
  must(w.n === 0 && F.wakeClearAt(w, 0, 0, 0, 400) === 0, 'motion off: no wake is kept');
}

/* ---- 5. the wake. */
{
  const w = F.newWake();
  let x = 0, most = 0;
  F.stepWake(w, x, 0, 0, 0.1, true);
  for (let step = 0; step < 60; step += 1) {
    x += 10;
    F.stepWake(w, x, 0, 0, 0.1, true);
    most = Math.max(most, w.n);
    for (let i = 0; i < w.n; i += 1) must(w.age[i] < 6, 'no place older than 6 s is kept');
  }
  must(most <= 6 && w.n >= 5, `at most 6 places kept (${most}), ${w.n} now`);
  let under = 0, tried = 0;
  for (let t = 0; t < 600; t += 7) {
    const px = x - 600 + t;
    // The path flown in the last 3 s is the last 300 units.
    if (px < x - 300) continue;
    for (const dy of [0, 40, 79]) {
      tried += 1;
      const light = 1 - F.wakeClearAt(w, px, dy, 0, 400);
      if (light >= 0.5) under += 1;
    }
  }
  must(tried > 30 && under === 0, `within 80 of the path of the last 3 s the light is under half (${under} of ${tried} are not)`);
  for (let step = 0; step < 80; step += 1) F.stepWake(w, x, 0, 0, 0.1, true);
  // (Stopped: the camera's own place is kept each second, so the wake is its hollow where it stands, clear to 150 round it; the path flown farther back is gone.)
  let back = 0;
  for (let t = 0; t < 600; t += 20) if (x - 600 + t < x - 170 && F.wakeClearAt(w, x - 600 + t, 0, 0, 150) > 0.1) back += 1;
  must(back === 0, `8 s after, the path flown has its light back (${back} cells still clear)`);
}

/* ---- 5b. a place's hollow shrinks to nothing as it ages (the camera is far off, so only that place is read). */
{
  const w = F.newWake();
  F.stepWake(w, 0, 0, 0, 0.1, true);
  const at = (secs) => { for (let i = 0; i < secs * 10; i += 1) F.stepWake(w, 10000 + i * 100, 0, 0, 0.1, true); return F.wakeClearAt(w, 175, 0, 0, 400); };
  const c0 = F.wakeClearAt(w, 175, 0, 0, 400);
  const c3 = at(3), c55 = at(2.5);
  must(c0 > 0.9 && c3 > 0.2 && c3 < 0.6 && c55 === 0, `a place's hollow shrinks as it ages: 175 off it, clear ${c0.toFixed(2)} new, ${c3.toFixed(2)} at 3 s, ${c55.toFixed(2)} at 5.5 s`);
}

/* ---- 5c. the lane's edge is soft: wholly clear to three quarters of a hollow, then a smoothstep to nothing (no step, flat at both ends). */
{
  const w = F.newWake();
  F.stepWake(w, 0, 0, 0, 0.1, true);
  const c = (d) => F.wakeClearAt(w, d, 0, 0, 400);
  const across = Array.from({ length: 101 }, (_, n) => c(n * 4));
  const jump = Math.max(...across.slice(1).map((v, n) => Math.abs(v - across[n])));
  must(c(290) === 1 && c(399) < 0.002 && c(302) > 0.99 && Math.abs(c(350) - 0.5) < 0.01 && jump < 0.07, `the lane's edge is soft: clear 1 at 290 of 400, ${c(302).toFixed(3)} at 302, ${c(350).toFixed(2)} at 350, ${c(399).toFixed(4)} at 399; the most from one 4 to the next ${jump.toFixed(3)}`);
}

/* ---- 6. pure. */
{
  const a = F.flowAt(12.5, 0.4, SIZE, true), b = F.flowAt(12.5, 0.4, SIZE, true);
  must(a.shiftA === b.shiftA && a.weightA === b.weightA && a.shiftA > 0, 'pure: the same arguments, the same answer');
}

if (fail > 0) {
  console.error(`check-omega-gasflow: ${fail} failed`);
  process.exit(1);
}
console.log('check-omega-gasflow: held (weights sum to 1, the pattern moves along 100 in 5 s, no jump over 6% of cells, no pulse, motion off still, the wake kept 6 at most and gone in 8 s)');
