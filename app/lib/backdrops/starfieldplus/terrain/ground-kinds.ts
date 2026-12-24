/**
 * THE NEW GROUND, piece D: A LAKE THE BROADER MAP HAS STAYS A LAKE (ONE LAND, docs/lanes/new-ground/BRIEF.md, law 1).
 *
 * Each map asks by itself, more or less broadly, where water lies, and a lake seen from orbit was dry sand from half as high. So where at least SURE of what lies about a place on the broader map is water, the finer one has
 * water there too; and that map had it from the one over it. An island may still rise out of the sea; out of a lake nothing does. Water the finer map finds for itself may always come: it was too small before.
 *
 * Tried for every kind of ground (PAPER FITS' `familyAt`, and the broad maps asking as finely as the fifth) and thrown away, counted on four worlds with Temp/new-ground/kept.cjs: more ground was lost on the way down, not less, for
 * what the broadest maps say of a mountain is wrong, and their borders ran straight. Without any rule 96 to 99 of 100 cells of land are of one kind at every height.
 */
import { BIOME, BIOMES } from './biome';
import { snoise } from './noise';
import { FAMILIES, STAMP, WATER, bakingOf } from './paper-sheet';
import { FA, TILE, faceOf, facePoint, finest, type Tile, type WorldTiles } from './tiles';

/** `from`: what the broader map said when it was settled (another answer there, and it is settled again); `seen`: the picture it was last found good for. */
export type Settled = { from: Uint8Array | null; seen: number; kind: Uint8Array; baking: number; family: number; rough: boolean; tries: number; at: number };
/** `pools`: the world has no ocean, so what lies low in it is no sea with islands but a lake. Set by the net for its picture (ground-net.ts `netAhead`): paper as it was reads the tiles' own kinds. */
export const SETTLE = { on: false, pools: false };
/** The share of water about a place from which it is water; and how far that wanders: cut from the broader map's few samples alone, a shore ran dead straight along a row of them. */
const SURE = 0.5;
const WANDERS = 0.22;
/** The smooth ground's weights for four samples of the broader map about a place on one of them, and half way to the next. */
const WEIGH = [[1 / 6, 4 / 6, 1 / 6, 0], [1 / 48, 23 / 48, 23 / 48, 1 / 48]];
const P = new Float64Array(3);
const steps = TILE - 1;
const wetKind = (b: number): boolean => WATER[b] === 1 && b % BIOMES !== BIOME.SEA_ICE;

/** The kinds at a tile's samples, as they are drawn. */
export function kindsOf(wt: WorldTiles, t: Tile, frame: number, clock: number): Uint8Array {
  if (!SETTLE.on || t.parent === null) return t.biome;
  const was = t.settled;
  if (was !== undefined && was.seen === STAMP.is) return was.kind;
  const o = t.parent, baking = bakingOf(wt), K = kindsOf(wt, o, frame, clock);
  if (was !== undefined && was.baking === baking && was.family === FAMILIES.id && was.from === K && !(was.rough && was.tries < 12 && clock - was.at > 0.4)) { was.seen = STAMP.is; return was.kind; }
  let rough = false, any = false;
  const out = new Uint8Array(t.biome), H = o.height, i0 = (t.i & 1) * (steps / 2), j0 = (t.j & 1) * (steps / 2);
  for (let j = 0, k = 0; j < TILE; j += 1) for (let i = 0; i < TILE; i += 1, k += 1) {
    if (WATER[out[k]] === 1) continue;
    const x0 = i0 + (i >> 1) - 1, y0 = j0 + (j >> 1) - 1, wx = WEIGH[i & 1], wy = WEIGH[j & 1];
    let wet = 0, kind = BIOME.SHELF as number;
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
      if (wetKind(b)) { wet += m; kind = b; }
    }
    if (wet < SURE - WANDERS) continue;
    const m = Math.min(steps, j0 + ((j + 1) >> 1)) * TILE + Math.min(steps, i0 + ((i + 1) >> 1));
    if (!SETTLE.pools && t.height[k] > 0 && H[m] <= 0.005) continue;
    facePoint(t.face, t.a0 + (i / steps) * t.side, t.b0 + (j / steps) * t.side, P);
    const often = 9 / o.side;
    if (wet < SURE + WANDERS * snoise(wt.world.warpNoise, P[0] * often, P[1] * often, P[2] * often, false)) continue;
    out[k] = kind;
    any = true;
  }
  // (The same answer as before is the same: nothing that was drawn by it is drawn again.)
  const kind = !any ? t.biome : was !== undefined && was.baking === baking && same(was.kind, out) ? was.kind : out;
  t.settled = { from: K, seen: STAMP.is, kind, baking, family: FAMILIES.id, rough, tries: (was?.tries ?? 0) + 1, at: clock };
  return kind;
}
const same = (a: Uint8Array, b: Uint8Array): boolean => { for (let k = 0; k < a.length; k += 1) if (a[k] !== b[k]) return false; return true; };
const nearest = (q: Tile, a: number, b: number): number => {
  const u = Math.min(steps, Math.max(0, Math.round(((a - q.a0) / q.side) * steps))), v = Math.min(steps, Math.max(0, Math.round(((b - q.b0) / q.side) * steps)));
  return v * TILE + u;
};
