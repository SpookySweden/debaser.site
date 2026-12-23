/**
 * RAIN: a river cuts by how much water it has and how steep it runs (the stream power law, by Braun and Willett's solver, 2013: lowest first, so one pass
 * is a whole round however far the river runs); no side stands steeper than its rock can; soil creeps and rounds the tops. The sea floor is never
 * touched and no land is cut under the sea's height: a coast stays where it was.
 */
import { DD, DX, DY } from './grid';
import { wayOver, type Way } from './way';

/** How fast water cuts; the land a trickle needs before it cuts a bed; the steepest a side can stand (heights a sample of the finest grid); how soil rounds the tops. */
export const RAIN = { cut: 0.42, least: 260, lean: 0.0105, creep: 0.35 };
/** A drowned hollow is filled by this much a round, at the most. */
export const SILT = 0.01;

/** One round over a piece, its water's way known: `dx` how many of the finest grid's samples one of ours is, `lift` what the rock rises. `old` lent for the work. */
function cutOnce(h: Float32Array, w: Way, lift: Float32Array, dx: number, old: Float32Array): void {
  const { n, rec, order, area, filled, count } = w;
  const cells = n * n;
  const s = RAIN.lean * dx;
  for (let k = 0; k < count; k += 1) {
    const i = order[k];
    const j = rec[i];
    if (j < 0 || h[i] <= 0) continue;
    const x = i % n;
    const step = j - i;
    const wet = area[i] * dx * dx - RAIN.least;
    const cut = wet <= 0 ? 0 : (RAIN.cut * Math.sqrt(wet)) / ((step === 1 || step === -1 || step === n || step === -n ? 1 : Math.SQRT2) * dx);
    const silt = h[i] + SILT < filled[i] ? h[i] + SILT : filled[i];
    let to = ((h[i] > silt ? h[i] : silt) + lift[i] + cut * (h[j] > 0 ? h[j] : 0)) / (1 + cut);
    const rim = x === 0 || x === n - 1 || i < n || i >= cells - n;
    for (let d = 0; d < 8; d += 1) {
      if (rim) {
        const a = x + DX[d];
        const b = (i - x) / n + DY[d];
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
      }
      const m = i + DX[d] + DY[d] * n;
      if (filled[m] >= filled[i]) continue;
      const most = (h[m] > 0 ? h[m] : 0) + s * DD[d];
      if (to > most) to = most;
    }
    h[i] = to;
  }
  old.set(h);
  for (let y = 1; y < n - 1; y += 1) {
    for (let x = 1; x < n - 1; x += 1) {
      const i = y * n + x;
      if (h[i] <= 0) continue;
      const a = old[i - 1];
      const b = old[i + 1];
      const c = old[i - n];
      const d = old[i + n];
      h[i] += RAIN.creep * (((a > 0 ? a : 0) + (b > 0 ? b : 0) + (c > 0 ? c : 0) + (d > 0 ? d : 0)) / 4 - old[i]);
    }
  }
}

/** Some rounds of rain on a piece; the water's way is looked for every second round. A pause after each half of a round; `after` is done at the end of each. */
export function* rainOn(h: Float32Array, w: Way, rounds: number, dx: number, lift: Float32Array, out: Uint8Array, rain: Float32Array, inflow: Float64Array, old: Float32Array, after: () => void): Generator<undefined, void> {
  for (let r = 0; r < rounds; r += 1) {
    if (r % 2 === 0) {
      wayOver(w, h, out, rain, inflow);
      yield;
    }
    cutOnce(h, w, lift, dx, old);
    after();
    yield;
  }
}
