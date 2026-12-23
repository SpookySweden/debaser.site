/**
 * THE HAND, water: pipes between neighbours. It runs where its face stands higher, takes the ground with it where it runs hard, and lays it down where it slows.
 *
 * The rivers, lakes and seas that were there before any hand stand still as they lie, whatever their fall: a pipe between two places that were wet pushes only
 * with what its fall has MORE than it had (`held`). What such a river would have brought is given where it is needed: a bed dug deeper fills to its old face,
 * and where a dam stands in its way its water gathers before it, up to the dam's top. The sea takes and gives without end.
 *
 * Beside a tile that may not wake the water goes on as if that one had room for all of it, and as much as it has (the book counts it, `gone`).
 *
 * It is the dearest law: it goes every third step of the land's, nothing is divided but where water carries something, a row with no water in or beside it is
 * passed over, and in the others the pipes are worked out without asking whether a place is wet (asking cost more than the sum).
 */
import { SLOTS as SLOTS_, AWAKE as AWAKE_, INSIDE as INSIDE_, OUTSIDE as OUTSIDE_, PIPE as PIPE_, PIPE_WAY as PIPE_WAY_, ROW as ROW_, SIZE as SIZE_, SLOT as SLOT_, canMove, wake, type Land } from './land';
import { chance } from './places';

// (An import is looked up anew at every use, and these are used in the innermost loops: once each, here.)
const INSIDE = INSIDE_;
const OUTSIDE = OUTSIDE_;
const PIPE = PIPE_;
const PIPE_WAY = PIPE_WAY_;
const ROW = ROW_;
const SIZE = SIZE_;
const SLOT = SLOT_;
const AWAKE = AWAKE_;

/** How often: every so many steps. */
export const WATER_EVERY = 3;
/** What a river brings a step to a place before a dam, and the most it ever brings there. */
const BRINGS = 90;
const BRINGS_MOST = 120000;
/** ...and how far its flank may be under water for the river still to press on it. */
const PRESSES = 240;
/** How a fall pushes (sixty-fourths a step for a whole amount), the share of a pipe's speed that rubs off, of 256, and what rubs off however slow it is: less than a
 * fall of one pushes, so that a lake comes to lie level, and enough that its last ripples end. */
const PUSH = 16;
const RUB = 6;
const STILLS = 12;
/** Once nowhere has the water run so much as LOUD (two to this, both ways of a place together) for QUIET steps, falls of two no longer push either: the last ripples of
 * whole amounts, which would go to and fro for ever and let no lake sleep, end. After three times as long, falls of six: by then nothing but a grain here and
 * there still circles. */
const HUSHED = 44;
const ASLEEP = 108;
const LOUD_BITS = 10;
const QUIET = 900;
/** How hard it must run to carry: `run x run / (deep + 160)` over this is what it can hold. */
const HARD = 80;
/** Under 2 to this in both its ways together (sixty-fourths, twice over) no water however thin can hold anything: 64 x 64 is less than 160 x HARD. */
const HARD_BITS = 13;

const held = (now: number, was: number): number => (was > 0 ? (now >= was ? now - was : now > 0 ? 0 : now) : was < 0 ? (now <= was ? now - was : now < 0 ? 0 : now) : now);

const list: number[] = [];

/** A tile's water and its face as one step finds them, with what lies round it. */
const FACE = new Int32Array(SIZE);
const WATER = new Int32Array(SIZE);

/** A tile's rim, written where those beside it read it (side by side in memory: fetched from the tiles themselves it was half of the whole step). */
function showRim(L: Land, slot: number): void {
  const { rimFace, rimWater, rimCrest, ground, lava, ice, water, listed } = L;
  listed[slot] = L.t;
  const o = slot * SLOT;
  for (let k = 0, m = slot * 64; k < 64; k += 1, m += 1) {
    const i = o + INSIDE[k];
    const top = (ground[i] + lava[i] + ice[i]) | 0;
    const w = water[i];
    rimCrest[m] = top;
    rimWater[m] = w;
    rimFace[m] = top + w;
  }
}

/** The rows with water in them, a bit each (0 and 17 the rim's). */
function gather(L: Land, slot: number, river: boolean): number {
  const { ground, lava, ice, water, crest, face, rimIn, rimFace, rimWater, rimCrest } = L;
  const o = slot * SLOT;
  let rows = 0;
  if (river || (L.hot[slot] | L.iced[slot]) !== 0) {
    for (let y = 1; y <= 16; y += 1) {
      let any = 0;
      for (let k = y * ROW + 1, end = k + 16, i = o + k; k < end; k += 1, i += 1) {
        const top = (ground[i] + lava[i] + ice[i]) | 0;
        const w = water[i];
        any |= w;
        crest[i] = top;
        face[i] = top + w;
        WATER[k] = w;
        FACE[k] = top + w;
      }
      if (any !== 0) rows |= 1 << y;
    }
  } else {
    for (let y = 1; y <= 16; y += 1) {
      let any = 0;
      for (let k = y * ROW + 1, end = k + 16, i = o + k; k < end; k += 1, i += 1) {
        const w = water[i];
        any |= w;
        WATER[k] = w;
        FACE[k] = ground[i] + w;
      }
      if (any !== 0) rows |= 1 << y;
    }
  }
  for (let k = 0, m = slot * 64; k < 64; k += 1, m += 1) {
    const from = rimIn[m];
    const to = OUTSIDE[k];
    const w = rimWater[from];
    WATER[to] = w;
    FACE[to] = rimFace[from];
    if (river) {
      crest[o + to] = rimCrest[from];
      face[o + to] = rimFace[from];
    }
    if (w !== 0) rows |= k < 32 ? 2 << (k & 15) : k < 48 ? 131072 : 1;
  }
  return rows;
}

/** One pipe a step on: pushed by the fall `d`, a share rubbed off, nought where the place it leaves is dry (`w` on its near side, `w1` on its far one). Without a question asked. */
const pushed = (was: number, d: number, w: number, w1: number, stills: number): number => {
  const f = (was + Math.imul(d, PUSH)) | 0;
  const g = f >> 31;
  let a = ((f ^ g) - g) | 0;
  a = (a - (Math.imul(a, RUB) >> 8) - stills) | 0;
  a = a & ~(a >> 31) & (-((g & w1) | (~g & w)) >> 31);
  return ((a ^ g) - g) | 0;
};

const WAS_X = new Int32Array(SIZE);
const WAS_Y = new Int32Array(SIZE);
/** Whether any pipe is another than it was; one that runs in over the rim is its mate's to say. */
function changed(fx: Int32Array, fy: Int32Array, o: number, rows: number): boolean {
  for (let y = 0; y <= 16; y += 1) {
    if (((rows >> y) & 1) === 0) continue;
    for (let x = 0; x <= 16; x += 1) {
      const k = y * ROW + x;
      const e = fx[o + k];
      const s = fy[o + k];
      if (y > 0 && e !== WAS_X[k] && !(x === 0 && e > 0) && !(x === 16 && e < 0)) return true;
      if (x > 0 && s !== WAS_Y[k] && !(y === 0 && s > 0) && !(y === 16 && s < 0)) return true;
    }
  }
  return false;
}

/** Which rows the step in hand goes over, a slot each. */
const GOES = new Int32Array(SLOTS_);

/** One tile's pipes, and what they carry this step. */
function pipes(L: Land, slot: number): void {
  const o = slot * SLOT;
  const m = slot * 4;
  const river = (L.river[slot] | L.river[L.mate[m]] | L.river[L.mate[m + 1]] | L.river[L.mate[m + 2]] | L.river[L.mate[m + 3]]) !== 0;
  const quiet = L.t - L.loud;
  const stills = quiet > QUIET * 3 ? ASLEEP : quiet > QUIET ? HUSHED : STILLS;
  const wet = gather(L, slot, river);
  const near = wet | (wet << 1) | (wet >> 1);
  // (And those that had some the last time: their pipes have to come to rest.)
  const own = near | L.rows[slot];
  const rows = own | ((own >> 1) & 1);
  L.rows[slot] = near;
  GOES[slot] = rows;
  const { fx, fy } = L;
  const over = river ? -1 : rows;
  for (let y = 0; y <= 16; y += 1) {
    if (((over >> y) & 1) === 0) continue;
    for (let k = y * ROW, end = k + 17, i = o + k; k < end; k += 1, i += 1) {
      WAS_X[k] = fx[i];
      WAS_Y[k] = fy[i];
    }
  }
  const any = river ? riverPipes(L, o, stills) : dryPipes(FACE, WATER, fx, fy, o, rows, stills);
  const cut = limit(WATER, fx, fy, o, wet);
  // (Where a thin film's pipes are cut to what it has, step after step the same, nothing moves.)
  if (any !== 0 && (!cut || changed(fx, fy, o, over))) L.moved[slot] = L.t;
  const { all, rimOut } = L;
  for (let k = 0, q = slot * 64; k < 64; k += 1, q += 1) rimOut[q] = Math.imul(all[o + PIPE[k]], PIPE_WAY[k]);
}

/** Where nothing was wet before any hand: `pushed` for every pipe, written out (a call of it in here is not always folded in, and this is the innermost of all). */
function dryPipes(F: Int32Array, W: Int32Array, fx: Int32Array, fy: Int32Array, o: number, rows: number, stills: number): number {
  let any = 0;
  if ((rows & 3) !== 0) for (let k = 1; k <= 16; k += 1) {
    const was = fy[o + k];
    const now = pushed(was, (F[k] - F[k + ROW]) | 0, W[k], W[k + ROW], stills);
    any |= now ^ was;
    fy[o + k] = now;
  }
  for (let y = 1; y <= 16; y += 1) {
    if (((rows >> y) & 1) === 0) continue;
    const r = y * ROW;
    const was = fx[o + r];
    const now = pushed(was, (F[r] - F[r + 1]) | 0, W[r], W[r + 1], stills);
    any |= now ^ was;
    fx[o + r] = now;
    for (let k = r + 1, i = o + r + 1, end = r + 17; k < end; k += 1, i += 1) {
      const w = W[k];
      const s = F[k];
      const x = fx[i];
      const f = (x + Math.imul((s - F[k + 1]) | 0, PUSH)) | 0;
      const g = f >> 31;
      const a = ((f ^ g) - g) | 0;
      const r1 = (a - (Math.imul(a, RUB) >> 8) - stills) | 0;
      const c = r1 & ~(r1 >> 31) & (-((g & W[k + 1]) | (~g & w)) >> 31);
      const e = ((c ^ g) - g) | 0;
      fx[i] = e;
      const y = fy[i];
      const f2 = (y + Math.imul((s - F[k + ROW]) | 0, PUSH)) | 0;
      const g2 = f2 >> 31;
      const a2 = ((f2 ^ g2) - g2) | 0;
      const r2 = (a2 - (Math.imul(a2, RUB) >> 8) - stills) | 0;
      const c2 = r2 & ~(r2 >> 31) & (-((g2 & W[k + ROW]) | (~g2 & w)) >> 31);
      const e2 = ((c2 ^ g2) - g2) | 0;
      fy[i] = e2;
      any |= (e ^ x) | (e2 ^ y);
    }
  }
  return any;
}

/** No place gives more than three quarters of what it has. */
function limit(W: Int32Array, fx: Int32Array, fy: Int32Array, o: number, rows: number): boolean {
  let cut = false;
  for (let y = 1; y <= 16; y += 1) {
    if (((rows >> y) & 1) === 0) continue;
    const r = y * ROW + 1;
    let b = -fx[o + r - 1] | 0;
    for (let k = r, i = o + r, end = r + 16; k < end; k += 1, i += 1) {
      const e = fx[i];
      const c = fy[i];
      const n = -fy[i - ROW] | 0;
      const out = (((((e & ~(e >> 31)) + (b & ~(b >> 31))) | 0) + (((c & ~(c >> 31)) + (n & ~(n >> 31))) | 0)) | 0) >> 6;
      const w = W[k];
      const can = (w - (w >> 2)) | 0;
      b = -e | 0;
      // (What it gives on is already less where that was cut: the next place's own pipe back is its own to cut.)
      if (out > can) {
        less(fx, fy, i, out, can);
        cut = true;
      }
    }
  }
  return cut;
}
function less(fx: Int32Array, fy: Int32Array, i: number, out: number, can: number): void {
  let by = 1;
  while (out >> by > can) by += 1;
  if (fx[i] > 0) fx[i] >>= by;
  if (fx[i - 1] < 0) fx[i - 1] = -(-fx[i - 1] >> by);
  if (fy[i] > 0) fy[i] >>= by;
  if (fy[i - ROW] < 0) fy[i - ROW] = -(-fy[i - ROW] >> by);
}

/** ...where something was wet before any hand. */
function riverPipes(L: Land, o: number, stills: number): number {
  const { fx, fy, water0, top0 } = L;
  let any = 0;
  for (let y = 0; y <= 16; y += 1) {
    for (let x = 0; x <= 16; x += 1) {
      const k = y * ROW + x;
      const i = o + k;
      const w = WATER[k];
      const s = FACE[k];
      if (y > 0) {
        let d = (s - FACE[k + 1]) | 0;
        if ((water0[i] | water0[i + 1]) !== 0) d = held(d, (top0[i] - top0[i + 1]) | 0);
        const was = fx[i];
        const now = pushed(was, d, w, WATER[k + 1], stills);
        any |= now ^ was;
        fx[i] = now;
      }
      if (x > 0) {
        let d = (s - FACE[k + ROW]) | 0;
        if ((water0[i] | water0[i + ROW]) !== 0) d = held(d, (top0[i] - top0[i + ROW]) | 0);
        const was = fy[i];
        const now = pushed(was, d, w, WATER[k + ROW], stills);
        any |= now ^ was;
        fy[i] = now;
      }
    }
  }
  return any;
}

/** What the water that leaves a tile takes with it, written for those beside it. */
function silts(L: Land, slot: number): void {
  const { all, overS, overE, siltS, siltE, water } = L;
  const o = slot * SLOT;
  for (let k = 0, m = slot * 64; k < 64; k += 1, m += 1) {
    const go = Math.imul(all[o + PIPE[k]], PIPE_WAY[k]) >> 6;
    const i = o + INSIDE[k];
    if (go <= 0 || (siltS[i] | siltE[i]) === 0) {
      overS[m] = 0;
      overE[m] = 0;
      continue;
    }
    overS[m] = Math.floor((siltS[i] * go) / water[i]);
    overE[m] = Math.floor((siltE[i] * go) / water[i]);
  }
}

const SAND = new Int32Array(SIZE);
const SOIL = new Int32Array(SIZE);
/** What is carried inside a tile and over its borders: into SAND and SOIL. False: nothing. */
function drift(L: Land, slot: number): boolean {
  const { water, fx, fy, siltS, siltE, overS, overE, rimIn, mate, silty } = L;
  const m4 = slot * 4;
  if ((silty[slot] | silty[mate[m4]] | silty[mate[m4 + 1]] | silty[mate[m4 + 2]] | silty[mate[m4 + 3]]) === 0) return false;
  const o = slot * SLOT;
  SAND.fill(0);
  SOIL.fill(0);
  if (silty[slot] !== 0) {
    for (let y = 1; y <= 16; y += 1) {
      for (let k = y * ROW + 1, end = k + 16; k < end; k += 1) {
        const i = o + k;
        const ss = siltS[i];
        const se = siltE[i];
        if ((ss | se) === 0) continue;
        const w = water[i];
        for (let d = 0; d < 4; d += 1) {
          const go = (d === 0 ? fx[i] : d === 1 ? -fx[i - 1] : d === 2 ? fy[i] : -fy[i - ROW]) >> 6;
          if (go <= 0) continue;
          const to = d === 0 ? k + 1 : d === 1 ? k - 1 : d === 2 ? k + ROW : k - ROW;
          // (Never more than it has: what the four take is at most three quarters of its water. The very sum `silts` does for the tile beside it: another way of dividing gives another grain.)
          const s = Math.floor((ss * go) / w);
          const e = Math.floor((se * go) / w);
          SAND[k] -= s;
          SAND[to] += s;
          SOIL[k] -= e;
          SOIL[to] += e;
        }
      }
    }
  }
  for (let k = 0, m = slot * 64; k < 64; k += 1, m += 1) {
    const from = rimIn[m];
    if (silty[mate[m4 + (k >> 4)]] === 0) continue;
    SAND[INSIDE[k]] += overS[from];
    SOIL[INSIDE[k]] += overE[from];
  }
  return true;
}

/** What the pipes carry, carried; then the ground taken up or laid down. */
function carry(L: Land, slot: number): void {
  const { water, fx, fy } = L;
  const o = slot * SLOT;
  const silty = drift(L, slot);
  const river = L.river[slot] !== 0;
  let any = 0;
  let wet = 0;
  let hard = 0;
  let loud = 0;
  const rows = GOES[slot];
  for (let y = 1; y <= 16; y += 1) {
    if (((rows >> y) & 1) === 0) continue;
    const r = o + y * ROW + 1;
    let b = fx[r - 1];
    let inB = ((b + ((b >> 31) & 63)) | 0) >> 6;
    for (let i = r, end = r + 16; i < end; i += 1) {
      const w0 = water[i];
      const e = fx[i];
      const c = fy[i];
      const a = fy[i - ROW];
      const outE = ((e + ((e >> 31) & 63)) | 0) >> 6;
      const w = (w0 - outE + inB - (((c + ((c >> 31) & 63)) | 0) >> 6) + (((a + ((a >> 31) & 63)) | 0) >> 6)) | 0;
      inB = outE;
      any |= w ^ w0;
      wet |= w;
      water[i] = w;
      const l = (e + b) | 0;
      const u = (c + a) | 0;
      b = e;
      // (Any bit over HARD_LEAST here: somewhere it may run hard enough to hold something.)
      const runs = ((l ^ (l >> 31)) + (u ^ (u >> 31))) | 0;
      hard |= runs >> HARD_BITS;
      loud |= runs >> LOUD_BITS;
    }
  }
  if (river) {
    for (let r = o + ROW + 1, y = 0; y < 16; y += 1, r += ROW) {
      for (let i = r, end = r + 16; i < end; i += 1) {
        if (L.water0[i] === 0) continue;
        const w = brought(L, i, water[i]);
        any |= w ^ water[i];
        wet |= w;
        water[i] = w;
      }
    }
  }
  L.wet[slot] = wet !== 0 ? 1 : 0;
  if (any !== 0) L.moved[slot] = L.t;
  if (loud !== 0) L.louder = L.t;
  if (silty || hard !== 0) cut(L, slot, silty);
}

/** Ground taken up where the water runs hard, laid down where it slows. */
function cut(L: Land, slot: number, silty: boolean): void {
  const { water, fx, fy, siltS, siltE, ground, sand, soil, glass, lava, ice, green } = L;
  const o = slot * SLOT;
  const salt = L.t * 7919 + L.salt;
  const id = L.key[slot] << 8;
  let any = 0;
  let holds = 0;
  const { dug } = L;
  for (let y = 1; y <= 16; y += 1) {
    if (((GOES[slot] >> y) & 1) === 0) continue;
    for (let k = y * ROW + 1, end = k + 16, n = id | ((y - 1) << 4); k < end; k += 1, n += 1) {
      const i = o + k;
      const w = water[i];
      if (w === 0) {
        if (silty && (siltS[i] | siltE[i] | SAND[k] | SOIL[k]) !== 0) settle(L, i, k);
        continue;
      }
      // How hard it runs here: what goes through, times how fast.
      const l = (fx[i] + fx[i - 1]) | 0;
      const u = (fy[i] + fy[i - ROW]) | 0;
      const q = ((l < 0 ? -l : l) + (u < 0 ? -u : u)) >> 7;
      const deep = Math.imul(w + 160, HARD);
      const qq = q * q;
      if (!silty && qq < deep) continue;
      let ss = 0;
      let se = 0;
      if (silty) {
        ss = siltS[i] = (siltS[i] + SAND[k]) | 0;
        se = siltE[i] = (siltE[i] + SOIL[k]) | 0;
        if ((SAND[k] | SOIL[k]) !== 0) any = 1;
      }
      const can = qq < deep ? 0 : Math.floor(qq / deep);
      const has = ss + se;
      if (has > can) {
        any = 1;
        dug[slot] = L.t;
        lay(L, i, ss, se, can);
      } else if (has < can && lava[i] === 0 && ice[i] < 64) {
        const want = can - has;
        any = 1;
        dug[slot] = L.t;
        if (sand[i] > 0) {
          const m = Math.min(sand[i], (want >> 3) + 1);
          sand[i] -= m;
          siltS[i] = ss + m;
          ground[i] -= m;
        } else if (soil[i] > 0) {
          // (Roots hold it.)
          const v = want * (1200 - green[i]);
          let m = v >> 14;
          if ((chance(n, salt, 3) & 16383) < (v & 16383)) m += 1;
          if (m > soil[i]) m = soil[i];
          soil[i] -= m;
          siltE[i] = se + m;
          ground[i] -= m;
          if (green[i] > 40 && m > 0) green[i] -= 1;
        } else if (glass[i] === 0 && (chance(n, salt, 4) & 511) < want) {
          ground[i] -= 1;
          siltE[i] = se + 1;
        }
      }
      holds |= siltS[i] | siltE[i];
    }
  }
  L.silty[slot] = holds !== 0 ? 1 : 0;
  if (any !== 0 || holds !== 0) L.moved[slot] = L.t;
}

/** Whether the water on a place stands in a pool: what is lower beside it is filled as high. (On a dam's bare flank it only runs down, and no spring feeds it there.) */
function pooled(L: Land, i: number): boolean {
  const { crest, face } = L;
  if (face[i] === crest[i]) return false;
  for (let d = 0; d < 4; d += 1) {
    const j = d === 0 ? i + 1 : d === 1 ? i - 1 : d === 2 ? i + ROW : i - ROW;
    if (crest[j] < crest[i] && face[j] < face[i] - 12) return false;
  }
  return true;
}

/** A place that was wet before any hand, `w` deep now: what its river or sea brings, or takes. */
function brought(L: Land, i: number, w: number): number {
  const { crest, sea0, top0, run0, given } = L;
  const s = L.ground[i] + L.lava[i] + L.ice[i] + w;
  const was = top0[i];
  let more = 0;
  if (s < was) more = Math.min(512, was - s);
  else if (sea0[i] === 1) {
    if (s > was && w > 0) more = -Math.min(w, ((s - was) >> 2) + 1);
  } else if (given[i] < BRINGS_MOST && (crest[i] < was || pooled(L, i))) {
    // (A dam beside it: ground over the river's old face, on the side it runs to.)
    for (let d = 0; d < 4; d += 1) {
      const j = d === 0 ? i + 1 : d === 1 ? i - 1 : d === 2 ? i + ROW : i - ROW;
      if (sea0[j] === 2 && top0[j] !== was && run0[j] < run0[i] && crest[j] > top0[j] && s < crest[j] + PRESSES) more = BRINGS;
    }
    given[i] += more;
  }
  L.gone.water -= more;
  return w + more;
}

/** What water that has gone leaves behind. */
function settle(L: Land, i: number, k: number): void {
  const s = L.siltS[i] + SAND[k];
  const e = L.siltE[i] + SOIL[k];
  L.siltS[i] = 0;
  L.siltE[i] = 0;
  L.sand[i] += s;
  L.soil[i] += e;
  L.ground[i] += s + e;
  L.moved[(i / SLOT) | 0] = L.t;
  L.dug[(i / SLOT) | 0] = L.t;
}

/** An eighth of what it holds too much, laid down: the sand first. */
function lay(L: Land, i: number, s: number, e: number, can: number): void {
  let m = ((s + e - can) >> 3) + 1;
  const a = s < m ? s : m;
  L.siltS[i] = s - a;
  L.sand[i] += a;
  m -= a;
  const b = e < m ? e : m;
  L.siltE[i] = e - b;
  L.soil[i] += b;
  L.ground[i] += a + b;
}

/** One step of the water. */
export function flowWater(L: Land): void {
  const { all, awake, moved, mate, wet, state, rimIn, rimOut, rimWater, overS, overE, listed, silty } = L;
  const before = L.t - WATER_EVERY;
  list.length = 0;
  for (let n = 0; n < awake.length; n += 1) {
    const s = awake[n];
    const m = s * 4;
    const a = mate[m];
    const b = mate[m + 1];
    const c = mate[m + 2];
    const d = mate[m + 3];
    // (Nothing moved here nor beside it since the last step: nothing would.)
    if (moved[s] < before && moved[a] < before && moved[b] < before && moved[c] < before && moved[d] < before) continue;
    if ((wet[s] | wet[a] | wet[b] | wet[c] | wet[d]) !== 0) list.push(s);
  }
  const first = list.length;
  for (let n = 0; n < first; n += 1) showRim(L, list[n]);
  for (let n = 0; n < first; n += 1) for (let side = 0; side < 4; side += 1) if (listed[mate[list[n] * 4 + side]] !== L.t) showRim(L, mate[list[n] * 4 + side]);
  for (let n = 0; n < first; n += 1) listed[list[n]] = -L.t;
  // (One that is stirred on the way joins the list, and wakes if it slept: its pipes are worked out as the others' are, from what stood when the step began.)
  for (let n = 0; n < list.length; n += 1) {
    const s = list[n];
    if (n >= first) for (let side = 0; side < 4; side += 1) { const b = mate[s * 4 + side]; if (listed[b] !== L.t && listed[b] !== -L.t) showRim(L, b); }
    pipes(L, s);
    if (silty[s] !== 0) silts(L, s);
    for (let side = 0; side < 4; side += 1) {
      const b = mate[s * 4 + side];
      if (listed[b] === -L.t) continue;
      let stirs = 0;
      for (let m = s * 64 + side * 16, end = m + 16; m < end; m += 1) {
        stirs |= (rimOut[m] + rimOut[rimIn[m]]) | 0;
        if (silty[s] !== 0) stirs |= overS[m] | overE[m];
      }
      if (stirs !== 0 && canMove(L, b)) {
        wake(L, b);
        listed[b] = -L.t;
        list.push(b);
      }
    }
  }
  // The rim's pipes that run in are what those beside it could give.
  for (let n = 0; n < list.length; n += 1) {
    const s = list[n];
    for (let side = 0; side < 4; side += 1) {
      const sleeps = state[mate[s * 4 + side]] !== AWAKE;
      const ours = PIPE_WAY[side * 16];
      for (let k = side * 16, end = k + 16, m = s * 64 + k; k < end; k += 1, m += 1) {
        const from = rimIn[m];
        if (!sleeps) {
          const theirs = rimOut[from];
          if (theirs > 0) all[s * SLOT + PIPE[k]] = -Math.imul(theirs, ours);
          else if (rimOut[m] < 0) all[s * SLOT + PIPE[k]] = 0;
          continue;
        }
        // It sleeps on: it gives as much as it has, and has room for all.
        const f = rimOut[m];
        if (f < 0) {
          const has = rimWater[from];
          const go = Math.min(-f >> 6, has - (has >> 2));
          all[s * SLOT + PIPE[k]] = -Math.imul(go << 6, ours);
          L.gone.water -= go;
        } else {
          L.gone.water += f >> 6;
          if (silty[s] !== 0) {
            L.gone.sand += overS[m];
            L.gone.earth += overE[m];
          }
        }
        overS[from] = 0;
        overE[from] = 0;
      }
    }
  }
  for (let n = 0; n < list.length; n += 1) carry(L, list[n]);
  L.loud = L.louder;
}
