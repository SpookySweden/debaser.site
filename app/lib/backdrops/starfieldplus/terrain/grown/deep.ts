/**
 * WORLD LADDER (`docs/lanes/world-ladder/PIECE.md`): the land under COUNTRY, five levels of it, each four times finer than the one before, down to 6 m a sample. One law for all
 * five: THE FINER MAY ADD, NEVER OVERTURN. A river of the level above is a line that the finer land is laid round: its way, its water and its fall are told, and only the ground between the
 * rivers is worn anew. A piece reads its parents, the lakes and the sky, and nothing else: so two neighbours agree without ever seeing each other.
 *
 * All in metres, on a ball as large as the Earth (`RADIUS`): a world of another size is the same land at another scale.
 */
import { facePoint } from '../tiles';
import { hash32, snoise } from '../noise';
import type { World } from '../planet';
import { ACROSS, BAND, CORE, DEEPEST, EDGE, FINEST, GROWS as N, KEEPS, ON, PAD, SIZE, WHO, onFace, pieceAt, whereIs, whoAt, type Where } from './ball';
import { ARRIVES, BANKS, GROWN as BONES, HELD, LEANS, comeDown, cutInto, depthOf, dryBy, gradeOf, soakedBy, nearJoint, runOf, sinks, swell } from './bones';
import { BEDS_FROM, UNDER, bedIn, pileOfParts, pileParts, wallIn } from './bones-beds';
import { DX, DY, calm, clamp, read, smooth } from './grid';
import { LAKE, lakeAt } from './lakes';
import { EVERY, SKIES, UPS, parentsOf, pieceSteps, type Land, type Piece } from './pieces';
import { GREAT, GROWN as BEDS, beddedIn, type Shown } from './pile';
import { SKY, skyAt } from './rough';

/** Metres to one height of the world's own land; and to a radian. */
export const METRES = 6100;
export const RADIUS = 6_371_000;
/** What kind of ground a sample is. */
export const GROUND = { SLOPE: 0, SEA: 1, LAKE: 2, BED: 3, FLOOR: 4, BROOK: 5, ICE: 6 } as const;
/** Ice so thick (heights) is a body of ice, and not snow on the ground (`ground.ts`). */
const ICED = 0.012;
/** From so many samples of land a river is handed down to the next level; and from so many it is called a brook here. */
export const HANDED = 4;
export const BROOK_FROM = 16;
/** Warmth and rain: so many a side, every so many samples. */
export const SKY_SIDE = 5;
export const SKY_EVERY = 40;

/** One piece, KEEPS samples a side: PIECE.md, 4. */
export type Deep = { name: number; h: Float32Array; water: Float32Array; rec: Uint8Array; ground: Uint8Array; up: Uint16Array; heat: Float32Array; wet: Float32Array; /** THE LAND'S BONES (`bones.ts`; none: the switch is off): a river's own height, metres (where none runs: `h`); and how deep it lies in the land beside it, decimetres (0: no river). `h` is then the mean of the ground in a sample, its bed and its slopes. */ line?: Float32Array; deep?: Uint16Array; /** THE LAND'S BEDS (`pile.ts`; none: no beds here): the land as it is before them, which finer land grows from (`h` has them), and what is handed down of them. */ bare?: Float32Array; shown?: Shown; /** ...and by how much each sample's river lies higher or lower than its line (metres): a lesser one goes with its ground. */ lifts?: Float32Array };

/** The first level whose samples are no wider than so many metres, on a world of this radius (metres). */
export function deepestFor(radius: number, sample: number): number {
  let l = FINEST;
  while (l < DEEPEST && SIZE[l] * radius > sample) l += 1;
  return l;
}

/** The least rain anywhere (`pieces.ts`): a desert has its rivers too. */
const DEW = 0.08;

/* ------------------------------------------------------------------ the level above */

/** A parent as a child reads it, COUNTRY or one of these. */
export type Above = { name: number; h: Float32Array; water: Float32Array; rec: Uint8Array; ground: Uint8Array | null; /** COUNTRY's ice, if it has any. */ ice: Float32Array | null; up: Uint16Array; /** Metres to one of `up`. */ upTo: number; wet: Float32Array; side: number; every: number; /** THE LAND'S BONES: as in `Deep` (null: none). */ line: Float32Array | null; deep: Uint16Array | null; /** THE LAND'S BEDS: as in `Deep`. */ bare?: Float32Array; shown?: Shown; lifts?: Float32Array };
const countries = new WeakMap<Piece, Above>();
function ofCountry(p: Piece): Above {
  const had = countries.get(p);
  if (had !== undefined) return had;
  const h = new Float32Array(p.h.length);
  const water = new Float32Array(p.h.length);
  for (let k = 0; k < h.length; k += 1) {
    h[k] = ((p.top ?? p.h)[k] - (p.cut === undefined ? 0 : p.cut[k])) * METRES;
    water[k] = p.area[k] * RADIUS * RADIUS;
  }
  const made: Above = { name: p.name, h, water, rec: p.rec, ground: null, ice: p.ice ?? null, up: p.up, upTo: METRES / UPS, wet: p.wet, side: SKIES, every: EVERY, line: null, deep: null };
  // (THE LAND'S BONES: laid by whoever grew it.)
  if (p.bone !== undefined) Object.assign(made, { h: p.bone, line: p.boneLine, deep: p.boneDeep });
  countries.set(p, made);
  return made;
}
const ofDeep = (p: Deep): Above => ({ ...p, ice: null, upTo: 0.1, side: SKY_SIDE, every: SKY_EVERY, line: p.line ?? null, deep: p.deep ?? null });
export function aboveOf(land: Land, name: number): Above | undefined {
  if (whereIs(name).l <= FINEST) {
    const p = land.kept.get(name);
    return p === undefined ? undefined : ofCountry(p);
  }
  const p = land.deep?.get(name);
  return p === undefined ? undefined : ofDeep(p);
}
/** The same as finer land grows from it, and as its rivers find their way: before THE LAND'S BEDS were laid. */
function bareOf(land: Land, name: number): Above | undefined {
  const p = aboveOf(land, name);
  return p === undefined || p.bare === undefined ? p : { ...p, h: p.bare };
}
/** Whether ice lies there: no river runs on it, one that comes to it ends, and another begins at its foot. */
const isIce = (p: Above, k: number): boolean => (p.ground === null ? p.ice !== null && p.ice[k] > ICED : p.ground[k] === GROUND.ICE);
const isSea = (p: Above, k: number): boolean => (p.ground === null ? p.h[k] <= 0 && p.rec[k] === 8 : p.ground[k] === GROUND.SEA);
/** The next sample down the water (-1: none in this piece). */
function down(p: Above, k: number): number {
  const d = p.rec[k];
  if (d > 7) return -1;
  const x = (k % KEEPS) + DX[d];
  const y = Math.floor(k / KEEPS) + DY[d];
  return x < 0 || y < 0 || x >= KEEPS || y >= KEEPS ? -1 : y * KEEPS + x;
}

/** What a sample of land is worth in water there: square metres times rain. */
function oneAt(p: Above, o: Where, x: number, y: number): number {
  const a = o.a0 + ((x - EDGE) / CORE) * o.side;
  const b = o.b0 + ((y - EDGE) / CORE) * o.side;
  const m = 1 + a * a + b * b;
  const s = SIZE[o.l] * RADIUS;
  return ((s * s) / (m * Math.sqrt(m))) * (DEW + read(p.wet, p.side, x / p.every, y / p.every));
}

/**
 * THE RIVERS A PIECE HANDS DOWN. On an even slope its water runs in rows, each a sample from the next, for as long as the slope goes on; handed down so they combed the hills. But water that runs beside greater
 * water soon finds it: small water goes over to the greatest that runs a sample or two aside and lies lower, any other only to one many times its size. So they branch like twigs, and are fewer and deeper farther
 * down. It is told by the samples round a place alone: whoever reads them has the same rivers.
 */
type Net = { /** The next sample down (-1: none); its water; whether a river of `HANDED` samples or more runs there. */ to: Int32Array; water: Float32Array; runs: Uint8Array; /** THE LAND'S BONES: its rivers' own heights, falling all the way (null: none). */ line: Float32Array | null };
/** Small water is under so many samples of land; and what is many times. */
const SMALL = 24;
const TIMES = 6;
const nets = new WeakMap<Float32Array, Net>();
function netOf(p: Above, o: Where): Net {
  const had = nets.get(p.h);
  if (had !== undefined) return had;
  const cells = KEEPS * KEEPS;
  const { h, rec } = p;
  const to = new Int32Array(cells);
  const water = p.water.slice();
  const runs = new Uint8Array(cells);
  const least = new Float32Array(cells);
  const some: number[] = [];
  for (let k = 0; k < cells; k += 1) {
    to[k] = isSea(p, k) || isIce(p, k) ? -1 : down(p, k);
    least[k] = oneAt(p, o, k % KEEPS, Math.floor(k / KEEPS));
  }
  /** The greatest water a step or two ahead of `k`, a little to either side, that lies lower: how much, and the first step there. */
  const best = { water: 0, step: -1, at: -1 };
  const look = (k: number): void => {
    best.water = 0;
    best.step = best.at = -1;
    const d = rec[k];
    for (let e = -1; e <= 1; e += 1) {
      const n = stepTo(k, (d + e + 8) & 7);
      if (n < 0 || h[n] >= h[k] || isSea(p, n) || isIce(p, n)) continue;
      if (p.water[n] > best.water) {
        best.water = p.water[n];
        best.step = best.at = n;
      }
      for (let g = -1; g <= 1; g += 1) {
        const m = stepTo(n, (d + e + g + 8) & 7);
        if (m < 0 || h[m] >= h[n] || isSea(p, m) || isIce(p, m) || p.water[m] <= best.water * 1.01) continue;
        best.water = p.water[m];
        best.step = n;
        best.at = m;
      }
    }
  };
  for (let k = 0; k < cells; k += 1) {
    if (to[k] < 0 || p.water[k] < HANDED * least[k]) continue;
    some.push(k);
    // (What was laid by a level above keeps its way: it has been looked at there.)
    if (p.ground !== null && p.ground[k] === GROUND.BED) continue;
    const own = p.water[k];
    const next = to[k];
    const after = to[next];
    look(k);
    if (best.at < 0 || best.at === next || best.at === after || best.water <= p.water[after < 0 ? next : after] * 1.05) continue;
    if (own >= SMALL * least[k] && best.water < own * TIMES) continue;
    to[k] = best.step;
    if (best.at !== best.step && p.water[best.step] < HANDED * least[best.step]) {
      // (Dry ground between: the river's own bed is told there.)
      to[best.step] = best.at;
      if (runs[best.step] === 0) some.push(best.step);
      runs[best.step] = 2;
    }
  }
  // From the highest down: a river begins where none of its size comes in, and what no river comes to any more is dry.
  const fed = new Uint8Array(cells);
  for (const k of some) {
    if (runs[k] === 2) continue;
    const d = down(p, k);
    if (d >= 0 && p.water[k] >= HANDED * least[k]) fed[d] = 1;
  }
  some.sort((a, b) => h[b] - h[a] || p.water[a] - p.water[b] || a - b);
  const comes = new Uint8Array(cells);
  for (const k of some) {
    const dry = runs[k] === 2;
    const is = comes[k] === 1 || (!dry && (fed[k] === 0 || p.water[k] >= SMALL * least[k] || (p.ground !== null && p.ground[k] === GROUND.BED)));
    runs[k] = is ? 1 : 0;
    if (!is) continue;
    const n = to[k];
    if (n < 0) continue;
    comes[n] = 1;
    if (water[n] < water[k]) water[n] = water[k];
  }
  let line: Float32Array | null = null;
  if (p.line !== null) {
    line = p.line.slice();
    // (Where a river goes over dry ground, or water smaller than itself, that lies no higher than it does.)
    for (const k of some) if (runs[k] === 1 && to[k] >= 0 && line[to[k]] > line[k] && p.water[to[k]] < 2 * water[k]) line[to[k]] = line[k];
    // (From the lowest up, again until nothing rises: where the ground is as high as the next sample's the order isn't told by it.)
    for (let turn = 0, rises = true; rises && turn < 20; turn += 1) {
      rises = false;
      for (let q = some.length - 1; q >= 0; q -= 1) {
        const k = some[q];
        if (runs[k] !== 1 || to[k] < 0 || line[k] >= line[to[k]]) continue;
        line[k] = line[to[k]];
        rises = true;
      }
    }
  }
  const made = { to, water, runs, line };
  nets.set(p.h, made);
  return made;
}
/** The sample one of the eight ways from another (-1: past the rim). */
function stepTo(k: number, d: number): number {
  const x = (k % KEEPS) + DX[d];
  const y = Math.floor(k / KEEPS) + DY[d];
  return x < 0 || y < 0 || x >= KEEPS || y >= KEEPS ? -1 : y * KEEPS + x;
}

/* ------------------------------------------------------------------ rivers as lines */

/** How far a line bends aside (samples of its own level) and over what length: by a noise fixed to the place, so that everybody has the same bend. On flat ground so much more. */
const ASIDE = 0.34;
const ASIDE_FLAT = 0.7;
const ASIDE_GREAT = 0.15;
const BROOKS = [0.5, 0.35, 0.15];
const RIVERS = [0.25, 0.25, 0.2, 0.15, 0.1, 0.05];
const LONG = 5;
const P = new Float64Array(3);
/** A river's fall (metres a metre) from which it runs straight down, and to which it has all its bends. */
const STEEP_FALL = 0.03;
const FLAT_FALL = 0.004;
/** So many samples down its way a river's fall and its valley's lie are read. */
const AHEAD = 4;

/** What is known of a river at one of a piece's samples: its knot on the ball, the way across its valley, how high, how much it swings there (0 to 1) and how wide its channel is (metres). */
type Knot = { x: number; y: number; z: number; ax: number; ay: number; az: number; h: number; swing: number; wide: number };
const makeKnot = (): Knot => ({ x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0, h: 0, swing: 0, wide: 0 });
const KNOTS = [makeKnot(), makeKnot()];
const placeAt = (o: Where, x: number, y: number): void => facePoint(o.f, o.a0 + ((x - EDGE) / CORE) * o.side, o.b0 + ((y - EDGE) / CORE) * o.side, P);
/** How high a parent's sample lies: near its joints as those have it who have a say there, or a river would jump from one's height to the other's. (`P` is left alone.) */
function heightIn(all: ReadonlyMap<number, Above>, p: Above, o: Where, k: number): number {
  const x = k % KEEPS;
  const y = Math.floor(k / KEEPS);
  if (x > EDGE + BAND && y > EDGE + BAND && x < EDGE + CORE - BAND && y < EDGE + CORE - BAND) return p.h[k];
  const [a, b, c] = P;
  placeAt(o, x, y);
  const n = whoAt(o.l, P[0], P[1], P[2]);
  let sum = 0;
  for (let m = 0; m < n; m += 1) {
    const q = all.get(WHO.name[m]);
    if (q === undefined) {
      sum = p.h[k];
      break;
    }
    sum += WHO.k[m] * read(q.h, KEEPS, WHO.x[m], WHO.y[m]);
  }
  P[0] = a;
  P[1] = b;
  P[2] = c;
  return sum;
}
/** THE LAND'S BONES: a river's own height at a parent's sample. Near a joint it goes over into what the piece beyond tells of the same river. (`P` is left alone.) */
function lineIn(all: ReadonlyMap<number, Above> | null, p: Above, o: Where, net: Net, k: number): number {
  const own = (net.line as Float32Array)[k];
  const x = k % KEEPS;
  const y = Math.floor(k / KEEPS);
  if (all === null || isSea(p, k) || !nearJoint(x, y)) return own;
  const [a, b, c] = P;
  placeAt(o, x, y);
  const n = whoAt(o.l, P[0], P[1], P[2]);
  P[0] = a;
  P[1] = b;
  P[2] = c;
  let sum = 0;
  let share = 0;
  for (let m = 0; m < n; m += 1) {
    const q = all.get(WHO.name[m]);
    if (q === undefined || q.line === null) continue;
    let its = q === p ? own : NaN;
    if (q !== p) {
      const u = Math.round(WHO.x[m]);
      const v = Math.round(WHO.y[m]);
      let near = 9;
      for (let j = Math.max(0, v - 1); j <= Math.min(KEEPS - 1, v + 1); j += 1) for (let i = Math.max(0, u - 1); i <= Math.min(KEEPS - 1, u + 1); i += 1) {
        const g = j * KEEPS + i;
        const d = (i - WHO.x[m]) * (i - WHO.x[m]) + (j - WHO.y[m]) * (j - WHO.y[m]);
        if (d >= near || q.water[g] < 0.5 * p.water[k] || q.water[g] > 2 * p.water[k]) continue;
        near = d;
        its = q.line[g];
      }
    }
    if (its !== its) continue;
    sum += WHO.k[m] * its;
    share += WHO.k[m];
  }
  return share > 0 ? sum / share : own;
}
/** So many samples down its way a knot may lie. */
const DOWN = 7;
/** THE LAND'S BONES: a river's own height where a knot of its line lies: at the place of its way, from sample `k` down, that is nearest to it. So every level has the river at the same height at the same place. But no farther down than a sample on from `least`: the next knot is looked for from there, and no river rises from one to the next. */
function heightOn(all: ReadonlyMap<number, Above> | null, p: Above, o: Where, net: Net, k: number, at: Knot, least: number): number {
  onFace(o.f, at.x, at.y, at.z);
  const x = ((ON[0] - o.a0) / o.side) * CORE + EDGE;
  const y = ((ON[1] - o.b0) / o.side) * CORE + EDGE;
  let [near, down] = [1e9, 0];
  for (let n = k, m = 0; m < DOWN; m += 1) {
    const e = net.to[n];
    if (e < 0) break;
    const [ax, ay] = [n % KEEPS, Math.floor(n / KEEPS)];
    const [dx, dy] = [(e % KEEPS) - ax, Math.floor(e / KEEPS) - ay];
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    const [ex, ey] = [x - ax - dx * t, y - ay - dy * t];
    if (ex * ex + ey * ey < near) {
      near = ex * ex + ey * ey;
      down = m + t;
    }
    n = e;
  }
  down = clamp(down, least, least + 1);
  let from = k;
  let share = down;
  while (share >= 1 && net.to[from] >= 0) {
    from = net.to[from];
    share -= 1;
  }
  if (net.to[from] < 0) share = 0;
  const z = lineIn(all, p, o, net, from);
  return share <= 0 ? z : z + (lineIn(all, p, o, net, net.to[from]) - z) * share;
}
/** The river's line at sample `k`, into `to` (`all`: the parents, where they are all there): half of the way there, the rest farther down, and a bend. */
function knot(land: Land, p: Above, o: Where, net: Net, k: number, to: Knot, all: ReadonlyMap<number, Above> | null): void {
  const { w } = land;
  const { water } = net;
  const sea = isSea(p, k);
  const d = sea ? -1 : net.to[k];
  const next = d < 0 ? k : d;
  const cell = SIZE[o.l] * RADIUS;
  const half = FLOOR * Math.sqrt(water[k]);
  // (Small water goes by the next two samples; a river with a floor of its own by the next six, so that its great bends are round and not cut from squares.)
  const parts = half < cell ? BROOKS : RIVERS;
  let [px, py] = [0, 0];
  for (let n = k, m = 0; m < parts.length; m += 1) {
    px += parts[m] * (n % KEEPS);
    py += parts[m] * Math.floor(n / KEEPS);
    const e = sea ? -1 : net.to[n];
    if (e >= 0) n = e;
  }
  placeAt(o, px, py);
  [to.x, to.y, to.z] = P;
  if (net.line === null) to.h = sea ? 0 : Math.max(LEAST, all === null ? p.h[next] : heightIn(all, p, o, next));
  to.swing = 0;
  to.wide = CHANNEL * Math.sqrt(water[k]);
  if (net.line !== null) to.h = sea ? 0 : Math.max(LEAST, lineIn(all, p, o, net, k));
  if (d < 0) return;
  let ahead = next;
  let far = 1;
  for (let n = net.to[ahead]; far < AHEAD && n >= 0; n = net.to[ahead]) {
    ahead = n;
    far += 1;
  }
  const s = SIZE[o.l];
  const fall = Math.max(0, p.h[k] - Math.max(0, p.h[ahead])) / (far * s * RADIUS);
  const flat = smooth(STEEP_FALL, FLAT_FALL, fall);
  const wave = 1 / (s * LONG);
  const [a, b, c] = [to.x * wave, to.y * wave, to.z * wave];
  const much = (half < cell ? ASIDE + (ASIDE_FLAT - ASIDE) * flat : ASIDE_GREAT) * s;
  const { x, y, z } = to;
  to.x += much * snoise(w.warpNoise, a, b, c);
  to.y += much * snoise(w.contNoise, a, b, c);
  to.z += much * snoise(w.ridgeNoise, a, b, c);
  // (Its last sample before the sea lies at the sea's height, as the ladder has it: a mouth is drowned, and the coast there stays.)
  if (net.line !== null) to.h = isSea(p, d) ? LEAST : Math.max(LEAST, heightOn(all, p, o, net, k, to, half < cell ? 0.3 : 1.25));
  // THE GREAT BENDS: a river on the floor it has worn swings from side to side. The level under the one that laid that floor decides it, inside the floor; every finer one takes the line over.
  if (o.l <= FINEST || p.ground === null || half < cell || flat <= 0) return;
  const kept = o.l === FINEST + 1 ? 1 : smooth(4 * cell, 3.4 * cell, half);
  let level = 0;
  for (let v = -1; v <= 1; v += 1) for (let u = -1; u <= 1; u += 1) {
    const q = k + v * KEEPS + u;
    if (q >= 0 && q < p.h.length && (p.ground[q] === GROUND.FLOOR || p.ground[q] === GROUND.BED)) level += 1;
  }
  // (Across the way the valley goes: the place, and the way there from it, turned by a quarter.)
  placeAt(o, ahead % KEEPS, Math.floor(ahead / KEEPS));
  const [tx, ty, tz] = [P[0], P[1], P[2]];
  placeAt(o, k % KEEPS, Math.floor(k / KEEPS));
  const [vx, vy, vz] = [tx - P[0], ty - P[1], tz - P[2]];
  to.ax = y * vz - z * vy;
  to.ay = z * vx - x * vz;
  to.az = x * vy - y * vx;
  const size = Math.sqrt(to.ax * to.ax + to.ay * to.ay + to.az * to.az) || 1;
  to.ax /= size;
  to.ay /= size;
  to.az /= size;
  to.swing = flat * kept * smooth(cell, 1.2 * cell, half) * smooth(2, 6, level);
}

/** A wave along a river that is so many of its widths long: a noise fixed to the place whose length goes with the river's width. (Its frequency can't follow the width itself: the ball is thousands of such waves round, and the hundredth part more of water would shift them all. So two fixed ones, one twice as long as the other, go over into each other.) */
function waveAt(noise: World['warpNoise'], x: number, y: number, z: number, wide: number, long: number): number {
  let u = wide > 0.01 ? wide : 0.01;
  let e = 1;
  while (u >= 2) {
    u /= 2;
    e *= 2;
  }
  while (u < 1) {
    u *= 2;
    e /= 2;
  }
  const t = u - 1;
  const f = (1.4 * RADIUS) / (long * e);
  const g = f / 2;
  return ((1 - t) * snoise(noise, x * f, y * f, z * f) + t * snoise(noise, x * g + 31, y * g, z * g)) / Math.sqrt(t * t + (1 - t) * (1 - t));
}
/** How long a swing is and how far it goes to either side, in widths of the channel (about eleven, and two to three: what is told of rivers on flat floors all over the Earth); an arm beside it, how far off, how long the stretches with and without one are, and its share of the water. */
const SWING_LONG = 11;
const SWING = 2.6;
const ARM = 3.4;
const ARM_LONG = 60;
const ARM_FROM = 0.3;
const ARM_FULL = 0.6;
const ARM_WATER = 0.3;

/** One stretch of river as a line of points (x, y, z on the ball, metres high each), the river's own and, where there is one, an arm's: how many of each, straight after `stretchOf`. */
const LINE = new Float64Array(4 * 16);
const SIDE = new Float64Array(4 * 16);
const DRAWN = { points: 0, arm: false };
function stretchOf(land: Land, p: Above, o: Where, net: Net, k: number, d: number, all: ReadonlyMap<number, Above> | null = null): void {
  const [a, b] = KNOTS;
  knot(land, p, o, net, k, a, all);
  knot(land, p, o, net, d, b, all);
  if (net.line !== null && b.h > a.h) b.h = a.h;
  const swings = a.swing > 0 || b.swing > 0;
  // (Six points to a sample of the piece's own: the shortest wave has five of the next level's.)
  const n = swings ? 6 : 1;
  DRAWN.points = n + 1;
  DRAWN.arm = false;
  const { w } = land;
  for (let q = 0; q <= n; q += 1) {
    const t = q / n;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const z = a.z + (b.z - a.z) * t;
    const h = a.h + (b.h - a.h) * t;
    let off = 0;
    let arm = 0;
    let [ax, ay, az] = [0, 0, 0];
    if (swings) {
      const swing = a.swing + (b.swing - a.swing) * t;
      const wide = a.wide + (b.wide - a.wide) * t;
      // (The end of a line has no way across of its own.)
      const [f, g] = [a.swing > 0 ? 1 - t : 0, b.swing > 0 ? t : 0];
      ax = a.ax * f + b.ax * g;
      ay = a.ay * f + b.ay * g;
      az = a.az * f + b.az * g;
      const v = 1.9 * waveAt(w.warpNoise, x, y, z, wide, SWING_LONG);
      off = (SWING * wide * swing * clamp(v, -1, 1)) / RADIUS;
      const s = waveAt(w.ridgeNoise, x, y, z, wide, ARM_LONG);
      arm = (ARM * wide * swing * (s < 0 ? -1 : 1) * smooth(ARM_FROM, ARM_FULL, s < 0 ? -s : s)) / RADIUS;
      if (arm !== 0) DRAWN.arm = true;
    }
    LINE[q * 4] = x + ax * off;
    LINE[q * 4 + 1] = y + ay * off;
    LINE[q * 4 + 2] = z + az * off;
    LINE[q * 4 + 3] = h;
    SIDE[q * 4] = x + ax * (off + arm);
    SIDE[q * 4 + 1] = y + ay * (off + arm);
    SIDE[q * 4 + 2] = z + az * (off + arm);
    SIDE[q * 4 + 3] = h;
  }
}
/** How wide a river's channel is by the root of its water; and at a place (metres), wider here and narrower there. */
const CHANNEL = 0.0021;
export const channelOf = (land: Land, water: number, x: number, y: number, z: number): number => {
  const wide = CHANNEL * Math.sqrt(water);
  return wide * (1 + 0.32 * clamp(1.4 * waveAt(land.w.contNoise, x, y, z, wide, 7), -1, 1));
};

/** Land is never lower than this (metres). */
const LEAST = 0.02;

/** Half the floor a river has worn beside itself (metres), by its water and the place (a unit point). */
const FLOOR = 0.0165;
const FLOOR_LONG = 2300 * 9;
export const floorOf = (land: Land, water: number, x: number, y: number, z: number): number => {
  const k = RADIUS / FLOOR_LONG;
  return Math.sqrt(water) * FLOOR * (1 + 0.4 * snoise(land.w.hillNoise, x * k, y * k, z * k));
};

/** THE LAND'S BONES: a river that lies in a cut has little room for a floor: the less the deeper it lies (metres). */
const NARROW = 90;
const floorIn = (land: Land, p: Above, k: number, water: number): number => floorOf(land, water, LINE[0], LINE[1], LINE[2]) * (p.deep === null ? 1 : NARROW / (NARROW + p.deep[k] / 10));
/** THE LAND'S BONES: for each stretch of `riversOf`, in its order, two numbers: how deep it lies in the land beside it, and how wide that cut is from edge to edge (metres; both 0 where nobody tells): the wall by the river, not the whole valley. Whoever draws water takes its height from the line (`riversOf`'s z), never from the ground's `h`, which is a mean. Told once, by the level that first hands the river down. */
export function cutsOf(land: Land, name: number, least = HANDED): Float64Array {
  const out: number[] = [];
  riversOf(land, name, least, out);
  return Float64Array.from(out);
}
/** THE LAND'S BEDS: how high its rivers run over the beds, a height for each sample's knot. A lesser river goes up and down with its ground and falls where a wall falls; none climbs. */
const overBeds = new WeakMap<Float32Array, Float32Array>();
function liftedOf(land: Land, p: Above, o: Where, net: Net, lifts: Float32Array): Float32Array {
  const had = overBeds.get(lifts);
  if (had !== undefined) return had;
  const z = new Float32Array(KEEPS * KEEPS);
  const [a] = KNOTS;
  for (let k = 0; k < z.length; k += 1) {
    if (net.runs[k] === 0 && !(isSea(p, k) || isIce(p, k))) {
      z[k] = Math.max(0, (net.line === null ? p.h : net.line)[k] + lifts[k]);
      continue;
    }
    knot(land, p, o, net, k, a, null);
    // (By what the beds do where its line runs, a little aside of the sample.)
    onFace(o.f, a.x, a.y, a.z);
    // (A great one lies where it lay.)
    z[k] = net.water[k] >= GREAT ? a.h : Math.max(0, a.h + read(lifts, KEEPS, ((ON[0] - o.a0) / o.side) * CORE + EDGE, ((ON[1] - o.b0) / o.side) * CORE + EDGE));
  }
  // (Where its ground rises on its way it cuts through, down to the next great river, whose height is given: what comes to that stands no lower than it does.)
  const run = runOf(net.to);
  for (let q = 0; q < run.length; q += 1) {
    const k = run[q];
    const d = net.to[k];
    if (d < 0 || net.runs[k] === 0 || z[d] <= z[k] || net.water[d] >= GREAT || isSea(p, d) || isIce(p, d)) continue;
    z[d] = z[k];
  }
  for (let q = run.length - 1; q >= 0; q -= 1) {
    const k = run[q];
    const d = net.to[k];
    if (d >= 0 && net.runs[k] !== 0 && z[k] < z[d]) z[k] = z[d];
  }
  overBeds.set(lifts, z);
  return z;
}
/** A piece's rivers as lines (PIECE.md, 5): x0, y0, z0, x1, y1, z1, water, floor; every one with at least so many samples of land. */
export const STRETCH = 8;
export function riversOf(land: Land, name: number, least = HANDED, cuts: number[] | null = null): Float64Array {
  const p = bareOf(land, name);
  if (p === undefined) return new Float64Array(0);
  const o = whereIs(name);
  const out: number[] = [];
  const line = (g: Float64Array, water: number, floor: number): void => {
    for (let q = 0; q < DRAWN.points; q += 1) {
      onFace(o.f, g[q * 4], g[q * 4 + 1], g[q * 4 + 2]);
      const [x, y] = [((ON[0] - o.a0) / o.side) * CORE + EDGE, ((ON[1] - o.b0) / o.side) * CORE + EDGE];
      if (q > 0) out.push(x, y, g[q * 4 + 3], water, floor);
      if (q < DRAWN.points - 1) out.push(x, y, g[q * 4 + 3]);
    }
  };
  const net = netOf(p, o);
  const lifted = p.lifts === undefined ? null : liftedOf(land, p, o, net, p.lifts);
  for (let k = 0; k < KEEPS * KEEPS; k += 1) {
    const d = net.to[k];
    if (d < 0 || net.runs[k] === 0 || (least > HANDED && net.water[k] < least * oneAt(p, o, k % KEEPS, Math.floor(k / KEEPS)))) continue;
    stretchOf(land, p, o, net, k, d);
    if (lifted !== null) for (const g of DRAWN.arm ? [LINE, SIDE] : [LINE]) for (let q = 0; q < DRAWN.points; q += 1) g[q * 4 + 3] = lifted[k] + ((lifted[d] - lifted[k]) * q) / (DRAWN.points - 1);
    const floor = floorIn(land, p, k, net.water[k]);
    line(LINE, net.water[k], floor);
    if (DRAWN.arm) line(SIDE, net.water[k] * ARM_WATER, floor);
    if (cuts === null) continue;
    const deep = p.deep === null ? 0 : p.deep[k] / 10;
    for (let q = 1; q < DRAWN.points * (DRAWN.arm ? 2 : 1); q += 1) if (q !== DRAWN.points) cuts.push(deep, p.deep === null ? 0 : 2 * (floor + deep / LEANS));
  }
  return Float64Array.from(out);
}

/* ------------------------------------------------------------------ water's way */

/** Places that wait their turn, in rows by height: first come first served in each. Fast, and no hollow is filled higher than a row is tall for it (a sixteen thousandth of the piece's own relief). */
const ROWS = 16384;
const head = new Int32Array(ROWS);
const tail = new Int32Array(ROWS);
const after = new Int32Array(N * N);
const STEP = Int32Array.from(DX, (x, d) => x + DY[d] * N);

/** Work arrays, lent to one piece at a time. */
type Work = { h: Float32Array; from: Float32Array; old: Float32Array; full: Float32Array; floor: Float32Array; bed: Float32Array; area: Float64Array; to: Int32Array; order: Int32Array; own: Int32Array; /** Which river's floor each place is. */ whose: Int32Array; seen: Uint8Array; /** 0 free ground, else what `GROUND` says: its height is given, and water that comes there is out. */ fixed: Uint8Array; flat: Uint8Array; like: Float32Array; at: Float64Array };
const makeWork = (): Work => {
  const f = (): Float32Array => new Float32Array(N * N);
  return { h: f(), from: f(), old: f(), full: f(), floor: f(), bed: f(), area: new Float64Array(N * N), to: new Int32Array(N * N), order: new Int32Array(N * N), own: new Int32Array(N * N), whose: new Int32Array(N * N), seen: new Uint8Array(N * N), fixed: new Uint8Array(N * N), flat: new Uint8Array(N * N), like: f(), at: new Float64Array(N * N * 3) };
};
const spare: Work[] = [];
/** Lent within one step. */
const area32 = new Float32Array(N * N);

/** A drowned hollow's surface rises by this from sample to sample (metres). */
const RISE = 1e-3;
/** From every sea, lake, river and the open rim uphill, the lowest first; then each free place's own way down. `far` the eight ways' lengths. */
function flow(W: Work, far: Float64Array): number {
  const { h, full, to, order, seen, fixed, like } = W;
  let got = 0;
  let least = 1e9;
  let most = -1e9;
  for (let k = 0; k < N * N; k += 1) {
    if (h[k] < least) least = h[k];
    if (h[k] > most) most = h[k];
  }
  // (Under the sea nothing runs: its floor takes up no rows.)
  if (least < 0) least = 0;
  const by = (ROWS - 2) / Math.max(1e-3, most - least);
  head.fill(-1);
  /** `now`: the row being emptied, which is never gone back behind. */
  const push = (k: number, v: number, now: number): void => {
    let at = v <= least ? 0 : ((v - least) * by) | 0;
    if (at < now) at = now;
    else if (at >= ROWS) at = ROWS - 1;
    after[k] = -1;
    if (head[at] < 0) head[at] = k;
    else after[tail[at]] = k;
    tail[at] = k;
  };
  for (let k = 0; k < N * N; k += 1) {
    const x = k % N;
    const rim = x === 0 || x === N - 1 || k < N || k >= N * (N - 1);
    seen[k] = 0;
    if (fixed[k] === 0 && !rim) continue;
    seen[k] = 1;
    full[k] = h[k];
    if (fixed[k] === 0) to[k] = -1;
    push(k, h[k], 0);
  }
  for (let now = 0; now < ROWS; now += 1) while (head[now] >= 0) {
    const k = head[now];
    head[now] = after[k];
    const x = k % N;
    const rim = x === 0 || x === N - 1 || k < N || k >= N * (N - 1);
    seen[k] = 2;
    if (fixed[k] === 0) {
      order[got] = k;
      got += 1;
      if (!rim) {
        let best = 0;
        for (let d = 0; d < 8; d += 1) {
          const q = k + STEP[d];
          if (seen[q] !== 2 || full[q] >= full[k]) continue;
          const s = ((full[k] - full[q]) / far[d]) * like[q];
          if (s > best) {
            best = s;
            to[k] = q;
          }
        }
      }
    }
    for (let d = 0; d < 8; d += 1) {
      if (rim) {
        const a = x + DX[d];
        const b = (k - x) / N + DY[d];
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
      }
      const q = k + STEP[d];
      if (seen[q] !== 0) continue;
      seen[q] = 1;
      to[q] = k;
      const v = full[k] + RISE;
      full[q] = h[q] > v ? h[q] : v;
      push(q, full[q], now);
    }
  }
  return got;
}

/* ------------------------------------------------------------------ a piece */

/** Sixteen samples through a curve (Catmull and Rom's), held at the rim. */
function curved(g: Float32Array, x: number, y: number): number {
  const u = x < 1 ? 1 : x > KEEPS - 2.001 ? KEEPS - 2.001 : x;
  const v = y < 1 ? 1 : y > KEEPS - 2.001 ? KEEPS - 2.001 : y;
  const i = u | 0;
  const j = v | 0;
  const s = u - i;
  const t = v - j;
  const a0 = s * (-0.5 + s * (1 - 0.5 * s));
  const a1 = 1 + s * s * (1.5 * s - 2.5);
  const a2 = s * (0.5 + s * (2 - 1.5 * s));
  const a3 = s * s * (0.5 * s - 0.5);
  let k = (j - 1) * KEEPS + i - 1;
  let sum = t * (-0.5 + t * (1 - 0.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
  k += KEEPS;
  sum += (1 + t * t * (1.5 * t - 2.5)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
  k += KEEPS;
  sum += t * (0.5 + t * (2 - 1.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
  k += KEEPS;
  return sum + t * t * (0.5 * t - 0.5) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
}

/** A child is so many times finer; its samples in the parent's blocks, and so many blocks a side. */
const STEPS = 4;
const BLOCKS = N / STEPS;
/** How rough the ground between two of the parent's samples is (a share of one's width): on the flat, and with the land's own steepness. */
const ROUGH = 0.004;
const ROUGH_STEEP = 0.42;
/** (THE LAND'S BONES: on slopes as steep as theirs it laid a net of small pits over the gullies.) */
const ROUGH_LESS = 0.1;
/** Its waves (samples of the parent) and how high each is. */
const WAVES = [1.6, 0.78];
const TALL = [1, 0.55];
/** So near the sea's level (a share of the parent's sample) the coast bends aside, so far and over such a length (samples of the parent). */
const COAST_NEAR = 0.03;
const COAST_ASIDE = 0.8;
const COAST_LONG = 2.6;
/** How often the rain is solved for; how hard it cuts; what creeps; and the steepest that ground stands. */
const ROUNDS = 4;
const CUTS = 0.12;
/** (From so many samples of land on it begins to, and with so many it does all it can: under that a slope is one slope.) */
const CUTS_FROM = 3;
const CUTS_FULL = 30;
const CREEP = 0.15;
/** How a floor rises from its river to its foot, and its sides from there. */
const FLOOR_RISE = 0.006;
const SIDES = 0.5;
/** THE LAND'S BONES, a great river's own room: from half so wide (metres) it begins to have one, and has it whole; the strip beside its water, and half of its half width more; so high over the line it may lie; its valley's side stands so steeply from there, and is held to it so far. */
const WIDE_FROM = 5;
const WIDE_FULL = 16;
const STRIP = 14;
const STRIP_OVER = 0.5;
const STRIP_FADES = 30;
const SIDE_STANDS = 1;
const SIDE_REACH = 110;
/** The banks of a river handed down stand over it by this much of a sample. */
const BANK = 0.002;
/** A river that breaks off is led on to water no farther than this (samples). */
const BRIDGES = 16;
/** Climbing by this share of a sample is as far as going a sample on; and how wide a pool is where a river finds no water at all. */
const DAMS = 0.004;
const POOL = 2;
/** Two rivers join within so many stretches or they don't join here. */
const JOINS = 12;
/** ...and so soon that what lay between is no river of its own any more. */
const SOON = 5;

type Stretch = { x0: number; y0: number; x1: number; y1: number; z0: number; z1: number; /** Its line: x, y, height a point. */ line: Float64Array; water: number; id: number; next: number; floor: number; sea: boolean; /** How deep it lies (`Deep.deep`). */ deep: number };

/** What the last piece was told and what became of it (for the checks and the bench). */
export const TOLD = { stretches: 0, strays: 0, strayWater: 0, /** Rivers that end on dry land. */ ends: 0 };

/** A piece grown (its parents first, if they are not kept): put in `land.deep` by its last step and not before. */
export function* deepSteps(land: Land, name: number): Generator<undefined, Deep> {
  const store = (land.deep ??= new Map<number, Deep>());
  const had = store.get(name);
  if (had !== undefined) return had;
  const here = whereIs(name);
  const { l, f, i: pi, j: pj, a0, b0, side } = here;
  const names = parentsOf(name);
  for (const n of names) {
    if (l - 1 > FINEST) yield* deepSteps(land, n);
    else yield* pieceSteps(land, n);
  }
  const above = new Map(names.map((n) => [n, bareOf(land, n) as Above]));
  const { w } = land;
  const bones = BONES.bones;
  let held = STEEP[l];
  if (bones) {
    held = HELD;
    for (let k = FINEST + 1; k < l; k += 1) held = Math.min(ARRIVES.most, held * FINER);
  }
  const W = spare.pop() ?? makeWork();
  const { h, from, old, full, floor, bed, area, to, order, own, fixed, flat, like, at } = W;

  // Its samples' size: over a cube's face they lie askew, and closer toward a corner.
  const am = a0 + side / 2;
  const bm = b0 + side / 2;
  const mm = 1 + am * am + bm * bm;
  const unit = SIZE[l] * RADIUS;
  const { far, area: ground, xx, xy, yy } = shapeOf(name);
  const apart = (x: number, y: number): number => Math.sqrt(xx * x * x + 2 * xy * x * y + yy * y * y);
  const cell = Math.sqrt(ground);
  const wide = cell * STEPS;

  /* 1. the land above, read smoothly; and what lies there */
  /** Whether ice lies at our sample `c`, (u, v) in the parent: by its four samples there, and a noise fixed to the place, or the ice would end in steps. */
  const iceUnder = (p: Above, u: number, v: number, c: number): boolean => {
    if (p.ground === null && p.ice === null) return false;
    const k = Math.floor(v) * KEEPS + Math.floor(u);
    const [a, b, d, e] = [isIce(p, k), isIce(p, k + 1), isIce(p, k + KEEPS), isIce(p, k + KEEPS + 1)];
    if (a === b && a === d && a === e) return a;
    const [s, t] = [u - Math.floor(u), v - Math.floor(v)];
    const is = ((a ? 1 - s : 0) + (b ? s : 0)) * (1 - t) + ((d ? 1 - s : 0) + (e ? s : 0)) * t;
    const n = 1 / (COAST_LONG * SIZE[l - 1]);
    return is > 0.5 + 0.4 * snoise(w.contNoise, at[c * 3] * n, at[c * 3 + 1] * n, at[c * 3 + 2] * n);
  };
  facePoint(f, am, bm, P);
  const over = above.get(pieceAt(l - 1, P[0], P[1], P[2])) as Above;
  const overAt = whereIs(over.name);
  const low = EDGE + BAND;
  const high = EDGE + CORE - BAND;
  for (let y = 0; y < N; y += 1) {
    const b = b0 + ((y - PAD) / CORE) * side;
    const v = ((b - overAt.b0) / overAt.side) * CORE + EDGE;
    for (let x = 0; x < N; x += 1) {
      const c = y * N + x;
      const a = a0 + ((x - PAD) / CORE) * side;
      facePoint(f, a, b, P);
      at[c * 3] = P[0];
      at[c * 3 + 1] = P[1];
      at[c * 3 + 2] = P[2];
      const u = ((a - overAt.a0) / overAt.side) * CORE + EDGE;
      flat[c] = 0;
      if (u > low && v > low && u < high && v < high) {
        from[c] = curved(over.h, u, v);
        const its = Math.round(v) * KEEPS + Math.round(u);
        if (iceUnder(over, u, v, c)) flat[c] = 3;
        else if (over.ground !== null && over.ground[its] === GROUND.FLOOR) flat[c] = 2;
        continue;
      }
      const n = whoAt(l - 1, P[0], P[1], P[2]);
      let sum = 0;
      for (let k = 0; k < n; k += 1) {
        const o = above.get(WHO.name[k]);
        // (`parentsOf` names every one that has a say: one missing would be a fault, and is told as one.)
        if (o === undefined) throw new Error('a parent that nobody named');
        sum += WHO.k[k] * curved(o.h, WHO.x[k], WHO.y[k]);
        if (k > 0) continue;
        const its = Math.round(WHO.y[0]) * KEEPS + Math.round(WHO.x[0]);
        if (iceUnder(o, WHO.x[0], WHO.y[0], c)) flat[c] = 3;
        else if (o.ground !== null && o.ground[its] === GROUND.FLOOR) flat[c] = 2;
      }
      from[c] = sum;
    }
    if ((y & 31) === 31) yield;
  }
  const heat = new Float32Array(SKY_SIDE * SKY_SIDE);
  const wet = new Float32Array(SKY_SIDE * SKY_SIDE);
  for (let y = 0; y < SKY_SIDE; y += 1) for (let x = 0; x < SKY_SIDE; x += 1) {
    facePoint(f, a0 + ((x * SKY_EVERY - EDGE) / CORE) * side, b0 + ((y * SKY_EVERY - EDGE) / CORE) * side, P);
    skyAt(w, P[0], P[1], P[2]);
    heat[y * SKY_SIDE + x] = SKY[0];
    wet[y * SKY_SIDE + x] = SKY[1];
  }
  const rains = new Float64Array(N * N);
  const rainOf = (c: number): number => DEW + read(wet, SKY_SIDE, ((c % N) - PAD + EDGE) / SKY_EVERY, (Math.floor(c / N) - PAD + EDGE) / SKY_EVERY);

  for (let c = 0; c < N * N; c += 1) rains[c] = rainOf(c);
  const rainAt = (c: number): number => rains[c];

  // What each four by four of ours is to mean.
  const says = new Float32Array(BLOCKS * BLOCKS);
  const gave = new Float32Array(BLOCKS * BLOCKS);
  const means = (g: Float32Array, into: Float32Array): void => {
    into.fill(0);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) into[(y >> 2) * BLOCKS + (x >> 2)] += g[y * N + x];
    for (let k = 0; k < into.length; k += 1) into[k] /= STEPS * STEPS;
  };
  means(from, says);
  // (A coast is ragged at every size: near the sea's level the land above is read a little aside, by a noise fixed to the place. Its own coast steps by samples.)
  const near = COAST_NEAR * wide;
  for (let c = 0; c < N * N; c += 1) {
    if (from[c] > near || from[c] < -near) continue;
    const [x, y, z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
    const much = COAST_ASIDE * SIZE[l - 1] * smooth(near, near / 3, Math.abs(from[c]));
    for (let k = 0; k < 3; k += 1) P[k] = k === 0 ? x : k === 1 ? y : z;
    for (let r = 0, s = 1 / (COAST_LONG * SIZE[l - 1]), m = much; r < 2; r += 1, s *= 2.3, m *= 0.5) {
      P[0] += m * snoise(w.contNoise, x * s + 11 * l, y * s, z * s);
      P[1] += m * snoise(w.hillNoise, x * s + 11 * l, y * s, z * s);
      P[2] += m * snoise(w.warpNoise, x * s + 11 * l, y * s, z * s);
    }
    const n = whoAt(l - 1, P[0], P[1], P[2]);
    let sum = 0;
    let all = 0;
    for (let k = 0; k < n; k += 1) {
      const o = above.get(WHO.name[k]);
      if (o === undefined) continue;
      sum += WHO.k[k] * read(o.h, KEEPS, WHO.x[k], WHO.y[k]);
      all += WHO.k[k];
    }
    if (all > 0) from[c] = sum / all;
  }
  yield;

  /* 2. what is narrower than two of the parent's samples: as rough as the land there is steep; and seas and lakes, whose heights are given */
  const { world } = land;
  const lakes = world === null ? null : world.lakes;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const c = y * N + x;
    bed[c] = floor[c] = 1e9;
    own[c] = -1;
    fixed[c] = 0;
    area[c] = 0;
    // (Every sample's own liking for its eight ways: by its place, the same in every piece of this face.)
    like[c] = 0.45 + (1.1 * hash32(pi * CORE + x, pj * CORE + y, f * 8 + l)) / 4294967296;
    if (lakes !== null && lakeAt(w, lakes, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], SIZE[l]) && LAKE[0] > -0.499) {
      const level = LAKE[1] * METRES;
      if (LAKE[0] > 0) {
        fixed[c] = GROUND.LAKE;
        h[c] = level;
        continue;
      }
      if (from[c] < level + LEAST) from[c] = level + LEAST;
    }
    if (from[c] <= 0) {
      fixed[c] = GROUND.SEA;
      h[c] = from[c];
      continue;
    }
    if (flat[c] === 3) {
      // (Ice lies as the land above has it, smooth: no rain wears it.)
      fixed[c] = GROUND.ICE;
      h[c] = from[c];
      continue;
    }
    const i = clamp(x, 4, N - 5);
    const j = clamp(y, 4, N - 5);
    const q = j * N + i;
    const gx = from[q + 4] - from[q - 4];
    const gy = from[q + 4 * N] - from[q - 4 * N];
    const steep = Math.sqrt(gx * gx + gy * gy) / (8 * cell);
    let v = 0;
    for (let k = 0; k < WAVES.length; k += 1) {
      const s = RADIUS / (WAVES[k] * SIZE[l - 1] * RADIUS);
      v += TALL[k] * snoise(k === 0 ? w.ridgeNoise : w.hillNoise, at[c * 3] * s + 7.3 * l, at[c * 3 + 1] * s, at[c * 3 + 2] * s);
    }
    h[c] = Math.max(LEAST, from[c] + (ROUGH + (bones ? ROUGH_LESS : ROUGH_STEEP) * Math.min(steep, 0.5)) * wide * v * smooth(0, 0.01 * wide, from[c]) * (flat[c] === 2 ? 0.1 : 1));
  }
  yield;

  /* 3. the rivers handed down: each a line, laid sample by sample; what comes to one is that river's */
  const list: Stretch[] = [];
  const byId = new Map<number, number>();
  const K2 = KEEPS * KEEPS;
  const spot = new Float64Array(2);
  const onOurs = (): void => {
    onFace(f, P[0], P[1], P[2]);
    spot[0] = ((ON[0] - a0) / side) * CORE + PAD;
    spot[1] = ((ON[1] - b0) / side) * CORE + PAD;
  };
  /** A sample's own number on its whole face: so a river goes on from one parent into the next. */
  const idOf = (o: Where, k: number): number => (o.f * 4194304 + o.i * CORE + (k % KEEPS)) * 4194304 + o.j * CORE + Math.floor(k / KEEPS);
  for (const n of names) {
    const p = above.get(n) as Above;
    const o = whereIs(n);
    const net = netOf(p, o);
    const same = o.f === f;
    // (On one face only the rows that run near.)
    const reach = 11;
    const row = (v: number, base: number, more: number): number => clamp(Math.floor(((v - base) / o.side) * CORE) + EDGE + more, EDGE, EDGE + CORE);
    const margin = (PAD / CORE) * side;
    const [x0, x1] = same ? [row(a0 - margin, o.a0, -reach), row(a0 + side + margin, o.a0, reach)] : [EDGE, EDGE + CORE];
    const [y0, y1] = same ? [row(b0 - margin, o.b0, -reach), row(b0 + side + margin, o.b0, reach)] : [EDGE, EDGE + CORE];
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
      const k = y * KEEPS + x;
      const d = net.to[k];
      if (d < 0 || net.runs[k] === 0) continue;
      if (!same) {
        facePoint(o.f, o.a0 + ((x - EDGE) / CORE) * o.side, o.b0 + ((y - EDGE) / CORE) * o.side, P);
        onOurs();
        if (!(spot[0] > -48 && spot[1] > -48 && spot[0] < N + 48 && spot[1] < N + 48)) continue;
      }
      stretchOf(land, p, o, net, k, d, above);
      const sea = isSea(p, d);
      const floor = floorIn(land, p, k, net.water[k]);
      const deep = p.deep === null ? 0 : p.deep[k];
      const add = (g: Float64Array, water: number, id: number, next: number): void => {
        const n = DRAWN.points;
        const line = new Float64Array(n * 3);
        for (let q = 0; q < n; q += 1) {
          for (let m = 0; m < 3; m += 1) P[m] = g[q * 4 + m];
          onOurs();
          line[q * 3] = spot[0];
          line[q * 3 + 1] = spot[1];
          line[q * 3 + 2] = Math.max(LEAST, g[q * 4 + 3]);
        }
        byId.set(id, list.length);
        list.push({ x0: line[0], y0: line[1], z0: line[2], x1: line[n * 3 - 3], y1: line[n * 3 - 2], z1: line[n * 3 - 1], line, water, id, next, floor, sea, deep });
      };
      add(LINE, net.water[k], idOf(o, k), idOf(o, d));
      // (An arm is told of by numbers under nought. It goes on in the next stretch's arm, or ends at the river.)
      if (DRAWN.arm) add(SIDE, net.water[k] * ARM_WATER, -1 - idOf(o, k), -1 - idOf(o, d));
    }
  }
  yield;
  const nextOf = (n: number): number => byId.get(list[n].next) ?? -1;
  /** Whether two rivers come together soon. */
  const joins = (a: number, b: number): boolean => {
    const met = new Set<number>();
    for (let n = a, k = 0; n >= 0 && k < JOINS; n = nextOf(n), k += 1) met.add(n).add(-2 - list[n].next);
    for (let n = b, k = 0; n >= 0 && k < JOINS; n = nextOf(n), k += 1) if (met.has(n) || met.has(-2 - list[n].next)) return true;
    return false;
  };
  TOLD.stretches = list.length;
  TOLD.strays = TOLD.strayWater = 0;
  const laid = new Uint8Array(list.length);
  /** Stretches that ran into other water than their own before their end: whose, and one more (0: none). */
  const early = new Int32Array(list.length);
  const path = new Int32Array(512);
  const tall = new Float32Array(512);
  /** Whether a river ends there: in the sea, or under ice. */
  const ends = (c: number): boolean => fixed[c] === GROUND.SEA || fixed[c] === GROUND.ICE;
  const lay = (n: number): void => {
    const r = list[n];
    laid[n] = 1;
    const { line } = r;
    let steps = 0;
    let was = -2;
    for (let m = 0; m + 3 < line.length; m += 3) {
      const ax = Math.round(line[m]);
      const ay = Math.round(line[m + 1]);
      const bx = Math.round(line[m + 3]);
      const by = Math.round(line[m + 4]);
      const many = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
      for (let q = 0; q <= many; q += 1) {
        const t = many === 0 ? 0 : q / many;
        const x = Math.round(ax + (bx - ax) * t);
        const y = Math.round(ay + (by - ay) * t);
        const c = x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
        if ((c === was && c >= 0) || steps >= path.length) continue;
        was = c;
        path[steps] = c;
        let its = t;
        // (THE LAND'S BONES: as high as the line is beside this very sample.)
        if (bones) {
          const [dx, dy] = [line[m + 3] - line[m], line[m + 4] - line[m + 1]];
          const long = dx * dx + dy * dy;
          its = long < 1e-9 ? 0 : clamp(((x - line[m]) * dx + (y - line[m + 1]) * dy) / long, 0, 1);
        }
        tall[steps] = line[m + 2] + (line[m + 5] - line[m + 2]) * its;
        steps += 1;
      }
    }
    // (A line that comes back on its own track is cut short there.)
    steps -= 1;
    for (let q = 0; q < steps; q += 1) {
      if (path[q] < 0) continue;
      let again = -1;
      for (let m = steps; m > q; m -= 1) if (path[m] === path[q]) {
        again = m;
        break;
      }
      if (again < 0) continue;
      path.copyWithin(q, again, steps + 1);
      tall.copyWithin(q, again, steps + 1);
      steps -= again - q;
    }
    let end = steps;
    // (An arm leaves its river and comes back to it: it has whatever of its way is still free.)
    const arm = r.id < 0;
    for (let q = 0; q <= steps && !arm; q += 1) {
      const c = path[q];
      if (c < 0 || (own[c] < 0 && !ends(c))) continue;
      end = q;
      if (own[c] >= 0 && own[c] !== n) {
        let mine = false;
        for (let m = nextOf(n), k = 0; m >= 0 && k < 2 * SOON && !mine; m = nextOf(m), k += 1) mine = m === own[c];
        if (!mine) early[n] = own[c] + 1;
        if (!joins(n, own[c])) {
          TOLD.strays += 1;
          TOLD.strayWater = Math.max(TOLD.strayWater, r.water);
        }
      }
      break;
    }
    // (From its lower end up, so that each sample's next is there, and none lies lower than that.)
    const met = path[end] >= 0 && (own[path[end]] >= 0 || ends(path[end]));
    for (let q = met ? end - 1 : steps; q >= 0; q -= 1) {
      const c = path[q];
      if (c < 0 || own[c] >= 0 || ends(c)) continue;
      const next = q < steps ? path[q + 1] : -1;
      const z = tall[q];
      own[c] = n;
      to[c] = next;
      const lake = fixed[c] === GROUND.LAKE;
      bed[c] = lake ? h[c] : bones || z < from[c] ? z : from[c];
      if (!lake) fixed[c] = GROUND.BED;
      area[c] = r.water;
    }
  };
  // (The greatest first, and of one river its lower end first: a lesser one ends at a greater, never the other way.)
  const sorted = list.map((_, n) => n).sort((a, b) => list[b].water - list[a].water || list[a].id - list[b].id);
  const chain: number[] = [];
  for (const n of sorted) {
    chain.length = 0;
    for (let m = n; m >= 0 && laid[m] === 0; m = nextOf(m)) {
      laid[m] = 2;
      chain.push(m);
    }
    for (let k = chain.length - 1; k >= 0; k -= 1) lay(chain[k]);
  }
  // (A river that came upon a greater one sooner than the land above had it, for that one swings, is taken up there: what was its bed from there to where they met before is no river any more.)
  const gone = new Uint8Array(list.length);
  let some = false;
  for (let n = 0; n < list.length; n += 1) {
    if (early[n] === 0) continue;
    // (Only where they meet soon after. One that has far to go beside it, or elsewhere, keeps the rest of its bed.)
    const theirs = new Set<number>();
    for (let m = early[n] - 1, k = 0; m >= 0 && k < 2 * SOON; m = nextOf(m), k += 1) theirs.add(m);
    const between: number[] = [];
    let m = nextOf(n);
    // (Where it came upon the greater one below the place they had met, its own way ends at that place: what follows is the greater one's.)
    let met = false;
    while (m >= 0 && !met && between.length <= SOON) {
      met = theirs.has(m) || list[m].water >= 1.5 * list[n].water;
      if (met) break;
      between.push(m);
      m = nextOf(m);
    }
    if (!met) continue;
    for (const b of between) {
      gone[b] = 1;
      some = true;
      const arm = byId.get(-1 - list[b].id);
      if (arm !== undefined) gone[arm] = 1;
    }
  }
  if (some) {
    for (let c = 0; c < N * N; c += 1) if (own[c] >= 0 && gone[own[c]] === 1) {
      own[c] = to[c] = -1;
      bed[c] = 1e9;
      area[c] = 0;
      if (fixed[c] === GROUND.BED) fixed[c] = 0;
    }
    for (let c = 0; c < N * N; c += 1) if (own[c] >= 0 && to[c] >= 0 && own[to[c]] < 0 && !ends(to[c])) to[c] = -1;
  }
  // (Where two COUNTRY pieces each tell of a river in their own way it may break off at their joint, and a little before a coast that lies otherwise in the finer land: it goes on to the nearest water that isn't its own.)
  TOLD.ends = 0;
  const broken: number[] = [];
  for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) if (own[y * N + x] >= 0 && to[y * N + x] < 0) broken.push(y * N + x);
  broken.sort((a, b) => area[b] - area[a] || a - b);
  for (const c of broken) {
    const x = c % N;
    const y = (c - x) / N;
    // (All that runs into it: no water for it to go to, nor to go across, or it went round and round.)
    const mine = W.seen.fill(0);
    chain.length = 0;
    chain.push(c);
    mine[c] = 1;
    while (chain.length > 0) {
      const q = chain.pop() as number;
      const u = q % N;
      const v = (q - u) / N;
      for (let d = 0; d < 8; d += 1) {
        const a = u + DX[d];
        const b = v + DY[d];
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const n = q + STEP[d];
        if (own[n] < 0 || to[n] !== q || mine[n] === 1) continue;
        mine[n] = 1;
        chain.push(n);
      }
    }
    /** The way to a place: the first water on it, or -1 where its own lies between. */
    const meets = (gx: number, gy: number): number => {
      const steps = Math.max(Math.abs(gx - x), Math.abs(gy - y));
      for (let q = 1; q <= steps; q += 1) {
        const n = Math.round(y + ((gy - y) * q) / steps) * N + Math.round(x + ((gx - x) * q) / steps);
        if (own[n] >= 0) return mine[n] === 1 ? -1 : n;
        if (ends(n)) return n;
      }
      return -1;
    };
    let goal = -1;
    let least = BRIDGES + 0.5;
    for (let b = Math.max(1, y - BRIDGES); b <= Math.min(N - 2, y + BRIDGES); b += 1) for (let a = Math.max(1, x - BRIDGES); a <= Math.min(N - 2, x + BRIDGES); a += 1) {
      const q = b * N + a;
      const d = Math.sqrt((a - x) * (a - x) + (b - y) * (b - y));
      if (d >= least || mine[q] === 1 || (own[q] < 0 && !ends(q))) continue;
      const n = meets(a, b);
      if (n < 0) continue;
      // (Water that stands higher counts as farther off: it would be dammed up to there.)
      const cost = d + (own[n] < 0 || bed[n] <= bed[c] ? 0 : (bed[n] - bed[c]) / (DAMS * cell));
      if (cost >= least) continue;
      least = cost;
      goal = q;
    }
    if (goal < 0) {
      // (None: it ends in a pool of its own, the sea's where the land above has a sea too small for ours to show.)
      TOLD.ends += 1;
      const sea = bed[c] <= LEAST * 2;
      for (let b = Math.max(0, y - POOL); b <= Math.min(N - 1, y + POOL); b += 1) for (let a = Math.max(0, x - POOL); a <= Math.min(N - 1, x + POOL); a += 1) {
        const q = b * N + a;
        if (q !== c && (fixed[q] !== 0 || (a - x) * (a - x) + (b - y) * (b - y) > POOL * POOL)) continue;
        fixed[q] = sea ? GROUND.SEA : GROUND.LAKE;
        h[q] = sea ? 0 : bed[c];
        if (sea) own[q] = to[q] = -1;
      }
      continue;
    }
    const gx = goal % N;
    const gy = (goal - gx) / N;
    const steps = Math.max(Math.abs(gx - x), Math.abs(gy - y));
    let last = c;
    for (let q = 1; q <= steps; q += 1) {
      const n = Math.round(y + ((gy - y) * q) / steps) * N + Math.round(x + ((gx - x) * q) / steps);
      to[last] = n;
      if (own[n] >= 0 || ends(n)) break;
      own[n] = own[c];
      area[n] = area[c];
      bed[n] = fixed[n] === GROUND.LAKE ? h[n] : bed[c];
      if (fixed[n] !== GROUND.LAKE) fixed[n] = GROUND.BED;
      last = n;
      to[n] = -1;
    }
  }
  // HOW HIGH IT RUNS. No river climbs: down its own way it cuts through whatever stands higher (from each spring on, a sample once all that comes to it is done), but not into a lake; and lesser water that comes to a greater
  // river lying higher stands as high as that, back up its way.
  const comes = W.whose.fill(0);
  for (let c = 0; c < N * N; c += 1) if (own[c] >= 0 && to[c] >= 0 && own[to[c]] >= 0) comes[to[c]] += 1;
  let many = 0;
  for (let c = 0; c < N * N; c += 1) if (own[c] >= 0 && comes[c] === 0) order[many++] = c;
  for (let k = 0; k < many; k += 1) {
    const c = order[k];
    const next = to[c];
    if (next < 0 || own[next] < 0) continue;
    if (bed[next] > bed[c] && fixed[next] !== GROUND.LAKE && area[c] * 2 > area[next]) bed[next] = bed[c];
    comes[next] -= 1;
    if (comes[next] === 0) order[many++] = next;
  }
  for (let k = many - 1; k >= 0; k -= 1) {
    const c = order[k];
    const next = to[c];
    if (next >= 0 && own[next] >= 0 && bed[next] > bed[c]) bed[c] = bed[next];
  }
  yield;

  /* 4. floors: laid by the one level where they are a sample wide. A place is the floor of the river it is nearest to, for that one's size; where two meet that don't join, a sill of the old ground is left between them. */
  const whose = W.whose.fill(-1);
  const near2 = old.fill(1e9);
  const widest = l === FINEST + 1 ? 1.5 * wide : wide;
  for (let n = 0; n < list.length; n += 1) {
    const r = list[n];
    const half = l === FINEST + 1 ? Math.min(r.floor, widest) : r.floor;
    if (half < cell || half >= wide * (l === FINEST + 1 ? 2 : 1)) continue;
    const reachM = half * 1.25 + 2 * cell;
    const R = Math.ceil((reachM / unit) * mm);
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(r.x1 - r.x0), Math.abs(r.y1 - r.y0)) / 2));
    for (let q = 0; q < steps; q += 1) {
      const t = q / steps;
      const px = r.x0 + (r.x1 - r.x0) * t;
      const py = r.y0 + (r.y1 - r.y0) * t;
      const pz = r.z0 + (r.z1 - r.z0) * t;
      for (let y = Math.max(0, Math.ceil(py - R)); y <= Math.min(N - 1, py + R); y += 1) for (let x = Math.max(0, Math.ceil(px - R)); x <= Math.min(N - 1, px + R); x += 1) {
        const c = y * N + x;
        if (fixed[c] !== 0) continue;
        const d = apart(x - px, y - py);
        if (d > reachM) continue;
        if (d / half >= near2[c]) continue;
        near2[c] = d / half;
        whose[c] = n;
        floor[c] = pz + d * FLOOR_RISE + (d > half ? (d - half) * SIDES : 0);
      }
    }
  }
  const pairs = new Map<number, boolean>();
  for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) {
    const c = y * N + x;
    const a = whose[c];
    if (a < 0) continue;
    let sill = false;
    for (let d = 0; d < 8 && !sill; d += 1) {
      const b = whose[c + STEP[d]];
      if (b < 0 || b === a) continue;
      const pair = a < b ? a * 65536 + b : b * 65536 + a;
      let one = pairs.get(pair);
      if (one === undefined) pairs.set(pair, (one = joins(a, b)));
      sill = !one;
    }
    if (sill) near2[c] = 9;
  }
  for (let c = 0; c < N * N; c += 1) {
    if (whose[c] < 0) continue;
    if (near2[c] === 9) floor[c] = 1e9;
    else if (near2[c] < 1) flat[c] = 1;
  }
  /* 4b. THE LAND'S BONES: A GREAT RIVER IS NO LINE. Its water lies half its width to either side, and beside that is ground it has laid down: a strip where one stands. Only then its valley's side goes up, as steeply as it holds. (Told by its middle alone the side stood 40 m high where the water ends.) */
  /** (A brook that comes to it runs on that strip: so high its water may lie there, by the great one's; null: no great river here.) */
  let under: Float32Array | null = null;
  /** How far the rock's beds show, 0 to 1: on a strip that a river has laid itself there is gravel and no step of rock, and they come up again where its valley's side does (null: they show everywhere). */
  let rocky: Float32Array | null = null;
  if (bones && ARRIVES.wide) {
    /** How near the great river is, by its own room (1: where its valley's side begins), and how high ground may stand there by its height at the nearest place of it. (By the lowest within reach a steep one's strip lay as low as the river a hundred metres on, metres under the water beside it.) */
    let near: Float32Array | null = null;
    let most: Float32Array | null = null;
    for (const r of list) {
      const water = 0.5 * CHANNEL * Math.sqrt(r.water);
      if (r.sea || water < WIDE_FROM || water < 0.6 * cell) continue;
      const great = smooth(WIDE_FROM, WIDE_FULL, water);
      const room = 1.15 * water + (STRIP + 0.5 * water) * great;
      const reachM = room + Math.max(2 * cell, SIDE_REACH);
      const R = Math.ceil((reachM / unit) * mm);
      const step = Math.max(1, (room / cell) * 0.3);
      near ??= new Float32Array(N * N).fill(1e9);
      most ??= new Float32Array(N * N).fill(1e9);
      rocky ??= new Float32Array(N * N).fill(1);
      let was = 0;
      for (let q = 3; q < r.line.length; q += 3) {
        const [ax, ay, az] = [r.line[was], r.line[was + 1], r.line[was + 2]];
        const [bx, by, bz] = [r.line[q], r.line[q + 1], r.line[q + 2]];
        if (q + 3 < r.line.length && Math.abs(bx - ax) < step && Math.abs(by - ay) < step) continue;
        was = q;
        const long = (bx - ax) * (bx - ax) + (by - ay) * (by - ay);
        const [x0, x1] = [Math.max(0, Math.ceil(Math.min(ax, bx) - R)), Math.min(N - 1, Math.floor(Math.max(ax, bx) + R))];
        const [y0, y1] = [Math.max(0, Math.ceil(Math.min(ay, by) - R)), Math.min(N - 1, Math.floor(Math.max(ay, by) + R))];
        for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
          const c = y * N + x;
          if (fixed[c] !== 0 && (fixed[c] !== GROUND.BED || area[c] * 2 > r.water)) continue;
          const t = long > 1e-9 ? clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long, 0, 1) : 0;
          const d = apart(x - ax - (bx - ax) * t, y - ay - (by - ay) * t);
          if (d > reachM || d / room >= near[c]) continue;
          near[c] = d / room;
          most[c] = az + (bz - az) * t + STRIP_OVER + d * FLOOR_RISE + (d > room ? (d - room) * SIDE_STANDS : 0);
          rocky[c] = 1 - great * (1 - smooth(room, room + STRIP_FADES, d));
        }
      }
    }
    if (near !== null && most !== null) for (let c = 0; c < N * N; c += 1) {
      if (near[c] > 1e8) continue;
      if (near[c] < 1) {
        under ??= new Float32Array(N * N).fill(1e9);
        under[c] = most[c];
      }
      if (fixed[c] !== 0 || most[c] >= floor[c]) continue;
      floor[c] = most[c];
      if (near[c] < 1 && from[c] > most[c] && flat[c] === 0) flat[c] = 1;
    }
  }
  const settle = (): void => {
    for (let c = 0; c < N * N; c += 1) {
      if (fixed[c] === 0) {
        if (h[c] > floor[c]) h[c] = floor[c];
      } else if (own[c] >= 0) h[c] = bed[c];
    }
    for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) {
      const c = y * N + x;
      if (own[c] < 0) continue;
      const bank = h[c] + BANK * cell;
      for (let d = 0; d < 8; d += 1) {
        const q = c + STEP[d];
        if (fixed[q] === 0 && h[q] < bank) h[q] = bank;
      }
    }
  };
  settle();
  yield;

  /* 5. rain on what is free, held all the while to what the land above says */
  /** THE LAND'S BONES: 1 by a sea or a lake (`COASTAL` samples). There the ladder's own law stands as it was, or the coast, which the next level draws through these heights, would move. */
  const coast = new Uint8Array(bones ? N * N : 0);
  if (bones) {
    let some = false;
    for (let c = 0; c < N * N; c += 1) if (fixed[c] === GROUND.SEA || fixed[c] === GROUND.LAKE) {
      coast[c] = COASTAL + 1;
      some = true;
    }
    if (some) {
      const from2 = (c: number, q: number): void => {
        if (coast[q] > coast[c] + 1) coast[c] = coast[q] - 1;
      };
      for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) for (let d = 4; d < 8; d += 1) from2(y * N + x, y * N + x + STEP[d]);
      for (let y = N - 2; y > 0; y -= 1) for (let x = N - 2; x > 0; x -= 1) for (let d = 0; d < 4; d += 1) from2(y * N + x, y * N + x + STEP[d]);
      for (let c = 0; c < N * N; c += 1) if (coast[c] > 0) coast[c] = 1;
    }
  }
  /** How many samples of each block may move (0: a shore's, whose heights are given; and one where this level lays a floor: that is what it adds, and nothing beside it is heaped up for it). */
  const loose = new Uint8Array(BLOCKS * BLOCKS);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (fixed[y * N + x] === 0) loose[(y >> 2) * BLOCKS + (x >> 2)] += 1;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (fixed[y * N + x] === GROUND.SEA || fixed[y * N + x] === GROUND.LAKE || fixed[y * N + x] === GROUND.ICE || flat[y * N + x] === 1 || floor[y * N + x] < from[y * N + x]) loose[(y >> 2) * BLOCKS + (x >> 2)] = 0;
  const cuts: number[] = [];
  if (bones) for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) if (fixed[y * N + x] === GROUND.BED && coast[y * N + x] === 0) cuts.push(y * N + x);
  const hold = (much: number): void => {
    means(h, gave);
    // (THE LAND'S BONES: a bed's sample is counted with the slopes that stand in it.)
    for (const c of cuts) gave[(Math.floor(c / N) >> 2) * BLOCKS + ((c % N) >> 2)] += Math.min(BANKS * held * FINER * cell, swell(h, c, STEP, h[c])) / (STEPS * STEPS);
    for (let k = 0; k < gave.length; k += 1) gave[k] = loose[k] === 0 ? 0 : (((says[k] - gave[k]) * STEPS * STEPS) / Math.max(5, loose[k])) * much;
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const c = y * N + x;
      if (fixed[c] !== 0 || flat[c] === 1) continue;
      h[c] = Math.max(LEAST, h[c] + read(gave, BLOCKS, (x - 1.5) / STEPS, (y - 1.5) / STEPS));
    }
  };
  /** THE LAND'S BONES: how steeply the land above falls at a sample; and how dry it is there, 0 to 1 (rain against what the warmth drinks). */
  const fallOf = (c: number): number => {
    const x = clamp(c % N, 4, N - 5);
    const y = clamp(Math.floor(c / N), 4, N - 5);
    const q = y * N + x;
    const gx = from[q + 4] - from[q - 4];
    const gy = from[q + 4 * N] - from[q - 4 * N];
    return Math.sqrt(gx * gx + gy * gy) / (8 * cell);
  };
  const dryness = wet.map((v, k) => smooth(DRY_FROM, DRY_FULL, v / clamp(0.6 + 0.04 * heat[k], 0.8, 2.2)));
  const falls = new Float64Array(bones ? N * N : 0);
  for (let c = 0; c < falls.length; c += 1) falls[c] = fallOf(c);
  const fallAt = (c: number): number => falls[c];
  const dry = ARRIVES.count || dryness.some((v) => v > 0);
  const dried = new Float64Array(bones ? N * N : 0);
  if (dry) for (let c = 0; c < dried.length; c += 1) dried[c] = read(dryness, SKY_SIDE, ((c % N) - PAD + EDGE) / SKY_EVERY, (Math.floor(c / N) - PAD + EDGE) / SKY_EVERY);
  const dryAt = (c: number): number => dried[c];
  /**
   * How steeply each sample's ground stands, against `held`: by its water (rain makes soil, and soil gives way early; dry rock weathers slowly), by the waves of its slope (`ribs`), and three times as much in a hard bed's cliff.
   */
  const holds = new Float32Array(bones ? N * N : 0);
  const byWater = heat.map((v, k) => {
    const drinks = wet[k] / clamp(0.6 + 0.04 * v, 0.8, 2.2);
    return ARRIVES.soil + (1 - ARRIVES.soil) * smooth(1, DRY_FROM, drinks) + (ROCK - 1) * smooth(DRY_FROM, DRY_FULL, drinks);
  });
  const soaked = new Float32Array(holds.length);
  if (ARRIVES.count) for (let c = 0; c < soaked.length; c += 1) {
    const x = ((c % N) - PAD + EDGE) / SKY_EVERY;
    const y = (Math.floor(c / N) - PAD + EDGE) / SKY_EVERY;
    const rain = read(wet, SKY_SIDE, x, y);
    const warm = read(heat, SKY_SIDE, x, y) - (6.5 * Math.max(0, from[c])) / 1000;
    dried[c] = dryBy(rain, warm);
    soaked[c] = 1 + (ARRIVES.soil - 1) * soakedBy(rain, warm) + (ROCK - 1) * dried[c];
  }
  else for (let c = 0; c < soaked.length; c += 1) soaked[c] = read(byWater, SKY_SIDE, ((c % N) - PAD + EDGE) / SKY_EVERY, (Math.floor(c / N) - PAD + EDGE) / SKY_EVERY);
  const cliff = new Float32Array(bones ? N * N : 0);
  /** Gullies and buttresses: how steep a slope stands goes in waves told at its FOOT, where its water comes to a river or its floor, and is the same up the whole of it: a gully narrow, the ground between two broad. (Once the water's ways are told: `order`, `to`.) */
  const feet = new Float64Array(bones ? N * N : 0).fill(NaN);
  const ribs = (many: number): void => {
    const own2 = old;
    for (let k = 0; k < many; k += 1) {
      const c = order[k];
      const n = to[c];
      if (n >= 0 && fixed[n] === 0 && flat[n] === 0) own2[c] = own2[n];
      else if (feet[c] === feet[c]) own2[c] = feet[c];
      else {
        let g = 0;
        for (let m = 0; m < RIBS.length; m += 1) {
          const there = smooth(2.5, 6, RIBS[m] / cell);
          if (there <= 0) continue;
          const e = RADIUS / RIBS[m];
          const v = snoise(w.ridgeNoise, at[c * 3] * e, at[c * 3 + 1] * e, at[c * 3 + 2] * e);
          // (The finest wave is a level's own, that the one above knew nothing of: it does half as much, or the slopes could not hold what that says.)
          g += (m === RIBS.length - 1 ? 0.5 : 1) * RIBBED * there * (v < 0 ? 1.4 * v : 0.8 * v);
        }
        feet[c] = own2[c] = g;
      }
      holds[c] = soaked[c] * (1 + own2[c]) * (1 + CLIFFS * cliff[c]);
    }
  };
  /** How far up the pile of beds the sea's level is at each sample on a slope (NaN: no bed shows). */
  const pile = new Float32Array(bones ? N * N : 0);
  const beds = bones && !BEDS.pile && BEDS.others && cell <= BEDS_FROM;
  if (beds) {
    const M = BLOCKS + 1;
    const slow = new Float32Array(M * M);
    const breaks = new Float32Array(M * M);
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
      facePoint(f, a0 + ((x * STEPS - PAD) / CORE) * side, b0 + ((y * STEPS - PAD) / CORE) * side, P);
      pileParts(w, P[0], P[1], P[2]);
      slow[y * M + x] = UNDER[0];
      breaks[y * M + x] = UNDER[1];
    }
    for (let c = 0; c < N * N; c += 1) {
      const steep = fixed[c] === 0 && flat[c] === 0 && coast[c] === 0 ? fallAt(c) : 0;
      pile[c] = NaN;
      if (steep < 0.07) continue;
      const x = (c % N) / STEPS;
      const y = Math.floor(c / N) / STEPS;
      pile[c] = pileOfParts(read(slow, M, x, y), read(breaks, M, x, y));
      // (Under rain and soil a wall gives way sooner.)
      cliff[c] = wallIn(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], h[c], pile[c], steep) * (ARRIVES.wetCliff + (1 - ARRIVES.wetCliff) * dryAt(c));
    }
    yield;
  }
  /** The beds laid in the finished ground (`bones-beds.ts`), each place by how far it stands over the water it goes to: one rising curve, so no water turns round. */
  const layBeds = (many: number): void => {
    const base = old;
    for (let c = 0; c < N * N; c += 1) if (fixed[c] !== 0) base[c] = h[c];
    const more = full;
    more.fill(0);
    for (let k = 0; k < many; k += 1) {
      const c = order[k];
      if (area[c] >= WATERS) base[c] = h[c];
      else if (to[c] >= 0) base[c] = base[to[c]];
      else {
        // (Its way leaves the piece first: as the land above has it.)
        whoAt(l - 1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
        const o = above.get(WHO.name[0]) as Above;
        base[c] = h[c] - read(o.up, KEEPS, WHO.x[0], WHO.y[0]) * o.upTo;
      }
      if (pile[c] === pile[c] && h[c] > 1) more[c] = bedIn(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], h[c], pile[c], fallAt(c), cell, h[c] - base[c], dryAt(c));
    }
    for (let k = 0; k < many; k += 1) {
      const c = order[k];
      const was = h[c];
      h[c] = Math.max(LEAST, h[c] + more[c], to[c] < 0 ? 0 : h[to[c]]);
      // (What each four by four is held to moves with them.)
      says[(Math.floor(c / N) >> 2) * BLOCKS + ((c % N) >> 2)] += (h[c] - was) / (STEPS * STEPS);
    }
  };
  const stand = (many: number): void => {
    let least = 1e9;
    for (const v of far) least = Math.min(least, 0.4 * held * v);
    for (let k = 0; k < many; k += 1) {
      const c = order[k];
      const n = to[c];
      if (n < 0 || h[c] - h[n] <= least || coast[c] === 1) continue;
      let d = 0;
      while (d < 7 && STEP[d] !== n - c) d += 1;
      const most = Math.max(0, h[n]) + held * holds[c] * far[d];
      if (h[c] > most) h[c] = most;
    }
  };
  const gather = (got: number): void => {
    for (let k = 0; k < got; k += 1) area[order[k]] = ground * rainAt(order[k]);
    for (let k = got - 1; k >= 0; k -= 1) {
      const c = order[k];
      const n = to[c];
      if (n >= 0 && fixed[n] === 0) area[n] += area[c];
    }
  };
  /** How many places the last rain ran over, in `order`. */
  let ran = 0;
  for (let round = 0; round < ROUNDS; round += 1) {
    const got = flow(W, far);
    ran = got;
    gather(got);
    yield;
    if (bones) ribs(got);
    for (let k = 0; k < got; k += 1) {
      const c = order[k];
      const n = to[c];
      if (n < 0) continue;
      let d = 0;
      while (STEP[d] !== n - c) d += 1;
      // (THE LAND'S BONES: on flat dry ground small brooks hardly run and cut nothing: tables stand whole between a few deep rivers.)
      const still = bones && dry && coast[c] === 0 && area[c] < TABLES ? 1 - dryAt(c) * smooth(0.2, 0.05, fallAt(c)) : 1;
      const cut = (still * CUTS * Math.sqrt(area[c]) * smooth(CUTS_FROM * ground, CUTS_FULL * ground, area[c])) / far[d];
      const base = Math.max(0, h[n]);
      const v = (Math.max(h[c], full[c]) + cut * base) / (1 + cut);
      const most = base + (bones && coast[c] === 0 ? held * holds[c] : STEEP[l]) * far[d];
      h[c] = Math.max(LEAST, v > most ? most : v);
    }
    old.set(h);
    for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) {
      const c = y * N + x;
      if (fixed[c] !== 0) continue;
      h[c] += CREEP * (Math.max(0, old[c - 1]) + Math.max(0, old[c + 1]) + Math.max(0, old[c - N]) + Math.max(0, old[c + N]) - 4 * old[c]);
    }
    hold(0.9);
    settle();
    yield;
  }
  // (THE LAND'S BONES: and all the while no ground stands steeper than it can, by the way its water ran last.)
  const shores = bones && coast.includes(1);
  for (let k = 0; k < (bones && !shores ? 4 : 8); k += 1) {
    hold(1);
    if (bones) stand(ran);
    settle();
  }
  yield;

  /* 6. its water, and nothing climbs */
  const got = flow(W, far);
  for (let k = 0; k < got; k += 1) if (full[order[k]] > h[order[k]]) h[order[k]] = full[order[k]];
  gather(got);
  yield;
  if (beds) {
    layBeds(got);
    yield;
  }

  /** THE LAND'S BONES: the lines of this level's own rivers, those it hands down for the first time, from the beds and seas they run to upward (`bones.ts`); and `h` made the means that the next level is held to. */
  const linesIn = (many: number): Float32Array => {
    const line = h.slice();
    const river = new Uint8Array(N * N);
    const free = new Uint8Array(N * N);
    let shore = false;
    for (let c = 0; c < N * N; c += 1) {
      if (coast[c] === 1) continue;
      if (fixed[c] === 0) free[c] = 1;
      else if (fixed[c] === GROUND.BED) river[c] = 2;
      else shore = true;
    }
    // (By a shore nothing moves.)
    if (shore) for (let c = 0; c < N * N; c += 1) {
      if (fixed[c] === 0 || fixed[c] === GROUND.BED) continue;
      const x = c % N;
      const y = (c - x) / N;
      for (let b = Math.max(0, y - 2); b <= Math.min(N - 1, y + 2); b += 1) for (let a = Math.max(0, x - 2); a <= Math.min(N - 1, x + 2); a += 1) free[b * N + a] = 0;
    }
    const sunk = full;
    for (let c = 0; c < N * N; c += 1) sunk[c] = Math.max(0, h[c]);
    for (let k = 0; k < many; k += 1) {
      const c = order[k];
      const n = to[c];
      if (n < 0 || free[c] === 0 || area[c] < HANDED * ground * rainAt(c) * 0.95) continue;
      let d = 0;
      while (d < 7 && STEP[d] !== n - c) d += 1;
      if (dry && area[c] < TABLES * dryAt(c) && fallAt(c) < 0.1) continue;
      const low = sunk[n] + gradeOf(area[c]) * far[d];
      river[c] = 1;
      if (low >= h[c]) continue;
      sunk[c] = low;
      line[c] = h[c] - sinks(h[c] - low, cell, dryAt(c)) * (ARRIVES.heads > 1 ? smooth(0.95, ARRIVES.heads, area[c] / (HANDED * ground * rainAt(c))) : 1);
    }
    // (What ends at ice ends before it: that stands higher.)
    const way = new Int32Array(N * N).fill(-1);
    for (let c = 0; c < N * N; c += 1) if ((fixed[c] === 0 || own[c] >= 0) && to[c] >= 0 && fixed[to[c]] !== GROUND.ICE) way[c] = to[c];
    const run = runOf(way);
    cutInto(N, h, line, river, free, way, run, says.map((v, k) => (loose[k] === 0 ? NaN : v)), 1e9, BANKS * held * FINER * cell, far, held, holds);
    if (ARRIVES.down) comeDown(N, h, line, river, free, way, run, (c) => nearJoint((c % N) - PAD + EDGE, Math.floor(c / N) - PAD + EDGE), far, held, holds, under);
    for (let c = 0; c < N * N; c += 1) if (river[c] === 0) line[c] = h[c];
    return line;
  };

  /* 7. kept */
  const p: Deep = { name, h: new Float32Array(K2), water: new Float32Array(K2), rec: new Uint8Array(K2), ground: new Uint8Array(K2), up: new Uint16Array(K2), heat, wet };
  // (How high a place stands over its water: a river, a brook, a lake or the sea; where its way leaves the piece first, as the land above has it.)
  const base = old;
  const brook = BROOK_FROM * ground;
  for (let c = 0; c < N * N; c += 1) if (fixed[c] !== 0) base[c] = Math.max(0, h[c]);
  for (let k = 0; k < got; k += 1) {
    const c = order[k];
    if (area[c] >= brook * rainAt(c)) base[c] = h[c];
    else if (to[c] >= 0) base[c] = base[to[c]];
    else {
      whoAt(l - 1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
      const o = above.get(WHO.name[0]) as Above;
      base[c] = h[c] - read(o.up, KEEPS, WHO.x[0], WHO.y[0]) * o.upTo;
    }
  }
  const cut = PAD - EDGE;
  const up = (c: number): number => clamp(Math.floor((h[c] - base[c]) * 10 + 0.5), 0, 65535);
  let line: Float32Array | null = null;
  if (bones) {
    for (let y = 0; y < KEEPS; y += 1) for (let x = 0; x < KEEPS; x += 1) p.up[y * KEEPS + x] = up((y + cut) * N + x + cut);
    line = linesIn(got);
    p.line = new Float32Array(K2);
    p.deep = new Uint16Array(K2);
    yield;
  }
  for (let y = 0; y < KEEPS; y += 1) for (let x = 0; x < KEEPS; x += 1) {
    const c = (y + cut) * N + x + cut;
    const k = y * KEEPS + x;
    p.h[k] = h[c];
    if (line !== null && p.line !== undefined && p.deep !== undefined) {
      p.line[k] = line[c];
      p.deep[k] = own[c] >= 0 ? list[own[c]].deep : area[c] >= HANDED * ground * rainAt(c) * 0.95 && fixed[c] === 0 ? depthOf(h, c, STEP, N, line[c]) : 0;
    }
    p.water[k] = area[c];
    const n = to[c];
    let d = 8;
    if (!ends(c) && (fixed[c] !== GROUND.LAKE || own[c] >= 0) && n >= 0) {
      d = 0;
      while (d < 8 && STEP[d] !== n - c) d += 1;
      const [a, b] = [x + (DX[d] ?? 0), y + (DY[d] ?? 0)];
      // (What runs in under ice that stands higher ends before it.)
      if (a < 0 || b < 0 || a >= KEEPS || b >= KEEPS || h[n] > h[c]) d = 8;
    }
    p.rec[k] = d;
    p.ground[k] = fixed[c] !== 0 ? fixed[c] : flat[c] !== 0 ? GROUND.FLOOR : area[c] >= brook * rainAt(c) ? GROUND.BROOK : GROUND.SLOPE;
    if (line === null) p.up[k] = up(c);
  }
  // (THE LAND'S BEDS: a height is final here, and finer land grows from it as it is. What is read has the beds laid on it.)
  if (bones && line !== null && BEDS.pile) {
    // (How high the great river lies that a place's water runs to; where its way leaves the piece first, as the land above has it.)
    const low = full;
    for (let c = 0; c < N * N; c += 1) if (fixed[c] !== 0) low[c] = Math.max(0, line[c]);
    const lowIn = (c: number): number => {
      whoAt(l - 1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
      const [n, x, y] = [WHO.name[0], WHO.x[0], WHO.y[0]];
      const o = above.get(n) as Above;
      return Math.max(0, h[c] - (o.shown === undefined ? read(o.up, KEEPS, x, y) * o.upTo : read(o.shown.over, KEEPS, x, y)));
    };
    // (Beds of lesser rivers handed down are no end: their water goes on. From the sea up.)
    const way = Int32Array.from(to, (n, c) => (fixed[c] === 0 || own[c] >= 0 ? n : -1));
    const run = runOf(way);
    for (let q = N * N - 1; q >= 0; q -= 1) {
      const c = run[q];
      if (fixed[c] === GROUND.SEA || fixed[c] === GROUND.LAKE || fixed[c] === GROUND.ICE || area[c] >= GREAT) continue;
      low[c] = way[c] >= 0 ? low[way[c]] : lowIn(c);
    }
    yield;
    // (Evened a little: a river goes down in steps of a sample, and the walls beside it would have them too.)
    const even = bed;
    calm(low, even, area32, N);
    const out = floor;
    const shown = beddedIn(w, here, h, from, cell, (x, y) => dryAt(y * N + x), at, (c) => fixed[c] === GROUND.SEA || fixed[c] === GROUND.LAKE || fixed[c] === GROUND.ICE || area[c] >= GREAT, (c) => area[c] >= GREAT || fixed[c] === GROUND.LAKE || fixed[c] === GROUND.SEA, even, above, curved, out);
    if (shown !== null) {
      if (rocky !== null) for (let c = 0; c < N * N; c += 1) if (rocky[c] < 1) out[c] = h[c] + (out[c] - h[c]) * rocky[c];
      p.bare = p.h;
      p.h = new Float32Array(K2);
      p.lifts = new Float32Array(K2);
      for (let y = 0; y < KEEPS; y += 1) for (let x = 0; x < KEEPS; x += 1) {
        const c = (y + cut) * N + x + cut;
        p.h[y * KEEPS + x] = out[c];
        p.lifts[y * KEEPS + x] = out[c] - h[c];
      }
      p.shown = shown;
    }
  }
  spare.push(W);
  store.set(name, p);
  return p;
}
/** THE LAND'S BONES: from so little rain for its warmth on land is dry, and with so little all dry; from how much water on (square metres of full rain) a brook cuts into a dry table, and from how much it is water that the beds keep off. */
const DRY_FROM = 0.3;
const DRY_FULL = 0.13;
const TABLES = 14e6;
const WATERS = 5e6;
/** So many samples from a sea or a lake on they speak. */
const COASTAL = 10;
const ROCK = 1.5;
const RIBS = [830, 310, 130];
const RIBBED = 0.2;
/** A hard bed's cliff may stand so many times steeper again than other ground. */
const CLIFFS = 2;
/** THE LAND'S BONES: the same, on the whole of a sample. A ridge or a valley narrower than a sample is not seen in it, so a coarse level's ground can hold only so much less than the finer's: from here two fifths more at each level, or the finer land could not be as high as the coarser says. */
const FINER = 1.4;
/** The steepest that ground stands at each level (metres a metre): the finer the steeper. */
const STEEP = ACROSS.map((_, l) => clamp(0.4 + 0.06 * (l - FINEST), 0.4, 0.7));

/* ------------------------------------------------------------------ for whoever builds on it (PIECE.md, 7) */

/** A piece's true shape, in metres: how long each of the eight ways is (`DX`, `DY`), how much ground one sample is, and what a step of x samples along and y across is long: the root of `xx x x + 2 xy x y + yy y y`. Where `xy` isn't 0 the net lies askew. */
export type Shape = { far: Float64Array; area: number; xx: number; xy: number; yy: number };
export function shapeOf(name: number): Shape {
  const { l, a0, b0, side } = whereIs(name);
  const a = a0 + side / 2;
  const b = b0 + side / 2;
  const m = 1 + a * a + b * b;
  const unit = SIZE[l] * RADIUS;
  const [xx, yy, xy] = [(unit * unit * (1 + b * b)) / (m * m), (unit * unit * (1 + a * a)) / (m * m), (-unit * unit * a * b) / (m * m)];
  return { far: Float64Array.from(DX, (x, d) => Math.sqrt(xx * x * x + 2 * xy * x * DY[d] + yy * DY[d] * DY[d])), area: (unit * unit) / (m * Math.sqrt(m)), xx, xy, yy };
}

/** A piece's own land as it is read, its neighbours' say already in it: so it never changes again. */
export const OWN = CORE + 1;
/** Every piece that must be there first for `landOver`: itself and all that have a say on its own ground. */
export function neededFor(name: number): number[] {
  const { l, f, a0, b0, side } = whereIs(name);
  const found = new Set([name]);
  for (let y = 0; y <= CORE; y += 4) for (let x = 0; x <= CORE; x += 4) {
    if (x > BAND && y > BAND && x < CORE - BAND && y < CORE - BAND) continue;
    facePoint(f, a0 + (x / CORE) * side, b0 + (y / CORE) * side, P);
    const n = whoAt(l, P[0], P[1], P[2]);
    for (let k = 0; k < n; k += 1) found.add(WHO.name[k]);
  }
  return [...found];
}
/** Its 129 by 129 heights (metres; sample 0 is its first own one, 128 its neighbour's first), or null while one of `neededFor` isn't in. */
export function landOver(land: Land, name: number): Float32Array | null {
  const all = new Map<number, Above>();
  for (const n of neededFor(name)) {
    const p = aboveOf(land, n);
    if (p === undefined) return null;
    all.set(n, p);
  }
  const { l, f, a0, b0, side } = whereIs(name);
  const own = all.get(name) as Above;
  const out = new Float32Array(OWN * OWN);
  for (let y = 0; y < OWN; y += 1) for (let x = 0; x < OWN; x += 1) {
    if (x > BAND && y > BAND && x < CORE - BAND && y < CORE - BAND) {
      out[y * OWN + x] = own.h[(y + EDGE) * KEEPS + x + EDGE];
      continue;
    }
    facePoint(f, a0 + (x / CORE) * side, b0 + (y / CORE) * side, P);
    const n = whoAt(l, P[0], P[1], P[2]);
    let sum = 0;
    for (let k = 0; k < n; k += 1) sum += WHO.k[k] * read((all.get(WHO.name[k]) as Above).h, KEEPS, WHO.x[k], WHO.y[k]);
    out[y * OWN + x] = sum;
  }
  return out;
}

/** How wet the ground is, 0 to 1: by its height over its water (metres), the rain (0 to 1) and how steep it is (metres a metre). A bank is wet in a desert too, a flat holds what falls on it, a slope sheds it. */
export function wetness(up: number, rain: number, steep: number): number {
  const u = up > 0 ? up / 3 : 0;
  const bank = 1 / (1 + u * u);
  const falls = smooth(0.05, 0.85, rain);
  const has = 0.75 * falls + bank * (0.6 + 0.4 * falls) * (1 - 0.75 * falls);
  return clamp(has * (1 - 0.6 * smooth(0.08, 0.6, steep)), 0, 1);
}
