/**
 * WHO LIVES WHERE, its water on LAND GROWN BY RAIN: what `water.ts` `waterAt` says of today's rivers, said of the grown ones. A wood stands by a river because the river
 * waters its low banks: so what is asked is which river runs by, how far off, how high over ITS water the place stands, and how much rain fell on all the land it comes from.
 *
 * Which river and how far off: the very line the tile draws (`ground.ts` `groundAt`, just before: `UNDER`, `RUNS`), so at no height can a wood and its river part company. How high
 * over it: the water's own way is followed from the place down to the river. What feeds it: all the rain on all the land above it, from the whole world's coarse land (`WorldLand.fed`);
 * a brook too small for that land to know has the rain that falls round it. Nothing is grown by asking.
 */
import { UNDER, facePoint } from '../tiles';
import { CORE, EDGE, FOUR, KEEPS, SHARE, SIZE, netAt, onNet, whereIs } from './ball';
import { DX, DY } from './grid';
import { PER, RUNS, UNIT } from './ground';
import { smooth, type Water } from './life';
import type { Land, Piece, WorldLand } from './pieces';
import { FED_FULL, FED_NONE, REACH, REACH_MOST, REACH_WIDTHS, RISE, across } from './water';

/** The water's way is followed so many samples at the most (farther than any river waters), to where there is as much water as a river needs to be drawn, at each fineness. */
const STEPS = 24;
const LEAST = [0, 7 * UNIT, 2.5 * UNIT];
/** A river's line is known from its spring, a hair wide: it waters all it can from this half width (radians). */
const WHOLE_FROM = 0.0003;
/** Where a small one runs nearer than a great one, the great one still waters the place: half its width is no less than this (samples). */
const GREAT = 1.9;
/** REED: a great river in flood stands over its low, level banks, and there water is still. From this half width (radians), wholly from that; no higher over the river than this (heights); on this share of the ground it waters. */
const FLOODS = 0.00055;
const FLOODS_FULL = 0.001;
const FLOODS_UP = 0.012;
const FLOODS_TO = 0.5;

let run = 1;
const HERE: Water = { stream: 0, lake: 0, sea: 0, up: 1, run: () => run, fp: 1 };
const P = new Float64Array(3);

/** Where of the whole net there is sea, once a world. */
const seas = new WeakMap<WorldLand, Uint8Array>();
function seaOf(world: WorldLand): Uint8Array {
  let had = seas.get(world);
  if (had === undefined) {
    had = Uint8Array.from(world.h, (h) => (h <= 0 ? 1 : 0));
    seas.set(world, had);
  }
  return had;
}

/** How well fed a river is that has this much water at this place: of the coarse land's rivers hard by, the one nearest it in size says so; and as far as none is like it, the rain here. */
function fedAt(world: WorldLand, x: number, y: number, z: number, water: number): number {
  netAt(x, y, z);
  const own = smooth(FED_NONE, FED_FULL, onNet(world.wet));
  let best = 1e9;
  let fed = own;
  for (let k = 0; k < 8; k += 1) {
    const c = k < 4 ? FOUR[k] : world.rec[FOUR[k - 4]];
    if (c < 0 || world.area[c] <= 0) continue;
    const unlike = world.area[c] > water ? world.area[c] / water : water / world.area[c];
    if (unlike >= best) continue;
    best = unlike;
    fed = smooth(FED_NONE, FED_FULL, world.fed[c]);
  }
  return fed + (own - fed) * smooth(2, 6, best);
}
/** The same for a sample of a piece, worked out once. */
const FEDS = new WeakMap<Piece, Map<number, number>>();
function fedOf(world: WorldLand, p: Piece, k: number): number {
  let its = FEDS.get(p);
  if (its === undefined) FEDS.set(p, (its = new Map()));
  let fed = its.get(k);
  if (fed === undefined) {
    const o = whereIs(p.name);
    facePoint(o.f, o.a0 + (((k % KEEPS) - EDGE) / CORE) * o.side, o.b0 + ((Math.floor(k / KEEPS) - EDGE) / CORE) * o.side, P);
    its.set(k, (fed = fedAt(world, P[0], P[1], P[2], p.area[k])));
  }
  return fed;
}

/** The water of a place of height `h` on the grown land, looked at `fp` radians fine: asked straight after `groundAt` there. Null: the place is under the sea. */
export function banksAt(land: Land, x: number, y: number, z: number, h: number, fp: number): Water | null {
  const { world, kept } = land;
  if (world === null || h < 0) return null;
  const off = UNDER[4];
  const half = RUNS.broad > 0 ? RUNS.broad : UNDER[5];
  HERE.stream = 0;
  HERE.lake = 0;
  HERE.up = h;
  HERE.fp = fp;
  run = half > 0 ? off - UNDER[5] : 1;
  netAt(x, y, z);
  const sea = seaOf(world);
  HERE.sea = smooth(0.05, 0.5, sea[FOUR[0]] * SHARE[0] + sea[FOUR[1]] * SHARE[1] + sea[FOUR[2]] * SHARE[2] + sea[FOUR[3]] * SHARE[3]);
  if (half <= 0 || off >= REACH_MOST) return HERE;

  // The river this place's water runs to: how high it lies, and how it is fed.
  let level: number;
  let fed: number;
  const p = RUNS.l === 0 ? undefined : kept.get(RUNS.at);
  if (p === undefined) {
    level = Math.max(0, world.h[RUNS.at]);
    fed = smooth(FED_NONE, FED_FULL, world.fed[RUNS.at]);
  } else {
    let i = Math.round(RUNS.u);
    let j = Math.round(RUNS.v);
    let k = j * KEEPS + i;
    for (let n = 0; n < STEPS && p.area[k] < LEAST[RUNS.l]; n += 1) {
      const d = p.rec[k];
      if (d === 8) break;
      i += DX[d];
      j += DY[d];
      if (i < 0 || j < 0 || i >= KEEPS || j >= KEEPS) break;
      k = j * KEEPS + i;
    }
    level = Math.max(0, p.h[k]);
    fed = fedOf(world, p, k);
  }
  if (fed <= 0) return HERE;
  HERE.up = h > level ? h - level : 0;
  waters(off, half, fed, fp);
  if (p !== undefined) {
    const inside = RUNS.great;
    if (inside > -14) waters(Math.max(0, GREAT - inside) * SIZE[RUNS.l], GREAT * PER[RUNS.l], fed, fp);
  }
  return HERE;
}

/** What a river does for a place so far from its middle: its stream, and where it floods the still water of its low banks. */
function waters(off: number, half: number, fed: number, fp: number): void {
  const reach = Math.min(REACH_MOST, REACH + REACH_WIDTHS * 2 * half) * (0.4 + 0.6 * fed);
  const far = (off + RISE * HERE.up) / reach;
  if (far >= 1) return;
  // (A ribbon narrower than two samples would be a line of dots: it is left out from so far.)
  const seen = fed * smooth(0, WHOLE_FROM, half) * (1 - smooth(reach * 0.65, reach * 1.3, fp));
  const near = seen * across(far);
  if (near > HERE.stream) HERE.stream = near;
  const still = seen * smooth(FLOODS, FLOODS_FULL, half) * (1 - smooth(FLOODS_UP / 3, FLOODS_UP, HERE.up)) * (1 - smooth(FLOODS_TO * 0.7, FLOODS_TO, far));
  if (still > HERE.lake) HERE.lake = still;
}
