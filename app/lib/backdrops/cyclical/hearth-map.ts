/**
 * HEARTH's maps of a galaxy (`../starfieldplus/hearth.ts` draws by them): five numbers a place, SIDE x SIDE places, side by side: old suns, suns a while old, young suns,
 * births, gas; each against its own mean over the disc, so that one scale serves every galaxy. Pure: the same for everybody.
 *   `coarseMap`: at once, read off the field every sun and cloud is dealt by (`field.ts`: the same arms, lanes and heart, all smooth)
 *   `dwarfMap`:  a dwarf's, off its own grains (its field is one smooth smear, and doesn't lie where its suns do), torn into clouds by a roughness of its own
 *   `withSuns`:  either, with the light of the young suns one can go to
 */
import { BOX, MAPS, SIDE } from '../starfieldplus/hearth';
import { fieldFor, type FieldAt } from './field';
import { RADIUS, type Kind } from './layout';

/** How long the maps' one is in the galaxy's units: its radius as built; a dwarf's smear is longer than what it is dealt as. */
export const unitOf = (kind: Kind, radius: number): number => radius * (kind === 'dwarf' ? 1.5 : 1);

/** How many places a side a map has (GALAXIES THAT LIVE: twice as many as `SIDE`, `hearth-gas.ts` LIVE_SIDE). */
export const sideOf = (map: Float32Array): number => Math.round(Math.sqrt(map.length / MAPS));
/** A map with twice as many places a side, run smooth between: what a living one wears till its own gas has run. */
export function finer(map: Float32Array): Float32Array {
  const n = sideOf(map);
  const out = new Float32Array(map.length * 4);
  for (let y = 0, q = 0; y < 2 * n; y += 1) {
    const v = Math.max(0, Math.min(n - 1.001, y / 2 - 0.25));
    const [V, b] = [Math.floor(v), v - Math.floor(v)];
    for (let x = 0; x < 2 * n; x += 1) {
      const u = Math.max(0, Math.min(n - 1.001, x / 2 - 0.25));
      const [U, a] = [Math.floor(u), u - Math.floor(u)];
      const c = (V * n + U) * MAPS;
      for (let k = 0; k < MAPS; k += 1, q += 1) out[q] = (map[c + k] * (1 - a) + map[c + MAPS + k] * a) * (1 - b) + (map[c + n * MAPS + k] * (1 - a) + map[c + (n + 1) * MAPS + k] * a) * b;
    }
  }
  return out;
}
/** Each of the five against its mean between these two shares of the radius (a dwarf has no hollow middle: from its middle). */
const MEAN = { from: 0.25, to: 0.85 };
/** Kept in steps this fine: a last place that differs from machine to machine is the same place on all of them. */
const FINE = 4096;
export function evened(map: Float32Array, kind: Kind): Float32Array {
  const SIDE = sideOf(map);
  const [r0, r1] = [((kind === 'dwarf' ? 0 : MEAN.from) / BOX) * SIDE, (MEAN.to / BOX) * SIDE];
  for (let k = 0; k < MAPS; k += 1) {
    let s = 0;
    let many = 0;
    for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
      const r = Math.sqrt((x + 0.5 - SIDE / 2) ** 2 + (y + 0.5 - SIDE / 2) ** 2);
      if (r < r0 || r >= r1) continue;
      s += map[(y * SIDE + x) * MAPS + k];
      many += 1;
    }
    const by = s > 0 ? many / s : 0;
    for (let i = k; i < map.length; i += MAPS) map[i] = Math.round(map[i] * by * FINE) / FINE;
  }
  return map;
}

/** All at once, what is written as pieces. */
function whole<T>(steps: Generator<void, T, void>): T {
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}
const DIM = 0.36;
/** The maps as the field alone has them (a pause every few rows: some sixty milliseconds in all). */
export const coarseMap = (kind: Kind, seed: number): Float32Array => whole(coarseSteps(kind, seed));
export function* coarseSteps(kind: Kind, seed: number): Generator<void, Float32Array, void> {
  const R = RADIUS[kind];
  const unit = unitOf(kind, R);
  const field = fieldFor(kind, seed, R, 'young');
  const map = new Float32Array(SIDE * SIDE * MAPS);
  const o: FieldAt = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const clouds = rough(seed ^ 0x71d);
  for (let y = 0; y < SIDE; y += 1) {
    if (y % 4 === 3) yield;
    for (let x = 0; x < SIDE; x += 1) {
      const q = (y * SIDE + x) * MAPS;
      field.at(((x + 0.5) / SIDE - 0.5) * BOX * unit, 0, ((y + 0.5) / SIDE - 0.5) * BOX * unit, o);
      // (The field spreads a thin even share of everything between the arms: as light it made one grey plate of the disc. And the old suns thin out to nothing by the maps' edge.)
      const r = (Math.sqrt((x + 0.5 - SIDE / 2) ** 2 + (y + 0.5 - SIDE / 2) ** 2) / SIDE) * BOX;
      const out = Math.max(0, Math.min(1, (r - 0.9) / 0.4));
      map[q] = o.stars * (1 - out * out * (3 - 2 * out));
      map[q + 1] = o.young * o.young + o.arm * 0.2 * o.stars;
      // (Torn into clouds, or the arms are clean white bands, which the gas could only sharpen.)
      const c = Math.max(0, (clouds(x / 8, y / 8) - 0.33) / 0.34);
      map[q + 2] = o.young * o.young * (0.12 + 0.88 * c * c);
      map[q + 3] = o.young ** 6 * c * c * c;
      map[q + 4] = o.dust * Math.sqrt(o.dust) * (0.45 + 0.55 * c);
    }
  }
  yield;
  evened(map, kind);
  // (Fainter than what comes: it is the gas that lights the arms.)
  for (let q = 0; q < map.length; q += MAPS) for (let k = 1; k < 4; k += 1) map[q + k] *= DIM;
  return map;
}

/** A roughness 0 to 1 over the plane, of four sizes: the same for the same seed. */
function rough(seed: number): (x: number, y: number) => number {
  const at = (x: number, y: number): number => {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
    n = Math.imul(n ^ (n >>> 13), 1103515245);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const one = (x: number, y: number): number => {
    const [X, Y] = [Math.floor(x), Math.floor(y)];
    const [p, q] = [x - X, y - Y].map((t) => t * t * (3 - 2 * t));
    return (at(X, Y) * (1 - p) + at(X + 1, Y) * p) * (1 - q) + (at(X, Y + 1) * (1 - p) + at(X + 1, Y + 1) * p) * q;
  };
  // (Each size turned a little on the last, and drawn aside by it, or its squares would show.)
  return (x, y) => {
    const a = one(0.8 * x + 0.6 * y, 0.8 * y - 0.6 * x);
    const b = one(1.9 * x - 0.9 * y + 7 + 1.3 * a, 1.9 * y + 0.9 * x - 3 - 1.3 * a);
    const c = one(4.1 * x + 1.7 * y - 5 - 1.6 * b, 4.1 * y - 1.7 * x + 11 + 1.6 * b);
    const d = one(8.7 * x - 2.3 * y + 1.5 * c, 8.7 * y + 2.3 * x - 1.5 * c);
    return (a + 0.6 * b + 0.4 * c + 0.22 * d) / 2.22;
  };
}
/** A map run smooth, 1 2 1 both ways, so many times. */
function smoothed(a: Float32Array, times: number): Float32Array {
  const b = new Float32Array(a.length);
  for (let t = 0; t < times; t += 1) {
    for (let i = 1; i < a.length - 1; i += 1) b[i] = 0.5 * a[i] + 0.25 * (a[i - 1] + a[i + 1]);
    for (let i = SIDE; i < a.length - SIDE; i += 1) a[i] = 0.5 * b[i] + 0.25 * (b[i - SIDE] + b[i + SIDE]);
  }
  return a;
}
const FAINT = 0.42;
type Grains = { readonly n: number; readonly x: Float32Array; readonly z: Float32Array };
/** A dwarf's maps: small, untidy, blue; clouds where its suns lie thick, a few births in them, no heart. */
export const dwarfMap = (seed: number, radius: number, grains: Grains): Float32Array => whole(dwarfSteps(seed, radius, grains));
export function* dwarfSteps(seed: number, radius: number, grains: Grains): Generator<void, Float32Array, void> {
  const unit = unitOf('dwarf', radius);
  const lie = new Float32Array(SIDE * SIDE);
  for (let n = 0; n < grains.n; n += 1) {
    const [u, v] = [Math.floor((grains.x[n] / unit / BOX + 0.5) * SIDE), Math.floor((grains.z[n] / unit / BOX + 0.5) * SIDE)];
    if (u > 1 && v > 1 && u < SIDE - 2 && v < SIDE - 2) lie[v * SIDE + u] += 1;
  }
  const near = smoothed(Float32Array.from(lie), 14);
  const wide = lie;
  for (let t = 0; t < 90; t += 6) {
    yield;
    smoothed(wide, 6);
  }
  let most = 1e-6;
  for (let i = 0; i < wide.length; i += 1) most = Math.max(most, wide[i]);
  const [clouds, holes, knots, frays] = [rough(seed ^ 0x3a7), rough(seed ^ 0x9e1), rough(seed ^ 0x55d), rough(seed ^ 0x2b9)];
  // (Its grains are dealt in a box, and as light the box showed: so it thins out round its own middle, by as much as it is wide, raggedly.)
  let [all, mx, my, far] = [1e-9, 0, 0, 0];
  for (let i = 0; i < wide.length; i += 1) {
    all += wide[i];
    mx += wide[i] * (i % SIDE);
    my += wide[i] * Math.floor(i / SIDE);
  }
  [mx, my] = [mx / all, my / all];
  for (let i = 0; i < wide.length; i += 1) far += wide[i] * (((i % SIDE) - mx) ** 2 + (Math.floor(i / SIDE) - my) ** 2);
  const reach = Math.sqrt(far / all);
  const map = new Float32Array(SIDE * SIDE * MAPS);
  for (let y = 0; y < SIDE; y += 1) {
    if (y % 4 === 3) yield;
    for (let x = 0; x < SIDE; x += 1) {
      const i = y * SIDE + x;
      const off = Math.sqrt((x - mx) ** 2 + (y - my) ** 2) / reach + 1.9 * (frays(x / 26, y / 26) - 0.5) + 0.5 * (clouds(x / 7, y / 7) - 0.5);
      const rim = Math.max(0, Math.min(1, (2.05 - off) / 1.7));
      const here = (wide[i] / most) * rim * rim * rim;
      if (here < 0.004) continue;
      const c = Math.max(0, (clouds(x / 15, y / 15) - 0.36) / 0.4);
      // (Threads: where the roughness goes through its middle.)
      const thread = Math.max(0, 1 - Math.abs(holes(x / 19 + 2 * c, y / 19) - 0.5) / 0.09);
      const lit = Math.min(1.6, near[i] / most);
      const q = i * MAPS;
      map[q] = here;
      map[q + 1] = lit;
      map[q + 2] = here * (0.12 + 1.5 * c * c) * (0.45 + 0.55 * lit);
      map[q + 3] = here * here * Math.max(0, knots(x / 10, y / 10) - 0.68) ** 2 * c;
      map[q + 4] = here * (0.25 + 0.7 * c + 1.5 * thread);
    }
  }
  yield;
  evened(map, 'dwarf');
  // (A small one is a faint one: seen from as near as this it would outshine every spiral.)
  for (let q = 0; q < map.length; q += MAPS) for (let k = 0; k < 4; k += 1) map[q + k] *= FAINT;
  return map;
}

/** How hot a sun one can go to is, to count as a young one (the hot live short), and to be still among what bore it. */
const YOUNG = { from: 0.62, born: 0.86 };
type Listed = { readonly x: number; readonly z: number; readonly heat: number };
/** `map` with the light of the young suns one can go to, each where it stands: so that the bright places from outside are places to go. (A new one; the other is kept as it is.) */
export function withSuns(map: Float32Array, unit: number, suns: readonly Listed[]): Float32Array {
  const out = Float32Array.from(map);
  const SIDE = sideOf(map);
  const wide = SIDE / 256;
  for (const { x, z, heat } of suns) {
    if (heat < YOUNG.from) continue;
    const [u, v] = [(x / unit / BOX + 0.5) * SIDE - 0.5, (z / unit / BOX + 0.5) * SIDE - 0.5];
    if (Math.hypot(x, z) < 0.12 * unit) continue;
    const reach = 5 * wide;
    for (let b = Math.ceil(v - reach); b <= v + reach; b += 1) for (let a = Math.ceil(u - reach); a <= u + reach; a += 1) {
      if (a < 0 || b < 0 || a >= SIDE || b >= SIDE) continue;
      const d2 = ((a - u) ** 2 + (b - v) ** 2) / (wide * wide);
      const q = (b * SIDE + a) * MAPS;
      // (Only where there is a galaxy: one far out by itself is a sun, not a cloud.)
      const here = Math.min(1, map[q] + 0.5 * map[q + 4]);
      out[q + 2] += 1.3 * here * Math.max(0, 1 - d2 / 20) ** 2;
      if (heat > YOUNG.born) out[q + 3] += 5 * here * Math.max(0, 1 - d2 / 5) ** 2;
    }
  }
  return out;
}
