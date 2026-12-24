/**
 * THE HAND on the picture's side: the differences the helper tells (look.ts), laid on the world's own tiles (tiles.ts), at every level.
 *
 * A tile keeps what it was baked as (`bare`) and is given heights, slopes and kinds of its own with the difference on top; `changed` goes up each time, for
 * whoever keeps something made from a tile (PAPER LAND). A level 11 tile's places are the difference itself; a finer tile reads between them; a coarser one has
 * their mean, worked out quarter by quarter up the tree (`Node`). A sample lies between four places, over a cube's edge too, so tiles that share it agree.
 */
import { BIOME, isSea } from '../biome';
import { FACE_WAYS, TILE, facePoint, type Tile, type WorldTiles } from '../tiles';
import type { Look } from './look';
import { ACROSS, ALONG, BESIDE, LEVEL, beside, chance, faceIn, iIn, jIn, keyOf } from './places';
import { TINT, WHOLE, tintOf } from './tint';

const STEPS = TILE - 1;
/** 16 x 16 places of a tile of any level: how much higher (heights), what kind lies there now (nought: as before), and how much of the place has it. */
type Node = { rise: Float32Array; kind: Uint8Array; share: Float32Array };
/**
 * THE LAND NEVER JUMPS UNDER HIM: where worked-out land takes the place of what was shown, the picture keeps the difference between the two (heights, by which it
 * still stands off the new land; and the kinds that lay there, till each place's own moment) and lets it wear off. What he pours meanwhile is laid on the new land
 * at once. `gone`: seconds it has worn.
 */
type Lag = { rise: Float32Array; kind: Uint8Array; turns: Float32Array; gone: number };
export type Shown = { levels: Map<number, Node>[]; dirty: Set<Tile>; told: number; news: Map<number, Look>; lags: Map<number, Lag>; /** The clock when `wear` was last asked. */ worn: number };

export const makeShown = (): Shown => ({ levels: Array.from({ length: LEVEL + 1 }, () => new Map()), dirty: new Set(), told: 0, news: new Map(), lags: new Map(), worn: 0 });

/** A unit sheet as a height; how fast ground that he sees moves (heights a second: a quarter of a sheet); under how much it waits till he looks away. */
const SHEET = 0.1;
export const EASE = SHEET / 4;
const LITTLE = SHEET / 10;
/**
 * Within 16 places of where he stands nothing moves while he stands still, and within so many of a hand that pours. (Held wider than that: what lies about his feet
 * is not in the picture, so no fine tiles are there, and the height under him is read off coarse ones, whose samples are a mean of ground up to 24 places off.)
 */
export const STAND = 40;
export const POUR = 32;
/** The longest a kind waits for its moment, over the time its height takes (seconds): so that a wood does not go in one blink. */
const TURNS = 1.6;
/** Tiles worn at one go, and the longest step of the clock that counts (seconds): it goes by the clock however few pictures there are, but after a stop there is no leap. */
const WORN_MOST = 40;
const STEP_MOST = 0.5;
const NONE = 255;
/** Where he is as the picture has it: the point under him (null: he moves, or is far up), the point under a hand that pours, and whether a stretch of ground about a point of the sphere, `round` radii wide, may be in the picture. */
export type Where = { stands: Float64Array | null; pours: Float64Array | null; sees: (p: Float64Array, round: number) => boolean };
export const NOWHERE: Where = { stands: null, pours: null, sees: () => false };

const nodeAt = (S: Shown, level: number, key: number): Node => {
  let n = S.levels[level].get(key);
  if (n === undefined) {
    n = { rise: new Float32Array(256), kind: new Uint8Array(256), share: new Float32Array(256) };
    S.levels[level].set(key, n);
  }
  return n;
};

const votes = new Float32Array(32);
/** One place of a coarser node from the four of the finer one's under it. */
function mean(from: Node, x: number, y: number, to: Node, n: number): void {
  const a = y * 32 + x * 2;
  to.rise[n] = (from.rise[a] + from.rise[a + 1] + from.rise[a + 16] + from.rise[a + 17]) / 4;
  let best = 0;
  let most = 0;
  for (let c = 0; c < 4; c += 1) {
    const k = from.kind[a + (c & 1) + (c >> 1) * 16];
    if (k === 0) continue;
    votes[k] += from.share[a + (c & 1) + (c >> 1) * 16] / 4;
    if (votes[k] > most) {
      most = votes[k];
      best = k;
    }
  }
  for (let c = 0; c < 4; c += 1) votes[from.kind[a + (c & 1) + (c >> 1) * 16]] = 0;
  to.kind[n] = best;
  to.share[n] = most;
}

const tileOf = (wt: WorldTiles, face: number, level: number, i: number, j: number): Tile | null => {
  let t = wt.roots[face];
  for (let l = level - 1; l >= 0; l -= 1) {
    const child = t.children[((i >> l) & 1) + ((j >> l) & 1) * 2];
    if (child === null || child.asked) return null;
    t = child;
  }
  return t;
};
const below = (S: Shown, t: Tile): void => {
  S.dirty.add(t);
  for (const c of t.children) if (c !== null && !c.asked) below(S, c);
};

/** A level 11 tile's own places as they are shown now: what was told last, and the lag on it. */
function lie(S: Shown, key: number): boolean {
  const look = S.news.get(key);
  const lag = S.lags.get(key);
  const node = nodeAt(S, LEVEL, key);
  let any = 0;
  for (let n = 0; n < 256; n += 1) {
    const kind = lag !== undefined && lag.kind[n] !== NONE ? lag.kind[n] : look === undefined ? 0 : look.kind[n];
    node.rise[n] = (look === undefined ? 0 : look.rise[n] / 10240) + (lag === undefined ? 0 : lag.rise[n]);
    node.kind[n] = kind;
    node.share[n] = kind === 0 ? 0 : 1;
    any |= kind | (node.rise[n] !== 0 ? 1 : 0);
  }
  return any !== 0;
}
/** A tile's places changed: its parents' means, and every tile of the picture's that shows any of it is made again. */
function spread(S: Shown, wt: WorldTiles, key: number, any: boolean): void {
  const face = faceIn(key);
  let i = iIn(key);
  let j = jIn(key);
  let node = nodeAt(S, LEVEL, key);
  // (Back as it was before any hand: nothing is kept of it, and the tile is again what it was baked as.)
  let left = any;
  if (!left) S.levels[LEVEL].delete(key);
  for (let level = LEVEL; level >= 0; level -= 1) {
    // The tile, and those round it: they share its rim's samples.
    const most = 1 << level;
    for (let dj = -1; dj <= 1; dj += 1) {
      for (let di = -1; di <= 1; di += 1) {
        if (i + di < 0 || j + dj < 0 || i + di >= most || j + dj >= most) continue;
        const t = tileOf(wt, face, level, i + di, j + dj);
        if (t === null) continue;
        if (level === LEVEL) below(S, t);
        else S.dirty.add(t);
      }
    }
    if (i === 0 || j === 0 || i === most - 1 || j === most - 1) {
      for (let side = 0; side < 4; side += 1) {
        beside(keyOf(face, i, j), side, most);
        if (faceIn(BESIDE[0]) === face) continue;
        const t = tileOf(wt, faceIn(BESIDE[0]), level, iIn(BESIDE[0]), jIn(BESIDE[0]));
        if (t !== null) { if (level === LEVEL) below(S, t); else S.dirty.add(t); }
      }
    }
    if (level === 0) break;
    const upKey = keyOf(face, i >> 1, j >> 1);
    const up = nodeAt(S, level - 1, upKey);
    const [ox, oy] = [(i & 1) * 8, (j & 1) * 8];
    for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) mean(node, x, y, up, (oy + y) * 16 + ox + x);
    if (!left) {
      left = up.kind.some((k) => k !== 0) || up.rise.some((r) => r !== 0);
      if (!left) S.levels[level - 1].delete(upKey);
    }
    node = up;
    i >>= 1;
    j >>= 1;
  }
}

const HERE = new Float64Array(3);
/** The middle of a level 11 tile, into HERE; back: how wide a place is there (radii). */
function middleOf(key: number): number {
  const mid = (n: number): number => -1 + ((n + 0.5) * 2) / ALONG;
  const [a, b] = [mid(iIn(key)), mid(jIn(key))];
  facePoint(faceIn(key), a, b, HERE);
  return 2 / ALONG / ACROSS / Math.sqrt(1 + a * a + b * b);
}
function inSight(key: number, where: Where): boolean {
  const wide = middleOf(key);
  return where.sees(HERE, wide * ACROSS);
}
/** How far a tile's nearest place lies from a point of the sphere at least (places). */
function farFrom(key: number, p: Float64Array): number {
  const wide = middleOf(key);
  const [x, y, z] = HERE;
  return Math.hypot(x - p[0], y - p[1], z - p[2]) / wide - ACROSS * 0.75;
}
/** What the helper tells, taken in. `eased`: per look, whether other land has taken this one's place: then the picture goes over to it slowly where he sees it. */
export function take(S: Shown, wt: WorldTiles, list: readonly Look[], eased: readonly boolean[] | null = null, where: Where = NOWHERE): void {
  list.forEach((look, n) => {
    S.told += 1;
    const { key } = look;
    if (eased !== null && eased[n]) {
      const old = S.levels[LEVEL].get(key);
      S.lags.delete(key);
      if (inSight(key, where)) {
        const lag: Lag = { rise: new Float32Array(256), kind: new Uint8Array(256).fill(NONE), turns: new Float32Array(256), gone: 0 };
        let any = false;
        for (let p = 0; p < 256; p += 1) {
          const [rise, kind] = old === undefined ? [0, 0] : [old.rise[p], old.kind[p]];
          lag.rise[p] = rise - look.rise[p] / 10240;
          if (kind !== look.kind[p]) lag.kind[p] = kind;
          if (kind === look.kind[p] && lag.rise[p] === 0) continue;
          any = true;
          // (Water and green go with the ground under them: half way, and each place a little sooner or later than the next.)
          lag.turns[p] = (Math.abs(lag.rise[p]) / EASE) * 0.5 + ((chance(key, p, 71) & 255) / 255) * TURNS;
        }
        if (any) S.lags.set(key, lag);
      }
    }
    // (Told as it was before any hand: nothing to remember.)
    if (look.kind.some((k) => k !== 0) || look.rise.some((r) => r !== 0)) S.news.set(key, look);
    else S.news.delete(key);
    spread(S, wt, key, lie(S, key));
  });
}

/** The land goes over to what was worked out, a little at a picture. True: some of it is still to go. */
export function wear(S: Shown, wt: WorldTiles, clock: number, where: Where): boolean {
  // (One step is the time since the last set of samples and never more, even where a step was left out: caught up, it would be seen as a leap.)
  const dt = Math.max(0, Math.min(STEP_MOST, clock - S.worn));
  S.worn = clock;
  // (What it wore last is not all in the picture yet.)
  if (S.lags.size === 0 || S.dirty.size > 0 || dt === 0) return S.lags.size > 0;
  let many = 0;
  for (const [key, lag] of [...S.lags]) {
    if (many >= WORN_MOST) break;
    if ((where.stands !== null && farFrom(key, where.stands) < STAND) || (where.pours !== null && farFrom(key, where.pours) < POUR)) continue;
    many += 1;
    // (Those worn go to the end of the line, so that all of them get their turn.)
    S.lags.delete(key);
    if (inSight(key, where)) {
      let most = 0;
      let kinds = false;
      for (let p = 0; p < 256; p += 1) {
        most = Math.max(most, Math.abs(lag.rise[p]));
        if (lag.kind[p] !== NONE) kinds = true;
      }
      // (So little that nobody would miss it, and moving it would only be seen moving: when he looks away.)
      if (!kinds && most < LITTLE && lag.gone === 0) {
        S.lags.set(key, lag);
        continue;
      }
      lag.gone += dt;
      let left = false;
      for (let p = 0; p < 256; p += 1) {
        const r = lag.rise[p];
        lag.rise[p] = r > 0 ? Math.max(0, r - EASE * dt) : Math.min(0, r + EASE * dt);
        if (lag.kind[p] !== NONE && lag.gone >= lag.turns[p]) lag.kind[p] = NONE;
        if (lag.rise[p] !== 0 || lag.kind[p] !== NONE) left = true;
      }
      if (left) S.lags.set(key, lag);
    }
    spread(S, wt, key, lie(S, key));
  }
  return S.lags.size > 0;
}

/** The places of a node with a rim of one round them (18 x 18). */
const RISE = new Float32Array(324);
const KIND = new Uint8Array(324);
const SHARE = new Float32Array(324);
/** Whether there is anything there at all. */
function gather(S: Shown, level: number, key: number): boolean {
  const { levels } = S;
  const map = levels[level];
  RISE.fill(0);
  KIND.fill(0);
  SHARE.fill(0);
  const own = map.get(key);
  let any = own !== undefined;
  if (own !== undefined) {
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const [to, from] = [(y + 1) * 18 + x + 1, y * 16 + x];
        RISE[to] = own.rise[from];
        KIND[to] = own.kind[from];
        SHARE[to] = own.share[from];
      }
    }
  }
  const along = 1 << level;
  const put = (to: number, k: number, x: number, y: number): void => {
    const n = map.get(k);
    if (n === undefined) return;
    any = true;
    RISE[to] = n.rise[y * 16 + x];
    KIND[to] = n.kind[y * 16 + x];
    SHARE[to] = n.share[y * 16 + x];
  };
  for (let side = 0; side < 4; side += 1) {
    beside(key, side, along);
    const [k, met, back] = BESIDE;
    for (let pos = 0; pos < 16; pos += 1) {
      const p = back === 1 ? 15 - pos : pos;
      put(side === 0 ? (pos + 1) * 18 + 17 : side === 1 ? (pos + 1) * 18 : side === 2 ? 17 * 18 + pos + 1 : pos + 1, k, met === 0 ? 15 : met === 1 ? 0 : p, met < 2 ? p : met === 2 ? 15 : 0);
    }
  }
  // The four corners: over the side that stays on its face first. Where three faces meet there are only three places, and the fourth is their mean.
  const [i, j] = [iIn(key), jIn(key)];
  for (let c = 0; c < 4; c += 1) {
    const [sx, sy] = [c & 1, c >> 1];
    const to = sy * 17 * 18 + sx * 17;
    const [offX, offY] = [sx === 1 ? i === along - 1 : i === 0, sy === 1 ? j === along - 1 : j === 0];
    if (offX && offY) {
      const [a, b, d] = [to + (sx === 1 ? -1 : 1), to + (sy === 1 ? -18 : 18), to + (sx === 1 ? -1 : 1) + (sy === 1 ? -18 : 18)];
      RISE[to] = (RISE[a] + RISE[b] + RISE[d]) / 3;
      KIND[to] = KIND[a] === KIND[b] || KIND[a] === KIND[d] ? KIND[a] : KIND[b];
      SHARE[to] = (SHARE[a] + SHARE[b] + SHARE[d]) / 3;
      continue;
    }
    // One step on this face, then one over the other side.
    const firstX = !offX;
    beside(key, firstX ? (sx === 1 ? 0 : 1) : sy === 1 ? 2 : 3, along);
    const next = BESIDE[0];
    beside(next, firstX ? (sy === 1 ? 2 : 3) : sx === 1 ? 0 : 1, along);
    const [k, met, back] = BESIDE;
    const pos = firstX ? (sx === 1 ? 0 : 15) : sy === 1 ? 0 : 15;
    const p = back === 1 ? 15 - pos : pos;
    put(to, k, met === 0 ? 15 : met === 1 ? 0 : p, met < 2 ? p : met === 2 ? 15 : 0);
  }
  return any;
}

/** One tile made again: what it was baked as, and the difference on top. */
function dress(S: Shown, t: Tile): void {
  const level = t.level < LEVEL ? t.level : LEVEL;
  const down = t.level - level;
  const any = gather(S, level, keyOf(t.face, t.i >> down, t.j >> down));
  t.changed += 1;
  t.kinds = null;
  if (!any) {
    if (t.bare !== null) {
      t.height = t.bare.height;
      t.slope = t.bare.slope;
      t.raw = t.bare.raw;
      t.biome = t.bare.biome;
      t.bare = null;
    }
    return;
  }
  if (t.bare === null) {
    t.bare = { height: t.height, slope: t.slope, raw: t.raw, biome: t.biome };
    t.height = new Float32Array(t.height.length);
    t.slope = new Float32Array(t.slope.length);
    t.raw = new Float32Array(t.raw.length);
    t.biome = new Uint8Array(t.biome.length);
  }
  const { bare, height, slope, raw, biome } = t;
  slope.set(bare.slope);
  raw.set(bare.raw);
  const f = FACE_WAYS[t.face];
  const eight = raw.length > 0;
  // Places from one sample to the next, where the first lies, and a height a place as a slope along the face.
  const per = 1 / (1 << down);
  const u0 = (t.i & ((1 << down) - 1)) * STEPS * per + 0.5;
  const v0 = (t.j & ((1 << down) - 1)) * STEPS * per + 0.5;
  const steep = ((1 << level) * STEPS) / 2;
  for (let sj = 0; sj < TILE; sj += 1) {
    const v = v0 + sj * per;
    const j0 = v >= 17 ? 16 : v | 0;
    const fv = v - j0;
    for (let si = 0; si < TILE; si += 1) {
      const k = sj * TILE + si;
      const u = u0 + si * per;
      const i0 = u >= 17 ? 16 : u | 0;
      const fu = u - i0;
      const o = j0 * 18 + i0;
      const r00 = RISE[o];
      const r10 = RISE[o + 1];
      const r01 = RISE[o + 18];
      const r11 = RISE[o + 19];
      const was = bare.biome[k];
      let kind = was;
      if ((KIND[o] | KIND[o + 1] | KIND[o + 18] | KIND[o + 19]) !== 0) {
        votes[KIND[o]] += SHARE[o] * (1 - fu) * (1 - fv);
        votes[KIND[o + 1]] += SHARE[o + 1] * fu * (1 - fv);
        votes[KIND[o + 18]] += SHARE[o + 18] * (1 - fu) * fv;
        votes[KIND[o + 19]] += SHARE[o + 19] * fu * fv;
        votes[0] = 0;
        let best = 0;
        for (const c of [KIND[o], KIND[o + 1], KIND[o + 18], KIND[o + 19]]) if (votes[c] > votes[best]) best = c;
        // (On the hand's own level and finer a place is whole or not at all; above it, grown in: tint.ts.)
        if (votes[best] >= WHOLE) kind = best - 1;
        else if (level < LEVEL && votes[best] >= TINT) kind = tintOf(was, best - 1);
        votes[KIND[o]] = 0;
        votes[KIND[o + 1]] = 0;
        votes[KIND[o + 18]] = 0;
        votes[KIND[o + 19]] = 0;
      }
      biome[k] = kind;
      if (r00 === 0 && r10 === 0 && r01 === 0 && r11 === 0) {
        height[k] = bare.height[k];
        if (isSea(kind) && kind !== was) {
          slope[k * 3] = 0;
          slope[k * 3 + 1] = 0;
          slope[k * 3 + 2] = 0;
        }
        continue;
      }
      // (Under the sea the picture reads nought, so what rises out of it is counted from its face.)
      const from = bare.height[k];
      height[k] = (isSea(was) && from < 0 && was !== BIOME.SEA_ICE ? 0 : from) + (r00 * (1 - fu) + r10 * fu) * (1 - fv) + (r01 * (1 - fu) + r11 * fu) * fv;
      if (isSea(kind)) {
        slope[k * 3] = 0;
        slope[k * 3 + 1] = 0;
        slope[k * 3 + 2] = 0;
        continue;
      }
      const ha = ((r10 - r00) * (1 - fv) + (r11 - r01) * fv) * steep;
      const hb = ((r01 - r00) * (1 - fu) + (r11 - r10) * fu) * steep;
      const a = t.a0 + (si / STEPS) * t.side;
      const b = t.b0 + (sj / STEPS) * t.side;
      const l = Math.sqrt(1 + a * a + b * b);
      const m = -(a * ha + b * hb);
      for (let c = 0; c < 3; c += 1) {
        const g = (f[3 + c] * ha + f[6 + c] * hb + f[c] * m) * l;
        slope[k * 3 + c] += g;
        if (eight) raw[k * 3 + c] += g;
      }
    }
  }
}

/** A tile that has just been baked: what the hand did there is still to be laid on it. */
export function came(S: Shown, t: Tile): void {
  t.bare = null;
  if (S.levels[0].size > 0) S.dirty.add(t);
}

/** A picture's share of the work, those it shows first. True: something looks another way now. */
export function lay(S: Shown, frame: number, ms: number, now: () => number): boolean {
  if (S.dirty.size === 0) return false;
  const from = now();
  const list = [...S.dirty].sort((p, q) => (q.used >= frame - 2 ? 1 : 0) - (p.used >= frame - 2 ? 1 : 0) || p.level - q.level);
  for (const t of list) {
    dress(S, t);
    S.dirty.delete(t);
    if (now() - from > ms) break;
  }
  return true;
}
