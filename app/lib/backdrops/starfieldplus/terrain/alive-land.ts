import { UNDER, type Grown } from './alive';
import { BIOME } from './biome';
import { makeNoise, snoise, type Noise } from './noise';
import { TILE, facePoint, type Tile, type WorldTiles } from './tiles';

/**
 * LIFE COMES OVER A LAND (`alive.ts`): each spot of the ground has its turn, a share from 0 to 1, by where it lies, and is bare ground until life has come so far. Written into the tiles' own kinds, in place, as `tiles.ts` `ease` does when rivers
 * come: so an edge of green is drawn as any edge between two kinds of ground is, and moves over the land.
 *
 * A SPOT'S TURN, from three causes: how high it lies over the sea (the shores, the river plains and the valleys first, the heights last), what kind of ground it is (wet first, then the woods, then the cold; grass and the dry plains last: the order
 * of our own world's land), and chance, in patches from a thousand kilometres down to some tens. A pure function of the world and the place, so every tile of it, coarse or fine, says the same.
 */
const WETNESS: ReadonlyMap<number, number> = new Map([[BIOME.WETLAND, 0], [BIOME.JUNGLE, 0.15], [BIOME.FOREST, 0.3], [BIOME.BOREAL, 0.5], [BIOME.TUNDRA, 0.65], [BIOME.GRASS, 0.8], [BIOME.SAVANNA, 1]]);
const DRY = 0.9;
const BARE: ReadonlyMap<number, number> = new Map(UNDER);
/** What each cause counts for; `high`: a height over the sea past which a place is as late as any (planet.ts units: a temperate peak is about 4, and most land lies under 1). `from`, `to`: what the three come to on nearly all land, drawn out over the whole of the time. */
export const TURN = { height: 0.45, kind: 0.25, chance: 0.3, high: 1.6, sea: 0.6, from: 0.14, to: 0.74 } as const;
/** Turns are held inside these, so that a land is wholly bare at 0 and wholly alive at 1. */
const [FIRST, LAST] = [0.004, 0.996];

/** The turn of a spot of kind `kind`, `height` over the sea, with `chance` 0 to 1. The sea's own goes by chance and depth alone. */
export function turnOf(kind: number, height: number, chance: number): number {
  const by = kind === BIOME.SHELF
    ? TURN.sea * chance + (1 - TURN.sea) * Math.min(1, Math.max(0, -height) / 0.4)
    : (TURN.height * Math.sqrt(Math.min(1, Math.max(0, height) / TURN.high)) + TURN.kind * (WETNESS.get(kind) ?? DRY) + TURN.chance * chance - TURN.from) / (TURN.to - TURN.from);
  return Math.min(LAST, Math.max(FIRST, by));
}

const SIZES = [[5, 0.5], [17, 0.3], [60, 0.2]] as const;
/** Chance at a place: patches within patches, 0 to 1. */
function chanceAt(noise: Noise, x: number, y: number, z: number): number {
  let sum = 0;
  for (const [f, much] of SIZES) sum += much * snoise(noise, x * f, y * f, z * f);
  return Math.min(1, Math.max(0, 0.5 + 0.75 * sum));
}

/** A tile's ground as it will be, each living spot's turn (2: not a living one), and what was written last: where the tile has another kind than that, somebody else has been at it (it was baked anew, or a brook came). */
type Kept = { full: Uint8Array; turn: Float32Array; shown: Uint8Array; at: number; sea: number };
const KEPT = new WeakMap<Tile, Kept>();
const NOISE = new WeakMap<WorldTiles, Noise>();
const BARED = new WeakSet<WorldTiles>();
const P = new Float64Array(3);
const NEVER = 2;

function learn(t: Tile, k: number, noise: Noise, kept: Kept): void {
  const kind = t.biome[k];
  kept.full[k] = kept.shown[k] = kind;
  if (!BARE.has(kind)) return void (kept.turn[k] = NEVER);
  const step = t.side / (TILE - 1);
  facePoint(t.face, t.a0 + (k % TILE) * step, t.b0 + Math.floor(k / TILE) * step, P);
  kept.turn[k] = turnOf(kind, t.height[k], chanceAt(noise, P[0], P[1], P[2]));
}

/** One tile as far grown as life has come; true when a spot of it changed. */
function growTile(t: Tile, grown: Grown, noise: Noise): boolean {
  let kept = KEPT.get(t);
  let fresh = false;
  if (kept === undefined) {
    const n = t.biome.length;
    kept = { full: new Uint8Array(n), turn: new Float32Array(n), shown: new Uint8Array(n), at: -1, sea: -1 };
    for (let k = 0; k < n; k += 1) learn(t, k, noise, kept);
    KEPT.set(t, kept);
    fresh = true;
  } else {
    // (Baked anew, or a brook has come since: that is what it will be from now on.)
    for (let k = 0; k < t.biome.length; k += 1) if (t.biome[k] !== kept.shown[k]) { learn(t, k, noise, kept); fresh = true; }
  }
  if (!fresh && kept.at === grown.share && kept.sea === grown.sea) return false;
  [kept.at, kept.sea] = [grown.share, grown.sea];
  let other = false;
  for (let k = 0; k < t.biome.length; k += 1) {
    const turn = kept.turn[k];
    const full = kept.full[k];
    const now = turn === NEVER || turn <= (full === BIOME.SHELF ? grown.sea : grown.share) ? full : (BARE.get(full) as number);
    if (kept.shown[k] === now) continue;
    t.biome[k] = kept.shown[k] = now;
    other = true;
  }
  if (other) t.kinds = null;
  return other;
}

/** Every tile of a world there is, once its new ones are in: true when something of its ground is another (a view held at rest is to be taken anew). Nobody says: nothing is done, and what had been bared is whole again. */
export function growLand(wt: WorldTiles, grown: Grown | undefined): boolean {
  if (grown === undefined || (grown.share >= 1 && grown.sea >= 1)) {
    if (!BARED.has(wt)) return false;
    BARED.delete(wt);
    grown = { share: 1, sea: 1, bears: true };
  } else BARED.add(wt);
  let noise = NOISE.get(wt);
  if (noise === undefined) NOISE.set(wt, (noise = makeNoise((wt.world.seed ^ 0x11fe) >>> 0)));
  const [told, by] = [grown, noise];
  let other = false;
  const walk = (t: Tile): void => {
    if (!t.asked && growTile(t, told, by)) other = true;
    for (const c of t.children) if (c !== null) walk(c);
  };
  for (const r of wt.roots) walk(r);
  return other;
}
