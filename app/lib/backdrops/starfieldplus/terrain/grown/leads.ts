/**
 * THE LAND'S RECORD: the causes. For every sample of a square, how far each kind of ground leads there, told by the land itself (how steep, how cold, a hollow or a rib, sun or shade, a river's flat); `shares.ts` deals the parent's shares out by it.
 *
 * Two sorts of lead. ROCK, SCREE and SNOW are told outright, as odds: how much of such a sample is steeper than soil can lie on once it is grown (`steep-table.ts`, measured), how much of it stays white. All others only say where in the parent's sample a kind
 * would rather be; whether there is wood or grass at all was said by the coarsest level, once, and nobody below asks again.
 */
import { K, LAND_KINDS, REACH, WHOLE, WIDE } from './shares';
import { LAW } from './rock-switch';
import { CUTS, DUG, HANGS, DUG_BARE, DUG_SLOPES, ROCKS, SOILS, STEEP_BINS, STEEP_FROM, STEEP_TO } from './steep-table';
import * as LIT from './steep-table-rock';

/** From this level on a wall is told outright by its own height (`wallsOf`). */
export const WALLS_FROM = 5;
/** Samples of land known past the square: the shares' own reach, and four more to see a hollow by. */
export const HALO = REACH + 4;
export const RAST = 128 + 2 * HALO;
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Which row of the table a sample reads: no river of note in it, one that drains 40 square kilometres, one that drains a thousand. */
export const WATERS: readonly number[] = [0, 4e7, 1e9];
const within = (T: readonly (readonly (readonly number[])[])[], l: number, g: number, cut: number): number => {
  const R = T[clamp(l, 2, 7) - 2][cut], x = clamp(((Math.log(Math.max(1e-6, g)) - Math.log(STEEP_FROM)) / (Math.log(STEEP_TO) - Math.log(STEEP_FROM))) * (STEEP_BINS - 1), 0, STEEP_BINS - 1.0001), a = Math.floor(x);
  return R[a] + (R[a + 1] - R[a]) * (x - a);
};
/** How much of a sample of level `l`, slope `g` and water `cut` (0 to 2) is bare rock, and how much bare soil, once it is grown to the finest. */
export const steepWithin = (l: number, g: number, cut = 0): number => within(LAW.lit ? LIT.ROCKS : ROCKS, l, g, cut);
export const soilWithin = (l: number, g: number, cut = 0): number => within(LAW.lit ? LIT.SOILS : SOILS, l, g, cut);
/** How steep the walls of a cut stand, metres to a metre. */
export const WALL_SLOPE = 0.62;
/** For a part of rock beside a river, how much bare soil. */
export const SOIL_BESIDE = 0.7;
/** THE LEVEL THAT DIGS A RIVER: the first whose samples have it as a line (thirty of them drain into it). What a river's cut is like is told there, once, and every level under it says the same. */
export const digsAt = (water: number, stepOf: (l: number) => number): number => { for (let l = 2; l < 7; l += 1) if (water >= 30 * stepOf(l) ** 2) return l; return 7; };
/**
 * LIT ROCK HAS SUMS OF ITS OWN FOR HANGING WOOD (`LIT.HANGS`) AND THEY AREN'T TAKEN: `HANGS` promises 1.6 times what grows on walls, and what finds no wall lies on the valley's floor; with the true sum the floor by the landing lost its woods and stood there as a bare hump (`docs/lanes/the-line/REPORT.md`, 21).
 * How much of it is too steep to be grazed or to burn: wood hangs there under a grassland's climate as well, a little more where it is turned from the sun (`shade`, over nought).
 */
export const hangsWithin = (l: number, g: number, cut = 0, shade = 0): number => within(HANGS, l, g * (1 + 0.25 * Math.max(0, shade)), cut);
/**
 * WHO LIES ON A STEEP SLOPE, in the order they take the ground (docs/lanes/lit-rock/BRIEF.md). `g`: how steep the hillside is, read over some 50 m; `dip`: `ribAt`; `sun`: 1 where it looks at the noon sun, -1 where it turns its back to it; `dip`: 1 in a gully, -1 on a rib;
 * `dry`: 0 on living land, 1 on land where nothing grows.
 * ROCK begins where soil lets go: at 0.5 on the sun's side, where it dries, cracks and washes off, at 0.75 on the other; sooner on a rib and much later in a gully, where it gathers, so rock runs in ribs from top to foot with green between them; and later on dry land, where no water carries it down. The steeper the surer.
 * That is the ground under one's feet. A hillside is ledges and steps: read over 50 m, a third of it is steeper than 0.5 where it falls by 0.4 (measured: Temp/lit-rock/fine.cjs), and from that third on it is told as rock, in one piece, and
 * not as wood with specks in it. In shade roots hold what lies between, so there it takes half of it over 0.75: that is where it falls by 0.65. `sunny` and `shaded` are those two.
 */
export const BARE = { sunny: 0.4, shaded: 0.65, gully: 0.2, rib: 0.1, dry: 0.06, most: 0.92 } as const;
export const bareFrom = (sun: number, dip = 0, dry = 0): number => (BARE.sunny + BARE.shaded) / 2 - ((BARE.shaded - BARE.sunny) / 2) * sun + (dip > 0 ? BARE.gully : BARE.rib) * dip + BARE.dry * dry;
/** `edge`: how far to each side of that border a sample holds some of both. */
export const bareAt = (g: number, sun: number, dip: number, dry: number, edge: number): number => { const at = bareFrom(sun, dip, dry); return BARE.most * smooth(at - edge, at + edge, g); };
/** WOOD hangs on what is too steep to be grazed or to burn: from 0.18 on in the shade; on the sun's side only from 0.33, with meadow under it, and past 0.6 it finds no hold there. */
export const hangsAt = (g: number, sun: number): number => { const s = Math.max(0, sun), a = 0.1 + 0.15 * s; return smooth(a, a + 0.16, g) * (1 - 0.8 * s * smooth(0.45, 0.6, g)); };
const dug = (T: readonly (readonly number[])[], l: number, g: number): number => {
  const x = Math.log(clamp(g, DUG_SLOPES[0], DUG_SLOPES[DUG_SLOPES.length - 1])); let k = 0; while (k < DUG_SLOPES.length - 2 && x > Math.log(DUG_SLOPES[k + 1])) k += 1;
  const a = Math.log(DUG_SLOPES[k]), t = (x - a) / (Math.log(DUG_SLOPES[k + 1]) - a), R = T[clamp(l, 2, 4) - 2]; return R[k] + (R[k + 1] - R[k]) * t;
};
/** A river's cut, by the level `l` that digs it and that land's slope `g` there (measured: `DUG`): how deep it lies under the land beside it once all is grown, how wide its cut is from rim to rim (metres), and how much of the ground within `BESIDE` of it is bare rock. */
export const BESIDE = 200;
export function cutOf(l: number, g: number): { deep: number; wide: number; bare: number } { const deep = dug(DUG, l, g); return { deep, wide: (2 * deep) / WALL_SLOPE, bare: dug(LAW.lit ? LIT.DUG_BARE : DUG_BARE, l, g) }; }
/** How deep the deepest cut in a sample goes under its mean, metres; nought from level 6 on, where cuts are heights. */
export const cutWithin = (l: number, g: number, cut = 0): number => (l > 5 ? 0 : within(CUTS, l, g, cut));
/** How much of it stays white the year round: `colder` degrees under the line where snow stays. The finer land in it stands higher and lower than its mean: some, and more on a slope. */
export const whiteWithin = (colder: number, g: number, step: number): number => 1 / (1 + Math.exp(clamp(-colder / (0.45 + 0.0065 * 0.35 * Math.min(1, g) * Math.min(step, 7000)), -30, 30)));

/**
 * GREEN OR YELLOW GOES BY WATER, NOT BY WARMTH: how much of a grassland is straw, 0 to 1. `falls`: rain against what this warmth could drink; two thirds of that is the usual border of the dry lands on a map, and grass turns to straw
 * within some twentieth of it. Asked in one place only, by the first level to say who lives there; the ball is its sum and all others are dealt from it.
 */
export const strawOf = (rain: number, degrees: number): number => { const falls = (2.9 * rain) / (0.3 + 0.05 * clamp(degrees, 3, 30)), water = falls / (1 + falls); return 1 - smooth(0.35, 0.45, water); };

export type Land = {
  l: number; /** Metres to a sample. */ step: number;
  /** RAST by RAST, the first sample being -HALO: heights, how high over the nearest water. */
  h: Float32Array; up: Float32Array;
  /** WIDE by WIDE, the first being -REACH: degrees there at its own height; how far off a great river, against half its flat; patches of better soil and old burns of the sizes this level is the first to hold. */
  heat: Float32Array; flat: Float32Array; soil: Float32Array;
  /** WIDE by WIDE: how much water cuts through, 0 to 2 (`WATERS`). */
  cut: Uint8Array;
  /** WIDE by WIDE: how much of a sample is bare rock beside a river that runs through it, while the river's cut is narrower than a sample and so no height shows it; 0 to 1. */
  gorge: Float32Array;
  /** Which way the pole lies in samples (a unit way): at the square's first corner, and by how much more a sample farther right and farther up. */
  pole: readonly number[];
  /** How much of the woods' raggedness this level still can't hold: the softer, the less it tells wood and grass apart. */
  soft: number;
};
const odds = (p: number): number => Math.log((p + 1e-5) / (1 - p + 1e-5));
/** A lead that can't run away: near nought itself, never over `most`. */
const held = (v: number, most: number): number => most * Math.tanh(v / most);

/**
 * HOW A HILLSIDE FALLS at sample `c`, for whoever lies on it: over 48 m, and with half that weight over 97, so that one step in it makes no face and a face is one piece. (6 m of ground can be a bump: level 7 reads as far as level 6 does. Over 97 m
 * alone, on level 5, a hillside is told flatter: `FLATTER`. By more and with a wide edge the sum over many places would come out to the part, but then every smooth hill gets some rock that no finer level can find a place for, and it lies there as scraps: so level 5 says rather too little, and the finer walls come on top.) Into `FALL`: to the right, up.
 */
const FALL = [0, 0], FLATTER = 1.15;
function fallAt(h: Float32Array, c: number, l: number, step: number): number {
  const e = l < 7 ? 1 : 4, x = c % RAST, y = (c / RAST) | 0, far = l > 5 && x >= 2 * e && y >= 2 * e && x < RAST - 2 * e && y < RAST - 2 * e, a = 2 * e, m = l === 5 ? FLATTER : 1; let u = (h[c + e] - h[c - e]) / (2 * e * step), v = (h[c + e * RAST] - h[c - e * RAST]) / (2 * e * step);
  if (far && u * u + v * v > 0.33 * 0.33) { /* (a step that lies back by itself is no face, however steep it is round it) */ u = (2 * u + (h[c + a] - h[c - a]) / (2 * a * step)) / 3; v = (2 * v + (h[c + a * RAST] - h[c - a * RAST]) / (2 * a * step)) / 3; }
  FALL[0] = u * m; FALL[1] = v * m; return Math.sqrt(u * u + v * v) * m;
}
/**
 * RIB OR GULLY, for the slope read last (`FALL`): -1 on a rib, 1 in a gully: how a place lies against the ground some 50 m to both sides of it ALONG the wall, there and as far up and down it, so that a rib is one from top to foot.
 */
function ribAt(h: Float32Array, c: number, l: number, step: number): number {
  const n = l === 5 ? 1 : l === 6 ? 2 : 8, m = Math.sqrt(FALL[0] * FALL[0] + FALL[1] * FALL[1]); if (m < 1e-6) return 0;
  const x0 = c % RAST, y0 = (c / RAST) | 0, ux = (FALL[0] / m) * n, uy = (FALL[1] / m) * n; let sum = 0, all = 0;
  const at = (x: number, y: number): number => h[Math.min(RAST - 1, Math.max(0, Math.round(y))) * RAST + Math.min(RAST - 1, Math.max(0, Math.round(x)))];
  for (let k = -1; k <= 1; k += 1) { const x = x0 + k * ux, y = y0 + k * uy, much = k === 0 ? 2 : 1; sum += much * ((at(x - uy, y + ux) + at(x + uy, y - ux)) / 2 - at(x, y)); all += much; }
  return Math.tanh(sum / all / (0.05 * n * step));
}
/** `where`: only there (`mixed`). */
export function leadsOf(o: Land, where: Uint8Array | null = null): Float32Array {
  const { l, step, h, up } = o, out = new Float32Array(WIDE * WIDE * LAND_KINDS), wants = new Float32Array(WIDE * WIDE);
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x, c = (y + 4) * RAST + x + 4, k = w * LAND_KINDS; if (where !== null && where[w] === 0) continue;
    const gx = (h[c + 1] - h[c - 1]) / (2 * step), gy = (h[c + RAST] - h[c - RAST]) / (2 * step), g = Math.sqrt(gx * gx + gy * gy);
    const round = (h[c + 3] + h[c - 3] + h[c + 3 * RAST] + h[c - 3 * RAST]) / 4 - h[c], dip = Math.tanh(round / (step * 0.18)), shade = clamp(-(gx * (o.pole[0] + o.pole[2] * (x - REACH) + o.pole[4] * (y - REACH)) + gy * (o.pole[1] + o.pole[3] * (x - REACH) + o.pole[5] * (y - REACH))) * 4, -1, 1), low = 1 - smooth(1, 26, up[c]), flat = o.flat[w], heat = o.heat[w];
    const white = whiteWithin(-9 - heat + 1.5 * shade * smooth(0.03, 0.2, g), g, step), rock = Math.min(0.9, steepWithin(l, g, o.cut[w]) + o.gorge[w]) * (1 - 0.7 * white), soil = Math.min(0.9, soilWithin(l, g, o.cut[w]) + SOIL_BESIDE * o.gorge[w]) * (1 - white);
    // (From 97 m a sample down a wall is told outright, `wallsOf`; what rock the parent has over that goes where the same law comes next: so a face grows a little wider, and nothing is strewn thinly over a hillside.)
    if (LAW.lit && l >= WALLS_FROM) { const hill = fallAt(h, c, l, step), sun = (FALL[0] * (o.pole[0] + o.pole[2] * (x - REACH) + o.pole[4] * (y - REACH)) + FALL[1] * (o.pole[1] + o.pole[3] * (x - REACH) + o.pole[5] * (y - REACH))) / Math.max(1e-6, hill); out[k + K.ROCK] = held((hill - bareFrom(sun, ribAt(h, c, l, step))) / (l === 5 ? 0.06 : 0.02), 9); }
    else out[k + K.ROCK] = odds(clamp(rock - 0.25 * Math.max(0, dip) * rock, 0, 0.999)); out[k + K.SCREE] = !LAW.lit || l < 6 ? out[k + K.ROCK] - 0.7 : 6 * smooth(0.18, 0.3, g) - 5 * smooth(0.55, 0.75, g) - 3; /* (a fan lies back) */ out[k + K.SOIL] = odds(clamp(soil, 0, 0.999));
    out[k + K.SNOW] = odds(white); out[k + K.ICE] = 0;
    // A wood keeps to slopes, hollows and shade, off the river's flat, and where the soil is better or no fire was; the more a level can hold, the plainer.
    wants[w] = 0.5 * smooth(0.05, 0.4, g) + 0.12 * low * (1 - smooth(0.02, 0.1, g)) - 0.75 * (1 - smooth(0.55, 1.05, flat)) + 0.12 * dip + 0.07 * shade * smooth(0.02, 0.15, g) + o.soil[w];
    out[k + K.BROAD] = held(0.12 * (heat - 7), 2); out[k + K.NEEDLE] = -out[k + K.BROAD];
    out[k + K.STRAW] = held(-0.9 * dip - 0.5 * shade - 0.8 * low - 1.2 * o.soil[w], 2);
    out[k + K.MARSH] = held(3 * (1 - smooth(0.05, 0.3, flat)) + 1.6 * low + 1.2 * dip - 12 * g, 5);
    out[k + K.MOSS] = held(-0.35 * (heat + 2), 3);
  }
  // (AN EDGE IS AS WIDE AS A SAMPLE: where the reasons change from one sample to the next, the sample they change on holds some of both. Told more surely than that, an edge could only lie on the lines between the parent's samples.)
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x; if (where !== null && where[w] === 0) continue;
    const a = x > 0 ? 1 : 0, b = x < WIDE - 1 ? 1 : 0, c = y > 0 ? WIDE : 0, d = y < WIDE - 1 ? WIDE : 0, over = Math.hypot((wants[w + b] - wants[w - a]) / (a + b), (wants[w + d] - wants[w - c]) / ((c + d) / WIDE)), lead = held((4 * wants[w]) / Math.max(1.33 * o.soft, 1.4 * over), 5);
    out[w * LAND_KINDS + K.BROAD] += lead; out[w * LAND_KINDS + K.NEEDLE] += lead;
  }
  // (Rounded, so that the last places of a sum, which two neighbours reckon each in its own way, never tip a sixteenth.)
  for (let k = 0; k < out.length; k += 1) out[k] = Math.round(out[k] * 512) / 512;
  return out;
}

/**
 * HOW WET THE GROUND IS, 0 to 1, by METRE's own sum (metre/field.ts and make.ts: what drains through, a river's flat near its water, less where the sun dries it, more where it rains), so that a meadow is straw and sedge in the same places from above.
 * `water`: square metres that drain through a sample; above 6 m a sample that says nothing of a hillside, and what drains through a common one is taken, on ground a little rougher than its mean. `faces`: how steeply it climbs toward its own pole; `far`: 0 on the line, 1 a good way from it.
 */
export function wetnessOf(l: number, water: number, g: number, faces: number, far: number, floor: boolean, up: number, rain: number): number {
  const soak = 0.75 * clamp(((l >= 7 ? Math.sqrt(water) : 6.5) / (10 + 260 * (l >= 7 ? g : g + 0.04))) * 1.1, 0, 1), near = floor && l >= 6 ? 0.95 * clamp(1.15 - (up + 0.75) / 1.25, 0, 1) : 0, sun = clamp(((1 + faces * 1.15 * far) / Math.sqrt(1 + g * g)) * 0.5, 0, 1);
  return clamp(Math.max(soak, near) + 0.34 - (sun - 0.42) * 1.15 + 0.36 * (rain - 0.4), 0, 1);
}

/** A sample of which so much is bare by its own height is a WALL: from 97 m a sample down, where a slope is the land's own and no mean of a hill and a valley. */
const WALL = 0.05;
/** ...and one of which so much is too steep to graze carries its wood by itself. */
const HANG = 0.25;
/**
 * RUBBLE LIES UNDER A FACE, where the slope lies back: a fan at the foot of each gully, as long as the face over it is high and at the most some 150 m, narrow above and broad below, with gaps between. No face over it, no rubble. Told once, at 24 m a
 * sample (`FANS`); the finer level is dealt it. `from`, `full`: how steep the ground must be to hold it, `last`, `none`: and where stones roll on; `long`: how many samples at the most. `ofRock`: how much of it there is for each part of rock, for the far land, which sees no fan (measured: Temp/lit-rock/amounts.cjs).
 */
export const RUBBLE = { from: 0.24, full: 0.29, last: 0.52, none: 0.6, long: 6, most: 0.85, ofRock: 0.18 } as const;
/** What a slope's rock leaves lying of itself, for the far land's sums: nought while the switch is off. */
export const rubbleSum = (): number => (LAW.lit ? RUBBLE.ofRock : 0);
const FANS = 6;
/** `alive` (WIDE by WIDE): how much of the ground round a sample is living land by the parent, 0 to 1. Rock, bare soil, broadleaf wood, needle wood and rubble, one after another. */
function wallsLit(o: Land, alive: Float32Array | null = null): Uint8Array | null {
  if (o.l < WALLS_FROM) return null;
  const n = WIDE * WIDE, out = new Uint8Array(5 * n), { h, step } = o;
  const edge = o.l === 5 ? 0.06 : 0.02, slopeAt = (c: number): number => fallAt(h, c, o.l, step);
  /** ...for the slope read last, `sun` as `bareFrom` has it. */
  const sunAt = (x: number, y: number, g: number): number => (FALL[0] * (o.pole[0] + o.pole[2] * (x - REACH) + o.pole[4] * (y - REACH)) + FALL[1] * (o.pole[1] + o.pole[3] * (x - REACH) + o.pole[5] * (y - REACH))) / Math.max(1e-6, g);
  const dipAt = (c: number): number => ribAt(h, c, o.l, step); /* (for the slope read last) */
  const face = new Float32Array(n), own = (c: number): number => { const e = o.l < 7 ? 1 : 4; return Math.hypot(h[c + e] - h[c - e], h[c + e * RAST] - h[c - e * RAST]) / (2 * e * step); };
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x, c = (y + 4) * RAST + x + 4, g = slopeAt(c); if (g < 0.1) continue;
    face[w] = bareAt(g, sunAt(x, y, g), dipAt(c), 1 - (alive === null ? 1 : alive[w]), edge);
  }
  // FEW AND LARGE, AND ROCK RUNS: whether a place is face is said by what lies up and down the slope from it (some 60 m each way) and a little to its sides: over a quarter of it, for a rib is narrow; so ribs hang together from top to foot, a crumb goes and a hole closes. (The edge is a sample wide and no less, or a finer level could only follow the squares of this one.) Never on ground that lies back by itself.
  if (o.l > 5) { const was = face.slice(), far = o.l === 6 ? 3 : 5, by = o.l === 6 ? 1 : 2, aside = o.l === 6 ? 0.8 : 2.4, get = (u: number, v: number): number => was[Math.min(WIDE - 1, Math.max(0, Math.round(v))) * WIDE + Math.min(WIDE - 1, Math.max(0, Math.round(u)))];
    for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) { const w = y * WIDE + x, c = (y + 4) * RAST + x + 4, g = slopeAt(c); if (g < 0.2 || own(c) < 0.33) { face[w] = 0; continue; } const ux = (FALL[0] / g) * by, uy = (FALL[1] / g) * by, vx = (-FALL[1] / g) * aside, vy = (FALL[0] / g) * aside; let sum = 0, all = 0;
      for (let k = -far; k <= far; k += 1) { const much = far + 1 - Math.abs(k), a = x + k * ux, b = y + k * uy; sum += much * (2 * get(a, b) + get(a + vx, b + vy) + get(a - vx, b - vy)); all += 4 * much; } face[w] = BARE.most * smooth(0.05, 0.5, sum / all); } }
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x, g = slopeAt((y + 4) * RAST + x + 4); if (g < 0.1) { face[w] = 0; continue; }
    const white = g > 0.95 ? 0 : whiteWithin(-9 - o.heat[w], g, step), rock = face[w] * (1 - 0.7 * white), soil = Math.min(1 - rock, 0.35 * soilWithin(o.l, g, o.cut[w])) * (1 - white);
    face[w] = rock; if (rock + soil >= WALL) { out[w] = Math.round(rock * WHOLE); out[n + w] = Math.round(soil * WHOLE); }
  }
  if (o.l === FANS) for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x; if (face[w] > 0.5) continue; const c = (y + 4) * RAST + x + 4, g = slopeAt(c), holds = smooth(RUBBLE.from, RUBBLE.full, g) * (1 - smooth(RUBBLE.last, RUBBLE.none, g)); if (holds <= 0) continue;
    // Up the slope, a sample at a time: is there a face, how far up, and how high is it?
    let u = x, v = y, far = 0, high = 0, foot = -1;
    for (let t = 1; t <= 2 * RUBBLE.long; t += 1) {
      const a = Math.round(u), b = Math.round(v), m = slopeAt((b + 4) * RAST + a + 4); if (m < 1e-3) break; u += FALL[0] / m; v += FALL[1] / m; const p = Math.round(u), q = Math.round(v); if (p < 0 || q < 0 || p >= WIDE || q >= WIDE) break;
      if (face[q * WIDE + p] > 0.5) { if (foot < 0) { foot = q * WIDE + p; far = t; } high += 1; } else if (foot >= 0 || t >= RUBBLE.long) break;
    }
    if (foot < 0 || far > high * 1.5 || h[((foot / WIDE | 0) + 4) * RAST + (foot % WIDE) + 4] <= h[c]) continue;
    const footAt = ((foot / WIDE | 0) + 4) * RAST + (foot % WIDE) + 4; slopeAt(footAt); const above = dipAt(footAt); slopeAt(c); const fan = 0.55 * above + 0.35 * dipAt(c) + 0.6 * (far / Math.min(RUBBLE.long, high * 1.5)) - 0.12, much = RUBBLE.most * holds * smooth(-0.05, 0.12, fan);
    if (much > 0.02) out[4 * n + w] = Math.min(WHOLE - out[w] - out[n + w], Math.round(much * WHOLE));
  }
  // (Wood hangs on what is steep and not bare, off the flat a river has worn. Close under the border of a face it is dealt, like all else: what rock the parent has besides goes there, and in a sample already full of wood it would be scraps.)
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x, live = alive === null ? 1 : alive[w]; if (live === 0) continue; const g = slopeAt((y + 4) * RAST + x + 4); if (g < 0.1) continue;
    const white = g > 0.95 ? 0 : whiteWithin(-9 - o.heat[w], g, step), sun = sunAt(x, y, g), under = bareFrom(sun, dipAt((y + 4) * RAST + x + 4), 1 - live) - g, hangs = o.l > 5 && under > 0 && under < 0.12 ? 0 : hangsAt(g, sun) * live * (1 - white) * smooth(0.55, 1.05, o.flat[w]);
    if (hangs >= HANG) out[(o.heat[w] < 7 ? 3 * n : 2 * n) + w] = Math.floor(hangs * (WHOLE - out[w] - out[n + w] - out[4 * n + w]));
  }
  return out;
}
/** (Without LIT ROCK.) `alive` (WIDE by WIDE): how much of the ground round a sample is living land by the parent, 0 to 1. Rock, bare soil, broadleaf and needle wood, one after another. */
function wallsBefore(o: Land, alive: Float32Array | null = null): Uint8Array | null {
  if (o.l < WALLS_FROM) return null;
  const n = WIDE * WIDE, out = new Uint8Array(4 * n);
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const w = y * WIDE + x, c = (y + 4) * RAST + x + 4, gx = (o.h[c + 1] - o.h[c - 1]) / (2 * o.step), gy = (o.h[c + RAST] - o.h[c - RAST]) / (2 * o.step), g = Math.sqrt(gx * gx + gy * gy), white = g > 0.95 ? 0 : whiteWithin(-9 - o.heat[w], g, o.step), rock = steepWithin(o.l, g, o.cut[w]) * (1 - 0.7 * white), soil = soilWithin(o.l, g, o.cut[w]) * (1 - white);
    if (rock + soil >= WALL) { out[w] = Math.round(rock * WHOLE); out[n + w] = Math.round(soil * WHOLE); }
    // (Wood hangs on what is steep and not bare, off the flat a river has worn.)
    if (alive !== null && alive[w] > 0) {
      const shade = clamp(-(gx * (o.pole[0] + o.pole[2] * (x - REACH) + o.pole[4] * (y - REACH)) + gy * (o.pole[1] + o.pole[3] * (x - REACH) + o.pole[5] * (y - REACH))) * 4, -1, 1), hill = o.l < 7 ? g : Math.hypot(o.h[c + 4] - o.h[c - 4], o.h[c + 4 * RAST] - o.h[c - 4 * RAST]) / (8 * o.step), /* (6 m of it can be a bump; it is the hillside that is too steep) */ hangs = hangsWithin(o.l, hill, o.cut[w], shade) * alive[w] * (1 - white) * smooth(0.55, 1.05, o.flat[w]);
      if (hangs >= HANG) out[(o.heat[w] < 7 ? 3 * n : 2 * n) + w] = Math.floor(hangs * (WHOLE - out[w] - out[n + w]));
    }
  }
  return out;
}
/** What a square's own height says of its walls (null: on the levels over `WALLS_FROM`): five times WIDE by WIDE with LIT ROCK, four times without. */
export const wallsOf = (o: Land, alive: Float32Array | null = null): Uint8Array | null => (LAW.lit ? wallsLit : wallsBefore)(o, alive);
