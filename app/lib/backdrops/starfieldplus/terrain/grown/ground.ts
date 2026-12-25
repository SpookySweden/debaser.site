/**
 * THE GROUND THE TILES READ (`../tiles.ts` `landUnder`): the grown land at a place as a picture of a given fineness needs it, with its slope, and what river runs there.
 *
 * Read by a smooth curve through the samples (a quadratic spline, nine of them), so that a slope never shows the grid it was grown on. A finer land comes in where it is kept; toward a
 * neighbour that is not in yet it goes out again over `FADE` samples, so that no joint between a fine and a coarse piece is a line in the picture. Nothing is grown by asking.
 */
import { snoise } from '../noise';
import { OUT, sampleBare, type World } from '../planet';
import { faceOf, facePoint, FA, GROWN_FINE, UNDER } from '../tiles';
import { ACROSS, CORE, EDGE, FINEST, KEEPS, NET, SIZE, WHO, cellAt, faceIn, netAt, onNet, pieceAt, whereIs, whoAt } from './ball';
import { RIVERS_FROM, levelFor } from './ask';
import { LAKE, lakeAt } from './lakes';
import { DOOR as DEEP } from './deep-switch';
import { BEFORE, FAN, NOWHERE, fanAt, landed } from './deltas';
import { DRY, FALLEN, LIP, fallAt, floorShare } from './seas';
import { read, smooth } from './grid';
import { tongueUnder } from './ice';
import { DRAWN, SOFT, bedsOf, drawn, rockAt, type Rock } from './strata';
import { BROADS, LINES, type Land, type Piece, type WorldLand } from './pieces';

/** Where a neighbour is missing a piece's say begins so many samples inside its side, and is whole at so many. */
const FADE_FROM = 3;
const FADE = 44;
/** The whole world's net with a rim of its neighbours' cells, face by face: read as a piece is. */
const RIM = 2;
const WIDE = NET + 2 * RIM;

/** What is read, summed: height, and its slope over the ball. */
export const S = new Float64Array(4);
/** ...and how much of its beds the land shows there, and that one's slope (`Piece.shown`). */
const SHOWN = new Float64Array(4);
const P = new Float64Array(3);

/** Each face's outward, right and up. */
const AXES = Array.from({ length: 6 }, (_, f) => {
  const at = (a: number, b: number): number[] => {
    facePoint(f, a, b, P);
    return [...P];
  };
  const out = at(0, 0);
  return [out, at(1, 0).map((v, k) => Math.round(v * Math.SQRT2 - out[k])), at(0, 1).map((v, k) => Math.round(v * Math.SQRT2 - out[k]))].flat();
});

/** A square of samples `g` (`n` a side, from `o` on) read at (u, v) by the spline, `share` of it into `S`; `to` samples to one of the face's plane, on face `f` at the unit point (x, y, z). */
export function curve(g: Float32Array, o: number, n: number, u: number, v: number, to: number, f: number, x: number, y: number, z: number, share: number): void {
  const most = n - 2;
  let i = Math.floor(u + 0.5);
  let j = Math.floor(v + 0.5);
  i = i < 1 ? 1 : i > most ? most : i;
  j = j < 1 ? 1 : j > most ? most : j;
  const s = u - i;
  const t = v - j;
  const a0 = 0.5 * (0.5 - s) * (0.5 - s);
  const a1 = 0.75 - s * s;
  const a2 = 0.5 * (0.5 + s) * (0.5 + s);
  const b0 = 0.5 * (0.5 - t) * (0.5 - t);
  const b1 = 0.75 - t * t;
  const b2 = 0.5 * (0.5 + t) * (0.5 + t);
  const k = o + j * n + i;
  const r0 = g[k - n - 1] * a0 + g[k - n] * a1 + g[k - n + 1] * a2;
  const r1 = g[k - 1] * a0 + g[k] * a1 + g[k + 1] * a2;
  const r2 = g[k + n - 1] * a0 + g[k + n] * a1 + g[k + n + 1] * a2;
  const d0 = g[k - n - 1] * (s - 0.5) - g[k - n] * 2 * s + g[k - n + 1] * (s + 0.5);
  const d1 = g[k - 1] * (s - 0.5) - g[k] * 2 * s + g[k + 1] * (s + 0.5);
  const d2 = g[k + n - 1] * (s - 0.5) - g[k + n] * 2 * s + g[k + n + 1] * (s + 0.5);
  const du = (d0 * b0 + d1 * b1 + d2 * b2) * to * share;
  const dv = (r0 * (t - 0.5) - r1 * 2 * t + r2 * (t + 0.5)) * to * share;
  S[0] += (r0 * b0 + r1 * b1 + r2 * b2) * share;
  // (From the face's plane to the ball: a place on it is (right / outward, up / outward).)
  const e = AXES[f];
  const out = x * e[0] + y * e[1] + z * e[2];
  const a = (x * e[3] + y * e[4] + z * e[5]) / out;
  const b = (x * e[6] + y * e[7] + z * e[8]) / out;
  S[1] += (du * (e[3] - a * e[0]) + dv * (e[6] - b * e[0])) / out;
  S[2] += (du * (e[4] - a * e[1]) + dv * (e[7] - b * e[1])) / out;
  S[3] += (du * (e[5] - a * e[2]) + dv * (e[8] - b * e[2])) / out;
}

/** The whole world's coarse land made ready to be read: its net with rims, and its great rivers as lines on the ball. */
type Ready = { h: Float32Array; /** The tilt of the beds in its rock (`strata.ts`; null: none). */ tilt: Float32Array | null; lines: Float64Array; near: Map<number, number[]> };
/** Numbers to a line: from (x, y, z), to (x, y, z), its water, its cell. */
const LINE = 8;
const readied = new WeakMap<WorldLand, Ready>();
/** Water in radians of ground squared, times rain (`pieces.ts`): what a REGION piece needs to draw a river, and what counts as a great one. */
export const UNIT = 1300 * 2.35e-4 * 2.35e-4;
export const GREAT = 40 * UNIT;
/** Half a river's width for its water (radians), true in size at every fineness; `pieces.ts` has lines in samples: what one of them is, at each. */
const THIN = 0.34 * SIZE[2];
export const widthOf = (water: number): number => {
  const r = Math.sqrt(water / (2.5 * UNIT));
  return THIN * Math.sqrt(r) * Math.sqrt(Math.sqrt(r));
};
export const PER = [0, 1.47 * 0.45 * SIZE[2], 0.45 * SIZE[2]];
/** Its bends, as `beds.ts` has them, so that a river is where the finer land will have it. */
const ASIDE = 0.55;
const LONG = 5;

function readyOf(land: Land, world: WorldLand): Ready {
  const had = readied.get(world);
  if (had !== undefined) return had;
  const h = new Float32Array(6 * WIDE * WIDE);
  const tilt = world.tilt === undefined ? null : new Float32Array(h.length);
  for (let f = 0; f < 6; f += 1) {
    for (let y = 0; y < WIDE; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        facePoint(f, ((x - RIM + 0.5) / NET) * 2 - 1, ((y - RIM + 0.5) / NET) * 2 - 1, P);
        const c = cellAt(P[0], P[1], P[2]);
        const k = (f * WIDE + y) * WIDE + x;
        h[k] = world.h[c] + (world.ice === undefined ? 0 : world.ice[c]);
        if (tilt !== null) tilt[k] = (world.tilt as Float32Array)[c];
      }
    }
  }
  const { w } = land;
  const { rec, area, at } = world;
  const s = SIZE[0];
  const wave = 1 / (s * LONG);
  const eased = (c: number): number[] => {
    const own = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
    if (world.h[c] <= 0) return own;
    const d = rec[c] < 0 ? c : rec[c];
    const e = rec[d] < 0 ? d : rec[d];
    const q = own.map((v, k) => v * 0.5 + at[d * 3 + k] * 0.35 + at[e * 3 + k] * 0.15);
    const [a, b, g] = q.map((v) => v * wave);
    return [q[0] + ASIDE * s * snoise(w.warpNoise, a, b, g), q[1] + ASIDE * s * snoise(w.contNoise, a, b, g), q[2] + ASIDE * s * snoise(w.ridgeNoise, a, b, g)];
  };
  const list: number[] = [];
  const near = new Map<number, number[]>();
  for (let c = 0; c < area.length; c += 1) {
    if (area[c] < GREAT || rec[c] < 0 || world.h[c] <= 0) continue;
    const from = eased(c);
    const to = eased(rec[c]);
    const n = list.length / LINE;
    list.push(...from, ...to, area[c], c);
    const met = new Set<number>();
    for (let k = 0; k <= 4; k += 1) {
      const m = from.map((v, i) => v + ((to[i] - v) * k) / 4);
      faceOf(m[0], m[1], m[2]);
      const [f, a, b] = FA;
      for (let y = -1; y <= 1; y += 1) {
        for (let x = -1; x <= 1; x += 1) {
          facePoint(f, a + (x * 2) / NET, b + (y * 2) / NET, P);
          met.add(cellAt(P[0], P[1], P[2]));
        }
      }
    }
    for (const m of met) {
      const l = near.get(m);
      if (l === undefined) near.set(m, [n]);
      else l.push(n);
    }
  }
  const made = { h, tilt, lines: Float64Array.from(list), near };
  readied.set(world, made);
  return made;
}

/** A great one is drawn from samples so wide apart on (radians), and one with more water from farther off. */
export const GREAT_FROM = 0.008;
/** The great river nearest a place on the whole world's land: how far off its middle runs and how wide it is, into `UNDER`. */
function greatRiver(r: Ready, x: number, y: number, z: number, wide: number): void {
  const { lines } = r;
  const list = r.near.get(cellAt(x, y, z));
  if (list === undefined) return;
  // (From far out only the greatest: as many as can be told apart.)
  const least = GREAT * Math.max(1, (wide / GREAT_FROM) * (wide / GREAT_FROM));
  for (const n of list) {
    const o = n * LINE;
    if (lines[o + 6] < least) continue;
    const [ax, ay, az] = [lines[o], lines[o + 1], lines[o + 2]];
    const [lx, ly, lz] = [lines[o + 3] - ax, lines[o + 4] - ay, lines[o + 5] - az];
    let t = ((x - ax) * lx + (y - ay) * ly + (z - az) * lz) / (lx * lx + ly * ly + lz * lz || 1e-12);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const [ex, ey, ez] = [x - ax - lx * t, y - ay - ly * t, z - az - lz * t];
    const off = Math.sqrt(ex * ex + ey * ey + ez * ez);
    if (off < UNDER[4]) {
      UNDER[4] = off;
      UNDER[5] = widthOf(lines[o + 6]);
      RUNS.l = 0;
      RUNS.at = lines[o + 7];
    }
  }
}

/** The pieces round a piece: left, right, below, above, then the corners. */
const ROUND = new Map<number, Float64Array>();
function roundOf(name: number): Float64Array {
  let list = ROUND.get(name);
  if (list !== undefined) return list;
  const { l, f, a0, b0, side } = whereIs(name);
  const past = side * 0.02;
  const [a, b] = [[a0 - past, a0 + side / 2, a0 + side + past], [b0 - past, b0 + side / 2, b0 + side + past]];
  list = Float64Array.from([[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]], ([i, j]) => {
    facePoint(f, a[i], b[j], P);
    return pieceAt(l, P[0], P[1], P[2]);
  });
  if (ROUND.size > 4000) ROUND.clear();
  ROUND.set(name, list);
  return list;
}
/** How much say a fineness has at a place in its piece `name`, (u, v) from the corner of its own ground: 1, and toward a side where the neighbour is missing less and less, to none. */
export function sayOf(kept: ReadonlyMap<number, unknown>, name: number, u: number, v: number): number {
  const left = u < FADE;
  const right = u > CORE - FADE;
  const low = v < FADE;
  const high = v > CORE - FADE;
  if (!left && !right && !low && !high) return 1;
  const list = roundOf(name);
  let far = FADE;
  if (left && !kept.has(list[0])) far = Math.min(far, u);
  if (right && !kept.has(list[1])) far = Math.min(far, CORE - u);
  if (low && !kept.has(list[2])) far = Math.min(far, v);
  if (high && !kept.has(list[3])) far = Math.min(far, CORE - v);
  if (left && low && !kept.has(list[4])) far = Math.min(far, Math.max(u, v));
  if (right && low && !kept.has(list[5])) far = Math.min(far, Math.max(CORE - u, v));
  if (left && high && !kept.has(list[6])) far = Math.min(far, Math.max(u, CORE - v));
  if (right && high && !kept.has(list[7])) far = Math.min(far, Math.max(CORE - u, CORE - v));
  return smooth(FADE_FROM, FADE, far);
}

/** Two pieces' rivers are one where they lie within so many samples. And a line's middle, read between samples, is too low by up to this much: given back, or a thin river has gaps. */
const AGREE = 1.2;
const BLUNT = 0.35;
/** A height is so many metres (deep.ts METRES): what a piece's bones are told in. */
const BONED_IN = 6100;
/** Ice so thick is a body of ice (heights). */
const ICED = 0.012;
/**
 * The river `UNDER` was last told of, for `banks.ts`: the fineness it was read from; the piece and the place in it (samples), and how far inside a great river that is there
 * (samples), or (0, the whole world's land) the net's cell it comes from.
 */
export const RUNS = { l: 0, at: 0, u: 0, v: 0, great: -1e9, /** WORLD LADDER draws a river as wide as it is: half as wide as COUNTRY has it, for who lives by it (0: as `UNDER` says). */ broad: 0 };
/** A line field read between its samples. */
const lineAt = (g: Int8Array | Uint8Array, u: number, v: number): number => {
  const i = u | 0;
  const j = v | 0;
  const s = u - i;
  const t = v - j;
  const k = j * KEEPS + i;
  return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + KEEPS] * (1 - s) + g[k + KEEPS + 1] * s) * t;
};

/** Up to this much of the way from the last water to the old shore a floor lies as the world's own does, and from this much on as it was grown. */
const AS_OWN = 0.3;
const AS_GROWN = 0.7;
/** (Water deeper than this is no matter of a shore.) */
const WELL_UNDER = 0.4;
/** THE SEAS THAT SHRINK: a dried floor falls to its last water far more gently than the water's bed goes on under it, and read by a curve through samples that line ran in teeth. So by the water the floor is the world's own, as fine as it is looked at. */
function byLastWater(w: World, x: number, y: number, z: number, wide: number): void {
  if (w.seas === undefined || !fallAt(w.seas, x, y, z, false) || FALLEN[1] < 0.5) return;
  const h = sampleBare(w, x, y, z, wide > GROWN_FINE ? wide : GROWN_FINE, true);
  const k = floorShare(w) * smooth(LIP * AS_GROWN, LIP * AS_OWN, h);
  // (No water where the world's own floor is dry: between two samples the curve dips after a steep bank.)
  if (h > DRY && UNDER[0] < DRY) UNDER[0] = DRY;
  if (k <= 0) return;
  UNDER[0] += (h - UNDER[0]) * k;
  for (let m = 1; m < 4; m += 1) UNDER[m] += (OUT[m] - UNDER[m]) * k;
  UNDER[17] += (Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]) - UNDER[17]) * k;
}

/** DELTAS: what a great river has built at its mouth, laid on the grown land; its arms are rivers as the others are. */
function onDelta(w: World, x: number, y: number, z: number, wide: number): void {
  if (!fanAt(w, x, y, z, wide)) return;
  // (On land that was sea no other river runs: its line went on over the water.)
  if (FAN[0] > 0 && UNDER[0] <= 0) UNDER[5] = 0;
  for (let m = 0; m < 4; m += 1) BEFORE[m] = UNDER[m];
  UNDER[0] = landed(UNDER[0], UNDER, 1, true);
  if (FAN[6] > 0 && (UNDER[5] <= 0 || FAN[5] - FAN[6] < UNDER[4] - UNDER[5])) {
    UNDER[4] = FAN[5];
    UNDER[5] = FAN[6];
  }
  // (The beds in the rock have made none of its slope.)
  if (UNDER[0] !== BEFORE[0]) UNDER[17] = Math.sqrt(UNDER[1] * UNDER[1] + UNDER[2] * UNDER[2] + UNDER[3] * UNDER[3]);
}

/** Whether a fineness has all the say at a place: its own piece is kept, and no neighbour missing near by. */
function hasAll(kept: ReadonlyMap<number, Piece>, l: number, x: number, y: number, z: number): boolean {
  whoAt(l, x, y, z);
  const own = kept.get(WHO.name[0]);
  return own !== undefined && sayOf(kept, own.name, WHO.x[0] - EDGE, WHO.y[0] - EDGE) >= 1;
}

/** The grown land under a unit point, seen with samples `wide` radians apart, into `UNDER` (tiles.ts); false where this world has none yet. */
export function groundAt(land: Land, x: number, y: number, z: number, wide: number): boolean {
  const { world, kept } = land;
  if (land.w.deltas !== undefined) FAN[0] = NOWHERE;
  if (world === null) return false;
  const ready = readyOf(land, world);
  const want = levelFor(wide);
  // (Where a finer land has the whole say, what lies under it is not read at all: `from` is the first that has.)
  const from = want >= FINEST && wide <= RIVERS_FROM[FINEST] && hasAll(kept, FINEST, x, y, z) ? FINEST : want >= 1 && hasAll(kept, 1, x, y, z) ? 1 : 0;
  faceOf(x, y, z);
  S[0] = S[1] = S[2] = S[3] = 0;
  if (from === 0) curve(ready.h, FA[0] * WIDE * WIDE, WIDE, ((FA[1] + 1) / 2) * NET - 0.5 + RIM, ((FA[2] + 1) / 2) * NET - 0.5 + RIM, NET / 2, FA[0], x, y, z, 1);
  UNDER[0] = S[0];
  UNDER[1] = S[1];
  UNDER[2] = S[2];
  UNDER[3] = S[3];
  UNDER[4] = 9;
  UNDER[5] = 0;
  UNDER[6] = from > 1 ? from - 1 : 0;
  SHOWN[0] = SHOWN[1] = SHOWN[2] = SHOWN[3] = 0;
  UNDER[7] = UNDER[8] = UNDER[9] = 0;
  UNDER[11] = 9;
  UNDER[10] = world.sky === undefined ? 0 : 1;
  if (from === 0 && world.ice !== undefined && world.bal !== undefined) {
    netAt(x, y, z);
    UNDER[7] = onNet(world.ice);
    UNDER[8] = onNet(world.bal);
  }
  if (world.flow !== undefined) tongueUnder(world, x, y, z, wide);
  let seen = 0;
  for (let l = from > 1 ? from : 1; l <= FINEST && want > l - 1; l += 1) {
    const n = whoAt(l, x, y, z);
    const own = kept.get(WHO.name[0]);
    if (own === undefined) break;
    let t = sayOf(kept, own.name, WHO.x[0] - EDGE, WHO.y[0] - EDGE);
    if (want < l) t *= want - l + 1;
    if (t <= 0) continue;
    S[0] = S[1] = S[2] = S[3] = 0;
    let all = 0;
    for (let k = 0; k < n; k += 1) if (kept.has(WHO.name[k])) all += WHO.k[k];
    let river = -1e9;
    let agree = 0;
    let half = 0;
    let ice = 0;
    let bal = 0;
    let lake = 0;
    let its = 0;
    // (COUNTRY has all its rivers from where it draws them at all: with its great ones alone, one that REGION had drawn from afar was gone as one came nearer.)
    const far = l < FINEST && wide > SIZE[l] * 1.3;
    for (let k = 0; k < n; k += 1) {
      const p = kept.get(WHO.name[k]);
      if (p === undefined) continue;
      // (THE LAND'S BONES: the piece as finer land grows from it, or one stood on other ground from afar than the ladder has there. Its cuts are in it.)
      if (p.bone !== undefined) curve(p.bone, 0, KEEPS, WHO.x[k], WHO.y[k], (CORE * ACROSS[l]) / 2, faceIn(p.name), x, y, z, WHO.k[k] / all / BONED_IN);
      else curve(p.top ?? p.h, 0, KEEPS, WHO.x[k], WHO.y[k], (CORE * ACROSS[l]) / 2, faceIn(p.name), x, y, z, WHO.k[k] / all);
      if (p.bone === undefined && p.cut !== undefined) curve(p.cut, 0, KEEPS, WHO.x[k], WHO.y[k], (CORE * ACROSS[l]) / 2, faceIn(p.name), x, y, z, -WHO.k[k] / all);
      if (p.ice !== undefined && p.bal !== undefined) {
        ice += (read(p.ice, KEEPS, WHO.x[k], WHO.y[k]) * WHO.k[k]) / all;
        bal += (read(p.bal, KEEPS, WHO.x[k], WHO.y[k]) * WHO.k[k]) / all;
      } else bal -= WHO.k[k] / all;
      // (A lake is as high as whoever has it says: two that are one have one height.)
      if (p.level !== undefined) {
        lake = Math.max(lake, p.level[Math.floor(WHO.y[k] + 0.5) * KEEPS + Math.floor(WHO.x[k] + 0.5)]);
      }
      // (A river is where any of those who have a say has it: two that lie a sample apart are one there, not a thinner one between.)
      const inside = lineAt(far ? p.great : p.line, WHO.x[k], WHO.y[k]) / LINES;
      const broad = lineAt(p.broad, WHO.x[k], WHO.y[k]) / BROADS;
      if (inside > -AGREE) agree += WHO.k[k] / all;
      if ((inside > river && broad > 0) || river < -1e8) {
        river = inside;
        half = broad;
        its = k;
      }
    }
    for (let k = 0; k < 4; k += 1) {
      UNDER[k] += (S[k] - UNDER[k]) * t;
      S[k] = 0;
    }
    // (Its beds: only the finest land has them. Seen from where that is not looked at they are under a cell.)
    if (l === FINEST && ready.tilt !== null) {
      for (let k = 0; k < n; k += 1) {
        const p = kept.get(WHO.name[k]);
        if (p?.shown !== undefined) curve(p.shown, 0, KEEPS, WHO.x[k], WHO.y[k], (CORE * ACROSS[l]) / 2, faceIn(p.name), x, y, z, (WHO.k[k] / all) * t);
      }
      SHOWN.set(S);
    }
    UNDER[6] += t;
    UNDER[7] += (ice - UNDER[7]) * t;
    UNDER[8] += (bal - UNDER[8]) * t;
    if (t >= 0.5) UNDER[9] = lake;
    if (t >= 0.5 && wide <= RIVERS_FROM[l]) {
      seen = l;
      RUNS.l = l;
      RUNS.at = WHO.name[its];
      RUNS.u = WHO.x[its];
      RUNS.v = WHO.y[its];
      RUNS.great = river <= -15 ? -1e9 : lineAt((kept.get(RUNS.at) as Piece).great, RUNS.u, RUNS.v) / LINES;
      UNDER[4] = river <= -15 ? 9 : Math.max(0, half - river - BLUNT) * SIZE[l];
      // (Nor is a river drawn that most of the say here knows nothing of: it would stand in their land alone.)
      UNDER[5] = half <= 0.15 || agree < 0.49 ? 0 : half * PER[l];
    }
  }
  if (seen === 0) greatRiver(ready, x, y, z, wide);
  RUNS.broad = 0;
  if (DEEP.at !== null) DEEP.at(land, x, y, z, wide);
  // (Under ice no river is seen: it begins at the snout. And on a frozen world none runs.)
  if (UNDER[7] > ICED || UNDER[10] === 2 || UNDER[11] < 1) UNDER[5] = 0;
  if (UNDER[11] < 1) UNDER[9] = 0;
  UNDER[16] = 0;
  // (Nor is a lake, where a tongue lies over it.)
  if (world.lakes !== null && UNDER[7] <= ICED && UNDER[11] >= 1 && lakeAt(land.w, world.lakes, x, y, z, wide)) {
    if (LAKE[0] > 0) {
      // (Its surface lies level, from every height the same; water as wide as it is, for `grownRiver`.)
      UNDER[0] = LAKE[1];
      UNDER[1] = UNDER[2] = UNDER[3] = UNDER[4] = 0;
      UNDER[5] = 1;
      UNDER[16] = LAKE[0];
      UNDER[9] = 0;
      UNDER[17] = LIES.h = LIES.share = 0;
      return true;
    }
    // (Its shore stands over it: the beds lower the land, never under a lake.)
    if (ready.tilt !== null) throughBeds(land.w, ready.tilt, x, y, z, wide);
    if (LAKE[0] > -0.499 && UNDER[0] < LAKE[1] + DRY && !(UNDER[4] < UNDER[5])) UNDER[0] = LAKE[1] + DRY;
  } else if (ready.tilt !== null) throughBeds(land.w, ready.tilt, x, y, z, wide);
  if (land.w.seas !== undefined && UNDER[0] < LIP && UNDER[0] > -WELL_UNDER) byLastWater(land.w, x, y, z, wide);
  if (land.w.deltas !== undefined) onDelta(land.w, x, y, z, wide);
  return true;
}

/** The land's height at the last place asked, not yet drawn through its beds, and with the beds' own tilt there: what says which bed it lies in. */
const LIES = { h: 0, tilt: 0, share: 0 };
/** A step of the beds is as wide as two samples of the picture or it is only a slope (narrower, and one that runs aslant is a rope of dots). */
const CELLS = 1;
/** Nor is one there that is under three cells tall: from samples so wide apart on (radians) a great bed's cliff goes over into its slope. */
const TALL = 1.4e-3;
/** The low beds: whole to samples so wide apart (radians), gone from there. */
const LOW_BEDS = [7e-5, 1.5e-4];
/** How far the beds are tilted at a place, and how that changes, into `S`. */
function tiltAt(tilt: Float32Array, x: number, y: number, z: number): void {
  faceOf(x, y, z);
  const [f, a, b] = FA;
  S[0] = S[1] = S[2] = S[3] = 0;
  curve(tilt, f * WIDE * WIDE, WIDE, ((a + 1) / 2) * NET - 0.5 + RIM, ((b + 1) / 2) * NET - 0.5 + RIM, NET / 2, f, x, y, z, 1);
}
/** The land in `UNDER` drawn through its beds: the last thing done to it, whatever it was read from. `UNDER[17]` keeps how steep it was without. */
function throughBeds(w: World, tilt: Float32Array, x: number, y: number, z: number, wide: number): void {
  const h = UNDER[0];
  const steep = Math.sqrt(UNDER[1] * UNDER[1] + UNDER[2] * UNDER[2] + UNDER[3] * UNDER[3]);
  UNDER[17] = steep;
  LIES.h = h;
  LIES.share = 0;
  if (h <= 0 || SHOWN[0] <= 0) return;
  const share = SHOWN[0] < 1 ? SHOWN[0] : 1;
  tiltAt(tilt, x, y, z);
  LIES.tilt = S[0];
  LIES.share = share;
  const far = wide / TALL;
  const soft = steep * wide * CELLS + SOFT * ((far < 1 ? far * far : 1) + (1 - share));
  const low = smooth(LOW_BEDS[1], LOW_BEDS[0], wide);
  let add = 0;
  let more = 0;
  if (low > 0) {
    drawn(bedsOf(w), h + S[0], soft);
    add = low * DRAWN[0];
    more = low * DRAWN[1];
  }
  if (low < 1) {
    drawn(bedsOf(w, false), h + S[0], soft);
    add += (1 - low) * DRAWN[0];
    more += (1 - low) * DRAWN[1];
  }
  UNDER[0] = h + share * add;
  // (Its slope: the curve's own steepness times the land's, and a little for how the beds come out from place to place.)
  const by = share * more;
  const k = SHOWN[0] < 1 ? add : 0;
  UNDER[1] += by * (UNDER[1] + S[1]) + k * SHOWN[1];
  UNDER[2] += by * (UNDER[2] + S[2]) + k * SHOWN[2];
  UNDER[3] += by * (UNDER[3] + S[3]) + k * SHOWN[3];
}

/** What rock a place shows: its bed, and how bare it lies there. */
export type Bed = Rock & { /** 0 to 1: how bare the rain leaves the rock (`strata.ts`: none where it rains over 0.30, nor in hard frost). */ bare: number; /** 0 to 1: how far its beds stand out in the ground there (0: a plain, on which no bed shows). */ shows: number };
/** The same for a height that whoever draws the rock names (a place on its own wall): so a wall and what is laid on it are of one bed. */
export function bedOf(land: Land, x: number, y: number, z: number, height: number): Bed | null {
  const { world, w } = land;
  if (world === null || world.bare === undefined || height <= 0) return null;
  const { tilt } = readyOf(land, world);
  if (tilt === null) return null;
  netAt(x, y, z);
  const bare = onNet(world.bare);
  if (bare <= 0) return null;
  tiltAt(tilt, x, y, z);
  return { ...rockAt(bedsOf(w), height + S[0]), bare, shows: 1 };
}
/**
 * THE DOOR FOR THE NEW GROUND (`docs/lanes/canyons/BRIEF.md`, 6): which bed of the rock comes to light at a unit point, seen with samples `wide` radians apart. The cliff and what is laid on it come
 * from the same number and can't disagree. Null: no beds here (off, no land grown yet, sea, or where no rock lies bare). No colour is said: `ink` is one of four. `UNDER` is left as `groundAt` leaves it.
 */
export function bedAt(land: Land, x: number, y: number, z: number, wide: number): Bed | null {
  const { world, w } = land;
  if (world === null || world.bare === undefined || world.tilt === undefined || !groundAt(land, x, y, z, wide) || LIES.h <= 0) return null;
  const { h, share } = LIES;
  netAt(x, y, z);
  const bare = onNet(world.bare);
  if (bare <= 0) return null;
  const tilt = share <= 0 ? onNet(world.tilt) : LIES.tilt;
  return { ...rockAt(bedsOf(w), h + tilt), bare, shows: share };
}
