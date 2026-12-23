/**
 * THE HAND, what slides: loose ground goes where it stands too steep, sand first; soaked soil runs, roots hold; bare rock only breaks off a cliff. Deep snow
 * creeps. Ground that lay steeper than that before any hand is as steep as it ever needs to be: it stays (`bed0`).
 */
import { iIn, jIn } from './places';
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
/** Neighbours along a row, and across a corner: 1.41 times as far away (of 128), so as much more may lie between them. */
const BESIDES = 128;
const ACROSS_IT = 181;
/** A dry place this much lower than the mean of its four neighbours, and more than it was before any hand, is a ditch, and closes. */
const DENT = 30;

/** Two places side by side, or across a corner (`far`). False: nothing to do there. */
export function slidePair(L: Land, i: number, j: number, act: boolean, far = BESIDES): boolean {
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
    const rest = Math.max(stood, ((water[a] > 60 ? SAND_WET : damp[a] > 24 ? SAND_DAMP : SAND_DRY) * far) >> 7);
    m = Math.min(((d - rest) * 3) >> 3, sand[a]);
    if (m <= 0) return false;
    if (!act) return true;
    sand[a] -= m;
    sand[b] += m;
  } else if (soil[a] > 0) {
    // (Mud: soaked for as much soil as there is, for thin soil, a river's banks, holds little.)
    const mud = green[a] < 300 && soil[a] > 40 && damp[a] * 10 > Math.min(64, (soil[a] + sand[a]) >> 4) * 6;
    const rest = Math.max(stood, ((mud ? MUD : SOIL + (green[a] >> 2)) * far) >> 7);
    m = Math.min((d - rest) >> 2, soil[a]);
    if (m <= 0) return false;
    if (!act) return true;
    soil[a] -= m;
    soil[b] += m;
    if (green[a] > 40) green[a] -= 6;
  } else {
    m = (d - Math.max(stood, (ROCK * far) >> 7)) >> 3;
    if (m <= 0) return false;
    if (!act) return true;
    soil[b] += m;
  }
  ground[a] -= m;
  ground[b] += m;
  return true;
}

/** The two places at a rim place of `a` and over the border: `pair(i, j, act)` says whether it does, or would do, anything; one asleep is woken for it, and what may not wake is left. */
export function overBorder(L: Land, a: number, side: number, b: number, pair: (i: number, j: number, act: boolean) => boolean, digs = false, aslant = 0): void {
  let any = false;
  const from = side * 16;
  for (let k = from; k < from + 16; k += 1) {
    // (`aslant`: the place over the border one further along it, or one back.)
    const to = k + aslant;
    if (to < from || to >= from + 16) continue;
    const i = a * SLOT + INNER[k];
    const j = L.rimAt[a * 64 + to];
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
  const turn = (L.t / 3) | 0;
  if ((turn & 1) === 1) slideCorners(L, (turn & 2) !== 0);
  settleDents(L);
  if ((turn & 1) === 0) creep(L);
}

/**
 * The same across the corners, or a poured heap comes out a diamond and banks follow the grid: one slant a time, every second time the rest slides. Over a border too; only the two places that
 * touch at nothing but a tile's own corner are left to the others (the tile there may not be in the pool).
 */
function slideCorners(L: Land, back: boolean): void {
  const { awake, moved, dug, ground } = L;
  const by = back ? ROW + 1 : ROW - 1;
  const most = (LEAST * ACROSS_IT) >> 7;
  for (let n = 0; n < awake.length; n += 1) {
    const s = awake[n];
    if (dug[s] < L.t - 12) continue;
    let any = false;
    for (let y = 0; y < 15; y += 1) {
      for (let i = at(s, back ? 0 : 1, y), end = i + 15; i < end; i += 1) {
        const d = (ground[i] - ground[i + by] + most) | 0;
        if (d >>> 0 > most * 2 && slidePair(L, i, i + by, true, ACROSS_IT)) any = true;
      }
    }
    if (any) {
      moved[s] = L.t;
      dug[s] = L.t;
    }
  }
  const pair = (i: number, j: number, act: boolean): boolean => slidePair(L, i, j, act, ACROSS_IT);
  for (const aslant of [-1, 1]) {
    for (let c = 0; c < 5; c += 1) borders(L, c, (a, side, b) => {
      if (dug[a] < L.t - 12 && dug[b] < L.t - 12) return;
      // (Which slant goes first is the border's own affair, not that of whoever looks over it: one step along it for the one is a step back for the other, but where it runs the other way.)
      const turned = (L.rimIn[a * 64 + side * 16] & 15) === 15;
      overBorder(L, a, side, b, pair, true, turned || L.key[a] < L.key[b] ? aslant : -aslant);
    });
  }
}

/**
 * A ditch whose water has left closes slowly: it is given soil by the highest place beside it. It looks for dents, not for slopes: a rule that moves soil down any
 * slope would never let a tile sleep. And only for dents deeper than were there before any hand. A tile's turn comes every sixteenth time, never that of two that
 * lie beside each other on a face, so that it may look over its borders; places along a cube's edge are left out.
 */
function settleDents(L: Land): void {
  const { awake, moved, colour, key, ground, bed0, soil, water, water0, lava, rimAt } = L;
  const turn = (L.t / 3) | 0;
  const many = awake.length;
  for (let n = 0; n < many; n += 1) {
    const s = awake[n];
    if (((iIn(key[s]) + jIn(key[s]) * 3 + turn) & 15) !== 0) continue;
    // (Its own past alone says whether it is looked at: a neighbour's would be asked by a tile awake and by none that sleeps.)
    if (moved[s] < L.t - 60) continue;
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const i = at(s, x, y);
        if (water0[i] > 0 || water[i] > 60 || lava[i] > 0) continue;
        if ((x === 15 && colour[s * 4] > 1) || (x === 0 && colour[s * 4 + 1] > 1) || (y === 15 && colour[s * 4 + 2] > 1) || (y === 0 && colour[s * 4 + 3] > 1)) continue;
        const e = x < 15 ? i + 1 : rimAt[s * 64 + y];
        const w = x > 0 ? i - 1 : rimAt[s * 64 + 16 + y];
        const d = y < 15 ? i + ROW : rimAt[s * 64 + 32 + x];
        const u = y > 0 ? i - ROW : rimAt[s * 64 + 48 + x];
        const dent = ((ground[e] + ground[w] + ground[d] + ground[u]) >> 2) - ground[i];
        if (dent < DENT || dent < DENT + ((bed0[e] + bed0[w] + bed0[d] + bed0[u]) >> 2) - bed0[i]) continue;
        let a = e;
        if (ground[w] > ground[a]) a = w;
        if (ground[d] > ground[a]) a = d;
        if (ground[u] > ground[a]) a = u;
        const m = water[a] > 60 ? 0 : Math.min(dent >> 1, soil[a]);
        const from = (a / SLOT) | 0;
        if (m <= 0 || (from !== s && !wake(L, from))) continue;
        soil[a] -= m;
        soil[i] += m;
        ground[a] -= m;
        ground[i] += m;
        for (const t of [s, from]) {
          moved[t] = L.t;
          L.dug[t] = L.t;
        }
      }
    }
  }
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
