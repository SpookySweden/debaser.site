/**
 * THE GALAXY'S BODY FROM WITHIN (OMEGA GRAND part 2; for CYCLICAL OMEGA): a galaxy's other suns (its grains, `portrait.ts`)
 * drawn as the sky you are inside, in place of the painted band: single cells that pile up into knots where an arm is seen
 * end on and into a bulge round the heart; a haze where they crowd too close to tell apart; dark rifts where the galaxy's dust
 * lies in front of them. The same picture is the galaxy from outside. With no portrait (STARFIELDPLUS's own sky) `sim.ts` never
 * calls it.
 *
 * COLOUR, CARRIED OUTWARD (part 9): each grain takes on the colour of the sun nearest it (`lightGrains`, `cyclical/grains.ts`),
 * and the haze is the mean colour of the grains in it.
 *
 * A pure function on a buffer of cells: no clock, no state, nothing the sky knows.
 */
import { mix, pixel } from '../engine';
import { arc, CARE, drawnOut, grand, imageOf, spot, twinOf } from './grand';
import type { Portrait, PortraitGrains } from './portrait';
import { seenGrains } from './in-view';
import type { Camera, Vec } from './universe';

/** Grains with what CYCLICAL's own may hold too (`cyclical/grains.ts`): dust that hides what is behind it, and the sun nearest each grain. */
export type BodyGrains = PortraitGrains & {
  readonly dust?: { readonly n: number; readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array; readonly size: Float32Array };
  readonly sun?: Uint16Array;
  readonly glow?: Uint8Array;
  readonly far?: Uint8Array;
};

export type BodyView = {
  /** How many of the grains to draw (any first part of them is an even sample). */
  count: number;
  /** How many of the galaxy's grains each one drawn stands for (1, or more at a planet close up), so the haze keeps. */
  stands: number;
  /** The sun followed: no grain nearer than `GRAIN_NEAR` of the way to it is drawn. */
  sun: Vec;
  /** How much of their light they show: 1, less for an old galaxy. */
  light: number;
  /** How far the view has settled to the far end (`settled`). */
  small: number;
  /** The empty sky's colour, and white. */
  ground: number;
  white: number;
  /** A grain's own colour by its heat, 256 of them. */
  inks: Uint32Array;
  /** Each of the galaxy's systems' sun's colour as drawn now; 0: not lit. None: no grain takes a sun's colour. */
  suns?: ArrayLike<number> | null;
  /** How much of its ink a grain shows, by its light (`GRAIN_TONES`). */
  tones?: readonly number[];
  /** How much of the giant hole's bend there is (`grand.ts`; 1, less as the galaxy is seen from outside). */
  bend?: number;
  /** The heart: its hole's `r` (0 or none: a galaxy with no heart); the crowd round it wheels by `clock` (seconds). */
  heart?: number;
  /** THE HOLE IS FAR: stars lie right up to it, however near one comes, each at its true distance: none wheels, and one is seen as near as it is. */
  near?: boolean;
  /** ...and the gulf round it (units): inside CORE of it the crowd keeps its haze in a night sky, behind a thin lane of dust. */
  gulf?: number;
  clock?: number;
  /** How far the galaxy is seen from outside (`waveOf`): there only its `far` grains show, sharp and single, in their own colours, with no haze at all. */
  outside?: number;
  /** How much of the haze there is (1). */
  haze?: number;
  /** How much of its detail a slow machine has time for (`CARE`, `grand.ts`: 1, down to its `least`); from outside, all of it always. */
  care?: number;
  /** THE LAST GULF: the great hole too far off to be seen, but not its weight: where it is on the screen (cells from the middle, right and up), how far off, and the square of how wide (cells) it draws what is far behind it aside. */
  aside?: { readonly x: number; readonly y: number; readonly off: number; readonly wide2: number };
  /** ...and the last so many of the grains drawn go out one after another, each by its own light (0: none does). */
  leaving?: number;
  /** HEARTH (`./hearth-live.ts`), while a galaxy seen from outside and this body are both there: the disc's own colour where each grain stands, and how much of it a grain wears. */
  tints?: Uint32Array;
  tinted?: number;
};

/**
 * THE HOLE IS FAR, THE HEART FROM A SUN: the crowd out to `reach` gulfs keeps `haze` of its glow however dark the night is (the rest of the galaxy's goes); and so far
 * out (a share of the gulf) a thin ring of dust stands before it, so high to each side of the disc's plane, letting one in so many of those behind it through.
 * Toward the one far point its stars are paler, up to `pale` of the way to white: so it is told by its light on a page of its own old suns' colour too.
 */
const CORE = { reach: 1, haze: 1, lane: 0.45, high: 0.0035, through: 8, pale: 0.7 };
/** Whether the straight way from the camera to a place in the crowd goes through the ring of dust on its near side. */
function laned(cx: number, cy: number, cz: number, dx: number, dy: number, dz: number, at: number, high: number): boolean {
  const a = dx * dx + dz * dz;
  const b = cx * dx + cz * dz;
  const c = cx * cx + cz * cz - at * at;
  // (Inside it already, or past it, or going by: nothing stands before what is seen.)
  if (c <= 0 || b >= 0 || b * b <= a * c) return false;
  const s = (-b - Math.sqrt(b * b - a * c)) / a;
  return s < 1 && Math.abs(cy + dy * s) < high;
}
/** The ring of dust where the crowd's glow would be: the empty cells it stands on are the page's own colour, so no glow is laid there (`hazeRow`). */
function layLane(pixels: Uint32Array, w: number, h: number, camera: Camera, gulf: number, ground: number): void {
  const { x, y, z, focal, rx, ry, rz, ux, uy, uz, fx, fy, fz } = camera;
  const off = Math.hypot(x, z);
  const lane = CORE.lane * gulf;
  if (off <= lane * 1.02 || Math.hypot(off, y) > 6 * gulf) return;
  const ahead = -(x * fx + y * fy + z * fz);
  if (ahead <= 0) return;
  const cx = w / 2 - ((x * rx + y * ry + z * rz) / ahead) * focal;
  const cy = h / 2 + ((x * ux + y * uy + z * uz) / ahead) * focal;
  const wide = (focal * lane) / Math.sqrt(off * off - lane * lane) + 4;
  const tall = (focal * (Math.abs(y) + CORE.high * gulf) * 2.5) / Math.max(1e-6, off - lane) + 4;
  for (let sy = Math.max(0, Math.floor(cy - tall)); sy < Math.min(h, cy + tall); sy += 1) {
    for (let sx = Math.max(0, Math.floor(cx - wide)); sx < Math.min(w, cx + wide); sx += 1) {
      // (It thins out dot by dot to its ends, as the glow it stands before does.)
      if (pixels[sy * w + sx] !== 0 || (BAYER[(sx & 3) + ((sy & 3) << 2)] + 0.5) / 16 < 1.4 * ((sx - cx) / wide) ** 2) continue;
      const [a, b] = [(sx + 0.5 - w / 2) / focal, (h / 2 - sy - 0.5) / focal];
      const far = 4 * gulf;
      if (laned(x, y, z, (fx + rx * a + ux * b) * far, (fy + ry * a + uy * b) * far, (fz + rz * a + uz * b) * far, lane, CORE.high * gulf)) pixels[sy * w + sx] = ground;
    }
  }
}
/** None nearer the camera than this, or than this share of its distance to the sun followed; whole from here. */
export const BODY_NEAR = 250;
export const BODY_SHARE = 0.4;
export const BODY_WHOLE = 560;
/** Close to the heart, as near as this share of the way to it. */
const HEART_SHARE = 0.25;
/** The crowd round a heart wheels about it: so fast (radians a second) at so many of the hole's `r`, slower farther out, not at all by `WHEEL_OUT` times that far. */
const WHEEL = 0.11;
const WHEEL_AT = 13;
const WHEEL_OUT = 6;
/** How much of its ink a grain shows, by its light (70, 22, 7 and 1 in a hundred), then two shades more for a cell struck often. */
export const GRAIN_TONES: readonly number[] = [0.22, 0.36, 0.55, 0.85];
const PILED: readonly number[] = [1, 1];
/** And in a galaxy with no sun lit yet: its gas, quiet, as `GRAIN_TONES` goes. */
export const GAS_TONES: readonly number[] = [0.31, 0.4, 0.5, 0.58];
/** And from outside (Luke, 2026-12-11: "crisp fine stars, clean blue arms, gold middle" kept, with the suns' colours among them). */
const OUT_TONES: readonly number[] = [0.34, 0.6, 0.88, 0.95];
/** Nearer than this a grain is brighter, up to so much again. */
const CLOSE2 = 1500 ** 2;
const CLOSER = 1.6;
/** A cell struck this often shows one shade up, two, three. */
const PILE = [2, 4, 8] as const;
/** How white the brightest are: a cell piled up past the lights there are, and the rest on the way to the far end. */
const PILE_WHITE = 0.4;
const GATHER = 0.4;
const GATHER_WHITE = 0.45;

/** How much of a sun's colour a grain takes, by how near it is: nearly all of it beside it, and soon its own again. */
export const STAIN: readonly number[] = [0.06, 0.26, 0.6, 0.9];
/** A grain's own colour goes by its heat in this many steps; one a sun lights, in fewer. */
const HEATS = 32;
const LIT_HEATS = 8;
const GLOWS = STAIN.length;
const PER_SUN = GLOWS * LIT_HEATS;
const MOST_SUNS = 400;

/**
 * The haze: the grains are counted in tiles of this many cells, the counts spread a little, and every other cell of every
 * other row (the band's own pattern, so the heart bends it as it bends the band) is lit where nothing else is.
 */
export const TILE = 6;
/** Its colour is told in bigger ones, of so many cells. */
const HUE = TILE * 2;
/** The haze's shade is `HAZE_GAIN` x the root of how thick the grains lie (to a tile), less this; what it shows of its colour at each shade. */
const HAZE_GAIN = 3.4;
const HAZE_LESS = 0.45;
/** A tile with no more than this (one grain by itself) makes none. */
const HAZE_FROM = 0.05;
/** How many grains to a tile over the whole view is a full sky, and the most more the haze of a thinner one shows. */
const EYE_FULL = 0.9;
const EYE = 3;
const HAZE_TONES: readonly number[] = [0.1, 0.19, 0.29, 0.42, 0.56, 0.72];
const SHADES = HAZE_TONES.length;
/** The haze's colours: the mean of its grains', made stronger, each of its three lights to one of this many steps. */
const STEPS = 5;
const KEEP_GREY = 0.8;

/** How much a cloud of dust stops, at its middle. */
const DUST = 0.85;
/** None nearer than this, or whole nearer than twice it: the dust close by would put out half the sky. */
const DUST_NEAR = 420;

/** Where on the colour wheel a grain is by its heat (0 to 1), in a COLOURS of the wheel's: ember to gold for the old, teal to blue for the young; and how white the hottest are. The suns it is near give it the rest. */
export const grainHue = (heat: number): number => (heat < 0.5 ? 0.03 + heat * 0.28 : 0.48 + (heat - 0.5) * 0.24);
export const grainWhite = (heat: number): number => Math.max(0, heat - 0.5) * 0.8;
/** And from far outside: a whole run of the wheel, gold in the middle, green and few between the arms, blue on them. */
export const farHue = (heat: number): number => heat * 0.66;
/** How much hotter those between the arms look from out there, in `HEATS`. */
const FAR_HEAT = 7;
/** And how much higher over the disc the ones on the arms stand, so an arm is as full from the side of it as it was drawn first. */
const FAR_HIGH = 1.2;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** By a cell's place in the band's pattern (four wide, four high): how far from it the haze is read, across and down in cells, and what rounds it up. */
const JITTER_X = new Float32Array(16);
const JITTER_Y = new Float32Array(16);
const ROUND = new Float32Array(16);
for (let k = 0; k < 16; k += 1) {
  ROUND[k] = (BAYER[k] + 0.5) / 16;
  JITTER_X[k] = ((BAYER[(k + 5) & 15] + 0.5) / 16 - 0.5) * TILE * 1.6;
  JITTER_Y[k] = ((BAYER[(k * 4 + (k >> 2) + 9) & 15] + 0.5) / 16 - 0.5) * TILE * 1.6;
}
/** Each lit cell's tiles across (its haze's, its colour's), by its row's place in the pattern: worked out once for a width. */
let acrossOf = 0;
let acrossTile = new Uint16Array(0);
let acrossHue = new Uint16Array(0);
const downTile = new Int32Array(4);
const downHue = new Int32Array(4);
function keepAcross(w: number, tw: number, hw: number): number {
  const wide = (w + 1) >> 1;
  if (acrossOf === w) return wide;
  acrossOf = w;
  [acrossTile, acrossHue] = [new Uint16Array(wide * 4), new Uint16Array(wide * 4)];
  for (let way = 0; way < 4; way += 1) {
    for (let k = 0; k < wide; k += 1) {
      const sx = k * 2 + (way & 1);
      const p = way * 4 + (k & 3);
      acrossTile[way * wide + k] = Math.min(tw - 1, ((sx + JITTER_X[p]) / TILE) | 0);
      acrossHue[way * wide + k] = Math.min(hw - 1, ((sx + 2 * JITTER_X[p]) / HUE) | 0);
    }
  }
  return wide;
}
/** A grain's own number, 0 to 255, as if at random. */
const own = (n: number): number => Math.imul(n + 1, 0x9e3779b1) >>> 24;

const wheelC = new Float32Array(256);
const wheelS = new Float32Array(256);
/** How far round the heart each `rank` has wheeled (its cosine and sine); says how many of them wheel at all. */
function wheelOf(radius: number, heart: number, clock: number): number {
  if (heart <= 0 || clock === 0) return 0;
  const edge = WHEEL_AT * heart;
  let k = 0;
  for (; k < 256; k += 1) {
    const r = Math.max(edge * 0.6, (k / 255) * radius);
    const pace = WHEEL * ((edge / r) ** 1.5 - WHEEL_OUT ** -1.5);
    if (pace <= 0) break;
    const turn = (clock * pace) % (Math.PI * 2);
    wheelC[k] = Math.cos(turn);
    wheelS[k] = Math.sin(turn);
  }
  return k;
}

/** Each grain's place in the table of colours, for the grains last drawn. */
let inked: { grains: BodyGrains; at: Uint16Array } | null = null;

function inkedOf(grains: BodyGrains): Uint16Array {
  if (inked?.grains === grains) return inked.at;
  const at = new Uint16Array(grains.n);
  for (let n = 0; n < grains.n; n += 1) {
    const near = grains.sun !== undefined && grains.glow !== undefined && grains.sun[n] < MOST_SUNS ? grains.glow[n] : 0;
    at[n] = near === 0 ? grains.heat[n] >> 3 : HEATS + grains.sun![n] * PER_SUN + (near - 1) * LIT_HEATS + (grains.heat[n] >> 5);
  }
  inked = { grains, at };
  return at;
}

const table = new Uint32Array(HEATS + MOST_SUNS * PER_SUN);
/** What the table was last made from: the inks, the suns; and how much of the suns' colours there was. */
let madeStain = -1;
const madeFrom = new Float64Array(256 + MOST_SUNS).fill(-1);

/** The table of colours, made again only when a colour it is made from has changed. */
function fillTable(inks: Uint32Array, suns: ArrayLike<number> | null | undefined, stain: number): void {
  let same = madeStain === stain;
  madeStain = stain;
  for (let n = 0; n < 256; n += 1) {
    if (madeFrom[n] === inks[n]) continue;
    madeFrom[n] = inks[n];
    same = false;
  }
  const of = suns === undefined || suns === null ? 0 : Math.min(MOST_SUNS, suns.length);
  for (let n = 0; !same && n < HEATS; n += 1) table[n] = inks[n * 8 + 4];
  for (let k = 0; k < MOST_SUNS; k += 1) {
    const sun = k < of ? suns![k] : 0;
    if (same && madeFrom[256 + k] === sun) continue;
    madeFrom[256 + k] = sun;
    const at = HEATS + k * PER_SUN;
    for (let g = 0; g < GLOWS; g += 1) {
      for (let n = 0; n < LIT_HEATS; n += 1) {
        const ink = inks[n * 32 + 16];
        table[at + g * LIT_HEATS + n] = sun === 0 ? ink : mix(ink, sun, STAIN[g] * stain);
      }
    }
  }
}
let struck = new Uint8Array(0);
let best = new Uint8Array(0);
let tiles = 0;
let many = new Float32Array(0);
let red = new Float32Array(0);
let green = new Float32Array(0);
let blue = new Float32Array(0);
let spread = new Float32Array(0);
let close = new Float32Array(0);
let shut = new Float32Array(0);
let shutAt = new Float32Array(0);
let hazeAt = new Uint16Array(0);

/** The haze's inks this picture: SHADES for each colour used; and where each colour's are (0xffff: not used). */
const hazeInks: number[] = [];
const hazePlace = new Uint16Array(STEPS ** 3);

/** Adds the colours the haze was last drawn in to `into` (`bendRim` keeps its dither even, as the band's: `glowColours`). */
export function bodyColours(into: number[]): void {
  for (const c of hazeInks) into.push(c);
}

/** One 1-2-1 blur of a tile map, across and down, of tiles `by` apart. */
function soften(map: Float32Array, tw: number, th: number, by: number): void {
  for (let y = 0; y < th; y += 1) {
    const row = y * tw;
    for (let x = 0; x < tw; x += 1) spread[row + x] = (map[row + (x >= by ? x - by : 0)] + 2 * map[row + x] + map[row + (x < tw - by ? x + by : tw - 1)]) * 0.25;
  }
  for (let y = 0; y < th; y += 1) {
    const row = y * tw;
    const up = (y >= by ? y - by : 0) * tw;
    const down = (y < th - by ? y + by : th - 1) * tw;
    for (let x = 0; x < tw; x += 1) map[row + x] = (spread[up + x] + 2 * spread[row + x] + spread[down + x]) * 0.25;
  }
}

/** A tile map spread into a glow: part close round each tile, part (`wide`) much wider, so thin stars make a smooth one (in the colour's bigger tiles, as far). */
function glowOf(map: Float32Array, tw: number, th: number, wide: number, big: boolean): void {
  soften(map, tw, th, 1);
  if (!big) soften(map, tw, th, 1);
  close.set(map);
  soften(map, tw, th, 2);
  if (!big) soften(map, tw, th, 4);
  for (let t = 0; t < tw * th; t += 1) map[t] = close[t] + (map[t] - close[t]) * wide;
}
const WIDE = 0.3;
const WIDEST = 0.75;

/** Past this spread a grain seen round the giant hole is drawn out to an arc (but the faintest); and the most more of the haze it makes. */
const ARC_FROM = 1.4;
/** Only the brighter grains, three in ten, have a second picture there: the haze of it is for them all. */
const TWIN_HAZE = 3.3;
const BENT_MOST = 3;
/**
 * The grains straight behind the hole would all be drawn out along one thin circle round it, a bubble with an edge. So each
 * is bent up to this much less than it should be, by its own number (most by about half of it), and drawn out no longer than
 * this, and dimmer: a soft band of short strokes, with no edge to it.
 */
const SOFT = 0.4;
const ARC_MOST = 9;
const ARC_LIGHT = 0.8;
/** How much nearer the hole its second pictures may be, the same. */
const TWIN_SOFT = 0.3;
/** The hole's bend (`imageOf`'s), kept for the frame: by the sine of half a thing's angle from the hole, the cosine and the sine of where it is seen. */
const BENDS = 1024;
const bentC = new Float32Array(BENDS + 2);
const bentS = new Float32Array(BENDS + 2);
function keepBend(): void {
  const { ex, ey, ez } = grand;
  // (Any way across it.)
  let [px, py, pz] = Math.abs(ey) < 0.9 ? [ez, 0, -ex] : [0, -ez, ey];
  const l = 1 / Math.sqrt(px * px + py * py + pz * pz);
  [px, py, pz] = [px * l, py * l, pz * l];
  for (let k = 0; k <= BENDS + 1; k += 1) {
    const t = Math.min(1 - 1e-6, Math.max(1e-4, k / BENDS));
    const c = 1 - 2 * t * t;
    const s = 2 * t * Math.sqrt(1 - t * t);
    imageOf(c * ex + s * px, c * ey + s * py, c * ez + s * pz);
    bentC[k] = spot.x * ex + spot.y * ey + spot.z * ez;
    bentS[k] = spot.x * px + spot.y * py + spot.z * pz;
  }
}
/** A grain's own place between, 0 to 1, oftenest in the middle. */
const between = (n: number): number => (own(n) + (Math.imul(n + 5, 0x27d4eb2f) >>> 24)) / 510;
/** Near the hole, where the sky is full and each grain costs the most, this share of them is drawn (each for more), by how far off it is in its own radii. */
const HOLE_LEAST = 0.7;
const HOLE_NEAR = 150;
const HOLE_FAR = 500;
/** Only every so many-th grain makes the haze, for them all. */
const HAZE_OF = 2;
/** On a machine with no time for more, this share of the grains (each for more). */
const CARE_LEAST = 0.5;
/**
 * Close round the giant hole the haze is thin, so the hole's own disc is seen, and which side of it is the brighter: at the
 * dark's edge this much of it, all of it again this many times the dark's own width out (never more than so far, an angle).
 * All that only of a hole of some size in the picture (cells).
 */
const CLEAR_LEAST = 0.2;
const CLEAR_OUT = 2.4;
const CLEAR_MOST = 0.4;
const CLEAR_FROM = 14;
const CLEAR_FULL = 50;

/** A grain's second picture, on the far side of the giant hole. */
function twinArc(pixels: Uint32Array, w: number, h: number, camera: Camera, x: number, y: number, z: number, share: number, ink: number, ground: number, much: number, tw: number, hw: number, near: number): void {
  const light = twinOf(x, y, z) * share * ARC_LIGHT;
  if (light <= 0.1) return;
  spot.x += (grand.ex - spot.x) * near;
  spot.y += (grand.ey - spot.y) * near;
  spot.z += (grand.ez - spot.z) * near;
  const depth = spot.x * camera.fx + spot.y * camera.fy + spot.z * camera.fz;
  if (depth < 0.05) return;
  const sx = w / 2 + ((spot.x * camera.rx + spot.y * camera.ry + spot.z * camera.rz) / depth) * camera.focal;
  const sy = h / 2 - ((spot.x * camera.ux + spot.y * camera.uy + spot.z * camera.uz) / depth) * camera.focal;
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
  arc(pixels, w, h, sx, sy, Math.min(ARC_MOST, spot.spread), mix(ground, ink, ARC_LIGHT * drawnOut(light * much, spot.spread)), ground);
  const t = Math.floor(sy / TILE) * tw + Math.floor(sx / TILE);
  const haze = TWIN_HAZE * light * Math.min(BENT_MOST, spot.spread);
  many[t] += haze;
  const u = Math.floor(sy / HUE) * hw + Math.floor(sx / HUE);
  red[u] += (ink & 255) * haze;
  green[u] += ((ink >>> 8) & 255) * haze;
  blue[u] += ((ink >>> 16) & 255) * haze;
}

/** The share of a galaxy's grains drawn with the camera `away` radii from the planet followed (Infinity: none): `least` close up, all of them farther out. */
export const BODY_CLOSE = 0.35;
export const closeShare = (away: number): number => (away >= 40 ? 1 : away <= 14 ? BODY_CLOSE : BODY_CLOSE + ((1 - BODY_CLOSE) * (away - 14)) / 26);

const farShares = new WeakMap<BodyGrains, number>();
/** How many grains to draw where `count` of them (`grainCount`'s) are as many as the picture has room for, `outside` (of which only the `far` ones show). */
export function bodyCount(portrait: Portrait & { readonly grains: BodyGrains }, count: number, lit: number, outside: number): number {
  const { grains } = portrait;
  if (grains.far === undefined) return count;
  let share = farShares.get(grains);
  if (share === undefined) {
    let many = 0;
    for (let n = 0; n < grains.n; n += 1) if (grains.far[n] > 0) many += 1;
    share = Math.max(0.05, many / Math.max(1, grains.n));
    farShares.set(grains, share);
  }
  return Math.min(Math.round(grains.n * lit), Math.round(count / (1 - outside * (1 - share))));
}

/* (Each of these by itself, for the reason `someGrains` is.) */
function sumOf(map: Float32Array, n: number): number {
  let all = 0;
  for (let t = 0; t < n; t += 1) all += map[t];
  return all;
}
/** A row of tiles: how thick the haze is there, as its shade. */
function thickRow(thick: Float32Array, from: number, to: number, gain: number): void {
  for (let t = from; t < to; t += 1) {
    const m = thick[t];
    const shade = m > HAZE_FROM ? gain * Math.sqrt(m - HAZE_FROM) - HAZE_LESS : 0;
    thick[t] = shade > 0 ? shade : -1;
  }
}
/** One of the haze's bigger tiles: its colour, the mean of its grains' with most of the grey in it taken out and brought up to full. */
function hazeInk(t: number, ground: number, haze: number): void {
  let r = red[t];
  let g = green[t];
  let b = blue[t];
  if (r + g + b <= 0) {
    hazeAt[t] = 0xffff;
    return;
  }
  const grey = Math.min(r, g, b) * KEEP_GREY;
  const most = Math.max(r, g, b) - grey;
  r = (r - grey) / most;
  g = (g - grey) / most;
  b = (b - grey) / most;
  const place = Math.round(r * (STEPS - 1)) * STEPS * STEPS + Math.round(g * (STEPS - 1)) * STEPS + Math.round(b * (STEPS - 1));
  if (hazePlace[place] === 0xffff) {
    hazePlace[place] = hazeInks.length;
    const of = (v: number): number => Math.round((255 * Math.round(v * (STEPS - 1))) / (STEPS - 1));
    const ink = pixel(of(r), of(g), of(b));
    for (const tone of HAZE_TONES) hazeInks.push(mix(ground, ink, tone * haze));
  }
  hazeAt[t] = hazePlace[place];
}
/** One row of the haze's cells, every other one. */
function hazeRow(pixels: Uint32Array, sy: number, w: number, tw: number, th: number, hw: number, hh: number, half: number, thick: Float32Array, inks: Uint32Array): void {
  const row = sy * w;
  const way = (sy >> 1) & 3;
  const py = way << 2;
  for (let k = 0; k < 4; k += 1) {
    downTile[k] = Math.min(th - 1, ((sy + JITTER_Y[py + k]) / TILE) | 0) * tw;
    downHue[k] = Math.min(hh - 1, ((sy + 2 * JITTER_Y[py + k]) / HUE) | 0) * hw;
  }
  for (let sx = (sy >> 1) & 1; sx < w; sx += 2) {
    const i = row + sx;
    if (pixels[i] !== 0) continue;
    const p = py + ((sx >> 1) & 3);
    const k = way * half + (sx >> 1);
    let shade = thick[downTile[p & 3] + acrossTile[k]] + ROUND[p];
    if (shade < 1) continue;
    const at = hazeAt[downHue[p & 3] + acrossHue[k]];
    if (at === 0xffff) continue;
    if (shade > SHADES) shade = SHADES;
    pixels[i] = inks[at + (shade | 0) - 1];
  }
}

/** What the grains' loop needs of its picture (`drawBody`). */
type Pass = {
  readonly count: number; readonly seen: Uint32Array; readonly camera: Camera; readonly w: number; readonly h: number; readonly tw: number; readonly th: number; readonly hw: number;
  readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array; readonly rank: Uint8Array; readonly light: Uint8Array; readonly heat: Uint8Array; readonly far: Uint8Array | undefined; readonly inkOf: Uint16Array; readonly tints: Uint32Array;
  readonly shows: readonly number[]; readonly whites: readonly number[]; readonly tones: readonly number[]; readonly ground: number; readonly white: number; readonly groundRB: number; readonly groundG: number;
} & { readonly [K in 'gone' | 'cx' | 'cy' | 'cz' | 'higher' | 'wheeling' | 'bend' | 'ex' | 'ey' | 'ez' | 'holeAt' | 'fx' | 'fy' | 'fz' | 'rx' | 'ry' | 'rz' | 'ux' | 'uy' | 'uz' | 'focal' | 'inView' | 'twins' | 'halfW' | 'halfH' | 'near' | 'near2' | 'whole' | 'whole2' | 'hotter' | 'hazeOf' | 'outside' | 'least1' | 'core2' | 'lane' | 'high' | 'dusk' | 'asideX' | 'asideY' | 'asideOff' | 'aside2' | 'leaving' | 'tinted']: number } & { readonly [K in 'outward' | 'dusty' | 'hazy']: boolean };
/** (None: every grain in its own.) */
const NO_TINTS = new Uint32Array(1);
/** So many words of `seen` at a time. */
const WORDS = 16;
/**
 * The grains of `seen`'s words `from` to `to`; says how many it drew. (By itself, as `bloomRow` is, and called some fifty times a picture: it is made
 * fast once and stays so. As one loop in `drawBody` it was made fast part way through, and thrown away at its end, picture after picture.)
 */
function someGrains(pixels: Uint32Array, now: Pass, from: number, to: number): number {
  const { count, far, gone, x, y, z, cx, cy, cz, higher, rank, wheeling, bend, ex, ey, ez, holeAt, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal, inView, light, heat, twins, inkOf, shows, whites, tones, outward, halfW, halfH, near, near2, whole, whole2, dusty, tw, th, hw, hotter, hazy, hazeOf, outside, groundRB, groundG, w, h, camera, seen, ground, white, least1, core2, lane, high, dusk, asideX, asideY, asideOff, aside2, leaving, tints, tinted } = now;
  let drawn = 0;
  for (let word = from; word < to; word += 1) for (let bits = seen[word]; bits !== 0; bits &= bits - 1) {
    const n = (word << 5) + 31 - Math.clz32(bits & -bits);
    if (far !== undefined && far[n] === 0 && Math.imul(n + 3, 0x9e3779b1) >>> 24 < gone) continue;
    let dx = x[n] - cx;
    let dy = y[n] - cy;
    let dz = z[n] - cz;
    if (far !== undefined && far[n] === 3) dy += y[n] * higher;
    if (rank[n] < wheeling) {
      const c = wheelC[rank[n]];
      const s = wheelS[rank[n]];
      dx = x[n] * c - z[n] * s - cx;
      dz = x[n] * s + z[n] * c - cz;
    }
    // How many times as long round the hole as it truly is.
    let drawnTo = 1;
    if (bend > 0) {
      const toward = dx * ex + dy * ey + dz * ez;
      if (toward > holeAt) {
        const ahead = dx * fx + dy * fy + dz * fz;
        if (ahead <= 0 && inView > 0) continue;
        const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (ahead < length * inView) continue;
        const share = (bend * (toward - holeAt)) / toward;
        const inv = 1 / length;
        // (Its twin, for the brighter ones.)
        if (light[n] > 0 && share > 0.2 && toward > length * twins) twinArc(pixels, w, h, camera, dx * inv, dy * inv, dz * inv, share, table[inkOf[n]], ground, shows[light[n]] / 256, tw, hw, TWIN_SOFT * between(n));
        if (outward && (ahead <= least1 || Math.abs(dx * rx + dy * ry + dz * rz) * focal > halfW * ahead || Math.abs(dx * ux + dy * uy + dz * uz) * focal > halfH * ahead)) continue;
        // (`imageOf`, written out: there are tens of thousands of them.)
        const c = toward * inv;
        const t = c >= 1 ? 1e-4 : Math.sqrt((1 - c) / 2);
        const at = t * BENDS;
        const b = at | 0;
        const part = at - b;
        const s = Math.max(1e-5, 2 * t * Math.sqrt(1 - t * t));
        const much = share * (1 - SOFT * between(n));
        let cos = bentC[b] + (bentC[b + 1] - bentC[b]) * part;
        let sin = bentS[b] + (bentS[b + 1] - bentS[b]) * part;
        cos = c + (cos - c) * much;
        sin = s + (sin - s) * much;
        drawnTo = sin / (s * Math.sqrt(cos * cos + sin * sin));
        const hole = (cos * drawnTo * s) / sin * length - drawnTo * toward;
        dx = hole * ex + drawnTo * dx;
        dy = hole * ey + drawnTo * dy;
        dz = hole * ez + drawnTo * dz;
      }
    }
    const off2 = core2 > 0 ? x[n] * x[n] + y[n] * y[n] + z[n] * z[n] : 0;
    const inCore = off2 < core2;
    if (inCore && n % CORE.through !== 0 && laned(cx, cy, cz, dx, dy, dz, lane, high)) continue;
    const depth = dx * fx + dy * fy + dz * fz;
    if (depth <= least1) continue;
    const scale = focal / depth;
    let atX = halfW + (dx * rx + dy * ry + dz * rz) * scale;
    let sx = Math.floor(atX);
    if (sx < 0 || sx >= w) continue;
    let atY = halfH - (dx * ux + dy * uy + dz * uz) * scale;
    let sy = Math.floor(atY);
    if (sy < 0 || sy >= h) continue;
    if (aside2 > 0 && depth > asideOff) {
      // (As a lens does, `last-gulf-draw.ts` `find`: straight out from the hole, the less the farther aside.)
      const px = atX - asideX;
      const py = atY - asideY;
      const q2 = px * px + py * py;
      const e2 = aside2 * (1 - asideOff / depth);
      if (q2 < e2 * 1000) {
        const q = Math.sqrt(q2) || 1e-6;
        const by = (q + Math.sqrt(q2 + 4 * e2)) / 2 / q;
        atX = asideX + px * by;
        atY = asideY + py * by;
        sx = Math.floor(atX);
        sy = Math.floor(atY);
        if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
      }
    }
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < near2) continue;
    if (dusty) {
      // Behind dust: as many of them hidden as it stops, by each one's own number (and read a little aside, or the tiles would show).
      const mine = own(n);
      const tx = Math.min(tw - 1, Math.max(0, Math.floor((sx + ((mine & 15) - 7.5) * 0.4) / TILE)));
      const ty = Math.min(th - 1, Math.max(0, Math.floor((sy + ((mine >> 4) - 7.5) * 0.4) / TILE)));
      const t = ty * tw + tx;
      if (shut[t] > 0 && depth > shutAt[t] && (Math.imul(n + 7, 0x85ebca6b) >>> 24) < shut[t]) continue;
    }
    const own1 = far !== undefined && far[n] === 2 ? table[Math.min(HEATS - 1, inkOf[n] < HEATS ? inkOf[n] + hotter : (heat[n] >> 3) + hotter)] : table[inkOf[n]];
    const asEver = inCore && outside < 1 ? mix(own1, white, CORE.pale * (1 - outside) * (1 - Math.sqrt(Math.sqrt(off2 / core2)))) : own1;
    // (HEARTH: in the disc's own colour, `tinted` of 256, while both are there. Always worked out, none of it at 0 being its own to the last bit: a line first gone through as a galaxy is left cost that picture 10 ms.)
    const worn = tints[tinted > 0 ? n : 0];
    const ink = (0xff000000 | ((((asEver & 0xff00ff) * (256 - tinted) + (worn & 0xff00ff) * tinted) >>> 8) & 0xff00ff) | ((((asEver & 0xff00) * (256 - tinted) + (worn & 0xff00) * tinted) >>> 8) & 0xff00)) >>> 0;
    let fade = 1;
    if (d2 < whole2) fade = (Math.sqrt(d2) - near) / (whole - near);
    if (leaving > 0 && count - n < leaving) fade *= (count - n) / leaving;
    // (Bent round the hole, there is as much more of its light as it is drawn out.)
    if (hazy && n % hazeOf === 0) {
      const t = ((sy / TILE) | 0) * tw + ((sx / TILE) | 0);
      const much = hazeOf * (drawnTo > 1 ? fade * Math.min(BENT_MOST, drawnTo) : fade) * (inCore ? 1 : dusk);
      many[t] += much;
      const u = ((sy / HUE) | 0) * hw + ((sx / HUE) | 0);
      red[u] += (ink & 255) * much;
      green[u] += ((ink >>> 8) & 255) * much;
      blue[u] += ((ink >>> 16) & 255) * much;
    }
    drawn += 1;
    const i = sy * w + sx;
    if (drawnTo > ARC_FROM && light[n] > 0) arc(pixels, w, h, atX, atY, Math.min(ARC_MOST, drawnTo), mix(ground, ink, ARC_LIGHT * drawnOut((shows[light[n]] / 256) * fade, drawnTo)), ground);
    const hits = struck[i];
    const lit = hits > 0 && best[i] > light[n] ? best[i] : light[n];
    if (hits < 255) struck[i] = hits + 1;
    // (A brighter one is there already: it keeps its place, unless one more lifts it a shade.)
    if (hits > 0 && lit > light[n] && hits + 1 !== PILE[0] && hits + 1 !== PILE[1] && hits + 1 !== PILE[2]) continue;
    best[i] = lit;
    let level = lit;
    if (hits + 1 >= PILE[0]) level += 1;
    if (hits + 1 >= PILE[1]) level += 1;
    if (hits + 1 >= PILE[2]) level += 1;
    if (level >= tones.length) level = tones.length - 1;
    // (The nearer it is, the more of its light comes.)
    // (From outside, piled up it is no brighter.)
    const show = level > lit && outside > 0 ? shows[lit] + (shows[level] - shows[lit]) * (1 - outside) : shows[level];
    const k = Math.min(256, (show * (d2 < CLOSE2 ? fade * (1 + CLOSER * (1 - d2 / CLOSE2)) : fade)) | 0);
    const pale = level > lit && outside > 0 ? whites[lit] + (whites[level] - whites[lit]) * (1 - outside) : whites[level];
    const colour = pale > 0 ? mix(ink, white, pale) : ink;
    const rb = ((Math.imul(groundRB, 256 - k) + Math.imul(colour & 0xff00ff, k)) >>> 8) & 0xff00ff;
    const g = ((groundG * (256 - k) + (colour & 0xff00) * k) >>> 8) & 0xff00;
    pixels[i] = (0xff000000 | rb | g) >>> 0;
  }
  return drawn;
}

/** Draws a galaxy's body into `pixels`, over what is there (its grains) and where nothing is (its haze). Says how many grains it drew. */
export function drawBody(pixels: Uint32Array, w: number, h: number, camera: Camera, portrait: Portrait & { readonly grains: BodyGrains }, view: BodyView): number {
  hazeInks.length = 0;
  const { grains } = portrait;
  let count = Math.min(grains.n, view.count);
  if (count <= 0 || view.light <= 0) return 0;
  const { x, y, z, light, heat } = grains;
  const { x: cx, y: cy, z: cz, rx, ry, rz, ux, uy, uz, fx, fy, fz, focal } = camera;
  // (Near its heart you are in among them.)
  const heart = view.heart ?? 0;
  const least = heart > 0 ? Math.min(BODY_NEAR, HEART_SHARE * Math.hypot(cx, cy, cz)) : BODY_NEAR;
  const near = Math.max(least, BODY_SHARE * Math.hypot(view.sun.x - cx, view.sun.y - cy, view.sun.z - cz));
  const near2 = near * near;
  const whole = Math.max((BODY_WHOLE * least) / BODY_NEAR, near * 1.25);
  const whole2 = whole * whole;
  const halfW = w / 2;
  const halfH = h / 2;
  // The giant hole's bend: what lies behind it is seen where its light ends up (and the haze, made of them, with it).
  const bend = grand.on ? (view.bend ?? 1) : 0;
  const { ex, ey, ez, distance: holeAt } = grand;
  let stands = view.stands;
  if (bend > 0 && grand.far < HOLE_FAR) {
    const share = HOLE_LEAST + (1 - HOLE_LEAST) * Math.max(0, (grand.far - HOLE_NEAR) / (HOLE_FAR - HOLE_NEAR));
    count = Math.round(count * share);
    stands /= share;
  }
  const care = 1 - ((1 - CARE_LEAST) * (1 - Math.max(CARE.least, Math.min(1, view.care ?? 1))) * (1 - (view.outside ?? 0))) / (1 - CARE.least);
  if (care < 1) {
    count = Math.round(count * care);
    stands /= care;
  }
  // (Nothing this far round from straight ahead can be bent into view.)
  const inView = Math.cos(Math.min(Math.PI, Math.atan(Math.hypot(halfW, halfH) / focal) + grand.ring + 0.03));
  // The crowd round the heart, wheeling: how far round each is by now, by how far out it is (`rank`).
  const wheeling = view.near === true ? 0 : wheelOf(portrait.radius, heart, view.clock ?? 0);
  const least1 = view.near === true ? Math.min(1, near) : 1;
  const { rank } = grains;
  const twins = bend > 0 ? Math.cos(Math.min(Math.PI, grand.ring * 2.2 + 0.03)) : 2;

  // The colours: a grain's own by its heat, and toward each sun's by how near it is.
  const inkOf = inkedOf(grains);
  const outside = view.outside ?? 0;
  // (None of the suns' colours from outside, coming in as the view comes well in among them.)
  fillTable(view.inks, grains.sun === undefined ? null : view.suns, (1 - Math.round(outside * 8) / 8) ** 2);
  // How much of it each shade shows (0 to 256), and how white.
  // (Where its tones are told, gas with no sun lit, piled up it shows a little more than the last, and nothing turns white.)
  const { tones: told } = view;
  const lights = GRAIN_TONES.length;
  const tones = told !== undefined ? Array.from({ length: lights + PILED.length }, (_, n) => told[Math.min(n, told.length - 1)] + 0.05 * Math.max(0, n - lights + 1)) : [...GRAIN_TONES.map((t, n) => t + (OUT_TONES[n] - t) * outside), ...PILED];
  const shows = tones.map((t) => Math.round((t + (1 - t) * GATHER * view.small) * view.light * 256));
  const whites = tones.map((_, n) => (told !== undefined ? 0 : n >= lights ? PILE_WHITE * (n - lights + 1) * 0.6 : n >= lights - 2 ? GATHER_WHITE * view.small : 0));
  const groundRB = view.ground & 0xff00ff;
  const groundG = view.ground & 0xff00;

  const cells = w * h;
  if (struck.length < cells) {
    struck = new Uint8Array(cells);
    best = new Uint8Array(cells);
  } else struck.fill(0, 0, cells);
  const tw = Math.ceil(w / TILE);
  const th = Math.ceil(h / TILE);
  const hw = Math.ceil(w / HUE);
  const hh = Math.ceil(h / HUE);
  if (tiles < tw * th) {
    tiles = tw * th;
    [many, red, green, blue, spread, close, shut, shutAt] = Array.from({ length: 8 }, () => new Float32Array(tiles));
    hazeAt = new Uint16Array(tiles);
  } else for (const map of [many, red, green, blue, shut, shutAt]) map.fill(0);

  // The dust: how much each tile's lets through (1 - `shut`, later), and how far off it is.
  if (bend > 0) keepBend();
  const { dust } = grains;
  let dusty = false;
  const dustNear = Math.max(near, DUST_NEAR);
  if (dust !== undefined) {
    for (let n = 0; n < dust.n; n += 1) {
      let dx = dust.x[n] - cx;
      let dy = dust.y[n] - cy;
      let dz = dust.z[n] - cz;
      if (bend > 0) {
        const past = dx * ex + dy * ey + dz * ez - holeAt;
        if (past > 0) {
          // (As the grains are, below.)
          const toward = past + holeAt;
          const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const c = Math.min(1, toward / length);
          const t = Math.max(1e-4, Math.sqrt((1 - c) / 2));
          const b = (t * BENDS) | 0;
          const part = t * BENDS - b;
          const s = Math.max(1e-5, 2 * t * Math.sqrt(1 - t * t));
          const share = (bend * past) / toward;
          const cos = c + (bentC[b] + (bentC[b + 1] - bentC[b]) * part - c) * share;
          const sin = s + (bentS[b] + (bentS[b + 1] - bentS[b]) * part - s) * share;
          const l = Math.sqrt(cos * cos + sin * sin);
          const look = sin / (s * l);
          const hole = (cos / l - look * c) * length;
          dx = hole * ex + look * dx;
          dy = hole * ey + look * dy;
          dz = hole * ez + look * dz;
        }
      }
      const depth = dx * fx + dy * fy + dz * fz;
      if (depth <= dustNear) continue;
      const scale = focal / depth / TILE;
      const sx = halfW / TILE + (dx * rx + dy * ry + dz * rz) * scale - 0.5;
      const sy = halfH / TILE - (dx * ux + dy * uy + dz * uz) * scale - 0.5;
      const r = dust.size[n] * scale + 0.75;
      if (sx < -r || sx > tw + r || sy < -r || sy > th + r) continue;
      dusty = true;
      // (Smaller than a tile: the part of it that it covers.)
      const part = DUST * Math.min(1, (r - 0.75) / 0.75) * Math.min(1, (depth - dustNear) / dustNear);
      const [x0, x1] = [Math.max(0, Math.ceil(sx - r)), Math.min(tw - 1, Math.floor(sx + r))];
      const [y0, y1] = [Math.max(0, Math.ceil(sy - r)), Math.min(th - 1, Math.floor(sy + r))];
      for (let ty = y0; ty <= y1; ty += 1) {
        for (let tx = x0; tx <= x1; tx += 1) {
          const d2 = ((tx - sx) ** 2 + (ty - sy) ** 2) / (r * r);
          if (d2 >= 1) continue;
          const weight = part * (1 - d2);
          shut[ty * tw + tx] += weight;
          shutAt[ty * tw + tx] += weight * depth;
        }
      }
    }
    if (dusty) {
      for (let t = 0; t < tw * th; t += 1) {
        if (shut[t] <= 0) continue;
        shutAt[t] /= shut[t];
        shut[t] = 256 * (1 - Math.exp(-shut[t]));
      }
    }
  }

  // The grains: from outside, the `far` ones alone; on the way there the others go one by one.
  const far = outside > 0 ? grains.far : undefined;
  const gone = Math.round(outside * 256);
  const hotter = Math.round(outside * FAR_HEAT);
  // (Not once it settles to the oval the cosmos draws; gas settles to a quarter of the way.)
  const higher = outside * FAR_HIGH * Math.max(0, 1 - 4 * view.small);
  // (With the hole in the picture a grain the bend moves goes straight out from it, so one out of the picture stays out.)
  const outward = bend > 0 && grand.front && grand.hx >= 0 && grand.hx < w && grand.hy >= 0 && grand.hy < h;
  let drawn = 0;
  // (THE HOLE IS FAR: in a night sky the haze is the heart's crowd's alone: what is left of the rest's is told grain by grain.)
  const gulf = view.gulf ?? 0;
  const lit = view.haze ?? 1;
  const dusk = gulf > 0 ? Math.min(1, lit / CORE.haze) : 1;
  const haze = (gulf > 0 ? Math.max(lit, CORE.haze) : lit) * view.light * (1 - outside);
  const hazy = haze >= 0.03;
  // (Few of them, and every one makes some.)
  const hazeOf = count > 6000 ? HAZE_OF : 1;
  // (Only those of the lumps of them that may be in view, in their own order; from outside, where some stand higher, all.)
  const seen = seenGrains(grains, count, outside > 0 ? null : { camera, w, h, wheeling, c: wheelC, s: wheelS, bend: bend > 0, inView, outward, twins, least: least1 });
  const now: Pass = { count, far, gone, x, y, z, cx, cy, cz, higher, rank, wheeling, bend, ex, ey, ez, holeAt, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal, inView, light, heat, twins, inkOf, shows, whites, tones, outward, halfW, halfH, near, near2, whole, whole2, dusty, tw, th, hw, hotter, hazy, hazeOf, outside, groundRB, groundG, w, h, camera, seen, ground: view.ground, white: view.white, least1, core2: (CORE.reach * gulf) ** 2, lane: CORE.lane * gulf, high: CORE.high * gulf, dusk, asideX: halfW + (view.aside?.x ?? 0), asideY: halfH - (view.aside?.y ?? 0), asideOff: view.aside?.off ?? 0, aside2: view.aside?.wide2 ?? 0, leaving: view.leaving ?? 0, tints: view.tints ?? NO_TINTS, tinted: view.tints === undefined ? 0 : Math.round(256 * Math.min(1, 1.6 * (view.tinted ?? 0))) };
  for (let word = 0, words = (count + 31) >> 5; word < words; word += WORDS) drawn += someGrains(pixels, now, word, Math.min(words, word + WORDS));

  // The haze.
  if (!hazy) return drawn;
  // As the eye gets used to a darker way to look: few stars in view, and what glow there is shows a little more, and smoother.
  const all = sumOf(many, tw * th);
  const eye = Math.max(1, Math.min(EYE, Math.sqrt(EYE_FULL / Math.max(1e-6, all / (tw * th)))));
  const wide = WIDE + ((WIDEST - WIDE) * (eye - 1)) / (EYE - 1);
  glowOf(many, tw, th, wide, false);
  for (const map of [red, green, blue]) glowOf(map, hw, hh, wide, true);
  hazePlace.fill(0xffff);
  const gain = HAZE_GAIN * Math.sqrt(stands * eye);
  const thick = many;
  for (let ty = 0; ty < th; ty += 1) thickRow(thick, ty * tw, ty * tw + tw, gain);
  if (bend > 0 && grand.front) {
    const big = Math.min(1, Math.max(0, (focal * Math.tan(Math.min(1.5, grand.edge)) - CLEAR_FROM) / (CLEAR_FULL - CLEAR_FROM)));
    const clear = (1 - CLEAR_LEAST) * big * bend * (1 - outside);
    const atEdge = Math.cos(grand.edge);
    const out = Math.cos(Math.min(Math.PI, grand.edge + Math.min(CLEAR_MOST, grand.edge * CLEAR_OUT)));
    const [ahead, right, up] = [ex * fx + ey * fy + ez * fz, ex * camera.rx + ey * camera.ry + ez * camera.rz, ex * camera.ux + ey * camera.uy + ez * camera.uz];
    for (let t = 0; clear > 0 && t < tw * th; t += 1) {
      if (thick[t] <= 0) continue;
      const x = ((t % tw) + 0.5) * TILE - halfW;
      const y = (((t / tw) | 0) + 0.5) * TILE - halfH;
      const cos = (ahead * focal + right * x - up * y) / Math.sqrt(x * x + y * y + focal * focal);
      if (cos <= out) continue;
      const k = Math.min(1, (cos - out) / (atEdge - out));
      thick[t] *= 1 - clear * k * k * (3 - 2 * k);
    }
  }
  for (let t = 0; t < hw * hh; t += 1) hazeInk(t, view.ground, haze);
  if (gulf > 0 && outside <= 0) layLane(pixels, w, h, camera, gulf, view.ground);
  const inks = Uint32Array.from(hazeInks);
  const half = keepAcross(w, tw, hw);
  for (let sy = 0; sy < h; sy += 2) hazeRow(pixels, sy, w, tw, th, hw, hh, half, thick, inks);
  return drawn;
}

/** The share of a galaxy's suns you can visit that keep their arms of light from anywhere in it, the hottest; and how many of the nearest do. */
const BEACONS = 1 / 8;
const NEAREST = 12;
/** From this far off a sun is going quiet, and is by here; how much of its colour it keeps. */
export const QUIET_FROM = 900;
export const QUIET = 1200;
export const QUIET_LIGHT = 0.55;

const beacons = new WeakMap<object, number>();
const quiets = new Float32Array(1024);
const nearest = new Float64Array(NEAREST);

/**
 * How quiet each of a galaxy's suns is from here (0: as it always was; 1: one plain cell among the grains, no arms of light):
 * the far ones, but for the sun followed, the dozen nearest, and the hottest one in eight.
 */
export function quietSuns(systems: ReadonlyArray<{ readonly x: number; readonly y: number; readonly z: number; readonly heat: number }>, off: ArrayLike<number>, count: number, camera: Vec, followed: number): Float32Array {
  let hot = beacons.get(systems);
  if (hot === undefined) {
    const heats = systems.map((s) => s.heat).sort((a, b) => b - a);
    hot = heats.length === 0 ? 1 : heats[Math.min(heats.length - 1, Math.max(0, Math.round(heats.length * BEACONS) - 1))];
    beacons.set(systems, hot);
  }
  nearest.fill(Infinity);
  const n = Math.min(count, quiets.length);
  for (let k = 0; k < n; k += 1) {
    const s = systems[k];
    const d = Math.hypot(s.x + off[k * 3] - camera.x, s.y + off[k * 3 + 1] - camera.y, s.z + off[k * 3 + 2] - camera.z);
    quiets[k] = d;
    if (d >= nearest[NEAREST - 1]) continue;
    let at = NEAREST - 1;
    for (; at > 0 && nearest[at - 1] > d; at -= 1) nearest[at] = nearest[at - 1];
    nearest[at] = d;
  }
  for (let k = 0; k < n; k += 1) {
    const d = quiets[k];
    quiets[k] = k === followed || systems[k].heat >= hot || d <= nearest[NEAREST - 1] ? 0 : Math.max(0, Math.min(1, (d - QUIET_FROM) / (QUIET - QUIET_FROM)));
  }
  return quiets;
}
