/**
 * WORLD LADDER (`docs/lanes/world-ladder/PIECE.md`): the land under COUNTRY, five levels of it, each four times finer than the one before, down to 6 m a sample. One law for all
 * five: THE FINER MAY ADD, NEVER OVERTURN. A river of the level above is a line that the finer land is laid round: its way, its water and its fall are told, and only the ground between the
 * rivers is worn anew. A piece reads its parents, the lakes and the sky, and nothing else: so two neighbours agree without ever seeing each other.
 *
 * All in metres, on a ball as large as the Earth (`RADIUS`): a world of another size is the same land at another scale.
 */
import { facePoint } from '../tiles';
import { hash32, snoise } from '../noise';
import { ACROSS, BAND, CORE, DEEPEST, EDGE, FINEST, GROWS as N, KEEPS, ON, PAD, SIZE, WHO, onFace, pieceAt, whereIs, whoAt, type Where } from './ball';
import { DX, DY, clamp, read, smooth } from './grid';
import { LAKE, lakeAt } from './lakes';
import { EVERY, SKIES, UPS, parentsOf, pieceSteps, type Land, type Piece } from './pieces';
import { SKY, skyAt } from './rough';

/** Metres to one height of the world's own land; and to a radian. */
export const METRES = 6100;
export const RADIUS = 6_371_000;
/** What kind of ground a sample is. */
export const GROUND = { SLOPE: 0, SEA: 1, LAKE: 2, BED: 3, FLOOR: 4, BROOK: 5 } as const;
/** From so many samples of land a river is handed down to the next level; and from so many it is called a brook here. */
export const HANDED = 4;
export const BROOK_FROM = 16;
/** Warmth and rain: so many a side, every so many samples. */
export const SKY_SIDE = 5;
export const SKY_EVERY = 40;

/** One piece, KEEPS samples a side: PIECE.md, 4. */
export type Deep = { name: number; h: Float32Array; water: Float32Array; rec: Uint8Array; ground: Uint8Array; up: Uint16Array; heat: Float32Array; wet: Float32Array };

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
export type Above = { name: number; h: Float32Array; water: Float32Array; rec: Uint8Array; ground: Uint8Array | null; up: Uint16Array; /** Metres to one of `up`. */ upTo: number; wet: Float32Array; side: number; every: number };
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
  const made: Above = { name: p.name, h, water, rec: p.rec, ground: null, up: p.up, upTo: METRES / UPS, wet: p.wet, side: SKIES, every: EVERY };
  countries.set(p, made);
  return made;
}
const ofDeep = (p: Deep): Above => ({ ...p, upTo: 0.1, side: SKY_SIDE, every: SKY_EVERY });
export function aboveOf(land: Land, name: number): Above | undefined {
  if (whereIs(name).l <= FINEST) {
    const p = land.kept.get(name);
    return p === undefined ? undefined : ofCountry(p);
  }
  const p = land.deep?.get(name);
  return p === undefined ? undefined : ofDeep(p);
}
const isSea = (p: Above, k: number): boolean => (p.ground === null ? p.h[k] <= 0 && p.rec[k] === 8 : p.ground[k] === GROUND.SEA);
/** The next sample down the water (-1: none in this piece). */
function down(p: Above, k: number): number {
  const d = p.rec[k];
  if (d > 7) return -1;
  const x = (k % KEEPS) + DX[d];
  const y = Math.floor(k / KEEPS) + DY[d];
  return x < 0 || y < 0 || x >= KEEPS || y >= KEEPS ? -1 : y * KEEPS + x;
}

/* ------------------------------------------------------------------ rivers as lines */

/** How far a line bends aside (samples of its own level) and over what length: by a noise fixed to the place, so that everybody has the same bend. */
const ASIDE = 0.34;
const LONG = 5;
const P = new Float64Array(3);
/** Where a river's line has its knot for sample `k`: half of the way there, the rest farther down, and a bend. Into `P`, on the ball (hardly off it). */
function knot(land: Land, p: Above, o: Where, k: number): void {
  const d = isSea(p, k) ? -1 : down(p, k);
  const next = d < 0 ? k : d;
  const e = down(p, next);
  const last = e < 0 ? next : e;
  const x = 0.5 * (k % KEEPS) + 0.35 * (next % KEEPS) + 0.15 * (last % KEEPS);
  const y = 0.5 * Math.floor(k / KEEPS) + 0.35 * Math.floor(next / KEEPS) + 0.15 * Math.floor(last / KEEPS);
  facePoint(o.f, o.a0 + ((x - EDGE) / CORE) * o.side, o.b0 + ((y - EDGE) / CORE) * o.side, P);
  if (d < 0) return;
  const s = SIZE[o.l];
  const wave = 1 / (s * LONG);
  const [a, b, c] = [P[0] * wave, P[1] * wave, P[2] * wave];
  P[0] += ASIDE * s * snoise(land.w.warpNoise, a, b, c);
  P[1] += ASIDE * s * snoise(land.w.contNoise, a, b, c);
  P[2] += ASIDE * s * snoise(land.w.ridgeNoise, a, b, c);
}
/** ...and how high it runs there: as the next sample down does, so it only falls. */
const knotHeight = (p: Above, k: number): number => {
  const d = down(p, k);
  return Math.max(LEAST, p.h[d < 0 ? k : d]);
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

/** What a sample of land is worth in water there: square metres times rain. */
function oneAt(p: Above, o: Where, x: number, y: number): number {
  const a = o.a0 + ((x - EDGE) / CORE) * o.side;
  const b = o.b0 + ((y - EDGE) / CORE) * o.side;
  const m = 1 + a * a + b * b;
  const s = SIZE[o.l] * RADIUS;
  return ((s * s) / (m * Math.sqrt(m))) * (DEW + read(p.wet, p.side, x / p.every, y / p.every));
}

/** A piece's rivers as lines (PIECE.md, 5): x0, y0, z0, x1, y1, z1, water, floor; every one with at least so many samples of land. */
export const STRETCH = 8;
export function riversOf(land: Land, name: number, least = HANDED): Float64Array {
  const p = aboveOf(land, name);
  if (p === undefined) return new Float64Array(0);
  const o = whereIs(name);
  const out: number[] = [];
  const at = (k: number): void => {
    knot(land, p, o, k);
    onFace(o.f, P[0], P[1], P[2]);
    out.push(((ON[0] - o.a0) / o.side) * CORE + EDGE, ((ON[1] - o.b0) / o.side) * CORE + EDGE, isSea(p, k) ? 0 : knotHeight(p, k));
  };
  for (let k = 0; k < KEEPS * KEEPS; k += 1) {
    const d = down(p, k);
    if (d < 0 || isSea(p, k) || p.water[k] < least * oneAt(p, o, k % KEEPS, Math.floor(k / KEEPS))) continue;
    at(k);
    const floor = floorOf(land, p.water[k], P[0], P[1], P[2]);
    at(d);
    out.push(p.water[k], floor);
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
const ROUGH_STEEP = 0.3;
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
const CREEP = 0.1;
/** How a floor rises from its river to its foot, and its sides from there. */
const FLOOR_RISE = 0.006;
const SIDES = 0.5;
/** The banks of a river handed down stand over it by this much of a sample. */
const BANK = 0.002;
/** A river that breaks off is led on to water no farther than this (samples). */
const BRIDGES = 16;
/** Climbing by this share of a sample is as far as going a sample on; and how wide a pool is where a river finds no water at all. */
const DAMS = 0.004;
const POOL = 2;
/** Two rivers join within so many stretches or they don't join here. */
const JOINS = 12;

type Stretch = { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; water: number; id: number; next: number; floor: number; sea: boolean };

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
  const above = new Map(names.map((n) => [n, aboveOf(land, n) as Above]));
  const { w } = land;
  const W = spare.pop() ?? makeWork();
  const { h, from, old, full, floor, bed, area, to, order, own, fixed, flat, like, at } = W;

  // Its samples' size: over a cube's face they lie askew, and closer toward a corner.
  const am = a0 + side / 2;
  const bm = b0 + side / 2;
  const mm = 1 + am * am + bm * bm;
  const unit = SIZE[l] * RADIUS;
  const [ee, gg, ff] = [(1 + bm * bm) / (mm * mm), (1 + am * am) / (mm * mm), (-am * bm) / (mm * mm)];
  const apart = (x: number, y: number): number => unit * Math.sqrt(ee * x * x + 2 * ff * x * y + gg * y * y);
  const far = Float64Array.from(DX, (x, d) => apart(x, DY[d]));
  const ground = (unit * unit) / (mm * Math.sqrt(mm));
  const cell = Math.sqrt(ground);
  const wide = cell * STEPS;

  /* 1. the land above, read smoothly; and what lies there */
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
        if (over.ground !== null && over.ground[Math.round(v) * KEEPS + Math.round(u)] === GROUND.FLOOR) flat[c] = 2;
        continue;
      }
      const n = whoAt(l - 1, P[0], P[1], P[2]);
      let sum = 0;
      for (let k = 0; k < n; k += 1) {
        const o = above.get(WHO.name[k]);
        // (`parentsOf` names every one that has a say: one missing would be a fault, and is told as one.)
        if (o === undefined) throw new Error('a parent that nobody named');
        sum += WHO.k[k] * curved(o.h, WHO.x[k], WHO.y[k]);
        if (k === 0 && o.ground !== null && o.ground[Math.round(WHO.y[0]) * KEEPS + Math.round(WHO.x[0])] === GROUND.FLOOR) flat[c] = 2;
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
  const rainAt = (c: number): number => DEW + read(wet, SKY_SIDE, ((c % N) - PAD + EDGE) / SKY_EVERY, (Math.floor(c / N) - PAD + EDGE) / SKY_EVERY);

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
    h[c] = Math.max(LEAST, from[c] + (ROUGH + ROUGH_STEEP * Math.min(steep, 0.5)) * wide * v * smooth(0, 0.01 * wide, from[c]) * (flat[c] === 2 ? 0.1 : 1));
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
    const same = o.f === f;
    // (On one face only the rows that run near.)
    const reach = 11;
    const row = (v: number, base: number, more: number): number => clamp(Math.floor(((v - base) / o.side) * CORE) + EDGE + more, EDGE, EDGE + CORE);
    const margin = (PAD / CORE) * side;
    const [x0, x1] = same ? [row(a0 - margin, o.a0, -reach), row(a0 + side + margin, o.a0, reach)] : [EDGE, EDGE + CORE];
    const [y0, y1] = same ? [row(b0 - margin, o.b0, -reach), row(b0 + side + margin, o.b0, reach)] : [EDGE, EDGE + CORE];
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
      const k = y * KEEPS + x;
      const d = down(p, k);
      if (d < 0 || isSea(p, k) || p.water[k] < HANDED * oneAt(p, o, x, y)) continue;
      if (!same) {
        facePoint(o.f, o.a0 + ((x - EDGE) / CORE) * o.side, o.b0 + ((y - EDGE) / CORE) * o.side, P);
        onOurs();
        if (!(spot[0] > -48 && spot[1] > -48 && spot[0] < N + 48 && spot[1] < N + 48)) continue;
      }
      knot(land, p, o, k);
      const wideFloor = floorOf(land, p.water[k], P[0], P[1], P[2]);
      onOurs();
      const [sx, sy] = [spot[0], spot[1]];
      knot(land, p, o, d);
      onOurs();
      const sea = isSea(p, d);
      byId.set(idOf(o, k), list.length);
      list.push({ x0: sx, y0: sy, z0: knotHeight(p, k), x1: spot[0], y1: spot[1], z1: sea ? LEAST : knotHeight(p, d), water: p.water[k], id: idOf(o, k), next: idOf(o, d), floor: wideFloor, sea });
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
  const path = new Int32Array(64);
  const lay = (n: number): void => {
    const r = list[n];
    laid[n] = 1;
    const ax = Math.round(r.x0);
    const ay = Math.round(r.y0);
    const bx = Math.round(r.x1);
    const by = Math.round(r.y1);
    const steps = Math.min(63, Math.max(Math.abs(bx - ax), Math.abs(by - ay)));
    let end = steps;
    for (let q = 0; q <= steps; q += 1) {
      const t = steps === 0 ? 0 : q / steps;
      const x = Math.round(ax + (bx - ax) * t);
      const y = Math.round(ay + (by - ay) * t);
      path[q] = x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
      const c = path[q];
      if (c < 0 || (own[c] < 0 && fixed[c] !== GROUND.SEA)) continue;
      end = q;
      if (own[c] >= 0 && own[c] !== n && !joins(n, own[c])) {
        TOLD.strays += 1;
        TOLD.strayWater = Math.max(TOLD.strayWater, r.water);
      }
      break;
    }
    // (From its lower end up, so that each sample's next is there, and none lies lower than that.)
    const met = path[end] >= 0 && (own[path[end]] >= 0 || fixed[path[end]] === GROUND.SEA);
    for (let q = met ? end - 1 : steps; q >= 0; q -= 1) {
      const c = path[q];
      if (c < 0) continue;
      const next = q < steps ? path[q + 1] : -1;
      const z = r.z0 + (r.z1 - r.z0) * (steps === 0 ? 0 : q / steps);
      const under = next < 0 || fixed[next] === GROUND.SEA ? LEAST : bed[next];
      own[c] = n;
      to[c] = next;
      const lake = fixed[c] === GROUND.LAKE;
      bed[c] = lake ? Math.max(h[c], under) : Math.max(z, under);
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
  // (Where two COUNTRY pieces each tell of a river in their own way it may break off at their joint, and a little before a coast that lies otherwise in the finer land: it goes on to the nearest water that isn't its own.)
  TOLD.ends = 0;
  let mended = false;
  const ends: number[] = [];
  for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) if (own[y * N + x] >= 0 && to[y * N + x] < 0) ends.push(y * N + x);
  ends.sort((a, b) => area[b] - area[a] || a - b);
  for (const c of ends) {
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
        if (fixed[n] === GROUND.SEA) return n;
      }
      return -1;
    };
    let goal = -1;
    let least = BRIDGES + 0.5;
    for (let b = Math.max(1, y - BRIDGES); b <= Math.min(N - 2, y + BRIDGES); b += 1) for (let a = Math.max(1, x - BRIDGES); a <= Math.min(N - 2, x + BRIDGES); a += 1) {
      const q = b * N + a;
      const d = Math.sqrt((a - x) * (a - x) + (b - y) * (b - y));
      if (d >= least || mine[q] === 1 || (own[q] < 0 && fixed[q] !== GROUND.SEA)) continue;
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
    mended = true;
    const gx = goal % N;
    const gy = (goal - gx) / N;
    const steps = Math.max(Math.abs(gx - x), Math.abs(gy - y));
    let last = c;
    for (let q = 1; q <= steps; q += 1) {
      const n = Math.round(y + ((gy - y) * q) / steps) * N + Math.round(x + ((gx - x) * q) / steps);
      to[last] = n;
      if (own[n] >= 0 || fixed[n] === GROUND.SEA) break;
      own[n] = own[c];
      area[n] = area[c];
      bed[n] = fixed[n] === GROUND.LAKE ? h[n] : bed[c];
      if (fixed[n] !== GROUND.LAKE) fixed[n] = GROUND.BED;
      last = n;
      to[n] = -1;
    }
  }
  // (What was joined on may lie higher than the end that came to it: then the river stands higher to there.)
  if (mended) {
    const done = W.seen.fill(0);
    const way: number[] = [];
    for (let c = 0; c < N * N; c += 1) {
      if (own[c] < 0 || done[c] === 1) continue;
      way.length = 0;
      let n = c;
      while (n >= 0 && own[n] >= 0 && done[n] === 0) {
        done[n] = 1;
        way.push(n);
        n = to[n];
      }
      for (let k = way.length - 1; k >= 0; k -= 1) {
        const next = to[way[k]];
        if (next >= 0 && own[next] >= 0 && bed[next] > bed[way[k]]) bed[way[k]] = bed[next];
      }
    }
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
  /** How many samples of each block may move (0: a shore's, whose heights are given; and one where this level lays a floor: that is what it adds, and nothing beside it is heaped up for it). */
  const loose = new Uint8Array(BLOCKS * BLOCKS);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (fixed[y * N + x] === 0) loose[(y >> 2) * BLOCKS + (x >> 2)] += 1;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (fixed[y * N + x] === GROUND.SEA || fixed[y * N + x] === GROUND.LAKE || flat[y * N + x] === 1) loose[(y >> 2) * BLOCKS + (x >> 2)] = 0;
  const hold = (much: number): void => {
    means(h, gave);
    for (let k = 0; k < gave.length; k += 1) gave[k] = loose[k] === 0 ? 0 : (((says[k] - gave[k]) * STEPS * STEPS) / Math.max(5, loose[k])) * much;
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const c = y * N + x;
      if (fixed[c] !== 0 || flat[c] === 1) continue;
      h[c] = Math.max(LEAST, h[c] + read(gave, BLOCKS, (x - 1.5) / STEPS, (y - 1.5) / STEPS));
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
  for (let round = 0; round < ROUNDS; round += 1) {
    const got = flow(W, far);
    gather(got);
    yield;
    for (let k = 0; k < got; k += 1) {
      const c = order[k];
      const n = to[c];
      if (n < 0) continue;
      let d = 0;
      while (STEP[d] !== n - c) d += 1;
      const cut = (CUTS * Math.sqrt(area[c]) * smooth(0, 3 * ground, area[c])) / far[d];
      const base = Math.max(0, h[n]);
      const v = (Math.max(h[c], full[c]) + cut * base) / (1 + cut);
      const most = base + STEEP[l] * far[d];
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
  for (let k = 0; k < 8; k += 1) {
    hold(1);
    settle();
  }
  yield;

  /* 6. its water, and nothing climbs */
  const got = flow(W, far);
  for (let k = 0; k < got; k += 1) if (full[order[k]] > h[order[k]]) h[order[k]] = full[order[k]];
  gather(got);
  yield;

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
  for (let y = 0; y < KEEPS; y += 1) for (let x = 0; x < KEEPS; x += 1) {
    const c = (y + cut) * N + x + cut;
    const k = y * KEEPS + x;
    p.h[k] = h[c];
    p.water[k] = area[c];
    const n = to[c];
    let d = 8;
    if (fixed[c] !== GROUND.SEA && (fixed[c] !== GROUND.LAKE || own[c] >= 0) && n >= 0) {
      d = 0;
      while (d < 8 && STEP[d] !== n - c) d += 1;
      const [a, b] = [x + (DX[d] ?? 0), y + (DY[d] ?? 0)];
      if (a < 0 || b < 0 || a >= KEEPS || b >= KEEPS) d = 8;
    }
    p.rec[k] = d;
    p.ground[k] = fixed[c] !== 0 ? fixed[c] : flat[c] !== 0 ? GROUND.FLOOR : area[c] >= brook * rainAt(c) ? GROUND.BROOK : GROUND.SLOPE;
    p.up[k] = clamp(Math.floor((h[c] - base[c]) * 10 + 0.5), 0, 65535);
  }
  spare.push(W);
  store.set(name, p);
  return p;
}
/** The steepest that ground stands at each level (metres a metre): the finer the steeper. */
const STEEP = ACROSS.map((_, l) => clamp(0.4 + 0.06 * (l - FINEST), 0.4, 0.7));
