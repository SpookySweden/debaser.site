/**
 * THE HAND on the picture's side: the differences the helper tells (look.ts), laid on the world's own tiles (tiles.ts), at every level.
 *
 * A tile keeps what it was baked as (`bare`) and is given heights, slopes and kinds of its own with the difference on top; `changed` goes up each time, for
 * whoever keeps something made from a tile (PAPER LAND). A level 11 tile's places are the difference itself; a finer tile reads between them; a coarser one has
 * their mean, worked out quarter by quarter up the tree (`Node`). A sample lies between four places, over a cube's edge too, so tiles that share it agree.
 */
import { BIOME, isSea } from '../biome';
import { FACE_WAYS, TILE, type Tile, type WorldTiles } from '../tiles';
import type { Look } from './look';
import { BESIDE, LEVEL, beside, faceIn, iIn, jIn, keyOf } from './places';
import { TINT, WHOLE, tintOf } from './tint';

const STEPS = TILE - 1;
/** 16 x 16 places of a tile of any level: how much higher (heights), what kind lies there now (nought: as before), and how much of the place has it. */
type Node = { rise: Float32Array; kind: Uint8Array; share: Float32Array };
export type Shown = { levels: Map<number, Node>[]; dirty: Set<Tile>; told: number };

export const makeShown = (): Shown => ({ levels: Array.from({ length: LEVEL + 1 }, () => new Map()), dirty: new Set(), told: 0 });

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

/** What the helper tells, taken in: every tile of the picture's that shows any of it will be made again. */
export function take(S: Shown, wt: WorldTiles, list: readonly Look[]): void {
  for (const look of list) {
    S.told += 1;
    const face = faceIn(look.key);
    let i = iIn(look.key);
    let j = jIn(look.key);
    let node = nodeAt(S, LEVEL, look.key);
    for (let n = 0; n < 256; n += 1) {
      node.rise[n] = look.rise[n] / 10240;
      node.kind[n] = look.kind[n];
      node.share[n] = look.kind[n] === 0 ? 0 : 1;
    }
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
      const up = nodeAt(S, level - 1, keyOf(face, i >> 1, j >> 1));
      const [ox, oy] = [(i & 1) * 8, (j & 1) * 8];
      for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) mean(node, x, y, up, (oy + y) * 16 + ox + x);
      node = up;
      i >>= 1;
      j >>= 1;
    }
  }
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
