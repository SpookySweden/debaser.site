/**
 * TERRAIN T2 (R1206-09, SPEC-starfield-terrain.md, "T2 THE GLOBE"): a world drawn as itself, ORBIT and ATMOSPHERE.
 *
 * Every STRIDE cells (each way) a ray from the camera onto the sphere, in true perspective (so close up the ground near the
 * limb is foreshortened as it is, not spread out: B1), turned into the planet's own frame (its axis tilt and its spin), and
 * read from the finest tile baked there (`tiles.ts`): its height, its slope and its biome. The cells between are blended
 * from their four samples, each cell's own dither choosing its tone, biome and cloud edge (the budget: one ray a cell cost
 * 7 to 110 ms a frame on SERVER). Then:
 * - LIGHT across the relief: the ground's normal from its slope (the relief made taller the farther out, so ranges read
 *   from orbit), its sun's light on it in five tones of its biome (`palette.ts`), dithered between them;
 * - SEAS that glint where the sun's reflection falls (a short dithered streak of bright cells), flat, coloured by depth;
 * - the AIR (`atmosphere.ts`): a rim against space on the sunny side, haze thickening toward the limb, a warm band where
 *   day turns to night, all from its own air table; airless worlds have a crisp edge;
 * - NIGHT: the dark side dim in its biomes' darkest tones, lava glowing, and with MAN-MADE on the lights of life along
 *   the coasts and plains (lights only, never a shape);
 * - CLOUDS from the planet's own climate grid (climate.ts, while it has one) through the same projection, ragged by a
 *   detail map of the world's own, casting their shadows toward the sun.
 * A tile arriving dissolves in from its middle over DISSOLVE (the ripple of every LOD change), so nothing pops.
 *
 * `terrainDraw` is the one call (hook H1 in sim.ts draws it in place of bandedDisc + nightTexture + groundView + cloudDisc
 * for the followed rocky world close up); everything it keeps lives in a `TerrainState` the StarState holds.
 */
import { mix, pixel, type Palette } from '../../engine';
import { makeBodies, type SystemBodies } from '../bodies';
import type { StarSystem } from '../universe';
import { AIR_BINS, AIR_LOW, airBin, makeAir, type Air } from './atmosphere';
import { BIOME, BIOMES, isSea, lightsCanBe } from './biome';
import type { CameraBasis } from './camera';
import { BAYER4, groundBayer, screenBayer } from './dither';
import { heightAt } from './heights';
import { hash32, makeNoise, snoise } from './noise';
import { makeRayGrid, raycastGrid, type RayGrid } from './raycast';
import { GLOWS, TONES, paletteOf } from './palette';
import { RELIEF, makeWorld, type World } from './planet';
import { DISSOLVE, FA, MOST_LEVEL, TILE, bakeSome, faceOf, finest, makeWorldTiles, readTile, type Tile, type WorldTiles } from './tiles';

const STEPS = TILE - 1;

/** What one world keeps between frames. */
type Seen = {
  tiles: WorldTiles;
  /** Its palette and air, and what they were made from (remade when the theme or its colours change). */
  pal: Uint32Array;
  nightPal: Uint32Array;
  air: Air;
  made: string;
  /** Its clouds' detail map (DETAIL_W x DETAIL_H round the sphere, 0 to 1). */
  detail: Float32Array;
};

export type TerrainState = {
  seen: Map<string, Seen>;
  /** The universe's bodies (bodies.ts), made the first time a world is asked for. */
  bodies: SystemBodies[] | null;
  worlds: Map<string, World | null>;
  frame: number;
  /** T5: bake a world's rivers in one go on arrival (the checks and the print script); off, they come in slices. */
  riversAtOnce?: boolean;
  /** T5: draw no rivers or lakes (the checks that hold the sea and land to planet.ts's). */
  riversOff?: boolean;
};

export function makeTerrainState(): TerrainState {
  return { seen: new Map(), bodies: null, worlds: new Map(), frame: 0 };
}

/**
 * The world for a system's planet (or one of its moons), made once and kept: null for the bodies the terrain does not draw
 * (gas giants and anomalies keep DESCENT's look until T8).
 */
export function terrainWorld(ts: TerrainState, systems: readonly StarSystem[], system: number, planet: number, moon = -1): World | null {
  const key = `${system}:${planet}:${moon}`;
  const known = ts.worlds.get(key);
  if (known !== undefined) return known;
  if (ts.bodies === null) ts.bodies = makeBodies(systems);
  const sys = ts.bodies[system];
  const body = sys?.bodies.find((b) => b.planet === planet && b.moon === moon);
  const world = body === undefined || body.kind === 'gas' || body.kind === 'anomaly' ? null : makeWorld(body, sys.suns[0]);
  ts.worlds.set(key, world);
  return world;
}

export type Weather = { cloud: Float32Array; storm: Float32Array; rows: number; cols: number; sunAt: number };

export type GlobeView = {
  /** The disc on the screen (cells), as bandedDisc takes it. */
  cx: number;
  cy: number;
  r: number;
  /** The camera's distance from the planet's middle, in radii (Infinity: far, drawn flat-on). */
  away: number;
  /** Toward its sun, in the frame facing the planet (x right, y down, z away from the camera), as bandedDisc takes it. */
  lx: number;
  ly: number;
  lz: number;
  /** Its turn about its axis (radians) and how far the axis leans across the screen. */
  spin: number;
  tilt: number;
  /** Its own colour (as the sky draws it) and its sun's. */
  colour: number;
  sun: number;
  /** Its air's shell, a share of its radius (closeup.ts airOf; 0 none). */
  airHeight: number;
  palette: Palette;
  clock: number;
  manmade: boolean;
  weather: Weather | null;
  /** T4b: false draws no valley fog (a switch for a settings sheet; the checks compare frames with and without). */
  fog?: boolean;
  /**
   * T3d: drawn through a camera instead of as a disc seen from straight out: the camera's basis in the planet's frame
   * (camera.ts cameraBasis: where it is, right, down, ahead) and half the screen's height as an angle. With a camera,
   * (cx, cy) is the screen's middle and r half its height in cells; `away` is not read (the camera says where it is).
   */
  camera?: CameraBasis;
  fovHalf?: number;
  /** The tile baking's share of this frame (milliseconds; default BAKE_MS) and the clock it is measured with. */
  bakeMs?: number;
  now?: () => number;
};

/** A frame's baking at most (SPEC "Budget": slices of at most 1.5 ms). */
export const BAKE_MS = 1.5;
/** The relief made this much taller from orbit (so ranges read), down to none at the ground. */
const RELIEF_FAR = 14;
const RELIEF_NEAR = 5;
/** How much more the relief's slopes turn the light than the sphere's curve does. */
const RELIEF_SHADE = 1.8;
/** The clouds' detail map. */
const DETAIL_W = 512;
const DETAIL_H = 256;

export type DrawStats = { cells: number; baked: number; tiles: number; wanted: number; deepest: number };

const now0 = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function detailOf(w: World): Float32Array {
  const out = new Float32Array(DETAIL_W * DETAIL_H);
  const n = makeNoise(hash32(w.seed, 77));
  for (let j = 0; j < DETAIL_H; j += 1) {
    const lat = (0.5 - (j + 0.5) / DETAIL_H) * Math.PI;
    const c = Math.cos(lat);
    const s = Math.sin(lat);
    for (let i = 0; i < DETAIL_W; i += 1) {
      const lon = ((i + 0.5) / DETAIL_W) * Math.PI * 2;
      const x = c * Math.cos(lon);
      const z = c * Math.sin(lon);
      let v = 0;
      let amp = 0.5;
      let f = 5;
      for (let o = 0; o < 4; o += 1) {
        v += amp * snoise(n, x * f, s * f, z * f);
        amp *= 0.5;
        f *= 2.1;
      }
      out[j * DETAIL_W + i] = Math.min(1, Math.max(0, 0.5 + v));
    }
  }
  return out;
}

function seenOf(ts: TerrainState, w: World, v: GlobeView): Seen {
  let seen = ts.seen.get(w.key);
  const made = `${v.colour}:${v.sun}:${v.airHeight}:${v.palette.white ?? 0}:${v.palette['royal-blue'] ?? 0}:${v.palette['deep-green'] ?? 0}`;
  if (seen !== undefined && seen.made === made) return seen;
  const pal = paletteOf(w, v.palette, { world: v.colour, sun: v.sun });
  const black = pixel(0, 0, 0);
  const nightPal = new Uint32Array(BIOMES);
  for (let b = 0; b < BIOMES; b += 1) nightPal[b] = GLOWS.has(b) ? pal[b * TONES + 2] : mix(black, pal[b * TONES], 0.24);
  const air = makeAir(v.palette, v.colour, v.sun, v.airHeight > 0 ? w.thick : 0, v.airHeight, w.kind);
  if (seen === undefined) {
    seen = { tiles: makeWorldTiles(w, ts.riversAtOnce === true, ts.riversOff === true), pal, nightPal, air, made, detail: detailOf(w) };
    ts.seen.set(w.key, seen);
  } else {
    seen.pal = pal;
    seen.nightPal = nightPal;
    seen.air = air;
    seen.made = made;
  }
  return seen;
}

/** The facing frame -> the planet's frame (row-major 3 x 3), for this frame. */
const M = new Float64Array(9);
function frameOf(spin: number, tilt: number): void {
  globeFrame(spin, tilt, M);
}
/**
 * The facing frame (x right, y down, z away from the camera) -> the planet's frame, row-major 3 x 3, written to `out` and
 * returned: exactly the matrix terrainDraw turns a view's `spin` and `tilt` into (its transpose takes the planet's frame
 * back to the facing one). Exported so OMEGA's scene camera (worldBasis's planet turn) uses the same one (STARFIELD, H2).
 */
export function globeFrame(spin: number, tilt: number, out: Float64Array | number[] = new Float64Array(9)): Float64Array | number[] {
  // F: facing (x right, y down, z away) to (x right, y up, z toward the camera); then the axis leaned by `tilt` across the
  // screen; then turned by `spin` about the axis (y).
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const cs = Math.cos(spin);
  const ss = Math.sin(spin);
  // Rz(-tilt) * F
  const a = [ct, -st, 0, st, ct, 0, 0, 0, 1];
  const rzf = [a[0], -a[1], -a[2], a[3], -a[4], -a[5], a[6], -a[7], -a[8]];
  // Ry(spin) * that
  const ry = [cs, 0, ss, 0, 1, 0, -ss, 0, cs];
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) out[r * 3 + c] = ry[r * 3] * rzf[c] + ry[r * 3 + 1] * rzf[3 + c] + ry[r * 3 + 2] * rzf[6 + c];
  return out;
}

/**
 * T4 SKY (SPEC "SKY: 1.1 to about 1.01: you are inside the air"): through a camera lower than SKY_FROM above the ground
 * (radii) the sky fills what the ground leaves, fading in smoothly to all of it at SKY_FULL: coloured by the air table at
 * the sun's height over the camera, lighter and hazier toward the horizon, warm toward a low sun. SKY_OVER: from this
 * strength the sky is drawn over what is already there (the stars, by day); fainter, it fills empty cells only.
 */
export const SKY_FROM = 0.1;
export const SKY_FULL = 0.01;
const SKY_OVER = 0.3;
/** The sky's steps of strength, dithered between (a gradient in a few flat shades, the screen's own Bayer). */
const SKY_STEPS = 5;

/**
 * T4b VALLEY FOG (SPEC T4): mist lying in the low ground of a wet world (Earth-like, ocean, ice; never dust, ash or no
 * air) while the sun is low, gone by the middle of the day, lit as the haze is (so unseen in the dark). How low: the ground's height below the same place
 * read FOG_UP tile levels coarser (its surroundings), full at FOG_DEEP (planet.ts's height units, ~150 m). Close in only:
 * from a footprint of 2 FOG_FP (radians) to all of it at FOG_FP, so from orbit nothing changes. It thickens the haze
 * share of the cell, so the fog takes the air's own colour at that sun height (tinted at dawn and dusk, pale by day) and
 * every drawing path carries it as it carries the haze. FOG_MOST: the most of the ground it hides.
 */
export const FOG_FP = 0.0012;
export const FOG_UP = 3;
export const FOG_DEEP = 0.02;
export const FOG_MOST = 0.7;
/** The sun's height (sine) from which there is no fog, and below which it is all there. */
export const FOG_NOON = 0.5;
export const FOG_DAWN = 0.08;
/** The fog's light from the air's (atmosphere.ts's light, 0 in the dark): full from 1 / FOG_LIT of it. */
export const FOG_LIT = 2.5;
const FOG_KINDS: ReadonlySet<string> = new Set(['temperate', 'ocean', 'ice']);

/**
 * The fog's share of a cell (0 to FOG_MOST): ground `deep` below its surroundings (height units), seen with footprint `fp`,
 * the sun's height `mu` (sine) and the air's light there (atmosphere.ts's `light`). Smooth in each: no step anywhere.
 */
export function fogOf(deep: number, fp: number, mu: number, light: number): number {
  if (deep <= 0 || fp >= 2 * FOG_FP || mu >= FOG_NOON) return 0;
  const dd = deep >= FOG_DEEP ? 1 : deep / FOG_DEEP;
  const near = fp <= FOG_FP ? 1 : 2 - fp / FOG_FP;
  const low = mu <= FOG_DAWN ? 1 : (FOG_NOON - mu) / (FOG_NOON - FOG_DAWN);
  // Lit as the haze is: unseen in the dark, where no haze glows.
  const lit = FOG_LIT * light;
  return dd * dd * (3 - 2 * dd) * near * low * (lit < 1 ? lit : 1) * FOG_MOST;
}

/** T3d: the camera in the facing frame (where it is, right, down, ahead: 3 each), and a ray's scratch (direction, then hit). */
const CE = new Float64Array(12);
const RAY = new Float64Array(8);
/** A planet-frame vector into the facing frame (M's transpose), written to out[o..o+2]. */
function toFacing(x: number, y: number, z: number, out: Float64Array, o: number): void {
  out[o] = M[0] * x + M[3] * y + M[6] * z;
  out[o + 1] = M[1] * x + M[4] * y + M[7] * z;
  out[o + 2] = M[2] * x + M[5] * y + M[8] * z;
}
/**
 * The camera's ray through screen point (u, v) (each over the screen's half-height), in the facing frame: RAY[0..2] its
 * direction, RAY[3..5] the ground it meets (or the nearest point of the sphere to it, brought onto the sphere, when it
 * misses), RAY[6] how far along it that is, RAY[7] the ray's least height above the ground (0 when it meets it; past the
 * sphere's side the gap at its nearest, from the camera on when the ray points away). True when it meets the ground.
 */
function camRay(u: number, v: number, k: number): boolean {
  let dx = CE[9] + (u * CE[3] + v * CE[6]) * k;
  let dy = CE[10] + (u * CE[4] + v * CE[7]) * k;
  let dz = CE[11] + (u * CE[5] + v * CE[8]) * k;
  const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
  dx *= n;
  dy *= n;
  dz *= n;
  RAY[0] = dx;
  RAY[1] = dy;
  RAY[2] = dz;
  const b = CE[0] * dx + CE[1] * dy + CE[2] * dz;
  const c = CE[0] * CE[0] + CE[1] * CE[1] + CE[2] * CE[2] - 1;
  const disc = b * b - c;
  if (disc >= 0 && -b - Math.sqrt(disc) > 0) {
    const t = -b - Math.sqrt(disc);
    RAY[3] = CE[0] + t * dx;
    RAY[4] = CE[1] + t * dy;
    RAY[5] = CE[2] + t * dz;
    RAY[6] = t;
    RAY[7] = 0;
    return true;
  }
  const t = b < 0 ? -b : 0;
  const mx = CE[0] + t * dx;
  const my = CE[1] + t * dy;
  const mz = CE[2] + t * dz;
  const ml = Math.sqrt(mx * mx + my * my + mz * mz);
  RAY[3] = mx / ml;
  RAY[4] = my / ml;
  RAY[5] = mz / ml;
  RAY[6] = t;
  RAY[7] = ml - 1;
  return false;
}

/**
 * Cells between the globe's samples, each way, at most: the cells between are blended from the four round them (SPEC
 * "Budget"). A small disc is sampled finer (every cell, or every other), since it has few cells to pay for.
 */
export const STRIDE = 3;
/** Disc sizes (cells) up to which a sample a cell, then one every other cell, still fit the budget. */
const EVERY_CELL = 6000;
const EVERY_OTHER = 24000;
// The tiles' constants as plain module constants (an import is read as a property each time in the cell loops).
const TL = TILE;
const ML = MOST_LEVEL;
const DS = DISSOLVE;
/** Cloud cover past which every cell is cloud whatever its dither (a cell is cloud when cover * 4.5 passes its dither, under 1). */
const SOLID = 1 / 4.5 + 1e-3;
/**
 * THE LINE INTO NIGHT (T3, coordinator-1206: "a narrow warm band that follows the sphere's curve and fades into night, with
 * the dither, not a column"). By the sun's height (mu, the cosine from overhead): night dithered in from NIGHT_FROM to all
 * of it at NIGHT_TO; the warm band within DUSK_HALF of the line; clouds lit above CLOUD_LIT, dusk-lit to the line, dark by
 * CLOUD_DARK; the land's own light fading over DAY_FROM to DAY_TO. On the sphere these are circles about the sun's point,
 * so the band bends with the globe. (T2 had them about 3.5 times wider: a column across the disc in ORBIT LOW.)
 */
const NIGHT_FROM = 0.02;
const NIGHT_TO = -0.045;
const NIGHT_SPAN = NIGHT_FROM - NIGHT_TO;
const DUSK_HALF = 0.02;
const CLOUD_LIT = 0.04;
const CLOUD_DARK = -0.04;
const DAY_FROM = 0.06;
const DAY_TO = -0.02;

// Per-sample scratch, grown as needed (module level holds only scratch: one galaxy state per thread, SPEC-3).
let cap = 0;
let sMu = new Float32Array(0);
let sTv = new Float32Array(0);
let sCloud = new Float32Array(0);
let sStorm = new Float32Array(0);
let sGlint = new Float32Array(0);
let sPart = new Float32Array(0);
let sHx = new Float32Array(0);
let sHy = new Float32Array(0);
let sQx = new Float32Array(0);
let sQy = new Float32Array(0);
let sQz = new Float32Array(0);
let sH = new Float32Array(0);
let sBiome = new Uint8Array(0);
/** T3d: 1 where a camera's sample ray meets the ground (0: a sample kept at the sphere's side). */
let sHit = new Uint8Array(0);
/** T3d: through a camera, each sample's step toward the sun for its cloud shadow, on the screen, in samples (across, down). */
let sSx = new Float32Array(0);
let sSy = new Float32Array(0);
/**
 * T3d: the longest cloud-shadow step read through a camera, in samples. Close in, the disc's step (0.035 radii along the
 * ground) spans much of the screen and would copy far clouds as straight-edged blocks; past this it is left out (T7's
 * clouds bring shadows of their own).
 */
const CAM_SHADOW_MOST = 8;
/**
 * T5 RAYCAST (SPEC T5: "hills hide what is behind them"): through a camera lower than RAYCAST_FROM above the sphere the
 * ground stands up. raycast.ts meets each sample column's rays with the ground's real heights (heights.ts, from the tiles,
 * morphing between levels), near to far with a y-buffer; the heights grow in from nothing at RAYCAST_FROM to all of them
 * at RAYCAST_FULL (a smoothstep), so coming down nothing pops. They are drawn as tall as the light draws the relief close
 * in (RELIEF_NEAR), so silhouettes and shading agree; the camera rides that far above the ground under it (read a
 * footprint its own height wide, so it glides over hills instead of bobbing).
 */
export const RAYCAST_FROM = 0.03;
export const RAYCAST_FULL = 0.02;
/** The tallest ground a ray may meet past the sphere's horizon, in planet.ts height units. */
const RAYCAST_MOST = 1.3;
/**
 * The march's step in sample footprints (raycast.ts `step`; the heights read as smooth). 2 for the frame's budget: at 1 the
 * march took ~12 ms of a 19 ms frame at 1.01 radii (SERVER, 1366); the silhouettes soften a little, nothing flickers.
 */
const RAYCAST_STEP = 2;
const RG = makeRayGrid();
let rayUs = new Float64Array(0);
let rayVs = new Float64Array(0);
/** Per sample column: the first fine row (from the top) whose ray meets the ground (rows + 1: none). */
let rayTop = new Int32Array(0);
/** Per sample column, the ground's skyline in cell rows from the drawn area's top (raycast.ts `top`; Infinity: none). */
let raySky = new Float64Array(0);
/** The last frame's raycast, for the check (COASTMATCH): its camera (lifted, facing frame), k, whether it ran. */
const RAY_CAM = new Float64Array(12);
const RAY_LAST = { on: false, k: 0, cols: 0, rows: 0 };
/** T5 RAYCAST, for the check: the last frame's grid with its camera, k and samples; null when it did not run. */
export function rayLast(): { grid: RayGrid; cam: Float64Array; k: number; us: Float64Array; vs: Float64Array } | null {
  if (!RAY_LAST.on) return null;
  return { grid: RG, cam: RAY_CAM, k: RAY_LAST.k, us: rayUs.subarray(0, RAY_LAST.cols), vs: rayVs.subarray(0, RAY_LAST.rows) };
}
/** A sample's biome slot when it lies too far off the disc to be wanted. */
const OFF = 255;

function grow(n: number): void {
  if (n <= cap) return;
  cap = Math.ceil(n * 1.25);
  sMu = new Float32Array(cap);
  sTv = new Float32Array(cap);
  sCloud = new Float32Array(cap);
  sStorm = new Float32Array(cap);
  sGlint = new Float32Array(cap);
  sPart = new Float32Array(cap);
  sHx = new Float32Array(cap);
  sHy = new Float32Array(cap);
  sQx = new Float32Array(cap);
  sQy = new Float32Array(cap);
  sQz = new Float32Array(cap);
  sH = new Float32Array(cap);
  sBiome = new Uint8Array(cap);
  sHit = new Uint8Array(cap);
  sSx = new Float32Array(cap);
  sSy = new Float32Array(cap);
}

/** Per biome: a sea, may have lights, glows (tables, so the cell loop asks no Set). */
const SEA_OF = new Uint8Array(256);
const LIGHTS_OF = new Uint8Array(256);
const GLOW_OF = new Uint8Array(256);
for (let b = 0; b < BIOMES; b += 1) {
  SEA_OF[b] = isSea(b) ? 1 : 0;
  LIGHTS_OF[b] = lightsCanBe(b) ? 1 : 0;
  GLOW_OF[b] = GLOWS.has(b) ? 1 : 0;
}

/** Two pixels blended, `t` (0 to 1) of the way to the second: integer arithmetic, for the cell loop. */
function blend(from: number, to: number, t: number): number {
  const k = t <= 0 ? 0 : t >= 1 ? 256 : (t * 256) | 0;
  const ik = 256 - k;
  const rb = ((((from & 0xff00ff) * ik + (to & 0xff00ff) * k) >>> 8) & 0xff00ff) >>> 0;
  const g = ((((from & 0xff00) * ik + (to & 0xff00) * k) >>> 8) & 0xff00) >>> 0;
  return (0xff000000 | rb | g) >>> 0;
}

/** Draw a world over its disc (and its air's rim round it, on empty cells). Returns what it did. */
export function terrainDraw(ts: TerrainState, w: World, pixels: Uint32Array, width: number, height: number, v: GlobeView): DrawStats {
  ts.frame += 1;
  const frame = ts.frame;
  const seen = seenOf(ts, w, v);
  const wt = seen.tiles;
  const { pal, nightPal, air, detail } = seen;
  const baked = bakeSome(wt, v.clock, v.bakeMs ?? BAKE_MS, v.now ?? now0, frame);
  const black = pixel(0, 0, 0);
  const white = v.palette.white ?? pixel(255, 255, 255);
  const glint = mix(white, v.sun, 0.3);
  const glintSoft = mix(mix(white, v.sun, 0.3), pal[BIOME.SEA * TONES + 3], 0.45);
  const lightOn = mix(v.palette.flavine ?? white, white, 0.35);
  const lightDim = mix(lightOn, black, 0.45);
  const cloudLit = mix(v.colour, white, 0.8);
  const cloudShade = mix(v.colour, white, 0.5);
  const cloudDusk = mix(mix(air.dusk, white, 0.35), black, 0.25);
  const cloudNight = mix(black, mix(air.night, white, 0.3), 0.2);
  const stormCol = mix(black, mix(v.colour, white, 0.45), 0.7);
  const dusk = air.dusk;

  const { cx, cy, r } = v;
  frameOf(v.spin, v.tilt);
  // T3d, THROUGH A CAMERA: its basis brought from the planet's frame into the facing frame (by M's transpose), so every ray
  // below is the disc's own arithmetic from wherever the camera is. The land turns with the planet for free: the basis is
  // tied to the ground, M to the planet's turn.
  const cam = v.camera;
  const viaCam = cam !== undefined;
  if (cam !== undefined) {
    toFacing(cam.px, cam.py, cam.pz, CE, 0);
    toFacing(cam.rx, cam.ry, cam.rz, CE, 3);
    toFacing(cam.dx, cam.dy, cam.dz, CE, 6);
    toFacing(cam.fx, cam.fy, cam.fz, CE, 9);
  }
  // T5 RAYCAST: how much of the ground's height stands up (0 above RAYCAST_FROM), and the camera lifted over the ground.
  let rayLift = 0;
  if (cam !== undefined) {
    const d0 = Math.hypot(CE[0], CE[1], CE[2]);
    const h0 = d0 - 1;
    const rt = (RAYCAST_FROM - h0) / (RAYCAST_FROM - RAYCAST_FULL);
    const rs = rt <= 0 ? 0 : rt >= 1 ? 1 : rt * rt * (3 - 2 * rt);
    rayLift = rs * RELIEF * RELIEF_NEAR;
    if (rayLift > 0) {
      const hx = CE[0] / d0;
      const hy = CE[1] / d0;
      const hz = CE[2] / d0;
      const under = heightAt(wt, M[0] * hx + M[1] * hy + M[2] * hz, M[3] * hx + M[4] * hy + M[5] * hz, M[6] * hx + M[7] * hy + M[8] * hz, Math.max(h0, 1e-6), frame, v.clock, false);
      const k = (d0 + under * rayLift) / d0;
      CE[0] *= k;
      CE[1] *= k;
      CE[2] *= k;
    }
  }
  const camK = Math.tan(v.fovHalf ?? 0.5);
  const persp = viaCam || (Number.isFinite(v.away) && v.away > 1.0001);
  const D = viaCam ? Math.hypot(CE[0], CE[1], CE[2]) : persp ? v.away : 0;
  const kp = persp && !viaCam ? 1 / Math.sqrt(D * D - 1) : 0;
  const focal = viaCam ? r / camK : persp ? r * Math.sqrt(D * D - 1) : r;
  const ll = Math.hypot(v.lx, v.ly, v.lz) || 1;
  const Lx = v.lx / ll;
  const Ly = v.ly / ll;
  const Lz = v.lz / ll;
  // The sun in the planet's frame.
  const Px = M[0] * Lx + M[1] * Ly + M[2] * Lz;
  const Py = M[3] * Lx + M[4] * Ly + M[5] * Lz;
  const Pz = M[6] * Lx + M[7] * Ly + M[8] * Lz;
  const sunLon = Math.atan2(Pz, Px);
  // How tall the relief is drawn: from RELIEF_FAR out past 2.4 radii to RELIEF_NEAR at 1.1.
  const near = persp ? Math.min(1, Math.max(0, (2.4 - D) / 1.3)) : 0;
  const kRelief = RELIEF * (RELIEF_FAR + (RELIEF_NEAR - RELIEF_FAR) * near);
  const thick = air.thick;
  const reach = thick > 0 && air.height * r >= 0.75 ? 1 + air.height : 1;
  const hazeK = 0.05 + 0.1 * thick;
  const fogOn = thick > 0 && v.fog !== false && FOG_KINDS.has(w.kind);
  // The warm band's share of cells: full from orbit, a third of it close in, where the same band covers a wide stretch of
  // the ground (T3: ATMOSPHERE LOW's sunset read as a heavy orange sweep).
  const duskK = 0.6 * thick * (1 - 0.65 * near);
  // T4 SKY: how far inside the air the camera is (0 above SKY_FROM, 1 from SKY_FULL down, a smootherstep between), the
  // sun's height over it, the horizon's dip below level, and the sky's colours at the top and the horizon for this sun.
  const skyT = viaCam ? (SKY_FROM - (D - 1)) / (SKY_FROM - SKY_FULL) : 0;
  const skyS = skyT <= 0 ? 0 : skyT >= 1 ? 1 : skyT * skyT * skyT * (skyT * (skyT * 6 - 15) + 10);
  const skyIn = thick > 0 && air.height > 0 ? skyS * (0.5 + 0.5 * thick) : 0;
  const upX = viaCam ? CE[0] / D : 0;
  const upY = viaCam ? CE[1] / D : 0;
  const upZ = viaCam ? CE[2] / D : 0;
  const muCam = upX * Lx + upY * Ly + upZ * Lz;
  const dip = viaCam ? -Math.sqrt(Math.max(0, 1 - 1 / (D * D))) : 0;
  // (Deeper overhead, toward the night's air; a pale haze at the horizon, the scattered light lifted toward white.)
  // (Only worked out when the sky is drawn: the disc's frames and airless worlds skip it; credit review of bccd171e.)
  const skyTop = skyIn > 0 ? mix(airAt(air, muCam), air.night, 0.2) : 0;
  const skyLow = skyIn > 0 ? mix(mix(airAt(air, muCam), air.sky[airBin(muCam)], 0.6), white, 0.3) : 0;
  const skyLit = skyIn > 0 ? 0.2 + 0.8 * lightAt(air, muCam) : 0;
  const twilight = thick * Math.max(0, 1 - Math.abs(muCam) / 0.3);
  const weather = v.weather;
  const drift = v.clock * 0.004;

  // Through a camera the planet may fill any part of the screen: the whole screen is looked at.
  const x0 = viaCam ? 0 : Math.max(0, Math.floor(cx - r * reach));
  const x1 = viaCam ? width - 1 : Math.min(width - 1, Math.ceil(cx + r * reach));
  const y0 = viaCam ? 0 : Math.max(0, Math.floor(cy - r * reach));
  const y1 = viaCam ? height - 1 : Math.min(height - 1, Math.ceil(cy + r * reach));
  if (x1 < x0 || y1 < y0) return { cells: 0, baked, tiles: wt.count, wanted: wt.wanted.length + wt.stale.length + (wt.rivers.baked ? 0 : 1), deepest: 0 };
  const reach2 = reach * reach;
  let deepest = 0;
  // The stride for this disc: its cells on the screen, about.
  const disc = viaCam ? width * height : Math.min(Math.PI * r * r, (x1 - x0 + 1) * (y1 - y0 + 1));
  const SN = disc <= EVERY_CELL ? 1 : disc <= EVERY_OTHER ? 2 : STRIDE;

  // 1. THE SAMPLES: every STRIDE cells, a ray onto the sphere and all that is costly about the ground there. Samples just
  // off the disc are taken at the limb (so a cell at the edge has four to blend), farther ones are not wanted.
  const GW = Math.floor((x1 - x0) / SN) + 2;
  const GH = Math.floor((y1 - y0) / SN) + 2;
  grow(GW * GH);
  const lim = 1 + (SN * 1.5) / r;
  const lim2 = lim * lim;
  let last: Tile | null = null;
  let lastWant = -1;
  // T5 RAYCAST: the samples met with the ground's heights, column by column; each column's skyline comes back finer than
  // the rows (so a ridge's line against the sky is placed to the cell; between columns it is drawn straight from one to
  // the next).
  const rayOn = rayLift > 0;
  const rayRows = GH;
  RAY_LAST.on = rayOn;
  if (rayOn) {
    if (rayUs.length < GW) {
      rayUs = new Float64Array(GW);
      rayTop = new Int32Array(GW);
      raySky = new Float64Array(GW);
    }
    if (rayVs.length < rayRows) rayVs = new Float64Array(rayRows);
    const us = rayUs.subarray(0, GW);
    const vs = rayVs.subarray(0, rayRows);
    for (let gi = 0; gi < GW; gi += 1) us[gi] = (x0 + gi * SN + 0.5 - cx) / r;
    for (let gj = 0; gj < rayRows; gj += 1) vs[gj] = (y0 + gj * SN + 0.5 - cy) / r;
    const groundOf = (x: number, y: number, z: number, fp: number): number =>
      heightAt(wt, M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z, fp, frame, v.clock, false) * rayLift;
    raycastGrid(CE, camK, us, vs, groundOf, RG, RAYCAST_MOST * rayLift, RAYCAST_STEP);
    RAY_CAM.set(CE);
    RAY_LAST.k = camK;
    RAY_LAST.cols = GW;
    RAY_LAST.rows = rayRows;
    for (let gi = 0; gi < GW; gi += 1) {
      let top = rayRows + 1;
      for (let gj = 0; gj < rayRows; gj += 1) {
        if (RG.hit[gj * GW + gi] === 1) {
          top = gj;
          break;
        }
      }
      rayTop[gi] = top;
      const sky = RG.top[gi];
      raySky[gi] = sky === Infinity ? Infinity : sky * r + cy - 0.5 - y0;
    }
  }
  /** T5 RAYCAST: a sample's ray from the grid into RAY (as camRay would; a miss near a ridge takes the ridge's top). */
  const gridRay = (gi: number, gj: number, u: number, vv: number): boolean => {
    const i = gj * GW + gi;
    if (RG.hit[i] === 1) {
      let dx = CE[9] + (u * CE[3] + vv * CE[6]) * camK;
      let dy = CE[10] + (u * CE[4] + vv * CE[7]) * camK;
      let dz = CE[11] + (u * CE[5] + vv * CE[8]) * camK;
      const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx *= n;
      dy *= n;
      dz *= n;
      RAY[0] = dx;
      RAY[1] = dy;
      RAY[2] = dz;
      RAY[3] = RG.gx[i];
      RAY[4] = RG.gy[i];
      RAY[5] = RG.gz[i];
      RAY[6] = RG.t[i];
      RAY[7] = 0;
      return true;
    }
    camRay(u, vv, camK);
    const top = rayTop[gi];
    // Within two strides above the ground's line: kept, standing on the ridge's top (so the ridge's cells have samples).
    if (top <= rayRows && gj >= top - 2) {
      const t = top * GW + gi;
      RAY[3] = RG.gx[t];
      RAY[4] = RG.gy[t];
      RAY[5] = RG.gz[t];
      RAY[6] = RG.t[t];
      RAY[7] = 0;
    }
    return false;
  };
  for (let gj = 0; gj < GH; gj += 1) {
    const y = y0 + gj * SN;
    const vy = (y + 0.5 - cy) / r;
    for (let gi = 0; gi < GW; gi += 1) {
      const s = gj * GW + gi;
      const x = x0 + gi * SN;
      const ux = (x + 0.5 - cx) / r;
      const q = ux * ux + vy * vy;
      if (!viaCam && q >= lim2) {
        sBiome[s] = OFF;
        continue;
      }
      let met = true;
      if (viaCam) {
        // Through a camera: a ray that misses is kept as a sample at the sphere's side only when it passes within about a
        // stride and a half of it (so a cell at the horizon has four to blend), as the disc keeps its limb.
        met = rayOn ? gridRay(gi, gj, ux, vy) : camRay(ux, vy, camK);
        if (!met && (RAY[6] <= 0 || (RAY[7] / RAY[6]) * focal > SN * 1.5)) {
          sBiome[s] = OFF;
          continue;
        }
      }
      sHit[s] = met ? 1 : 0;
      const bayer = screenBayer(x, y);
      let dx = 0;
      let dy = 0;
      let dz = 1;
      let hx: number;
      let hy: number;
      let hz: number;
      let dist: number;
      if (viaCam) {
        dx = RAY[0];
        dy = RAY[1];
        dz = RAY[2];
        hx = RAY[3];
        hy = RAY[4];
        hz = RAY[5];
        dist = RAY[6];
      } else if (persp) {
        dx = ux * kp;
        dy = vy * kp;
        const n = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        dx *= n;
        dy *= n;
        dz = n;
        const b2 = D * D * (1 - dz * dz);
        dist = D * dz - Math.sqrt(b2 < 1 ? 1 - b2 : 0);
        hx = dist * dx;
        hy = dist * dy;
        hz = -D + dist * dz;
        if (b2 >= 1) {
          const hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
          hx /= hl;
          hy /= hl;
          hz /= hl;
        }
      } else if (q >= 1) {
        const d = Math.sqrt(q);
        hx = ux / d;
        hy = vy / d;
        hz = 0;
        dist = 1;
      } else {
        hx = ux;
        hy = vy;
        hz = -Math.sqrt(1 - q);
        dist = 1;
      }
      const mu = hx * Lx + hy * Ly + hz * Lz;
      const facing = -(hx * dx + hy * dy + hz * dz);
      const qx = M[0] * hx + M[1] * hy + M[2] * hz;
      const qy = M[3] * hx + M[4] * hy + M[5] * hz;
      const qz = M[6] * hx + M[7] * hy + M[8] * hz;
      faceOf(qx, qy, qz);
      const face = FA[0];
      const a = FA[1];
      const b = FA[2];
      // The footprint of a cell on the ground (radians), and the tile level whose samples are about a stride apart. Toward
      // the limb a cell is stretched one way only (1/facing across the limb, 1 along it): the level is set by the middle of
      // the two (their geometric mean), so coasts along the limb stay sharp.
      const fp = dist / (focal * Math.sqrt(facing > 0.12 ? facing : 0.12));
      // The level is the whole number of halvings up to 2^level >= lx: its bit count, no logarithm.
      const lx = 2 / STEPS / (Math.sqrt(1 + a * a + b * b) * SN * fp);
      const want = lx <= 1 ? 0 : lx >= 1 << ML ? ML : 32 - Math.clz32(Math.ceil(lx) - 1);
      let t: Tile;
      if (last !== null && lastWant === want && last.face === face && a >= last.a0 && a <= last.a0 + last.side && b >= last.b0 && b <= last.b0 + last.side) t = last;
      else {
        t = finest(wt, face, a, b, want, frame);
        last = t;
        lastWant = want;
      }
      // Arriving: dissolved in from its middle over DISSOLVE (the parent drawn where it has not reached yet).
      const age = v.clock - t.born;
      if (age < DS && t.parent !== null) {
        const half = t.side / 2;
        const ea = Math.abs(a - (t.a0 + half)) / half;
        const eb = Math.abs(b - (t.b0 + half)) / half;
        if ((ea > eb ? ea : eb) > (age / DS) * 1.3 - bayer * 0.3) t = t.parent;
      }
      if (t.level > deepest) deepest = t.level;
      let fu = ((a - t.a0) / t.side) * STEPS;
      let fv = ((b - t.b0) / t.side) * STEPS;
      fu = fu < 0 ? 0 : fu > STEPS ? STEPS : fu;
      fv = fv < 0 ? 0 : fv > STEPS ? STEPS : fv;
      const i0 = fu >= STEPS ? STEPS - 1 : fu | 0;
      const j0 = fv >= STEPS ? STEPS - 1 : fv | 0;
      fu -= i0;
      fv -= j0;
      const k = j0 * TL + i0;
      const w00 = (1 - fu) * (1 - fv);
      const w10 = fu * (1 - fv);
      const w01 = (1 - fu) * fv;
      const w11 = fu * fv;
      const H = t.height;
      // The biome: one of the four corners, picked by a dither tied to the ground (its edges dithered, and they stay put).
      const gb = groundBayer(t.i * STEPS + i0, t.j * STEPS + j0, fu, fv);
      const biome = t.biome[k + (fu > gb ? 1 : 0) + (fv > 1 - gb ? TL : 0)];
      let tv: number;
      let gl = 0;
      if (SEA_OF[biome] === 1) {
        // A SEA: flat, its tone by the sun's height; how near the sun's reflection falls (for its glint).
        tv = 0.7 + mu * (mu > 0 ? 2.4 : 5);
        if (mu > 0 && biome !== BIOME.SEA_ICE) {
          const gx = Lx - dx;
          const gy = Ly - dy;
          const gz = Lz - dz;
          const gn = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
          gl = (hx * gx + hy * gy + hz * gz) / gn;
        }
      } else {
        // LAND: the normal from the slope (the relief drawn taller from far out), its light and shade made stronger than the
        // sphere's curve (ranges read as ridges), day fading into night across the line.
        const S = t.slope;
        const k3 = k * 3;
        const gx = S[k3] * w00 + S[k3 + 3] * w10 + S[k3 + TL * 3] * w01 + S[k3 + TL * 3 + 3] * w11;
        const gy = S[k3 + 1] * w00 + S[k3 + 4] * w10 + S[k3 + TL * 3 + 1] * w01 + S[k3 + TL * 3 + 4] * w11;
        const gz = S[k3 + 2] * w00 + S[k3 + 5] * w10 + S[k3 + TL * 3 + 2] * w01 + S[k3 + TL * 3 + 5] * w11;
        const nx = qx - kRelief * gx;
        const ny = qy - kRelief * gy;
        const nz = qz - kRelief * gz;
        const lit = (nx * Px + ny * Py + nz * Pz) / Math.sqrt(nx * nx + ny * ny + nz * nz);
        const day = mu > DAY_FROM ? 1 : mu < DAY_TO ? 0 : (mu - DAY_TO) / (DAY_FROM - DAY_TO);
        const relit = mu + (lit - mu) * RELIEF_SHADE;
        tv = 0.55 + (relit > 0 ? relit * day : 0) * 3.9;
      }
      let cover = -1;
      let fury = 0;
      if (weather !== null) {
        cover = cloudAt(weather, detail, qx, qy, qz, sunLon, drift);
        fury = STORM[0];
      }
      // The haze between the camera and here: thicker toward the limb (a longer path), as bright as the sun lights it.
      let part = 0;
      if (thick > 0) {
        const kb = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
        const bin = kb <= 0 ? 0 : kb >= AIR_BINS - 1 ? AIR_BINS - 1 : kb | 0;
        // How much of the light the path takes up (rising like 1 - e^-z, without the exponential).
        const z = (1.3 * hazeK) / ((facing > 0 ? facing : 0) + 0.06);
        part = (z / (1 + z)) * air.light[bin];
        if (part > 0.6) part = 0.6;
      }
      // T4b: valley fog, in the haze share.
      // (Only close in, over land, on a tile with FOG_UP levels above it to read the surroundings from.)
      if (fogOn && fp < 2 * FOG_FP && SEA_OF[biome] === 0 && t.level >= FOG_UP) {
        let c = t;
        for (let n = 0; n < FOG_UP && c.parent !== null; n += 1) c = c.parent;
        const deep = readTile(c, c.height, a, b) - (H[k] * w00 + H[k + 1] * w10 + H[k + TL] * w01 + H[k + TL + 1] * w11);
        const kb = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
        const fog = fogOf(deep, fp, mu, air.light[kb <= 0 ? 0 : kb >= AIR_BINS - 1 ? AIR_BINS - 1 : kb | 0]);
        if (fog > 0) {
          part += fog * (1 - part);
          if (part > FOG_MOST) part = FOG_MOST;
        }
      }
      sMu[s] = mu;
      sTv[s] = tv;
      sCloud[s] = cover;
      sStorm[s] = fury;
      sGlint[s] = gl;
      sPart[s] = part;
      sHx[s] = hx;
      sHy[s] = hy;
      if (viaCam) {
        // The disc's shadow step (0.035 radii along the ground toward the sun) as this camera's screen shows it here.
        const tx = Lx - mu * hx;
        const ty = Ly - mu * hy;
        const tz = Lz - mu * hz;
        const per = (0.035 * focal) / ((dist > 1e-6 ? dist : 1e-6) * SN);
        sSx[s] = (tx * CE[3] + ty * CE[4] + tz * CE[5]) * per;
        sSy[s] = (tx * CE[6] + ty * CE[7] + tz * CE[8]) * per;
      }
      sQx[s] = qx;
      sQy[s] = qy;
      sQz[s] = qz;
      sH[s] = H[k] * w00 + H[k + 1] * w10 + H[k + TL] * w01 + H[k + TL + 1] * w11;
      sBiome[s] = biome;
    }
  }
  // Cloud shadows: the land under a cloud a little toward the sun (read from the samples, a step along the ground toward
  // it as the screen shows that step), by day.
  if (weather !== null) {
    const step = (0.035 * r) / SN;
    for (let gj = 0; gj < GH; gj += 1) {
      for (let gi = 0; gi < GW; gi += 1) {
        const s = gj * GW + gi;
        const biome = sBiome[s];
        if (biome === OFF || SEA_OF[biome] === 1) continue;
        const mu = sMu[s];
        if (mu <= -0.05) continue;
        // (Through a camera: each sample's own step, as the sample loop found it; too long a step is left out.)
        const oi = viaCam ? sSx[s] : (Lx - mu * sHx[s]) * step;
        const oj = viaCam ? sSy[s] : (Ly - mu * sHy[s]) * step;
        if (viaCam && oi * oi + oj * oj > CAM_SHADOW_MOST * CAM_SHADOW_MOST) continue;
        const si = Math.round(gi + oi);
        const sj = Math.round(gj + oj);
        if (si < 0 || sj < 0 || si >= GW || sj >= GH) continue;
        const o = sj * GW + si;
        if (sBiome[o] !== OFF && sCloud[o] > 0) sTv[s] -= 1.4;
      }
    }
  }

  // 2. THE CELLS: each blended from its four samples, its own dither choosing the tone, the cloud's edge and the biome.
  // Block by block (the cells between four samples): a plain block (one biome, no cloud near, all day or all night, no
  // glint) takes a short path; the rest go cell by cell.

  /** THE RIM: the air seen edge-on against space, on the sunny side, on empty cells only (stars show through). */
  const rimCell = (x: number, y: number, ux: number, vy: number, q: number): void => {
    const i = y * width + x;
    if (skyIn > 0) {
      // T4 SKY: the ray's sky, against the rim's glow where the ray passes through the shell: the brighter is drawn.
      camRay(ux, vy, camK);
      const bayer = screenBayer(x, y);
      let a = (RAY[0] * upX + RAY[1] * upY + RAY[2] * upZ - dip) / (1 - dip);
      a = a < 0 ? 0 : a > 1 ? 1 : a;
      const low = (1 - a) * (1 - a) * (1 - a);
      // Toward the sun near the horizon the air glows (the twilight arch), and keeps glowing a little after sunset.
      const sd = RAY[0] * Lx + RAY[1] * Ly + RAY[2] * Lz;
      const toSun = sd > 0 ? sd * sd * low : 0;
      const kS = skyIn * (skyLit * (0.55 + 0.45 * low) + twilight * toSun * 1.2);
      const hgt = RAY[7];
      // (The rim models the shell seen from outside it; as the camera sinks into the air the sky takes its place.)
      const kR = hgt < air.height ? rimK(air, RAY[3] * Lx + RAY[4] * Ly + RAY[5] * Lz, hgt) * (1 - skyS) : 0;
      if (kS < kR) {
        if (pixels[i] === 0) rim(pixels, i, air, RAY[3] * Lx + RAY[4] * Ly + RAY[5] * Lz, hgt, bayer, black);
        return;
      }
      if (pixels[i] !== 0 && kS < SKY_OVER) return;
      const f = Math.min(SKY_STEPS, Math.floor(kS * SKY_STEPS + bayer)) / SKY_STEPS;
      // From inside the air the sky is the backdrop: a faint (night) sky leaves black, never a bare cell (the page showed
      // through as brown corners in STARFIELD's OMEGA frame at 1.008 radii); dithered in as the sky fades in, so coming
      // down from SKY_FROM there is no step to a black field (credit review of 241a19e).
      if (f <= 0) {
        if (pixels[i] === 0 && bayer < skyS) pixels[i] = black;
        return;
      }
      let c = mix(skyTop, skyLow, low);
      const warm = twilight * toSun * 1.6;
      if (warm > 0.02) c = mix(c, dusk, warm);
      pixels[i] = f >= 1 ? c : mix(black, c, f);
      return;
    }
    if (pixels[i] !== 0 || thick === 0) return;
    const bayer = screenBayer(x, y);
    if (viaCam) {
      // Through a camera: the air the ray passes through at its lowest (from inside the air, all the sky above).
      camRay(ux, vy, camK);
      const hgt = RAY[7];
      if (hgt >= air.height) return;
      rim(pixels, i, air, RAY[3] * Lx + RAY[4] * Ly + RAY[5] * Lz, hgt, bayer, black);
    } else if (persp) {
      let dx = ux * kp;
      let dy = vy * kp;
      const n = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      dx *= n;
      dy *= n;
      const dz = n;
      const hgt = Math.sqrt(D * D * (1 - dz * dz)) - 1;
      if (hgt >= air.height) return;
      const tc = D * dz;
      const mx = tc * dx;
      const my = tc * dy;
      const mz = -D + tc * dz;
      const ml = Math.sqrt(mx * mx + my * my + mz * mz);
      rim(pixels, i, air, (mx * Lx + my * Ly + mz * Lz) / ml, hgt, bayer, black);
    } else {
      const d = Math.sqrt(q);
      const hgt = d - 1;
      if (hgt >= air.height) return;
      rim(pixels, i, air, (ux * Lx + vy * Ly) / d, hgt, bayer, black);
    }
  };

  /** A cell of the disc, the whole way: blended from its four samples (s00 the top left one; fu, fv across them). */
  const general = (x: number, y: number, s00: number, fu: number, fv: number): void => {
    const bayer = screenBayer(x, y);
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const w00 = (1 - fu) * (1 - fv);
    const w10 = fu * (1 - fv);
    const w01 = (1 - fu) * fv;
    const w11 = fu * fv;
    const mu = sMu[s00] * w00 + sMu[s10] * w10 + sMu[s01] * w01 + sMu[s11] * w11;
    const part = sPart[s00] * w00 + sPart[s10] * w10 + sPart[s01] * w01 + sPart[s11] * w11;
    const i = y * width + x;
    let c: number;
    if (weather !== null) {
      const cover = sCloud[s00] * w00 + sCloud[s10] * w10 + sCloud[s01] * w01 + sCloud[s11] * w11;
      if (cover * 4.5 > bayer) {
        // A cloud: lit tops by day, the dusk's warmth along the line into night, faint by night; a storm darker.
        const fury = sStorm[s00] * w00 + sStorm[s10] * w10 + sStorm[s01] * w01 + sStorm[s11] * w11;
        if (fury > 0.05 && bayer < fury * 1.2) c = mu > 0.05 ? stormCol : cloudNight;
        else if (mu > CLOUD_LIT) c = cover < 0.06 && bayer > 0.55 ? cloudShade : cloudLit;
        else if (mu > 0) c = bayer < mu / CLOUD_LIT ? cloudLit : cloudDusk;
        else c = bayer < (mu - CLOUD_DARK) / -CLOUD_DARK ? cloudDusk : cloudNight;
        pixels[i] = part < 0.04 ? c : blend(c, air.sky[airBin(mu)], part);
        return;
      }
    }
    // The ground: one of the four samples' biomes, picked by this cell's dither.
    const k = fu > bayer ? (fv > 1 - bayer ? s11 : s10) : fv > 1 - bayer ? s01 : s00;
    const biome = sBiome[k];
    const sea = SEA_OF[biome];
    // Night across the line into it: dithered from the first of the dark (NIGHT_FROM) to all of it (NIGHT_TO).
    if (bayer > (mu - NIGHT_TO) / NIGHT_SPAN) {
      c = nightPal[biome];
      if (v.manmade && sea === 0 && LIGHTS_OF[biome] === 1 && sH[s00] * w00 + sH[s10] * w10 + sH[s01] * w01 + sH[s11] * w11 < 0.07) {
        // Life's lights, tied to the ground (a hash of where it is, never a shape).
        const qx = sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11;
        const qy = sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11;
        const qz = sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11;
        const cell = hash32(Math.floor(qx * 900) | 0, Math.floor(qy * 900) | 0, Math.floor(qz * 900) | 0) / 4294967296;
        if (cell < 0.07) c = cell < 0.025 ? lightOn : lightDim;
      }
    } else {
      // Its tone from the samples of its own kind (sea with sea, land with land), so coasts stay crisp.
      let tw = 0;
      let tv = 0;
      if (SEA_OF[sBiome[s00]] === sea) {
        tw += w00;
        tv += sTv[s00] * w00;
      }
      if (SEA_OF[sBiome[s10]] === sea) {
        tw += w10;
        tv += sTv[s10] * w10;
      }
      if (SEA_OF[sBiome[s01]] === sea) {
        tw += w01;
        tv += sTv[s01] * w01;
      }
      if (SEA_OF[sBiome[s11]] === sea) {
        tw += w11;
        tv += sTv[s11] * w11;
      }
      tv = (tw > 1e-6 ? tv / tw : sTv[k]) + (bayer - 0.5);
      if (sea === 1) {
        const tone = tv < 0 ? 0 : tv >= 3 ? 3 : tv | 0;
        c = pal[biome * TONES + tone];
        const g = sGlint[s00] * w00 + sGlint[s10] * w10 + sGlint[s01] * w01 + sGlint[s11] * w11;
        if (g > 0.9975) c = glint;
        else if (g > 0.991 && bayer < (g - 0.991) / 0.0065) c = glintSoft;
      } else {
        let tone = tv < 0 ? 0 : tv >= 4 ? 4 : tv | 0;
        if (GLOW_OF[biome] === 1 && tone < 2) tone = 2;
        c = pal[biome * TONES + tone];
      }
    }
    // Along the line into night, the air's warm band over land and sea alike.
    if (thick > 0 && mu > -DUSK_HALF && mu < DUSK_HALF && bayer < (1 - Math.abs(mu) / DUSK_HALF) * duskK) c = blend(c, dusk, 0.32);
    pixels[i] = part < 0.04 ? c : blend(c, air.sky[airBin(mu)], part);
  };

  /**
   * A whole block inside the disc the way `general` draws each cell (the same choices, cell for cell), its four corners read
   * once and the smooth values carried along each row instead of summed from the corners per cell.
   */
  const manmade = v.manmade;
  const skyOf = air.sky;
  const binOf = airBin;
  const generalBlock = (xs: number, xe: number, ys: number, ye: number, s00: number): void => {
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const mu00 = sMu[s00], mu10 = sMu[s10], mu01 = sMu[s01], mu11 = sMu[s11];
    const pa00 = sPart[s00], pa10 = sPart[s10], pa01 = sPart[s01], pa11 = sPart[s11];
    const cl = weather !== null;
    const cv00 = sCloud[s00], cv10 = sCloud[s10], cv01 = sCloud[s01], cv11 = sCloud[s11];
    const st00 = sStorm[s00], st10 = sStorm[s10], st01 = sStorm[s01], st11 = sStorm[s11];
    const gl00 = sGlint[s00], gl10 = sGlint[s10], gl01 = sGlint[s01], gl11 = sGlint[s11];
    const h00 = sH[s00], h10 = sH[s10], h01 = sH[s01], h11 = sH[s11];
    const tv00 = sTv[s00], tv10 = sTv[s10], tv01 = sTv[s01], tv11 = sTv[s11];
    const b00 = sBiome[s00], b10 = sBiome[s10], b01 = sBiome[s01], b11 = sBiome[s11];
    const k00 = SEA_OF[b00], k10 = SEA_OF[b10], k01 = SEA_OF[b01], k11 = SEA_OF[b11];
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) / SN;
      const gv = 1 - fv;
      const muL = mu00 + (mu01 - mu00) * fv;
      const muR = mu10 + (mu11 - mu10) * fv;
      const paL = pa00 + (pa01 - pa00) * fv;
      const paR = pa10 + (pa11 - pa10) * fv;
      const cvL = cv00 + (cv01 - cv00) * fv;
      const cvR = cv10 + (cv11 - cv10) * fv;
      let i = y * width + xs;
      for (let x = xs; x <= xe; x += 1, i += 1) {
        const fu = (x - xs) / SN;
        const bayer = BAYER4[(x & 3) + ((y & 3) << 2)];
        const mu = muL + (muR - muL) * fu;
        const part = paL + (paR - paL) * fu;
        let c: number;
        if (cl) {
          const cover = cvL + (cvR - cvL) * fu;
          if (cover * 4.5 > bayer) {
            const fury = (st00 * (1 - fu) + st10 * fu) * gv + (st01 * (1 - fu) + st11 * fu) * fv;
            if (fury > 0.05 && bayer < fury * 1.2) c = mu > 0.05 ? stormCol : cloudNight;
            else if (mu > CLOUD_LIT) c = cover < 0.06 && bayer > 0.55 ? cloudShade : cloudLit;
            else if (mu > 0) c = bayer < mu / CLOUD_LIT ? cloudLit : cloudDusk;
            else c = bayer < (mu - CLOUD_DARK) / -CLOUD_DARK ? cloudDusk : cloudNight;
            pixels[i] = part < 0.04 ? c : blend(c, skyOf[binOf(mu)], part);
            continue;
          }
        }
        const right = fu > bayer;
        const down = fv > 1 - bayer;
        const biome = right ? (down ? b11 : b10) : down ? b01 : b00;
        const sea = SEA_OF[biome];
        if (bayer > (mu - NIGHT_TO) / NIGHT_SPAN) {
          c = nightPal[biome];
          if (manmade && sea === 0 && LIGHTS_OF[biome] === 1 && (h00 * (1 - fu) + h10 * fu) * gv + (h01 * (1 - fu) + h11 * fu) * fv < 0.07) {
            const w00 = (1 - fu) * gv;
            const w10 = fu * gv;
            const w01 = (1 - fu) * fv;
            const w11 = fu * fv;
            const qx = sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11;
            const qy = sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11;
            const qz = sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11;
            const cell = hash32(Math.floor(qx * 900) | 0, Math.floor(qy * 900) | 0, Math.floor(qz * 900) | 0) / 4294967296;
            if (cell < 0.07) c = cell < 0.025 ? lightOn : lightDim;
          }
        } else {
          const w00 = (1 - fu) * gv;
          const w10 = fu * gv;
          const w01 = (1 - fu) * fv;
          const w11 = fu * fv;
          let tw = 0;
          let tv = 0;
          if (k00 === sea) {
            tw += w00;
            tv += tv00 * w00;
          }
          if (k10 === sea) {
            tw += w10;
            tv += tv10 * w10;
          }
          if (k01 === sea) {
            tw += w01;
            tv += tv01 * w01;
          }
          if (k11 === sea) {
            tw += w11;
            tv += tv11 * w11;
          }
          tv = (tw > 1e-6 ? tv / tw : right ? (down ? tv11 : tv10) : down ? tv01 : tv00) + (bayer - 0.5);
          if (sea === 1) {
            const tone = tv < 0 ? 0 : tv >= 3 ? 3 : tv | 0;
            c = pal[biome * TONES + tone];
            const g = (gl00 * (1 - fu) + gl10 * fu) * gv + (gl01 * (1 - fu) + gl11 * fu) * fv;
            if (g > 0.9975) c = glint;
            else if (g > 0.991 && bayer < (g - 0.991) / 0.0065) c = glintSoft;
          } else {
            let tone = tv < 0 ? 0 : tv >= 4 ? 4 : tv | 0;
            if (GLOW_OF[biome] === 1 && tone < 2) tone = 2;
            c = pal[biome * TONES + tone];
          }
        }
        if (thick > 0 && mu > -DUSK_HALF && mu < DUSK_HALF && bayer < (1 - Math.abs(mu) / DUSK_HALF) * duskK) c = blend(c, dusk, 0.32);
        pixels[i] = part < 0.04 ? c : blend(c, skyOf[binOf(mu)], part);
      }
    }
  };

  let cells = 0;
  const qOf = (gi: number, gj: number): number => {
    const ux = (x0 + gi * SN + 0.5 - cx) / r;
    const vy = (y0 + gj * SN + 0.5 - cy) / r;
    return ux * ux + vy * vy;
  };
  /** T5 RAYCAST: whether fine row `yy` lies on the ground at `fx` (0..1) of the way from sample column `gi` to the next. */
  const rayGround = (gi: number, fx: number, yy: number): boolean => {
    const a = raySky[gi];
    const b = raySky[gi + 1];
    if (a === Infinity && b === Infinity) return false;
    const line = a === Infinity ? b : b === Infinity ? a : a + (b - a) * fx;
    return yy >= line;
  };
  for (let bj = 0; bj < GH - 1; bj += 1) {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      const b00 = sBiome[s00];
      const off = b00 === OFF || sBiome[s10] === OFF || sBiome[s01] === OFF || sBiome[s11] === OFF;
      const inside = !off && (viaCam ? sHit[s00] + sHit[s10] + sHit[s01] + sHit[s11] === 4 : qOf(bi, bj) < 1 && qOf(bi + 1, bj) < 1 && qOf(bi, bj + 1) < 1 && qOf(bi + 1, bj + 1) < 1);
      if (!inside && viaCam) {
        // At the horizon or above it, through a camera: each cell's own ray says ground, air or empty.
        for (let y = ys; y <= ye; y += 1) {
          const vy = (y + 0.5 - cy) / r;
          const fv = (y - ys) / SN;
          for (let x = xs; x <= xe; x += 1) {
            const ux = (x + 0.5 - cx) / r;
            if (!(rayOn ? rayGround(bi, (x - xs) / SN, y - y0) : camRay(ux, vy, camK))) rimCell(x, y, ux, vy, 0);
            else if (!off) {
              cells += 1;
              general(x, y, s00, (x - xs) / SN, fv);
            }
          }
        }
        continue;
      }
      if (!inside) {
        // At the limb or off it: each cell asks whether it is on the disc, in the rim, or empty.
        for (let y = ys; y <= ye; y += 1) {
          const vy = (y + 0.5 - cy) / r;
          const fv = (y - ys) / SN;
          for (let x = xs; x <= xe; x += 1) {
            const ux = (x + 0.5 - cx) / r;
            const q = ux * ux + vy * vy;
            if (q >= reach2) continue;
            if (q >= 1) rimCell(x, y, ux, vy, q);
            else if (!off) {
              cells += 1;
              general(x, y, s00, (x - xs) / SN, fv);
            }
          }
        }
        continue;
      }
      cells += (xe - xs + 1) * (ye - ys + 1);
      const m00 = sMu[s00];
      const m10 = sMu[s10];
      const m01 = sMu[s01];
      const m11 = sMu[s11];
      // A block under solid cloud (every corner's cover past any dither's reach), the sun well up or well down and no storm by
      // day: one cloud colour, hazed as the plain day block is (what `general` would give each cell, without its sums).
      const c00 = weather === null ? -1 : sCloud[s00];
      const solid = c00 > SOLID && sCloud[s10] > SOLID && sCloud[s01] > SOLID && sCloud[s11] > SOLID;
      const dayUp = m00 > CLOUD_LIT && m10 > CLOUD_LIT && m01 > CLOUD_LIT && m11 > CLOUD_LIT;
      const nightDown = m00 < CLOUD_DARK && m10 < CLOUD_DARK && m01 < CLOUD_DARK && m11 < CLOUD_DARK;
      if (solid && ((dayUp && sStorm[s00] <= 0.05 && sStorm[s10] <= 0.05 && sStorm[s01] <= 0.05 && sStorm[s11] <= 0.05) || nightDown)) {
        const c = dayUp ? cloudLit : cloudNight;
        const p00 = sPart[s00];
        const p10 = sPart[s10];
        const p01 = sPart[s01];
        const p11 = sPart[s11];
        if (p00 < 0.04 && p10 < 0.04 && p01 < 0.04 && p11 < 0.04) {
          for (let y = ys; y <= ye; y += 1) pixels.fill(c, y * width + xs, y * width + xe + 1);
          continue;
        }
        const sky = air.sky[airBin((m00 + m10 + m01 + m11) * 0.25)];
        for (let y = ys; y <= ye; y += 1) {
          const fv = (y - ys) / SN;
          const pl = p00 + (p01 - p00) * fv;
          const pr = p10 + (p11 - p10) * fv;
          let i = y * width + xs;
          for (let x = xs; x <= xe; x += 1, i += 1) {
            const part = pl + (pr - pl) * ((x - xs) / SN);
            pixels[i] = part < 0.04 ? c : blend(c, sky, part);
          }
        }
        continue;
      }
      // No cover at any corner is no cloud anywhere between (a cell shows cloud only past its dither, above 0).
      const plain = b00 === sBiome[s10] && b00 === sBiome[s01] && b00 === sBiome[s11] && (weather === null || (c00 <= 0 && sCloud[s10] <= 0 && sCloud[s01] <= 0 && sCloud[s11] <= 0));
      if (plain && m00 > NIGHT_FROM && m10 > NIGHT_FROM && m01 > NIGHT_FROM && m11 > NIGHT_FROM && m00 > DUSK_HALF && m10 > DUSK_HALF && m01 > DUSK_HALF && m11 > DUSK_HALF && (SEA_OF[b00] === 0 || (sGlint[s00] < 0.991 && sGlint[s10] < 0.991 && sGlint[s01] < 0.991 && sGlint[s11] < 0.991))) {
        // A plain day block: the tone blended across it, this cell's dither, the haze.
        const row = b00 * TONES;
        const most = SEA_OF[b00] === 1 ? 3 : 4;
        const glow = GLOW_OF[b00] === 1;
        const t00 = sTv[s00] - 0.5;
        const t10 = sTv[s10] - 0.5;
        const t01 = sTv[s01] - 0.5;
        const t11 = sTv[s11] - 0.5;
        const p00 = sPart[s00];
        const p10 = sPart[s10];
        const p01 = sPart[s01];
        const p11 = sPart[s11];
        const sky = air.sky[airBin((m00 + m10 + m01 + m11) * 0.25)];
        for (let y = ys; y <= ye; y += 1) {
          const fv = (y - ys) / SN;
          const tl = t00 + (t01 - t00) * fv;
          const tr = t10 + (t11 - t10) * fv;
          const pl = p00 + (p01 - p00) * fv;
          const pr = p10 + (p11 - p10) * fv;
          let i = y * width + xs;
          for (let x = xs; x <= xe; x += 1, i += 1) {
            const fu = (x - xs) / SN;
            const tv = tl + (tr - tl) * fu + BAYER4[(x & 3) + ((y & 3) << 2)];
            let tone = tv < 0 ? 0 : tv >= most ? most : tv | 0;
            if (glow && tone < 2) tone = 2;
            const c = pal[row + tone];
            const part = pl + (pr - pl) * fu;
            pixels[i] = part < 0.04 ? c : blend(c, sky, part);
          }
        }
      } else if (plain && m00 < NIGHT_TO && m10 < NIGHT_TO && m01 < NIGHT_TO && m11 < NIGHT_TO && m00 < -DUSK_HALF && m10 < -DUSK_HALF && m01 < -DUSK_HALF && m11 < -DUSK_HALF && !(v.manmade && SEA_OF[b00] === 0 && LIGHTS_OF[b00] === 1)) {
        // A plain night block with no lights to show: its biome's night colour.
        const c = nightPal[b00];
        for (let y = ys; y <= ye; y += 1) pixels.fill(c, y * width + xs, y * width + xe + 1);
      } else generalBlock(xs, xe, ys, ye, s00);
    }
  }
  return { cells, baked, tiles: wt.count, wanted: wt.wanted.length + wt.stale.length + (wt.rivers.baked ? 0 : 1), deepest };
}

/** The air's colour over a sun height, from its table. */
const airAt = (air: Air, mu: number): number => {
  const k = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
  return air.colour[k <= 0 ? 0 : k >= AIR_BINS - 1 ? AIR_BINS - 1 : k | 0];
};
const lightAt = (air: Air, mu: number): number => {
  const k = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
  return air.light[k <= 0 ? 0 : k >= AIR_BINS - 1 ? AIR_BINS - 1 : k | 0];
};

/** The rim against space: three stepped shades, dithered only where it fades. */
function rimK(air: Air, mu: number, hgt: number): number {
  const density = Math.exp(-hgt / (air.height * 0.35));
  return density * (0.15 + 0.85 * lightAt(air, mu)) * (0.55 + 0.45 * air.thick) * 1.35;
}
function rim(pixels: Uint32Array, i: number, air: Air, mu: number, hgt: number, bayer: number, black: number): void {
  const k = rimK(air, mu, hgt);
  if (k <= 0.03) return;
  const c = airAt(air, mu);
  if (k > 0.66) pixels[i] = c;
  else if (k > 0.36) pixels[i] = mix(black, c, 0.62);
  else if (k > bayer * 0.36) pixels[i] = mix(black, c, 0.34);
}

/** The storm strength the last `cloudAt` found. */
const STORM = new Float64Array(1);

/**
 * How far into a cloud a point of the planet (its frame) is: above 0 cloud, below clear. The climate grid (rows north to south, columns round, turned so
 * its sun is over the lit side as cloudDisc turns it) made ragged by the world's detail map, drifting slowly.
 */
function cloudAt(g: Weather, detail: Float32Array, x: number, y: number, z: number, sunLon: number, drift: number): number {
  const lat = Math.asin(y < -1 ? -1 : y > 1 ? 1 : y);
  const lon = Math.atan2(z, x);
  // The detail map, read first: it also bends where the grid is read (by up to about two of its cells), so the grid's rows
  // and columns never show as straight edges close up.
  const u = ((lon + Math.PI) / (Math.PI * 2) + drift) * DETAIL_W;
  const vv = ((Math.PI / 2 - lat) / Math.PI) * DETAIL_H;
  const coarse = detailRead(detail, u, vv);
  const bend = detailRead(detail, u + DETAIL_W / 2, DETAIL_H - 1 - vv);
  let row = (Math.PI / 2 - lat) * (g.rows / Math.PI) - 0.5 + (coarse - 0.5) * 4;
  row = row < 0 ? 0 : row > g.rows - 1 ? g.rows - 1 : row;
  let col = (lon - sunLon + g.sunAt) * (g.cols / (Math.PI * 2)) - 0.5 + (bend - 0.5) * 4;
  col -= Math.floor(col / g.cols) * g.cols;
  if (col >= g.cols) col = 0;
  const r0 = row | 0;
  const r1 = r0 + 1 < g.rows ? r0 + 1 : r0;
  const c0 = col | 0;
  const c1 = c0 + 1 < g.cols ? c0 + 1 : 0;
  const fr = row - r0;
  const fc = col - c0;
  const cl = g.cloud;
  const st = g.storm;
  const cover = (cl[r0 * g.cols + c0] * (1 - fc) + cl[r0 * g.cols + c1] * fc) * (1 - fr) + (cl[r1 * g.cols + c0] * (1 - fc) + cl[r1 * g.cols + c1] * fc) * fr;
  STORM[0] = (st[r0 * g.cols + c0] * (1 - fc) + st[r0 * g.cols + c1] * fc) * (1 - fr) + (st[r1 * g.cols + c0] * (1 - fc) + st[r1 * g.cols + c1] * fc) * fr;
  if (cover <= 0.02) return -1;
  // The grid says how much of the sky is cloud; the detail map says where: cloud wherever the map stands above the level
  // that leaves that share clear (so the shapes are the map's own, crisp-edged swirls, never a blurred grid square).
  const d = coarse + (detailRead(detail, u * 4 + 137, mirror(vv * 4)) - 0.5) * 0.3;
  return d - (0.72 - 0.42 * cover * 0.85);
}

/** A value folded back and forth over the detail map's rows (so a finer read of it has no seam at the poles). */
const mirror = (v: number): number => {
  const m = v - Math.floor(v / (2 * DETAIL_H)) * 2 * DETAIL_H;
  return m < DETAIL_H ? m : 2 * DETAIL_H - m;
};

/** The detail map read smoothly (bilinear, round in u, clamped in v). */
function detailRead(detail: Float32Array, u: number, v: number): number {
  u -= 0.5;
  v -= 0.5;
  u -= Math.floor(u / DETAIL_W) * DETAIL_W;
  v = v < 0 ? 0 : v > DETAIL_H - 1 ? DETAIL_H - 1 : v;
  const i0 = u | 0;
  const j0 = v | 0;
  const i1 = i0 + 1 < DETAIL_W ? i0 + 1 : 0;
  const j1 = j0 + 1 < DETAIL_H ? j0 + 1 : j0;
  const fu = u - i0;
  const fv = v - j0;
  return (detail[j0 * DETAIL_W + i0] * (1 - fu) + detail[j0 * DETAIL_W + i1] * fu) * (1 - fv) + (detail[j1 * DETAIL_W + i0] * (1 - fu) + detail[j1 * DETAIL_W + i1] * fu) * fv;
}
