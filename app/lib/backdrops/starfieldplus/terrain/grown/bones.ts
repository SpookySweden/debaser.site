/**
 * THE LAND'S BONES (`docs/lanes/land-bones/REPORT.md`): how deep the rivers lie in the land, and what that does to the land between them.
 *
 * A RIVER'S HEIGHT IS TOLD ONCE, by the level that first hands it down, from the sea up: it falls as steeply as its water lets it (Flint's law) and no steeper, and only ever cuts down. That is its LINE: every finer
 * level lays its bed along it. A sample's own height `h` is the MEAN of the ground in it, bed and slopes: so where a river lies in a cut `h` stands over the line, and what its cut takes the land beside it has more.
 *
 * All in metres. By + - * / and the root alone.
 */
import { facePoint } from '../tiles';
import type { World } from '../planet';
import { BAND, CORE, EDGE, KEEPS, SIZE, WHO, whereIs, whoAt } from './ball';
import { DX, DY, clamp } from './grid';
import { LAKE, lakeAt, type Lakes } from './lakes';

export { GROWN } from './bones-switch';

const RADIUS = 6_371_000;
/** How steeply a river with a square km of full rain falls (metres a metre). */
const GRADE = 0.4;
/** The steepest that a river with so much water keeps up (square metres of full rain): as that to the power of -7/16. */
export function gradeOf(water: number): number {
  const a = water > 2e4 ? water / 1e6 : 0.02;
  const r = Math.sqrt(a);
  return (GRADE * Math.sqrt(Math.sqrt(Math.sqrt(r)))) / r;
}
/** The ground between two rivers holds itself up only so steeply: a level's rivers lie no deeper under its land than this share of a sample (they run some two samples apart; what they would cut beyond it floats up with the land). */
const HOLDS = 0.18;
/** How deep a river lies in the end that would cut so deep, at a level whose samples are so wide. */
export const sinks = (cut: number, cell: number): number => (cut <= 0 ? 0 : cut / (1 + cut / (HOLDS * cell)));
/** A cut is what stands over a river before the land lies back: so much of what the samples beside it stand higher; and its sides stand so steeply on the whole. Both measured on grown land (`Temp/land-bones/cuts.cjs`). */
const WALL = 0.35;
export const LEANS = 0.27;
/** From so many samples to a shore on rivers may cut, and the land beside them may rise: a coast's own samples are left alone, or it would move. */
const SHORE = 3;

/** How long each of the eight ways is on a piece (metres). */
export function farOf(name: number): Float64Array {
  const { l, a0, b0, side } = whereIs(name);
  const a = a0 + side / 2;
  const b = b0 + side / 2;
  const m = 1 + a * a + b * b;
  const unit = (SIZE[l] * RADIUS) / m;
  return Float64Array.from(DX, (x, d) => unit * Math.sqrt((1 + b * b) * x * x - 2 * a * b * x * DY[d] + (1 + a * a) * DY[d] * DY[d]));
}

/** What the coarser land says of the depth of a river that leaves a piece. */
export type Sunk = { sunk?: Float32Array };

/**
 * HOW DEEP EVERY SAMPLE'S WATER WOULD CUT (metres), on REGION and COUNTRY: from where its way ends up. Where it leaves the piece the coarser land knows (`over`: its pieces; null: nobody does, it is as high as it is). -1: the sea, a lake, ice, or ground by one:
 * those stay as they are. `h` metres, `water` square metres times rain.
 */
export function sunkOf(w: World, lakes: Lakes | null, name: number, h: Float32Array, water: Float32Array, rec: Uint8Array, ice: Float32Array | null, over: ReadonlyMap<number, Sunk> | null): Float32Array {
  const cells = KEEPS * KEEPS;
  const { l, f, a0, b0, side } = whereIs(name);
  const far = farOf(name);
  const out = new Float32Array(cells);
  const P = new Float64Array(3);
  const still = new Uint8Array(cells);
  for (let k = 0; k < cells; k += 1) {
    const x = k % KEEPS;
    const y = (k - x) / KEEPS;
    if (h[k] <= 0) still[k] = 1;
    else if (ice !== null && ice[k] > 0.012) still[k] = 2;
    else if (lakes !== null) {
      facePoint(f, a0 + ((x - EDGE) / CORE) * side, b0 + ((y - EDGE) / CORE) * side, P);
      if (lakeAt(w, lakes, P[0], P[1], P[2], SIZE[l]) && LAKE[0] > -0.2) still[k] = 1;
    }
  }
  const to = nextOf(rec);
  const order = runOf(to);
  for (let n = cells - 1; n >= 0; n -= 1) {
    const k = order[n];
    if (still[k] !== 0) continue;
    const t = to[k];
    if (t >= 0) {
      const v = h[k] - (h[t] - out[t] + gradeOf(water[k]) * far[rec[k]]);
      out[k] = v > 0 ? v : 0;
    } else if (over !== null) {
      facePoint(f, a0 + (((k % KEEPS) - EDGE) / CORE) * side, b0 + ((Math.floor(k / KEEPS) - EDGE) / CORE) * side, P);
      const many2 = whoAt(l - 1, P[0], P[1], P[2]);
      let v = 0;
      for (let m = 0; m < many2; m += 1) {
        const s = over.get(WHO.name[m])?.sunk;
        if (s === undefined) continue;
        // (The deepest of the four round it: that is where the river runs.)
        const c = clamp(Math.floor(WHO.y[m]), 0, KEEPS - 2) * KEEPS + clamp(Math.floor(WHO.x[m]), 0, KEEPS - 2);
        v += WHO.k[m] * Math.max(0, s[c], s[c + 1], s[c + KEEPS], s[c + KEEPS + 1]);
      }
      out[k] = v;
    }
  }
  // By a shore nothing moves.
  for (let k = 0; k < cells; k += 1) {
    if (still[k] === 0) continue;
    const x = k % KEEPS;
    const y = (k - x) / KEEPS;
    const near = still[k] === 1 ? SHORE : 1;
    for (let b = Math.max(0, y - near); b <= Math.min(KEEPS - 1, y + near); b += 1) for (let a = Math.max(0, x - near); a <= Math.min(KEEPS - 1, x + near); a += 1) out[b * KEEPS + a] = -1;
  }
  return out;
}

/** A river's sample holds its bed and what stands beside it: by how much its mean lies over the bed (a cut straight through it: a third of what the eight round it stand higher on the whole). */
export function swell(h: ArrayLike<number>, k: number, step: ArrayLike<number>, bed: number): number {
  let s = 0;
  for (let d = 0; d < 8; d += 1) {
    const v = h[k + step[d]] - bed;
    if (v > 0) s += v;
  }
  return s / 24;
}
const STEP = Int32Array.from(DX, (x, d) => x + DY[d] * KEEPS);

/**
 * THE LAND ROUND ITS RIVERS, on a net `n` samples a side. `h` comes in as the ground's mean where no river had cut yet, and goes out as its mean with the cuts in it: what a cut takes (1 in `river`) goes to the ground beside it, within two samples.
 * 2 in `river`: a bed whose cut is in the land already. `line` is the rivers' own height. `free`: ground that may rise. `to` the next sample (-1: none), `run` all samples, each after those that run into it. No mean climbs.
 */
export function cutInto(n: number, h: Float32Array, line: Float32Array, river: Uint8Array, free: Uint8Array, to: Int32Array, run: Int32Array): void {
  const step = n === KEEPS ? STEP : Int32Array.from(DX, (x, d) => x + DY[d] * n);
  const cells = n * n;
  const more = new Float32Array(cells);
  let some = false;
  for (let k = 0; k < cells; k += 1) {
    if (river[k] === 0) continue;
    const x = k % n;
    const y = (k - x) / n;
    if (x < 2 || y < 2 || x > n - 3 || y > n - 3) continue;
    const over = swell(h, k, step, line[k]);
    if (river[k] === 2) {
      more[k] = line[k] + over - h[k];
      some = true;
      continue;
    }
    const takes = h[k] - line[k] - over;
    if (takes < 0.01) continue;
    some = true;
    more[k] -= takes;
    let all = 0;
    for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) if (free[k + b * n + a] === 1 && river[k + b * n + a] === 0) all += 1 / (1 + a * a + b * b);
    if (all === 0) continue;
    const each = takes / all;
    for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) if (free[k + b * n + a] === 1 && river[k + b * n + a] === 0) more[k + b * n + a] += each / (1 + a * a + b * b);
  }
  if (!some) return;
  for (let k = 0; k < cells; k += 1) if (more[k] !== 0) h[k] += more[k];
  // (No river's sample stands higher on the whole than what runs into it, nor lower than what it runs into; its line falls all the way.)
  for (let q = 0; q < cells; q += 1) {
    const k = run[q];
    const t = to[k];
    if (t < 0 || river[t] === 0 || h[t] <= h[k]) continue;
    h[t] = h[k] > line[t] ? h[k] : line[t];
    if (more[t] === 0) more[t] = 1;
  }
  for (let q = cells - 1; q >= 0; q -= 1) {
    const k = run[q];
    const t = to[k];
    if (t < 0) continue;
    if (river[k] !== 0 && river[t] !== 0 && line[k] < line[t]) line[k] = line[t];
    if ((more[k] === 0 && more[t] === 0) || h[k] >= h[t]) continue;
    h[k] = h[t];
    if (more[k] === 0) more[k] = 1;
  }
}
/** All samples in such an order that each comes after those that run into it. */
export function runOf(to: Int32Array): Int32Array {
  const cells = to.length;
  const comes = new Uint8Array(cells);
  for (let k = 0; k < cells; k += 1) if (to[k] >= 0) comes[to[k]] += 1;
  const run = new Int32Array(cells);
  let many = 0;
  for (let k = 0; k < cells; k += 1) if (comes[k] === 0) run[many++] = k;
  for (let q = 0; q < many; q += 1) {
    const t = to[run[q]];
    if (t < 0) continue;
    comes[t] -= 1;
    if (comes[t] === 0) run[many++] = t;
  }
  return run;
}
/** The next sample of each on a KEPT piece, or -1. */
export function nextOf(rec: Uint8Array): Int32Array {
  return Int32Array.from(rec, (d, k) => {
    if (d > 7) return -1;
    const x = (k % KEEPS) + DX[d];
    const y = Math.floor(k / KEEPS) + DY[d];
    return x < 0 || y < 0 || x >= KEEPS || y >= KEEPS ? -1 : y * KEEPS + x;
  });
}

/** COUNTRY as the ladder reads it: its rivers' lines laid as deep as they lie, its heights the means with the cuts in them (`h` is changed). `handed`: from how much water on a sample is a river that is handed down. */
export function boned(name: number, h: Float32Array, water: Float32Array, rec: Uint8Array, sunk: Float32Array, handed: (k: number) => number): { line: Float32Array; deep: Uint16Array } {
  const cells = KEEPS * KEEPS;
  const cell = SIZE[whereIs(name).l] * RADIUS;
  const line = h.slice();
  const river = new Uint8Array(cells);
  const free = new Uint8Array(cells);
  for (let k = 0; k < cells; k += 1) {
    if (sunk[k] < 0) continue;
    free[k] = 1;
    if (water[k] < handed(k) * 0.95) continue;
    river[k] = 1;
    line[k] = h[k] - sinks(sunk[k], cell);
  }
  const to = nextOf(rec);
  cutInto(KEEPS, h, line, river, free, to, runOf(to));
  const deep = new Uint16Array(cells);
  for (let k = 0; k < cells; k += 1) {
    if (river[k] === 0) line[k] = h[k];
    if (water[k] >= handed(k) * 0.95) deep[k] = depthOf(h, k, STEP, KEEPS, line[k]);
  }
  return { line, deep };
}
/** How deep a bed lies in its cut (decimetres), by the samples to both sides of it. */
export function depthOf(h: ArrayLike<number>, k: number, step: ArrayLike<number>, n: number, bed: number): number {
  const x = k % n;
  const y = (k - x) / n;
  if (x < 1 || y < 1 || x > n - 2 || y > n - 2) return 0;
  return clamp(Math.floor((WALL * swell(h, k, step, bed) * 24 * 10) / 6 + 0.5), 0, 65535);
}

/** So near a joint two pieces' lines go over into each other. */
export const nearJoint = (x: number, y: number): boolean => x <= EDGE + BAND || y <= EDGE + BAND || x >= EDGE + CORE - BAND || y >= EDGE + CORE - BAND;
