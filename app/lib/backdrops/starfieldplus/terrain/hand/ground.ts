/**
 * THE HAND: a tile of the world's ground as columns of whole amounts, as it was before any hand. 1024 is a unit sheet, a tenth of a tile's height: `whole`.
 * What stands here is still: every law leaves it as it is (each law says how), so a tile may sleep, and only what a hand began ever moves.
 */
import { BIOME, isSea } from '../biome';
import type { World } from '../planet';
import { bakeRiversSome, type RiverNet } from '../rivers';
import { TILE, bakeTile, makeTile, makeWorldTiles, type Tile } from '../tiles';
import { LEVEL, faceIn, iIn, jIn } from './places';

export const whole = (height: number): number => Math.round(height * 10240);

/** A tile before any hand, 256 places. `top`: its surface (water too); `bed` under it; `water` and `ice` on it; `sea`: 1 the sea, 2 a river or a lake; `run`: how high the land lies on the whole there (which way a river runs); `cold`: its warmth in sixteenths of a degree. */
export type Ground = {
  top: Int32Array;
  bed: Int32Array;
  water: Int32Array;
  ice: Int32Array;
  soil: Int32Array;
  sand: Int32Array;
  green: Int32Array;
  cold: Int32Array;
  run: Int32Array;
  sea: Uint8Array;
  kind: Uint8Array;
};
export type Grounds = (key: number) => Ground;

/** How deep a river or lake stands, and the least and most of a sea (whole amounts): a river's own depth is nowhere said. */
export const RIVER_DEEP = 96;
const SEA_MOST = 4096;

/** Per kind of ground: soil, sand, green, warmth. (Kinds not named: bare rock at 18 degrees.) */
const LIES: Partial<Record<number, readonly [number, number, number, number]>> = {
  [BIOME.SAND]: [0, 900, 0, 300],
  [BIOME.GRASS]: [1200, 0, 500, 260],
  [BIOME.SAVANNA]: [1000, 100, 340, 380],
  [BIOME.HOT_DESERT]: [100, 900, 0, 460],
  [BIOME.COLD_DESERT]: [500, 300, 0, 64],
  [BIOME.FOREST]: [1500, 0, 820, 240],
  [BIOME.BOREAL]: [1200, 0, 760, 70],
  [BIOME.JUNGLE]: [1800, 0, 1000, 400],
  [BIOME.WETLAND]: [1800, 0, 700, 260],
  [BIOME.TUNDRA]: [700, 0, 0, -40],
  [BIOME.ICE]: [0, 0, 0, -200],
  [BIOME.SNOW]: [300, 0, 0, -120],
  [BIOME.SEA_ICE]: [0, 0, 0, -120],
  [BIOME.LAVA]: [0, 0, 0, 700],
  [BIOME.ASH]: [600, 0, 0, 380],
  [BIOME.DUNES]: [0, 2000, 0, 460],
  [BIOME.SALT]: [0, 300, 0, 400],
};
const BARE: readonly [number, number, number, number] = [0, 0, 0, 288];

const corners = new Int32Array(4);
/** The kind of ground a place has: water where at least two of its four samples are, else the kind most of them are. */
function kindOf(B: Uint8Array): number {
  let best = B[corners[0]];
  let most = 0;
  for (let c = 0; c < 4; c += 1) {
    const b = B[corners[c]];
    let n = 0;
    for (let d = 0; d < 4; d += 1) if (B[corners[d]] === b) n += 1;
    if (n > most || (n === most && isSea(b) && !isSea(best))) {
      most = n;
      best = b;
    }
  }
  return best;
}

export function groundOf(w: World, t: Tile): Ground {
  const n = 256;
  const g: Ground = {
    top: new Int32Array(n), bed: new Int32Array(n), water: new Int32Array(n), ice: new Int32Array(n), soil: new Int32Array(n), sand: new Int32Array(n),
    green: new Int32Array(n), cold: new Int32Array(n), run: new Int32Array(n), sea: new Uint8Array(n), kind: new Uint8Array(n),
  };
  let broad = t;
  for (let up = 0; up < 3 && broad.parent !== null; up += 1) broad = broad.parent;
  const H = t.height;
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const at = y * 16 + x;
      const k = y * TILE + x;
      corners[0] = k;
      corners[1] = k + 1;
      corners[2] = k + TILE;
      corners[3] = k + TILE + 1;
      const kind = kindOf(t.biome);
      const wet = isSea(kind);
      let sum = 0;
      let many = 0;
      for (let c = 0; c < 4; c += 1) {
        if (wet !== isSea(t.biome[corners[c]])) continue;
        sum += H[corners[c]];
        many += 1;
      }
      const high = sum / many;
      const [soil, sand, green, cold] = LIES[kind] ?? BARE;
      g.kind[at] = kind;
      g.cold[at] = w.kind === 'airless' ? -600 : cold;
      g.soil[at] = soil;
      g.sand[at] = sand;
      g.green[at] = w.kind === 'airless' ? 0 : green;
      // (Under 0 the picture reads 0: the sea's face, and the low land beside it.)
      const top = whole(high > 0 ? high : 0);
      g.top[at] = top;
      if (kind === BIOME.SEA_ICE || kind === BIOME.ICE || kind === BIOME.SNOW) {
        g.ice[at] = 200;
        g.bed[at] = top - 200;
        if (kind === BIOME.SEA_ICE) g.sand[at] = 200;
      } else if (wet) {
        const sea = high <= 0;
        const deep = sea ? Math.max(RIVER_DEEP, Math.min(SEA_MOST, whole(-high))) : RIVER_DEEP;
        g.sea[at] = sea ? 1 : 2;
        g.water[at] = deep;
        g.bed[at] = top - deep;
        g.soil[at] = 200;
        g.sand[at] = 200;
      } else g.bed[at] = top;
      // (On the whole: three levels coarser, eight places to a sample.)
      const u = ((t.i & 7) * 16 + x + 0.5) / 8;
      const v = ((t.j & 7) * 16 + y + 0.5) / 8;
      const i = u | 0;
      const j = v | 0;
      const fu = u - i;
      const fv = v - j;
      const o = j * TILE + i;
      const B = broad.height;
      g.run[at] = Math.round(((B[o] * (1 - fu) + B[o + 1] * fu) * (1 - fv) + (B[o + TILE] * (1 - fu) + B[o + TILE + 1] * fu) * fv) * 163840);
    }
  }
  return g;
}

/**
 * THE ONE DOOR heights come through. The hand's ground is whatever `bakeTile` says, in its own thread; where that asks for land which has to be made first (LAND
 * GROWN BY RAIN, in pieces), whoever makes it puts itself here, and is asked for each stretch before it is read: the world, its face, its corner there and how wide it
 * is (each -1 to 1 along a face). `name`: which land that is, so that a land kept from before is not taken for this one's.
 */
export const landFirst: { ready: ((w: World, face: number, a: number, b: number, side: number) => void) | null; name: string } = { ready: null, name: '' };

/** How many of the ground's own tiles are kept on the way down to the hand's, before the lot is begun again. */
const KEPT_MOST = 6000;
/** ...and how many of the hand's own, as columns. */
const COLUMNS_MOST = 700;

/** The world's own ground, baked here as it is asked for (about a millisecond a tile): the very same whoever asks, and when. */
export function groundsOf(w: World, net: RiverNet): Grounds {
  if (!net.baked) bakeRiversSome(net, Infinity);
  const wt = makeWorldTiles(w, false, true);
  // (The roots again, with the rivers it was handed.)
  wt.rivers = net;
  const begin = (): void => {
    for (let f = 0; f < 6; f += 1) {
      wt.roots[f] = makeTile(f, 0, 0, 0, null, w.eight);
      bakeTile(w, wt.roots[f], -Infinity, net);
    }
    wt.count = 6;
  };
  begin();
  const columns = new Map<number, Ground>();
  return (key) => {
    const kept = columns.get(key);
    if (kept !== undefined) return kept;
    if (columns.size >= COLUMNS_MOST) for (const first of columns.keys()) { columns.delete(first); break; }
    if (wt.count > KEPT_MOST) begin();
    const i = iIn(key);
    const j = jIn(key);
    // (Three levels up is the coarsest it is read from: which way a river runs.)
    const wide = 2 / (1 << (LEVEL - 3));
    landFirst.ready?.(w, faceIn(key), -1 + (i >> 3) * wide, -1 + (j >> 3) * wide, wide);
    let t = wt.roots[faceIn(key)];
    for (let l = LEVEL - 1; l > 0; l -= 1) {
      const ci = (i >> l) & 1;
      const cj = (j >> l) & 1;
      let child = t.children[ci + cj * 2];
      if (child === null) {
        child = makeTile(t.face, t.level + 1, t.i * 2 + ci, t.j * 2 + cj, t, w.eight);
        bakeTile(w, child, -Infinity, net);
        t.children[ci + cj * 2] = child;
        wt.count += 1;
      }
      t = child;
    }
    const own = makeTile(t.face, LEVEL, i, j, t, w.eight);
    bakeTile(w, own, -Infinity, net);
    const made = groundOf(w, own);
    columns.set(key, made);
    return made;
  };
}
