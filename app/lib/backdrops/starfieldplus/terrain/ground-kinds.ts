/**
 * THE NEW GROUND, piece D: WHAT LIES WHERE IS SETTLED ONCE (ONE LAND, docs/lanes/new-ground/BRIEF.md, law 1; the rule is PAPER FITS' `familyAt`).
 *
 * Each map asks the world's climate by itself, more or less broadly, and they answered differently: a wood seen from orbit was a meadow from half as high. So where the broader map is plainly of one family round about (at
 * least SURE of what lies about, weighed as the smooth ground weighs its samples), a finer one puts detail in within that family and never overturns it. Three things may always come: water where it is found (a brook, a pond: too small for the broader map), an island in
 * the sea, and nothing else; a lake the broader map has stays a lake. From orbit pieces of one kind are a sample or two wide, so there the family with most of the land round a place is asked first, then its commonest kind.
 */
import { BIOME, BIOMES } from './biome';
import { FAMILIES, bakingOf } from './paper-sheet';
import { FA, TILE, faceOf, facePoint, finest, type Tile, type WorldTiles } from './tiles';

export type Settled = { kind: Uint8Array; baking: number; family: number; rough: boolean; tries: number; at: number };
/** Set by the net for its picture (ground-net.ts `netAhead`): paper as it was reads the tiles' own kinds. */
export const SETTLE = { on: false };
const SURE = 0.6;
/** The smooth ground's weights for four samples of the broader map about a place on one of them, and half way to the next. */
const WEIGH = [[1 / 6, 4 / 6, 1 / 6, 0], [1 / 48, 23 / 48, 23 / 48, 1 / 48]];
/** Down to this level the family with most of the land comes first; from the next on the broader map has its say. */
const FAR_OFF = 3;
const WATER = 0, WOODS = 1, OPEN = 2, BARE = 3, COLD = 4;
export const familyOfKind = (kind: number): number => OF[kind % BIOMES];
const OF = Uint8Array.from({ length: BIOMES }, (_, b) => {
  if (b === BIOME.DEEP || b === BIOME.SEA || b === BIOME.SHELF) return WATER;
  if (b === BIOME.FOREST || b === BIOME.BOREAL || b === BIOME.JUNGLE) return WOODS;
  if (b === BIOME.GRASS || b === BIOME.SAVANNA || b === BIOME.WETLAND || b === BIOME.TUNDRA) return OPEN;
  return b === BIOME.ICE || b === BIOME.SNOW || b === BIOME.SEA_ICE ? COLD : BARE;
});
const W = TILE + 2;
const RAW = new Uint8Array(W * W);
const P = new Float64Array(3);
const COUNT = new Float64Array(BIOMES);
const HEADS = new Float64Array(5);
const steps = TILE - 1;
/** The commonest kind of a family among those counted. */
function mostOf(family: number, or: number): number {
  let best = or, most = 0;
  for (let b = 0; b < BIOMES; b += 1) if (OF[b] === family && COUNT[b] > most) { most = COUNT[b]; best = b; }
  return best;
}
/** The kinds at a tile's samples, as they are drawn. */
export function kindsOf(wt: WorldTiles, t: Tile, frame: number, clock: number): Uint8Array {
  if (!SETTLE.on) return t.biome;
  const was = t.settled, baking = bakingOf(wt);
  if (was !== undefined && was.baking === baking && was.family === FAMILIES.id && !(was.rough && was.tries < 4 && clock - was.at > 0.4)) return was.kind;
  const out = new Uint8Array(TILE * TILE);
  let rough = false;
  if (t.level <= FAR_OFF) {
    for (let j = 0, n = 0; j < W; j += 1) for (let i = 0; i < W; i += 1, n += 1) {
      if (i > 0 && j > 0 && i <= TILE && j <= TILE) { RAW[n] = t.biome[(j - 1) * TILE + i - 1]; continue; }
      facePoint(t.face, t.a0 + ((i - 1) / steps) * t.side, t.b0 + ((j - 1) / steps) * t.side, P);
      faceOf(P[0], P[1], P[2]);
      const q = finest(wt, FA[0], FA[1], FA[2], t.level, frame);
      if (q.level < t.level) rough = true;
      RAW[n] = q.biome[nearest(q, FA[1], FA[2])];
    }
    for (let j = 0, k = 0; j < TILE; j += 1) for (let i = 0; i < TILE; i += 1, k += 1) {
      const own = t.biome[k];
      if (OF[own] === WATER) { out[k] = own; continue; }
      COUNT.fill(0);
      HEADS.fill(0);
      for (let y = 0; y < 3; y += 1) for (let x = 0; x < 3; x += 1) { const b = RAW[(j + y) * W + i + x]; if (OF[b] === WATER) continue; COUNT[b] += 1; HEADS[OF[b]] += 1; }
      let f = OF[own];
      for (let g = 1; g < 5; g += 1) if (HEADS[g] > HEADS[f]) f = g;
      out[k] = mostOf(f, own);
    }
  } else {
    const o = t.parent as Tile, K = kindsOf(wt, o, frame, clock), H = o.height, i0 = (t.i & 1) * (steps / 2), j0 = (t.j & 1) * (steps / 2);
    for (let j = 0, k = 0; j < TILE; j += 1) for (let i = 0; i < TILE; i += 1, k += 1) {
      const own = t.biome[k];
      COUNT.fill(0);
      HEADS.fill(0);
      const x0 = i0 + (i >> 1) - 1, y0 = j0 + (j >> 1) - 1;
      const wx = WEIGH[i & 1], wy = WEIGH[j & 1];
      for (let y = y0; y < y0 + 4; y += 1) for (let x = x0; x < x0 + 4; x += 1) {
        const m = wx[x - x0] * wy[y - y0];
        if (m === 0) continue;
        let b: number;
        if (x >= 0 && y >= 0 && x < TILE && y < TILE) b = K[y * TILE + x];
        else {
          facePoint(o.face, o.a0 + (x / steps) * o.side, o.b0 + (y / steps) * o.side, P);
          faceOf(P[0], P[1], P[2]);
          const a = FA[1], c = FA[2], q = finest(wt, FA[0], a, c, o.level, frame);
          if (q.level < o.level) rough = true;
          b = kindsOf(wt, q, frame, clock)[nearest(q, a, c)];
        }
        COUNT[b] += m;
        HEADS[OF[b]] += m;
      }
      let f = OF[own], sure = -1;
      for (let g = 0; g < 5; g += 1) if (HEADS[g] >= SURE) sure = g;
      if (sure >= 0 && sure !== f && f !== WATER) {
        // (An island may rise out of the sea; out of a lake nothing does.)
        const m = Math.min(TILE - 1, j0 + ((j + 1) >> 1)) * TILE + Math.min(TILE - 1, i0 + ((i + 1) >> 1));
        if (sure !== WATER || t.height[k] <= 0 || H[m] > 0.005) f = sure;
      }
      out[k] = f === OF[own] ? own : mostOf(f, own);
    }
  }
  t.settled = { kind: out, baking, family: FAMILIES.id, rough, tries: (was?.tries ?? 0) + 1, at: clock };
  return out;
}
const nearest = (q: Tile, a: number, b: number): number => {
  const u = Math.min(steps, Math.max(0, Math.round(((a - q.a0) / q.side) * steps))), v = Math.min(steps, Math.max(0, Math.round(((b - q.b0) / q.side) * steps)));
  return v * TILE + u;
};
