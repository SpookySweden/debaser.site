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
import { ARRIVES } from './bones-switch';
import { DX, DY, clamp, read, smooth } from './grid';
import { LAKE, lakeAt, type Lakes } from './lakes';

export { ARRIVES, GROWN } from './bones-switch';

const RADIUS = 6_371_000;
/** How steeply a river with a square km of full rain falls (metres a metre). */
const GRADE = 0.4;
/** The steepest that a river with so much water keeps up (square metres of full rain): as that to the power of -7/16. */
export function gradeOf(water: number): number {
  const a = water > 2e4 ? water / 1e6 : 0.02;
  const r = Math.sqrt(a);
  return (GRADE * Math.sqrt(Math.sqrt(Math.sqrt(r)))) / r;
}
/** Above a steep stretch a river lies in a gorge as far as its own fall takes to make up for it: only so much of the fall it lacks counts for that, for a river never fills up what it has cut. */
const HEALS = 0.25;
/** The ground between two rivers holds itself up only so steeply: a level's rivers lie no deeper under its land than this share of a sample (they run some two samples apart; what they would cut beyond it floats up with the land). */
const HOLDS = 0.18;
/** Half of what the ground between two rivers holds across a sample, wet land's soil and dry land's rock: no river lies deeper under its land than this share of a sample. */
const HOLDS_WET = 0.22;
const HOLDS_DRY = 0.4;
/** THE ONE COUNT OF WATER, 0 to 1: what falls (0 to 1) against what the warmth there could drink (degrees AT THE PLACE'S OWN HEIGHT: at the sea's the same rain is worth half on high ground). A half: as much falls as is drunk. */
export function waterBy(rain: number, warmth: number): number {
  const t = warmth < 3 ? 3 : warmth > 30 ? 30 : warmth;
  const falls = (2.9 * Math.max(0, rain)) / (0.3 + 0.05 * t);
  return falls / (1 + falls);
}
/** How dry a land is by it, 0 to 1; and how far it is soaked, so that its slopes are soil. */
export const dryBy = (rain: number, warmth: number): number => smooth(0.46, 0.38, waterBy(rain, warmth));
/** (Where the year is frozen there is no soil to soak: the heights of a mountain are rock, however little warmth there is to drink the snow.) */
export const soakedBy = (rain: number, warmth: number): number => smooth(0.46, 0.56, waterBy(rain, warmth)) * smooth(-7, 2, warmth);
/** How deep a river lies in the end that would cut so deep, at a level whose samples are so wide: all of it while it is far from the bound, never over it. */
export function sinks(cut: number, cell: number, dry = 0): number {
  if (cut <= 0) return 0;
  const soft = cut / (1 + cut / (HOLDS * cell));
  if (!ARRIVES.on) return soft;
  const r = cut / ((HOLDS_WET + (HOLDS_DRY - HOLDS_WET) * dry) * cell);
  const whole = cut / Math.sqrt(1 + r * r);
  return ARRIVES.wet ? whole : soft + (whole - soft) * dry;
}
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

/** How deep a sample's water would cut, by what `sunkOf` says of it. */
const cutOf = (sunk: number): number => (sunk < 0 ? -1 - sunk : sunk);
/** What the coarser land says of the depth of a river that leaves a piece. */
export type Sunk = { sunk?: Float32Array };

/**
 * HOW DEEP EVERY SAMPLE'S WATER WOULD CUT (metres), on REGION and COUNTRY: from where its way ends up. Where it leaves the piece the coarser land knows (`over`: its pieces; null: nobody does, it is as high as it is). Under nought: the sea, a lake, ice, or ground by one, which stays as high as it is; a river there cuts by what is
 * more than one under it. `h` metres, `water` square metres times rain.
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
    // (A lake's shore is the more ragged the nearer one comes: so far out it may still reach.)
    else if (lakes !== null) {
      facePoint(f, a0 + ((x - EDGE) / CORE) * side, b0 + ((y - EDGE) / CORE) * side, P);
      if (lakeAt(w, lakes, P[0], P[1], P[2], SIZE[l]) && LAKE[0] > -0.12) still[k] = 1;
    }
  }
  const to = nextOf(rec);
  const order = runOf(to);
  for (let n = cells - 1; n >= 0; n -= 1) {
    const k = order[n];
    if (still[k] !== 0) continue;
    const t = to[k];
    if (t >= 0) {
      const v = h[k] - h[t] - gradeOf(water[k]) * far[rec[k]];
      const cut = out[t] + (v > 0 ? v : v * HEALS);
      out[k] = cut > 0 ? cut : 0;
    } else if (over !== null) {
      facePoint(f, a0 + (((k % KEEPS) - EDGE) / CORE) * side, b0 + ((Math.floor(k / KEEPS) - EDGE) / CORE) * side, P);
      const many2 = whoAt(l - 1, P[0], P[1], P[2]);
      let v = 0;
      for (let m = 0; m < many2; m += 1) {
        const s = over.get(WHO.name[m])?.sunk;
        if (s === undefined) continue;
        // (The deepest of the four round it: that is where the river runs.)
        const c = clamp(Math.floor(WHO.y[m]), 0, KEEPS - 2) * KEEPS + clamp(Math.floor(WHO.x[m]), 0, KEEPS - 2);
        v += WHO.k[m] * Math.max(cutOf(s[c]), cutOf(s[c + 1]), cutOf(s[c + KEEPS]), cutOf(s[c + KEEPS + 1]));
      }
      out[k] = v;
    }
  }
  // By a shore no ground moves.
  for (let k = 0; k < cells; k += 1) {
    if (still[k] === 0) continue;
    const x = k % KEEPS;
    const y = (k - x) / KEEPS;
    const near = still[k] === 1 ? SHORE : 1;
    for (let b = Math.max(0, y - near); b <= Math.min(KEEPS - 1, y + near); b += 1) for (let a = Math.max(0, x - near); a <= Math.min(KEEPS - 1, x + near); a += 1) if (out[b * KEEPS + a] >= 0) out[b * KEEPS + a] = -1 - out[b * KEEPS + a];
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

/** GIVEN BACK: every four by four samples are to mean what `says` says of them (NaN: nothing): what they lack goes to the ground that may rise, evenly from square to square. `line`: the rivers float up with it, with their lines (null: they stay). */
export function evenOut(n: number, h: Float32Array, says: Float32Array, river: Uint8Array, free: Uint8Array, rounds: number, line: Float32Array | null = null): void {
  const m = n / 4;
  const lack = new Float32Array(m * m);
  const loose = new Uint8Array(m * m);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) if (free[y * n + x] === 1 && (river[y * n + x] === 0 || (line !== null && river[y * n + x] === 1))) loose[(y >> 2) * m + (x >> 2)] += 1;
  for (let t = 0; t < rounds; t += 1) {
    lack.fill(0);
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) lack[(y >> 2) * m + (x >> 2)] += h[y * n + x];
    for (let k = 0; k < lack.length; k += 1) lack[k] = says[k] !== says[k] || loose[k] === 0 ? 0 : (says[k] * 16 - lack[k]) / Math.max(5, loose[k]);
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
      const k = y * n + x;
      if (free[k] !== 1 || river[k] === 2 || (river[k] === 1 && line === null)) continue;
      const more = read(lack, m, (x - 1.5) / 4, (y - 1.5) / 4);
      h[k] = Math.max(0.02, h[k] + more);
      if (river[k] === 1 && line !== null) line[k] = Math.max(0.02, line[k] + more);
    }
  }
}
/** The means of every four by four. */
export function meansOf(n: number, h: Float32Array): Float32Array {
  const m = n / 4;
  const out = new Float32Array(m * m);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) out[(y >> 2) * m + (x >> 2)] += h[y * n + x] / 16;
  return out;
}

/**
 * THE LAND ROUND ITS RIVERS, on a net `n` samples a side. `h` comes in as the ground's mean where no river had cut yet, and goes out as its mean with the cuts in it: what a cut takes (1 in `river`) goes to the ground beside it, within two samples.
 * 2 in `river`: a bed whose cut is in the land already; 3: one by a shore, whose line alone is laid. `says`: what every four by four are to mean (`evenOut`). `stands`: no ground is raised higher over the lowest beside it than this (metres). `swells`: nor a river's sample on the whole over its bed. `far`, `steep`: how long each of the eight ways is, and the steepest that ground stands over what it drains to (null: not asked); `holds`: against that, each sample's own. `line` is the rivers' own height. `free`: ground that may rise. `to` the next sample (-1: none), `run` all samples, each after those that run into it. No mean climbs.
 */
export function cutInto(n: number, h: Float32Array, line: Float32Array, river: Uint8Array, free: Uint8Array, to: Int32Array, run: Int32Array, says: Float32Array, stands: number | Float32Array, swells: number, far: ArrayLike<number> | null = null, steep = 0, holds: Float32Array | null = null): void {
  const step = n === KEEPS ? STEP : Int32Array.from(DX, (x, d) => x + DY[d] * n);
  const cells = n * n;
  const more = new Float32Array(cells);
  const all = n !== KEEPS;
  /** (COUNTRY's own ways climb where ice has worn the ground: what never fell is not made to fall here.) */
  const before = all ? h : h.slice();
  let some = false;
  for (let k = 0; k < cells; k += 1) {
    if (river[k] === 0 || river[k] === 3) continue;
    const x = k % n;
    const y = (k - x) / n;
    if (x < 2 || y < 2 || x > n - 3 || y > n - 3) continue;
    const over = Math.min(swells, swell(h, k, step, line[k]));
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
  const country = typeof stands !== 'number' || stands < 1e8;
  if (country) {
    // (COUNTRY.) As it would be if a cut lay just here; then eased.
    const was = h.slice();
    for (let k = 0; k < cells; k += 1) h[k] += more[k];
    evened(n, h, line, river, free, says, stands, step);
    for (let k = 0; k < cells; k += 1) more[k] = h[k] - was[k];
    const soft = eased(n, more, free, river);
    for (let k = 0; k < cells; k += 1) h[k] = was[k] + soft[k];
    evenOut(n, h, says, river, free, 1);
  } else for (let k = 0; k < cells; k += 1) if (more[k] !== 0) h[k] += more[k];
  // (No river's sample stands higher on the whole than what runs into it, nor lower than what it runs into; its line falls all the way. That moves the means again: so by turns.)
  for (let turn = 0; turn < (all ? 2 : TURNS); turn += 1) {
    if (!country) evenOut(n, h, says, river, free, turn === 0 ? 2 : 1);
    for (let q = 0; q < cells; q += 1) {
      const k = run[q];
      const t = to[k];
      if (t < 0 || river[t] === 0 || river[t] === 3 || h[t] <= h[k]) continue;
      h[t] = h[k] > line[t] ? h[k] : line[t];
    }
    for (let q = cells - 1; q >= 0; q -= 1) {
      const k = run[q];
      const t = to[k];
      if (t < 0 || (!all && before[k] < before[t])) continue;
      if (river[k] !== 0 && river[t] !== 0 && line[k] < line[t]) line[k] = line[t];
      // (On COUNTRY only rivers are told of: which way the ground beside them drains is the next level's to find.)
      if (far !== null && river[k] === 0 && free[k] === 1) {
        let d = 0;
        while (d < 7 && step[d] !== t - k) d += 1;
        const most = h[t] + steep * (holds === null ? 1 : holds[k]) * far[d];
        if (h[k] > most) h[k] = most;
      }
      if (h[k] < h[t] && (all || river[k] !== 0) && (free[k] === 1 || river[k] === 1 || river[k] === 2)) h[k] = h[t];
    }
  }
}
/**
 * NO RIVER RUNS ON A DAM. Its line is told by the level that first tells of it, and a finer level lays it a little aside of there, along the foot of steeper ground: so it stood over both its banks. From the mouth up each sample comes down to the higher of them (to the lower, and too many no longer lay as high as they were told), and to no more over any ground beside it than a slope holds, as far as what it runs into lets it: it never climbs.
 * By a joint of two pieces a line stays as the land above tells it to both (`kept`): there, and where the water below lies too high, the ground leans up to it as steeply as it holds: one bank alone, and the wall stood a sample farther out.
 */
export function comeDown(n: number, h: Float32Array, line: Float32Array, river: Uint8Array, free: Uint8Array, to: Int32Array, run: Int32Array, kept: (k: number) => boolean, far: ArrayLike<number>, steep: number, holds: Float32Array, under: Float32Array | null = null): void {
  const cells = n * n;
  const step = Int32Array.from(DX, (x, d) => x + DY[d] * n);
  for (let q = cells - 1; q >= 0; q -= 1) {
    const k = run[q];
    if (river[k] !== 1 && river[k] !== 2) continue;
    const x = k % n;
    if (x < 1 || x > n - 2 || k < n || k >= cells - n) continue;
    const t = to[k];
    let bank = 1e9;
    for (const d of [1, n, n + 1, n - 1]) {
      const a = k + d;
      const b = k - d;
      // (Two that face each other across it; what is water itself is no bank.)
      if (river[a] !== 0 || river[b] !== 0 || a === t || b === t) continue;
      const v = Math.max(h[a], h[b]);
      if (v < bank) bank = v;
    }
    if (ARRIVES.edge > 0) for (let d = 0; d < 8; d += 1) {
      const b = k + step[d];
      if (river[b] !== 0 || free[b] !== 1 || b === t) continue;
      const v = h[b] + ARRIVES.edge * steep * holds[b] * far[d];
      if (v < bank) bank = v;
    }
    // (In a great river's own room a lesser one runs on the strip that it has laid: by a joint too, for both pieces know the great one.)
    const low = under !== null && under[k] < line[k];
    if (low && under !== null && under[k] < bank) bank = under[k];
    const least = t < 0 || (river[k] === 2 && kept(k) && !low) ? line[k] : river[t] !== 0 ? Math.max(line[t], 0.02) : Math.max(h[t], 0.02);
    const now = Math.max(least, Math.min(line[k], bank));
    if (now < line[k]) {
      h[k] = Math.max(now, h[k] - (line[k] - now), t < 0 ? now : h[t]);
      line[k] = now;
    }
    if (bank >= line[k]) continue;
    // (The higher of two that face each other: then the water lies along a slope, no more on a dam.)
    for (const d of [1, n, n + 1, n - 1]) {
      const a = k + d;
      const b = k - d;
      if (river[a] !== 0 || river[b] !== 0 || a === t || b === t || h[a] >= line[k] || h[b] >= line[k]) continue;
      const up = free[b] !== 1 || (free[a] === 1 && h[a] >= h[b]) ? a : b;
      if (free[up] === 1) h[up] = line[k];
    }
  }
  if (ARRIVES.leans) {
    /** How high the ground must stand, for some river's sake: its line, less what a slope holds from there to here. */
    const under = new Float32Array(cells).fill(-1e9);
    for (let k = 0; k < cells; k += 1) if (river[k] === 1 || river[k] === 2) under[k] = line[k];
    const from = (k: number, d: number): void => {
      // (Through ground alone: water has no slope of its own to lose height by.)
      if (free[k] !== 1 || river[k] !== 0 || !(holds[k] > 0)) return;
      const v = under[k + step[d]] - steep * holds[k] * far[d];
      if (v > under[k]) under[k] = v;
    };
    // (There and back, twice: what is beside, then what is beside that.)
    for (let turn = 0; turn < 2; turn += 1) {
      for (let y = 1; y < n - 1; y += 1) for (let x = 1; x < n - 1; x += 1) for (let d = 0; d < 8; d += 1) if (step[d] < 0) from(y * n + x, d);
      for (let y = n - 2; y > 0; y -= 1) for (let x = n - 2; x > 0; x -= 1) for (let d = 0; d < 8; d += 1) if (step[d] > 0) from(y * n + x, d);
    }
    for (let k = 0; k < cells; k += 1) if (free[k] === 1 && river[k] === 0 && h[k] < under[k]) h[k] = under[k];
  }
  // (What a bank stood up under stands no lower than it.)
  for (let q = cells - 1; q >= 0; q -= 1) {
    const k = run[q];
    const t = to[k];
    if (t < 0 || h[k] >= h[t] || (free[k] !== 1 && river[k] !== 1 && river[k] !== 2)) continue;
    h[k] = h[t];
    if (river[k] !== 0 && river[t] === 0 && line[k] < h[t]) line[k] = h[t];
    else if (river[k] !== 0 && river[t] !== 0 && line[k] < line[t]) line[k] = line[t];
  }
}
/** What the cuts take, given back on COUNTRY: no ground can stand higher over the lowest beside it than its rock holds; what is then still not given back lifts the rivers too: they lie the less deep the closer they run. */
function evened(n: number, h: Float32Array, line: Float32Array, river: Uint8Array, free: Uint8Array, says: Float32Array, stands: number | Float32Array, step: Int32Array): void {
  for (let turn = 0; turn < TURNS; turn += 1) {
    evenOut(n, h, says, river, free, 2);
    for (let y = 1; y < n - 1; y += 1) for (let x = 1; x < n - 1; x += 1) {
      const k = y * n + x;
      if (free[k] !== 1 || river[k] !== 0) continue;
      let low = h[k];
      let brink = -1e9;
      for (let d = 0; d < 8; d += 1) {
        const q = k + step[d];
        if (h[q] < low) low = h[q];
        if (ARRIVES.brinks && river[q] !== 0 && line[q] > brink) brink = line[q];
      }
      const most = Math.max(brink, low + (typeof stands === 'number' ? stands : stands[k]));
      if (h[k] > most) h[k] = most;
    }
    evenOut(n, h, says, river, free, 2, line);
  }
}
/** Each sample's change goes over into those round it: a finer level's river bends, and lies up to a sample aside of where this one has it. (A quarter, an eighth, a sixteenth: the sum stays.) */
function eased(n: number, g: Float32Array, free: Uint8Array, river: Uint8Array): Float32Array {
  const out = g.slice();
  for (let y = 1; y < n - 1; y += 1) for (let x = 1; x < n - 1; x += 1) {
    const k = y * n + x;
    if (free[k] !== 1 && river[k] === 0) continue;
    // (Pair by pair, so that what one has less the other has more; nothing goes over to a shore.)
    for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
      const q = k + b * n + a;
      if (q === k || (free[q] !== 1 && river[q] === 0)) continue;
      out[k] += (g[q] - g[k]) * (a === 0 || b === 0 ? 0.125 : 0.0625);
    }
  }
  return out;
}
const TURNS = 3;
/** A sample of COUNTRY's between two rivers' stands no higher over them on the whole than this share of its width: a ridge half as steep again as that. */
const RIDGE = 0.18;
/** The steepest that ground stands on the whole of a DISTRICT's sample (`deep.ts`, where each finer level holds two fifths more). */
export const HELD = 0.4;
/** A bed's sample stands no higher over the bed on the whole than so much of its width, a metre of that steepness: straight through its middle it would be a quarter. */
export const BANKS = 0.2;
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

/** No hollow is filled higher than this (metres): a way that climbs more is no river's, and ends. */
const HOLLOW = 200;

/** COUNTRY as the ladder reads it: its rivers' lines laid as deep as they lie, its heights the means with the cuts in them (`h` is changed). `handed`: from how much water on a sample is a river that is handed down; `ice`: whether a body of ice lies there, under which one ends. */
export function boned(name: number, h: Float32Array, water: Float32Array, rec: Uint8Array, sunk: Float32Array, handed: (k: number) => number, ice: (k: number) => boolean, dry: (k: number) => number = () => 0, holds: ((k: number) => number) | null = null): { line: Float32Array; deep: Uint16Array } {
  const cells = KEEPS * KEEPS;
  const cell = SIZE[whereIs(name).l] * RADIUS;
  const line = h.slice();
  const river = new Uint8Array(cells);
  const free = new Uint8Array(cells);
  for (let k = 0; k < cells; k += 1) {
    const shore = sunk[k] < 0;
    if (!shore) free[k] = 1;
    if (h[k] <= 0 || water[k] < handed(k) * 0.95) continue;
    river[k] = shore ? 3 : 1;
    line[k] = Math.max(0.02, h[k] - sinks(cutOf(sunk[k]), cell, dry(k)));
  }
  const to = nextOf(rec);
  const run = runOf(to);
  cutInto(KEEPS, h, line, river, free, to, run, meansOf(KEEPS, h), holds === null ? RIDGE * cell : Float32Array.from(h, (_, k) => ARRIVES.ridge * cell * holds(k)), BANKS * HELD * cell);
  for (let k = 0; k < cells; k += 1) if (river[k] === 0) line[k] = h[k];
  // (Where ice has worn the ground COUNTRY's own rivers climb out of its hollows: there the water stands as high as it must to go on, or the river would end, and each finer level look for another way.)
  for (let q = cells - 1; q >= 0; q -= 1) {
    const k = run[q];
    const t = to[k];
    if (t < 0 || line[k] >= line[t] || h[k] <= 0 || water[k] < handed(k) * 0.95 || ice(k) || ice(t) || line[t] - h[k] > HOLLOW) continue;
    line[k] = line[t];
    if (h[k] < line[k]) h[k] = line[k];
  }
  const deep = new Uint16Array(cells);
  for (let k = 0; k < cells; k += 1) {
    if (water[k] >= handed(k) * 0.95) deep[k] = depthOf(h, k, STEP, KEEPS, line[k]);
  }
  return { line, deep };
}
/** What `deep.ts` counts a river that is handed down by (its HANDED, DEW, ICED): the same numbers, for COUNTRY's bones are laid where COUNTRY is grown. */
const HANDS = 4;
const DEWS = 0.08;
const ICES = 0.012;
/** How much more dry rock holds (deep.ts ROCK). */
const ROCKS = 1.5;
const SKY_STEP = 8;
/** COUNTRY AND REGION WITH THEIR BONES, laid once, by whoever grows the piece, and kept in it: so the ladder that grows finer land from it, and the door by which everybody else asks for a height (`ground.ts`), have the same land. `h` metres (changed), `water` square metres times rain. */
export function bonesIn(name: number, h: Float32Array, water: Float32Array, rec: Uint8Array, sunk: Float32Array, wet: Float32Array, heat: Float32Array, ice: Float32Array | null): { bone: Float32Array; boneLine: Float32Array; boneDeep: Uint16Array } {
  const o = whereIs(name);
  const s = SIZE[o.l] * RADIUS;
  const oneAt = (k: number): number => {
    const x = k % KEEPS;
    const y = Math.floor(k / KEEPS);
    const a = o.a0 + ((x - EDGE) / CORE) * o.side;
    const b = o.b0 + ((y - EDGE) / CORE) * o.side;
    const m = 1 + a * a + b * b;
    return ((s * s) / (m * Math.sqrt(m))) * (DEWS + read(wet, KEEPS / SKY_STEP + 1, x / SKY_STEP, y / SKY_STEP));
  };
  const sky = (g: Float32Array, k: number): number => read(g, KEEPS / SKY_STEP + 1, (k % KEEPS) / SKY_STEP, Math.floor(k / KEEPS) / SKY_STEP);
  const warm = (k: number): number => sky(heat, k) - (6.5 * Math.max(0, h[k])) / 1000;
  const { line, deep } = boned(name, h, water, rec, sunk, (k) => HANDS * oneAt(k), (k) => ice !== null && ice[k] > ICES, (k) => dryBy(sky(wet, k), warm(k)), ARRIVES.above ? (k) => 1 + (ARRIVES.soil - 1) * soakedBy(sky(wet, k), warm(k)) + (ROCKS - 1) * dryBy(sky(wet, k), warm(k)) : null);
  return { bone: h, boneLine: line, boneDeep: deep };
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
