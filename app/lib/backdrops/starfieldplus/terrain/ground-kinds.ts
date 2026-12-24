/**
 * THE NEW GROUND, pieces D and D2: ONE LAND BY ONE LIST (docs/lanes/new-ground/BRIEF.md, law 1).
 *
 * Each map used to ask by itself, more or less broadly, what lies on the ground, and they answered differently: a lake seen from orbit was dry sand from half as high. Now what lies on a world is worked out ONCE (`listSteps`): the
 * land asked at one fineness all over it (LISTED: samples 0.004 radii apart), and out of that alone the broader maps, each from the one under it, by who has most of the ground about a place (its family first: woods, open land,
 * bare, cold, water). So a piece on a broad map is there on every finer one, because it was made from them. No broad map asks the land any more.
 *
 * Past the list's own fineness, and from each of its maps to the next, one rule (`settle`): where the broader map is plainly of one kind, it stays so. A border may move by about half a sample, a bit of another kind too small to
 * have been seen from higher up may come, and nothing else: no piece goes, and none that would have been seen comes. A thin piece holds its own as a broad one does. Rivers alone go by each map's own water (their law is piece F's).
 *
 * It takes a helper thread some seconds (bake-thread.ts), once for a world, in orbit; the page's own thread a slice a picture where there is none. Until it is there each map says what it says by itself.
 */
import { BIOME, BIOMES, isSea } from './biome';
import { hash32, makeNoise, snoise, type Noise } from './noise';
import { OUT, sample, type World } from './planet';
import { DISP, meander, type RiverNet } from './rivers';
import { FACES, FA, TILE, bakeHand, bakeTile, faceOf, facePoint, finest, makeTile, type Tile, type WorldTiles } from './tiles';

/** `from`: what the broader map said when it was settled (another answer there, and it is settled again); `seen`: the picture it was last found good for. */
export type Settled = { from: Uint8Array | null; seen: number; kind: Uint8Array; list: List | null; own: Uint8Array; rough: boolean; tries: number; at: number };
/** The list: per level its six faces' kinds, sample by sample, sides shared (`across(level)` a row). */
export type List = { maps: Uint8Array[][]; /** The same with the great rivers drawn over the finest of them: what is shown. What is finer than the list is settled by `maps`, or a river would stay as wide as its line all the way down. */ shown: Uint8Array[][] };
/** `on`: set by the net for its picture (ground-net.ts `netAhead`): paper as it was reads the tiles' own kinds. `is`: which picture this is. */
export const SETTLE = { on: false, is: 0 };
/** The level of tiles the land is asked at: its samples are as fine as the slope a kind goes by (biome.ts BIOME_FOOTPRINT). */
export const LISTED = 5;
const steps = TILE - 1;
export const across = (level: number): number => steps * 2 ** level + 1;

const WET = Uint8Array.from({ length: 256 }, (_, b) => (isSea(b % BIOMES) && b % BIOMES !== BIOME.SEA_ICE ? 1 : 0));
/** Near relations: water, woods, open land, bare, cold. */
const FAMILY_OF = Uint8Array.from({ length: BIOMES }, (_, b) => (WET[b] === 1 ? 0 : b === BIOME.FOREST || b === BIOME.BOREAL || b === BIOME.JUNGLE ? 1 : b === BIOME.GRASS || b === BIOME.SAVANNA || b === BIOME.WETLAND || b === BIOME.TUNDRA ? 2 : b === BIOME.ICE || b === BIOME.SNOW || b === BIOME.SEA_ICE ? 4 : 3));
/** What lies there, as it is drawn: on a world that is no ice world land ice is snow (it lay in the snow as pale blue puddles, wherever the land was a little lower). */
const plain = (w: World): Uint8Array => Uint8Array.from({ length: 256 }, (_, b) => (b === BIOME.ICE && w.kind !== 'ice' ? BIOME.SNOW : b));
const PLAIN = new WeakMap<World, { of: Uint8Array; noise: Noise }>();
const plainOf = (w: World): { of: Uint8Array; noise: Noise } => { let p = PLAIN.get(w); if (p === undefined) { p = { of: plain(w), noise: makeNoise(hash32(w.seed, 417)) }; PLAIN.set(w, p); } return p; };

const middles = new WeakMap<World, number>();
/** How steep the middle of a world's dry land lies (heights a radian), read as broadly as the map: once a world. */
export function middleOf(w: World): number {
  let m = middles.get(w);
  if (m === undefined) {
    const all: number[] = [];
    for (let n = 0; n < MIDDLE_OF; n += 1) {
      const y = 1 - (2 * (n + 0.5)) / MIDDLE_OF, out = Math.sqrt(1 - y * y);
      const h = sample(w, Math.cos(n * 2.399963) * out, y, Math.sin(n * 2.399963) * out, 0.0019, true);
      if (!w.hasSea || h > 0) all.push(Math.hypot(OUT[1], OUT[2], OUT[3]));
    }
    all.sort((p, q) => p - q);
    m = all.length < 20 ? 0 : all[all.length >> 1];
    middles.set(w, m);
  }
  return m;
}
const MIDDLE_OF = 600;
/** ALL STEEP GROUND IS BARE ROCK: grass, wood and sand hold up to this slope (heights a radian). */
const HOLDS = 16;
const HOLDS_TIMES = 3.4;
/** (None on a world of sand: there it was scraps, and the cliffs say it all.) */
const holds = (w: World): number => (w.kind === 'desert' ? Infinity : Math.max(HOLDS, HOLDS_TIMES * middleOf(w)));
/** Never what lies on things or flows: snow, ice, dunes, water. */
const LIES = Uint8Array.from({ length: BIOMES }, (_, b) => (isSea(b) || b === BIOME.SEA_ICE || b === BIOME.SNOW || b === BIOME.ICE || b === BIOME.DUNES || b === BIOME.LAVA || b === BIOME.MIRROR ? 1 : 0));
const steepAt = (t: Tile, k: number): number => Math.hypot(t.slope[k * 3], t.slope[k * 3 + 1], t.slope[k * 3 + 2]);
/** The finest tiles whose slope is asked for that (the map the light near the ground is read off, and the great steps). */
const STEEP_LEVEL = 6;
/** What lies at a tile's samples by its own asking, the steep ground bare; kept with it. */
function lying(w: World, t: Tile): Uint8Array {
  if (t.lying !== undefined && t.lying.own === t.biome) return t.lying.kind;
  const { of } = plainOf(w), kind = new Uint8Array(TILE * TILE), most = holds(w);
  let q = t;
  while (q.level > STEEP_LEVEL && q.parent !== null) q = q.parent;
  const on = t.side / q.side, x0 = ((t.a0 - q.a0) / q.side) * steps, y0 = ((t.b0 - q.b0) / q.side) * steps;
  for (let j = 0, k = 0; j < TILE; j += 1) for (let i = 0; i < TILE; i += 1, k += 1) {
    const b = (kind[k] = of[t.biome[k]]);
    if (LIES[b] === 1 || b === BIOME.ROCK) continue;
    if (q === t) { if (steepAt(t, k) > most) kind[k] = BIOME.ROCK; continue; }
    const u = x0 + i * on, v = y0 + j * on, a = Math.min(steps - 1, u | 0), c = Math.min(steps - 1, v | 0), x = u - a, y = v - c, o = c * TILE + a;
    if ((steepAt(q, o) * (1 - x) + steepAt(q, o + 1) * x) * (1 - y) + (steepAt(q, o + TILE) * (1 - x) + steepAt(q, o + TILE + 1) * x) * y > most) kind[k] = BIOME.ROCK;
  }
  t.lying = { own: t.biome, kind };
  return kind;
}

/* ------------------------------------------------------------------ the rule */

/** The smooth ground's weights for four samples of the broader map about a place on one of them, and half way to the next. */
const WEIGH = [[1 / 6, 4 / 6, 1 / 6, 0], [1 / 48, 23 / 48, 23 / 48, 1 / 48]];
/** A finer map's own answer stands where its kind has at least this share of the broader map about; and how far that wanders, or a border held back ran dead straight along the broader map's samples. */
const SHARE = 0.24;
/** ...and inside the list, whose broader maps are made from the finer ones and so are seldom wrong, and the finer ones never: far less. */
const SHARE_LISTED = 0.09;
const WANDERS = 0.1;
/** A piece of the broader map with no room for three samples each way counts for so much more, or its neighbours wear it away. */
const THIN = 1.6;
/** The tile's own samples and OWN past its edges; the broader map's under them and OVER past those. */
const OWN = 4;
const O = TILE + 2 * OWN;
const OVER = 3;
const Q = steps / 2 + 1 + 2 * OVER;
const mine = new Uint8Array(O * O);
const its = new Uint8Array(Q * Q);
const weight = new Float32Array(Q * Q);
const solid = new Uint8Array(O * O);
const big = new Uint8Array(O * O);
const votes = new Float32Array(256);
const P = new Float64Array(3);
/** From `mine` and `its` into `out` (a tile's samples). `past`: this is past the list's own fineness; `rivers`: the broader map has rivers in it. */
function settle(out: Uint8Array, noise: Noise, face: number, a0: number, b0: number, side: number, past: boolean, rivers = false): void {
  // Which of its own pieces are BROAD: three samples each way of one kind (and all within two samples of one of those, or a piece that may not come would leave its corners behind).
  solid.fill(0);
  big.fill(0);
  let one = true;
  for (let k = 1; k < O * O && one; k += 1) if (mine[k] !== mine[0]) one = false;
  if (one) for (let k = 0; k < Q * Q; k += 1) if (its[k] !== mine[0]) { one = false; break; }
  if (one) { out.fill(mine[0]); return; }
  for (let j = 1; j < O - 1; j += 1) for (let i = 1, k = j * O + 1; i < O - 1; i += 1, k += 1) {
    const b = mine[k];
    if (mine[k - 1] === b && mine[k + 1] === b && mine[k - O] === b && mine[k + O] === b && mine[k - O - 1] === b && mine[k - O + 1] === b && mine[k + O - 1] === b && mine[k + O + 1] === b) solid[k] = 1;
  }
  for (let j = OWN; j < O - OWN; j += 1) for (let i = OWN, k = j * O + OWN; i < O - OWN; i += 1, k += 1) {
    const b = mine[k];
    for (let y = -OWN + 1; y < OWN && big[k] === 0; y += 1) for (let x = -OWN + 1; x < OWN; x += 1) if (solid[k + y * O + x] === 1 && mine[k + y * O + x] === b) { big[k] = 1; break; }
  }
  // ...and how much each sample of the broader map weighs. (Its rivers nothing: where they run each map says for itself. Two samples each way of water are a lake.)
  for (let j = 1; j < Q - 1; j += 1) for (let i = 1, k = j * Q + 1; i < Q - 1; i += 1, k += 1) {
    const b = its[k], l = its[k - 1] === b, r = its[k + 1] === b, u = its[k - Q] === b, d = its[k + Q] === b;
    const lu = l && u && its[k - Q - 1] === b, ru = r && u && its[k - Q + 1] === b, ld = l && d && its[k + Q - 1] === b, rd = r && d && its[k + Q + 1] === b;
    if (past && rivers && WET[b] === 1 && !lu && !ru && !ld && !rd) { weight[k] = 0; continue; }
    let wide = lu && ru && ld && rd;
    for (let y = -1; y <= 1 && !wide; y += 1) for (let x = -1; x <= 1 && !wide; x += 1) {
      const c = k + y * Q + x, cx = i + x, cy = j + y;
      if (its[c] !== b || cx < 1 || cy < 1 || cx > Q - 2 || cy > Q - 2) continue;
      wide = its[c - 1] === b && its[c + 1] === b && its[c - Q] === b && its[c + Q] === b && its[c - Q - 1] === b && its[c - Q + 1] === b && its[c + Q - 1] === b && its[c + Q + 1] === b;
    }
    weight[k] = wide ? 1 : THIN;
  }
  const often = 9 / (side * 2), held = past ? SHARE : SHARE_LISTED, wanders = past ? WANDERS : 0.04;
  for (let j = 0, k = 0; j < TILE; j += 1) for (let i = 0; i < TILE; i += 1, k += 1) {
    const m = (j + OWN) * O + i + OWN, own = mine[m];
    const x0 = (i >> 1) + OVER - 1, y0 = (j >> 1) + OVER - 1, wx = WEIGH[i & 1], wy = WEIGH[j & 1];
    let all = 0, most = 0, top = own;
    for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) {
      const c = (y0 + y) * Q + x0 + x, w = wx[x] * wy[y] * weight[c];
      if (w === 0) continue;
      all += w;
      const s = (votes[its[c]] += w);
      if (s > most) { most = s; top = its[c]; }
    }
    const share = all > 0 ? votes[own] / all : 1;
    for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) votes[its[(y0 + y) * Q + x0 + x]] = 0;
    // (Bare rock in the middle of snow is snow, as in the list: a finer map brings none.)
    if (past && own === BIOME.ROCK && (top === BIOME.SNOW || top === BIOME.ICE)) { out[k] = top; continue; }
    if (own === top || share >= held + wanders || big[m] === 0 || (past && WET[own] === 1)) { out[k] = own; continue; } // (Past the list water always comes: its lakes and its sea are the list's; what is new is a river, and one held back was a chain of pools.)
    if (share > held - wanders) {
      facePoint(face, a0 + (i / steps) * side, b0 + (j / steps) * side, P);
      if (share >= held + wanders * snoise(noise, P[0] * often, P[1] * often, P[2] * often, false)) { out[k] = own; continue; }
    }
    out[k] = top;
  }
}

/* ------------------------------------------------------------------ the list */

/** The sample nearest a place past a face's side, on the face it lies on. */
function past(maps: Uint8Array[], n: number, face: number, i: number, j: number): number {
  facePoint(face, -1 + (2 * i) / (n - 1), -1 + (2 * j) / (n - 1), P);
  faceOf(P[0], P[1], P[2]);
  const x = Math.min(n - 1, Math.max(0, Math.round(((FA[1] + 1) / 2) * (n - 1)))), y = Math.min(n - 1, Math.max(0, Math.round(((FA[2] + 1) / 2) * (n - 1))));
  return maps[FA[0]][y * n + x];
}
const at = (maps: Uint8Array[], n: number, face: number, i: number, j: number): number => (i >= 0 && j >= 0 && i < n && j < n ? maps[face][j * n + i] : past(maps, n, face, i, j));
/** Two faces share their sides' samples: both say what the first of them says. */
function sides(maps: Uint8Array[], n: number): void {
  for (let face = 1; face < 6; face += 1) for (let s = 0; s < 4; s += 1) for (let q = 0; q < n; q += 1) {
    const i = s === 0 ? 0 : s === 1 ? n - 1 : q, j = s === 2 ? 0 : s === 3 ? n - 1 : q;
    facePoint(face, -1 + (2 * i) / (n - 1), -1 + (2 * j) / (n - 1), P);
    for (let g = 0; g < face; g += 1) {
      const f = FACES[g], d = P[0] * f[0] + P[1] * f[1] + P[2] * f[2];
      if (d < 0.5) continue;
      const a = (P[0] * f[3] + P[1] * f[4] + P[2] * f[5]) / d, b = (P[0] * f[6] + P[1] * f[7] + P[2] * f[8]) / d;
      if (a < -1 - 1e-9 || a > 1 + 1e-9 || b < -1 - 1e-9 || b > 1 + 1e-9) continue;
      maps[face][j * n + i] = maps[g][Math.round(((b + 1) / 2) * (n - 1)) * n + Math.round(((a + 1) / 2) * (n - 1))];
      break;
    }
  }
}
/** Water has a little more say than land: a lake matters. */
const LAKES = 1.25;
/** ...and the place itself so much more than one beside it: by twice, what was two samples wide on the finer map was gone. */
const MIDDLE = 3;
/** BARE ROCK IN THE MIDDLE OF SNOW OR ICE is snow or ice: how a mountain lies is told by its light, and a patch of rock on a white one stood there like a block or a board. (Rock beside anything else stays: the steep ground under the snow.) */
function bareInSnow(A: Uint8Array, n: number): void {
  const seen = new Uint8Array(A.length), pile: number[] = [], piece: number[] = [];
  for (let from = 0; from < A.length; from += 1) {
    if (A[from] !== BIOME.ROCK || seen[from] === 1) continue;
    let cold = 0, other = 0, as = BIOME.SNOW as number;
    piece.length = 0;
    pile.push(from);
    seen[from] = 1;
    while (pile.length > 0) {
      const k = pile.pop() as number, x = k % n;
      piece.push(k);
      for (const o of [x > 0 ? k - 1 : -1, x < n - 1 ? k + 1 : -1, k - n, k + n]) {
        if (o < 0 || o >= A.length) continue;
        const b = A[o];
        if (b === BIOME.ROCK) { if (seen[o] === 0) { seen[o] = 1; pile.push(o); } }
        else if (b === BIOME.SNOW || b === BIOME.ICE) { cold += 1; as = b; } else other += 1;
      }
    }
    if (cold > 1.5 * other) for (const k of piece) A[k] = as;
  }
}
/**
 * NO FRAYS, NO CRUMBS: a sample of water that is in no square of four (a thread, a frayed shore) and a piece of anything of fewer than CRUMB samples take what most of the LAND round them is (by a plain count water, one kind among many, drowned every patchwork of woods and meadows). Twice, for what is left of a thread. Of the list's own fineness only: the broader maps are made from it.
 */
const CRUMB = 4;
function clean(A: Uint8Array, n: number): void {
  const as = Uint8Array.from({ length: BIOMES }, (_, b) => (WET[b] === 1 ? 0 : b)), was = new Uint8Array(A.length), out = new Uint8Array(A.length), seen = new Uint8Array(A.length), pile: number[] = [], piece: number[] = [];
  const by = new Uint16Array(BIOMES);
  for (let pass = 0; pass < 2; pass += 1) {
    was.set(A);
    out.fill(0);
    seen.fill(0);
    const like = (k: number, x: number, y: number, b: number): boolean => x < 0 || y < 0 || x >= n || y >= n || as[was[k]] === b;
    for (let y = 0, k = 0; y < n; y += 1) for (let x = 0; x < n; x += 1, k += 1) {
      const b = as[was[k]];
      if (WET[was[k]] === 0) continue;
      const l = like(k - 1, x - 1, y, b), e = like(k + 1, x + 1, y, b), u = like(k - n, x, y - 1, b), d = like(k + n, x, y + 1, b);
      if (!((l && u && like(k - n - 1, x - 1, y - 1, b)) || (e && u && like(k - n + 1, x + 1, y - 1, b)) || (l && d && like(k + n - 1, x - 1, y + 1, b)) || (e && d && like(k + n + 1, x + 1, y + 1, b)))) out[k] = 1;
    }
    for (let from = 0; from < A.length; from += 1) {
      if (seen[from] === 1 || out[from] === 1) continue;
      const b = as[was[from]];
      let edge = false;
      piece.length = 0;
      pile.push(from);
      seen[from] = 1;
      while (pile.length > 0) {
        const k = pile.pop() as number, x = k % n;
        if (piece.length < CRUMB) piece.push(k);
        if (x === 0 || x === n - 1 || k < n || k >= A.length - n) edge = true;
        for (const o of [x > 0 ? k - 1 : -1, x < n - 1 ? k + 1 : -1, k - n, k + n]) if (o >= 0 && o < A.length && seen[o] === 0 && out[o] === 0 && as[was[o]] === b) { seen[o] = 1; pile.push(o); }
      }
      if (!edge && piece.length < CRUMB) for (const k of piece) out[k] = 1;
    }
    for (let y = 0, k = 0; y < n; y += 1) for (let x = 0; x < n; x += 1, k += 1) {
      if (out[k] === 0) continue;
      by.fill(0);
      let best = -1;
      for (let v = -2; v <= 2; v += 1) for (let u = -2; u <= 2; u += 1) {
        const o = k + v * n + u;
        if (x + u < 0 || y + v < 0 || x + u >= n || y + v >= n || out[o] === 1) continue;
        const b = was[o];
        if (WET[b] === 1) continue;
        by[b] += 9 - u * u - v * v;
        if (best < 0 || by[b] > by[best]) best = b;
      }
      if (best >= 0) A[k] = best;
    }
  }
}
/**
 * WHAT IS THREE SAMPLES WIDE on a map is two on the broader one, even where most of the ground about is another's: a map shows a wood or a pond it can just show, and a little larger than it is. (Left to the count, a wood
 * of eight cells of the picture came from nowhere on the way down.) The smallest first, so the larger stand where two want one place.
 */
const PIECE_LEAST = 9;
function small(fine: Uint8Array, fn: number, out: Uint8Array, m: number): void {
  const seen = new Uint8Array(fn * fn), pile: number[] = [], found: { size: number; at: number; kind: number }[] = [];
  for (let from = 0; from < fn * fn; from += 1) {
    if (seen[from] === 1) continue;
    const kind = fine[from], family = FAMILY_OF[kind] === 0 ? 0 : -1, like = (k: number): boolean => fine[k] === kind || (family === 0 && WET[fine[k]] === 1);
    let size = 0, core = -1, shown = false;
    pile.push(from);
    seen[from] = 1;
    while (pile.length > 0) {
      const k = pile.pop() as number, x = k % fn, y = (k / fn) | 0;
      size += 1;
      if (!shown && size < PIECE_MOST && (x & 1) === 0 && (y & 1) === 0 && x < fn - 2 && y < fn - 2) {
        const o = (y >> 1) * m + (x >> 1), is = (b: number): boolean => b === kind || (family === 0 && WET[b] === 1);
        shown = is(out[o]) && is(out[o + 1]) && is(out[o + m]) && is(out[o + m + 1]);
      }
      if (core < 0 && x > 0 && y > 0 && x < fn - 1 && y < fn - 1 && like(k - 1) && like(k + 1) && like(k - fn) && like(k + fn) && like(k - fn - 1) && like(k - fn + 1) && like(k + fn - 1) && like(k + fn + 1)) core = k;
      if (x > 0 && seen[k - 1] === 0 && like(k - 1)) { seen[k - 1] = 1; pile.push(k - 1); }
      if (x < fn - 1 && seen[k + 1] === 0 && like(k + 1)) { seen[k + 1] = 1; pile.push(k + 1); }
      if (y > 0 && seen[k - fn] === 0 && like(k - fn)) { seen[k - fn] = 1; pile.push(k - fn); }
      if (y < fn - 1 && seen[k + fn] === 0 && like(k + fn)) { seen[k + fn] = 1; pile.push(k + fn); }
    }
    if (!shown && core >= 0 && size >= PIECE_LEAST && size < PIECE_MOST) found.push({ size, at: core, kind });
  }
  found.sort((p, q) => p.size - q.size || p.at - q.at);
  for (const { at: k, kind } of found) {
    const o = Math.min(m - 2, ((k / fn) | 0) >> 1) * m + Math.min(m - 2, (k % fn) >> 1);
    out[o] = out[o + 1] = out[o + m] = out[o + m + 1] = kind;
  }
}
/** (One so large shows by itself.) */
const PIECE_MOST = 400;
/**
 * THE GREAT RIVERS, whole, each a line one sample wide from where it carries so much water to the sea, on the list's finest three maps alike. (Piece F's law will say how wide and how many; until then this keeps the ones a world is
 * known by from falling into pools, which is what a net of samples makes of a river as narrow as they are apart.) Where it is snow and ice all year the river is ice.
 */
const RIVER_FROM = 60;
const RIVERS_ON = 3;
function withRivers(maps: Uint8Array[][], net: RiverNet): Uint8Array[][] {
  if (!net.baked || !net.active) return maps;
  const out = maps.map((M, l) => (l < RIVERS_ON ? M : M.map((A) => A.slice())));
  for (let c = 0; c < net.down.length; c += 1) {
    const d = net.down[c];
    if (d < 0 || net.flow[c] < RIVER_FROM || net.height[c] < 0) continue;
    for (let l = RIVERS_ON; l < maps.length; l += 1) {
      const n = across(l), A = [net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2]], B = [net.P[d * 3], net.P[d * 3 + 1], net.P[d * 3 + 2]];
      const parts = Math.max(1, Math.ceil(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) * (n - 1) * 1.5));
      let face = -1, i0 = 0, j0 = 0;
      const wet = (f: number, i: number, j: number): void => { const k = j * n + i, b = out[l][f][k]; if (WET[b] === 0) out[l][f][k] = b === BIOME.SNOW || b === BIOME.ICE || b === BIOME.SEA_ICE ? BIOME.SEA_ICE : BIOME.SHELF; };
      for (let q = 0; q <= parts; q += 1) {
        const x = A[0] + ((B[0] - A[0]) * q) / parts, y = A[1] + ((B[1] - A[1]) * q) / parts, z = A[2] + ((B[2] - A[2]) * q) / parts, r = 1 / Math.sqrt(x * x + y * y + z * z);
        // (Where the finer maps have it: they look for it a meander away.)
        meander(net, x * r, y * r, z * r, 0.002);
        faceOf(x * r - DISP[0], y * r - DISP[1], z * r - DISP[2]);
        const f = FA[0], i = Math.min(n - 1, Math.max(0, Math.round(((FA[1] + 1) / 2) * (n - 1)))), j = Math.min(n - 1, Math.max(0, Math.round(((FA[2] + 1) / 2) * (n - 1))));
        // (Side by side, never corner to corner, or the line has gaps.)
        if (f === face) for (let u = i0, v = j0; u !== i || v !== j;) { if (u !== i) u += Math.sign(i - u); else v += Math.sign(j - v); wet(f, u, v); }
        else wet(f, i, j);
        face = f; i0 = i; j0 = j;
      }
    }
  }
  for (let l = RIVERS_ON; l < maps.length; l += 1) sides(out[l], across(l));
  return out;
}
/**
 * THE LIST of a world, in steps. First (D3) a list a level broader, from the tiles that are asked first anyway: a fourth of the time, handed over on the way (the one step that yields something); then the whole one.
 */
export function* listSteps(w: World, net: RiverNet): Generator<List | undefined, List> {
  const most = holds(w);
  // 1. WHAT LIES THERE, at one fineness. (Where a tile of the level over it is of one kind from side to side, its four are not asked.)
  const n = across(LISTED), many = 2 ** (LISTED - 1), full = Array.from({ length: 6 }, () => new Uint8Array(n * n));
  const firstN = across(LISTED - 1), first4 = Array.from({ length: 6 }, () => new Uint8Array(firstN * firstN)), tiles: Tile[] = [];
  for (let face = 0; face < 6; face += 1) for (let j = 0; j < many; j += 1) for (let i = 0; i < many; i += 1) {
    const t = makeTile(face, LISTED - 1, i, j, null, w.eight);
    bakeTile(w, t, 0, net);
    const lies = lying(w, t);
    for (let y = 0; y < TILE; y += 1) first4[face].set(lies.subarray(y * TILE, (y + 1) * TILE), (j * steps + y) * firstN + i * steps);
    tiles.push(t);
    yield;
  }
  yield yield* fromFine(w, net, first4, LISTED - 1);
  for (let face = 0; face < 6; face += 1) for (let j = 0; j < many; j += 1) for (let i = 0; i < many; i += 1) {
    const t = tiles[(face * many + j) * many + i], A = full[face];
    const own = lying(w, t), first = own[0];
    let one = true;
    for (let k = 0; k < TILE * TILE && one; k += 1) if (own[k] !== first || (LIES[first] === 0 && steepAt(t, k) > most / 2)) one = false;
    if (one) { for (let y = 0; y <= 2 * steps; y += 1) A.fill(first, (j * 2 * steps + y) * n + i * 2 * steps, (j * 2 * steps + y) * n + (i + 1) * 2 * steps + 1); continue; }
    for (let q = 0; q < 4; q += 1) {
      const c = makeTile(face, LISTED, i * 2 + (q & 1), j * 2 + (q >> 1), t, w.eight);
      bakeTile(w, c, 0, net);
      const lies = lying(w, c);
      for (let y = 0; y < TILE; y += 1) for (let x = 0; x < TILE; x += 1) A[(c.j * steps + y) * n + c.i * steps + x] = lies[y * TILE + x];
      yield;
    }
  }
  return yield* fromFine(w, net, full, LISTED);
}
/** The list whose finest map (`top` its level) is `full`: that one tidied, and the broader ones out of it. */
function* fromFine(w: World, net: RiverNet, full: Uint8Array[], top: number): Generator<undefined, List> {
  const { noise } = plainOf(w), n = across(top);
  const raw: Uint8Array[][] = Array.from({ length: top + 1 }, (_, l) => (l === top ? full : Array.from({ length: 6 }, () => new Uint8Array(across(l) ** 2))));
  sides(full, n);
  for (let face = 0; face < 6; face += 1) { bareInSnow(full[face], n); clean(full[face], n); yield; }
  sides(full, n);
  // 2. THE BROADER MAPS, each out of the one under it: who has most of the ground about a place, its family first.
  const by = new Float32Array(BIOMES), fam = new Float32Array(5);
  for (let l = top - 1; l >= 0; l -= 1) {
    const m = across(l), fine = raw[l + 1], fn = across(l + 1);
    for (let face = 0; face < 6; face += 1) {
      for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) {
        by.fill(0);
        fam.fill(0);
        for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) {
          const b = at(fine, fn, face, i * 2 + x, j * 2 + y), s = (x === 0 ? MIDDLE : 1) * (y === 0 ? MIDDLE : 1) * (WET[b] === 1 ? LAKES : 1);
          by[b] += s;
          fam[FAMILY_OF[b]] += s;
        }
        let f = 0, best = -1;
        for (let k = 1; k < 5; k += 1) if (fam[k] > fam[f]) f = k;
        for (let b = 0; b < BIOMES; b += 1) if (FAMILY_OF[b] === f && by[b] > 0 && (best < 0 || by[b] > by[best])) best = b;
        raw[l][face][j * m + i] = best;
      }
      small(fine[face], fn, raw[l][face], m);
      yield;
    }
    sides(raw[l], m);
  }
  // 3. BROAD ONES FIRST: each map keeps what the one over it has.
  const maps: Uint8Array[][] = [raw[0]];
  const out = new Uint8Array(TILE * TILE);
  for (let l = 1; l <= top; l += 1) {
    const m = across(l), pm = across(l - 1), up = maps[l - 1], own = raw[l], next = own.map((A) => A.slice()), side = 2 / 2 ** l;
    for (let face = 0; face < 6; face += 1) for (let j = 0; j < 2 ** l; j += 1) {
      for (let i = 0; i < 2 ** l; i += 1) {
        for (let y = 0, k = 0; y < O; y += 1) for (let x = 0; x < O; x += 1, k += 1) mine[k] = at(own, m, face, i * steps + x - OWN, j * steps + y - OWN);
        for (let y = 0, k = 0; y < Q; y += 1) for (let x = 0; x < Q; x += 1, k += 1) its[k] = at(up, pm, face, (i * steps) / 2 + x - OVER, (j * steps) / 2 + y - OVER);
        settle(out, noise, face, -1 + i * side, -1 + j * side, side, false);
        for (let y = 0; y < TILE; y += 1) next[face].set(out.subarray(y * TILE, (y + 1) * TILE), (j * steps + y) * m + i * steps);
      }
      if ((j & 3) === 3) yield;
    }
    sides(next, m);
    maps.push(next);
  }
  return { maps, shown: withRivers(maps, net) };
}

/** The next finer map's kinds over a tile of the list's broader levels, two samples to one of its own and one past its edges (`DENSE` a side), into `out`: what lies there costs nothing to know, and a small wood shows from twice as high. False: there is no such map. */
export const DENSE = 2 * steps + 3;
export function denser(wt: WorldTiles, t: Tile, out: Uint8Array): boolean {
  const list = SETTLE.on ? (wt.listing?.list ?? null) : null;
  if (list === null || t.level >= list.maps.length - 1) return false;
  const l = t.level + 1, n = across(l), maps = list.shown[l], x0 = t.i * 2 * steps - 1, y0 = t.j * 2 * steps - 1;
  for (let y = 0, k = 0; y < DENSE; y += 1) for (let x = 0; x < DENSE; x += 1, k += 1) out[k] = at(maps, n, t.face, x0 + x, y0 + y);
  return true;
}

/** What a world has of its list: once it is there; how it is being made; which baking of its ground it is of. */
export type Listing = { list: List | null; of: number; steps: Generator<List | undefined, List> | null; out: boolean; none?: boolean; /** Since when (the clock) a helper has drawn by it: what goes by it comes in over a second. */ since?: number };
/** A picture's part of the list: asked of a helper thread, or `ms` of the page's own. */
export function listSome(wt: WorldTiles, ms: number, now: () => number): void {
  if (!wt.rivers.baked) return;
  const again = wt.again ?? 0, l = (wt.listing ??= { list: null, of: -1, steps: null, out: false });
  if (l.of === again && (l.list !== null || l.out)) return;
  if (l.of !== again) { l.of = again; l.steps = null; l.out = false; l.list = null; }
  if (l.steps === null) {
    if (ms < 1e5 && l.none !== true) {
      if (wt.hand === undefined && bakeHand.start !== null) { try { wt.hand = bakeHand.start(wt); } catch { wt.hand = null; } }
      const hand = wt.hand ?? null;
      if (hand !== null && hand.alive() && hand.list(wt, (list, left) => { if (l.of !== again) return; l.out = false; l.list = list; if (list === null) { l.none = !left; l.of = -1; } })) { l.out = true; return; }
    }
    l.steps = listSteps(wt.world, wt.rivers);
  }
  const from = now();
  for (;;) {
    const step = l.steps.next();
    if (step.done === true) { l.list = step.value; l.steps = null; return; }
    if (step.value !== undefined && ms < 1e5) l.list = step.value;
    if (ms < 1e5 && now() - from >= ms) return;
  }
}

/* ------------------------------------------------------------------ a tile's kinds */

/** The tile and those round it on its own face, as fine as it (null: over the face's side, or not there yet). */
type Round = (Tile | null)[];
const rounds: Round[] = Array.from({ length: 2 }, () => new Array<Tile | null>(9).fill(null));
const ROUGH = { is: false };
function round(wt: WorldTiles, t: Tile, frame: number, into: Round): void {
  for (let n = 0; n < 9; n += 1) {
    const a = t.a0 + ((n % 3) - 0.5) * t.side, b = t.b0 + (((n / 3) | 0) - 0.5) * t.side;
    const q = n === 4 ? t : a < -1 || b < -1 || a > 1 || b > 1 ? null : finest(wt, t.face, a, b, t.level, frame);
    if (q !== null && q.level < t.level) ROUGH.is = true;
    into[n] = q !== null && q.level === t.level ? q : null;
  }
}
/** What lies at a sample of tile `t`, or past its edges (`x`, `y` in its samples): by `say`, off whichever tile has it. */
function reads(wt: WorldTiles, t: Tile, by: Round, x: number, y: number, frame: number, say: (q: Tile) => Uint8Array): number {
  const cx = x < 0 ? 0 : x > steps ? 2 : 1, cy = y < 0 ? 0 : y > steps ? 2 : 1, q = by[cy * 3 + cx];
  if (q !== null) return say(q)[(y - (cy - 1) * steps) * TILE + x - (cx - 1) * steps];
  facePoint(t.face, t.a0 + (x / steps) * t.side, t.b0 + (y / steps) * t.side, P);
  faceOf(P[0], P[1], P[2]);
  const a = FA[1], b = FA[2], r = finest(wt, FA[0], a, b, t.level, frame);
  if (r.level < t.level) ROUGH.is = true;
  return say(r)[Math.min(steps, Math.max(0, Math.round(((b - r.b0) / r.side) * steps))) * TILE + Math.min(steps, Math.max(0, Math.round(((a - r.a0) / r.side) * steps)))];
}
/** Whether the ground round a tile is there as fine as it (asked for, where it isn't). */
function beside(wt: WorldTiles, t: Tile, frame: number): boolean {
  let all = true;
  for (let n = 0; n < 9; n += 1) {
    if (n === 4) continue;
    facePoint(t.face, t.a0 + ((n % 3) - 0.5) * t.side, t.b0 + (((n / 3) | 0) - 0.5) * t.side, P);
    faceOf(P[0], P[1], P[2]);
    if (finest(wt, FA[0], FA[1], FA[2], t.level, frame).level < t.level) all = false;
  }
  return all;
}
/** What the list has of a tile without its rivers, for the maps finer than it; the last few kept. */
const bare = new Map<Tile, { list: List; kind: Uint8Array }>();
function bareOf(q: Tile, list: List): Uint8Array {
  const was = bare.get(q);
  if (was !== undefined && was.list === list) return was.kind;
  if (bare.size > 64) bare.clear();
  const kind = new Uint8Array(TILE * TILE), n = across(q.level), A = list.maps[q.level][q.face];
  for (let y = 0; y < TILE; y += 1) { const o = (q.j * steps + y) * n + q.i * steps; kind.set(A.subarray(o, o + TILE), y * TILE); }
  bare.set(q, { list, kind });
  return kind;
}
/** The kinds at a tile's samples, as they are drawn. */
export function kindsOf(wt: WorldTiles, t: Tile, frame: number, clock: number): Uint8Array {
  if (!SETTLE.on) return t.biome;
  const was = t.settled;
  if (was !== undefined && was.seen === SETTLE.is && was.own === t.biome) return was.kind;
  const list = wt.listing?.list ?? null, { noise } = plainOf(wt.world), baking = was !== undefined && was.own === t.biome && was.list === list;
  const top = list === null ? 0 : list.maps.length - 1;
  if (list === null || t.level <= top) {
    if (baking) { was!.seen = SETTLE.is; return was!.kind; }
    const kind = new Uint8Array(TILE * TILE);
    if (list === null) kind.set(lying(wt.world, t));
    else { const n = across(t.level), A = list.shown[t.level][t.face]; for (let y = 0; y < TILE; y += 1) { const o = (t.j * steps + y) * n + t.i * steps; kind.set(A.subarray(o, o + TILE), y * TILE); } }
    t.settled = { from: null, seen: SETTLE.is, kind, list, own: t.biome, rough: false, tries: 0, at: clock };
    return kind;
  }
  const o = t.parent as Tile, K = kindsOf(wt, o, frame, clock);
  if (baking && was!.from === K) {
    // (Laid with ground beside it that was not there yet: again once it is, and not before.)
    const again = was!.rough && was!.tries < 6 && clock - was!.at > 0.4;
    if (again) was!.at = clock;
    if (!again || !beside(wt, t, frame) || !beside(wt, o, frame)) { was!.seen = SETTLE.is; return was!.kind; }
  }
  // (The broader map's first, for that may settle tiles of its own.)
  const x0 = ((t.i & 1) * steps) / 2 - OVER, y0 = ((t.j & 1) * steps) / 2 - OVER, there = new Uint8Array(Q * Q);
  const say = (q: Tile): Uint8Array => (o.level > top ? kindsOf(wt, q, frame, clock) : bareOf(q, list));
  const by: Round = new Array<Tile | null>(9).fill(null);
  ROUGH.is = false;
  round(wt, o, frame, by);
  let rough = ROUGH.is;
  for (const q of by) if (q !== null) kindsOf(wt, q, frame, clock);
  for (let y = 0, k = 0; y < Q; y += 1) for (let x = 0; x < Q; x += 1, k += 1) { ROUGH.is = false; there[k] = reads(wt, o, by, x0 + x, y0 + y, frame, say); rough ||= ROUGH.is; }
  its.set(there);
  ROUGH.is = false;
  round(wt, t, frame, rounds[0]);
  for (let y = 0, k = 0; y < O; y += 1) for (let x = 0; x < O; x += 1, k += 1) mine[k] = reads(wt, t, rounds[0], x - OWN, y - OWN, frame, (q) => lying(wt.world, q));
  rough ||= ROUGH.is;
  const out = new Uint8Array(TILE * TILE);
  settle(out, noise, t.face, t.a0, t.b0, t.side, true, o.level > top);
  // (The same answer as before is the same: nothing that was drawn by it is drawn again.)
  const kind = was !== undefined && same(was.kind, out) ? was.kind : out;
  t.settled = { from: K, seen: SETTLE.is, kind, list, own: t.biome, rough, tries: (was?.own === t.biome ? was.tries : 0) + 1, at: clock };
  return kind;
}
const same = (a: Uint8Array, b: Uint8Array): boolean => { for (let k = 0; k < a.length; k += 1) if (a[k] !== b[k]) return false; return true; };
