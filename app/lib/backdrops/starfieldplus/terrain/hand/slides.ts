/**
 * THE HAND, what slides: loose ground goes where it stands too steep, sand first; soaked soil runs, roots hold; bare rock only breaks off a cliff. Deep snow
 * creeps. Ground that lay steeper than that before any hand is as steep as it ever needs to be: it stays (`bed0`).
 */
import { AWAKE as AWAKE_, ROW as ROW_, SLOT as SLOT_, at, borders, canMove, wake, type Land } from './land';

// (An import is looked up anew at every use, and these are used in the innermost loops: once each, here.)
const ROW = ROW_;
const SLOT = SLOT_;
const AWAKE = AWAKE_;

/** How steep a step may be (whole amounts a place; 100 stands at 45 degrees on the screen): sand dry, damp and wet; mud; soil; rock. */
export const SAND_DRY = 110;
const SAND_DAMP = 170;
const SAND_WET = 86;
const MUD = 72;
const SOIL = 210;
const ROCK = 460;
const LEAST = 72;

/** Two places side by side. False: nothing to do there. */
export function slidePair(L: Land, i: number, j: number, act: boolean): boolean {
  const { ground, bed0, sand, soil, water, damp, green } = L;
  let d = ground[i] - ground[j];
  let a = i;
  let b = j;
  if (d < 0) {
    d = -d;
    a = j;
    b = i;
  }
  const stood = bed0[a] - bed0[b];
  if (d <= stood || d < LEAST) return false;
  let m: number;
  if (sand[a] > 0) {
    const rest = Math.max(stood, water[a] > 60 ? SAND_WET : damp[a] > 24 ? SAND_DAMP : SAND_DRY);
    m = Math.min(((d - rest) * 3) >> 3, sand[a]);
    if (m <= 0) return false;
    if (!act) return true;
    sand[a] -= m;
    sand[b] += m;
  } else if (soil[a] > 0) {
    const rest = Math.max(stood, damp[a] > 40 && green[a] < 300 ? MUD : SOIL + (green[a] >> 2));
    m = Math.min((d - rest) >> 2, soil[a]);
    if (m <= 0) return false;
    if (!act) return true;
    soil[a] -= m;
    soil[b] += m;
    if (green[a] > 40) green[a] -= 6;
  } else {
    m = (d - Math.max(stood, ROCK)) >> 3;
    if (m <= 0) return false;
    if (!act) return true;
    soil[b] += m;
  }
  ground[a] -= m;
  ground[b] += m;
  return true;
}

/** The two places at a rim place of `a` and over the border: `pair(i, j, act)` says whether it does, or would do, anything; one asleep is woken for it, and what may not wake is left. */
export function overBorder(L: Land, a: number, side: number, b: number, pair: (i: number, j: number, act: boolean) => boolean, digs = false): void {
  let any = false;
  for (let k = side * 16; k < side * 16 + 16; k += 1) {
    const i = a * SLOT + INNER[k];
    const j = L.rimAt[a * 64 + k];
    if (L.state[b] !== AWAKE) {
      if (!pair(i, j, false)) continue;
      if (!canMove(L, b)) {
        L.refused += 1;
        return;
      }
      wake(L, b);
    }
    if (pair(i, j, true)) any = true;
  }
  if (any) {
    L.moved[a] = L.t;
    L.moved[b] = L.t;
    if (digs) {
      L.dug[a] = L.t;
      L.dug[b] = L.t;
    }
  }
}
const INNER = new Int32Array(64);
for (let p = 0; p < 16; p += 1) {
  INNER[p] = at(0, 15, p);
  INNER[16 + p] = at(0, 0, p);
  INNER[32 + p] = at(0, p, 15);
  INNER[48 + p] = at(0, p, 0);
}

/** Both ways, from one end and at the next go from the other: every third step, where the ground was moved since the last. (Whether it is, is the tile's own past: asleep or awake it is the same.) */
export function slide(L: Land): void {
  const { awake, moved, dug, ground } = L;
  const back = (L.t & 1) !== 0;
  const pair = (i: number, j: number, act: boolean): boolean => slidePair(L, i, j, act);
  const over = (a: number, side: number, b: number): void => {
    if (dug[a] >= L.t - 3 || dug[b] >= L.t - 3) overBorder(L, a, side, b, pair, true);
  };
  for (let way = 0; way < 2; way += 1) {
    const by = way === 0 ? 1 : ROW;
    const w = way === 0 ? 15 : 16;
    const h = way === 0 ? 16 : 15;
    for (let n = 0; n < awake.length; n += 1) {
      const s = awake[n];
      if (dug[s] < L.t - 3) continue;
      let any = false;
      for (let r = 0; r < h; r += 1) {
        const from = at(s, 0, back ? h - 1 - r : r);
        for (let c = 0; c < w; c += 1) {
          const i = back ? from + w - 1 - c : from + c;
          const d = (ground[i] - ground[i + by] + LEAST) | 0;
          if (d >>> 0 > LEAST * 2 && slidePair(L, i, i + by, true)) any = true;
        }
      }
      if (any) {
        moved[s] = L.t;
        dug[s] = L.t;
      }
    }
    borders(L, way, over);
  }
  for (let c = 2; c < 5; c += 1) borders(L, c, over);
  if ((((L.t / 3) | 0) & 1) === 0) creep(L);
}

/** Deep snow creeps downhill as ice, and melts where it comes out of the cold. */
function creepPair(L: Land, i: number, j: number, act: boolean): boolean {
  const { ground, ice, top0 } = L;
  if ((ice[i] | ice[j]) === 0) return false;
  let d = ground[i] + ice[i] - ground[j] - ice[j];
  let a = i;
  let b = j;
  if (d < 0) {
    d = -d;
    a = j;
    b = i;
  }
  const far = d - Math.max(40, top0[a] - top0[b]);
  if (far < 20 || ice[a] < 240) return false;
  const m = Math.min(far >> 3, (ice[a] - 200) >> 2);
  if (m <= 0) return false;
  if (act) {
    ice[a] -= m;
    ice[b] += m;
    L.iced[(b / SLOT) | 0] = 1;
  }
  return true;
}
function creep(L: Land): void {
  const { awake, moved, iced } = L;
  const way = ((L.t / 6) | 0) & 1;
  const by = way === 0 ? 1 : ROW;
  const pair = (i: number, j: number, act: boolean): boolean => creepPair(L, i, j, act);
  for (let n = 0; n < awake.length; n += 1) {
    const s = awake[n];
    if (iced[s] === 0 || moved[s] < L.t - 24) continue;
    let any = false;
    for (let y = 0; y < (way === 0 ? 16 : 15); y += 1) for (let i = at(s, 0, y), end = i + (way === 0 ? 15 : 16); i < end; i += 1) if (creepPair(L, i, i + by, true)) any = true;
    if (any) moved[s] = L.t;
  }
  const over = (a: number, side: number, b: number): void => {
    if ((iced[a] | iced[b]) !== 0) overBorder(L, a, side, b, pair);
  };
  borders(L, way, over);
  for (let c = 2; c < 5; c += 1) borders(L, c, over);
}
