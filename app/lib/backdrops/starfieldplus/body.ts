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
import type { Portrait, PortraitGrains } from './portrait';
import type { Camera, Vec } from './universe';

/** Grains with what CYCLICAL's own may hold too (`cyclical/grains.ts`): dust that hides what is behind it, and the sun nearest each grain. */
export type BodyGrains = PortraitGrains & {
  readonly dust?: { readonly n: number; readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array; readonly size: Float32Array };
  readonly sun?: Uint16Array;
  readonly glow?: Uint8Array;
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
  /** How much of the haze there is (1). */
  haze?: number;
};

/** None nearer the camera than this, or than this share of its distance to the sun followed; whole from here. */
export const BODY_NEAR = 250;
export const BODY_SHARE = 0.4;
export const BODY_WHOLE = 560;
/** How much of its ink a grain shows, by its light (70, 22, 7 and 1 in a hundred), then two shades more for a cell struck often. */
export const GRAIN_TONES: readonly number[] = [0.22, 0.36, 0.55, 0.85];
const PILED: readonly number[] = [1, 1];
/** A cell struck this often shows one shade up, two, three. */
const PILE = [2, 4, 8] as const;
/** How white the brightest are: a cell piled up past the lights there are, and the rest on the way to the far end. */
const PILE_WHITE = 0.4;
const GATHER = 0.4;
const GATHER_WHITE = 0.45;

/** How much of a sun's colour the grain beside it takes. */
export const STAIN = 0.75;
/** A grain's own colour goes by its heat in this many steps; one a sun lights, in fewer. */
const HEATS = 32;
const LIT_HEATS = 8;
const GLOWS = 4;
const PER_SUN = GLOWS * LIT_HEATS;
const MOST_SUNS = 400;

/**
 * The haze: the grains are counted in tiles of this many cells, the counts spread a little, and every other cell of every
 * other row (the band's own pattern, so the heart bends it as it bends the band) is lit where nothing else is.
 */
export const TILE = 6;
/** The haze's shade is `HAZE_GAIN` x the root of how thick the grains lie (to a tile), less this; what it shows of its colour at each shade. */
const HAZE_GAIN = 2.7;
const HAZE_LESS = 0.55;
/** How many grains to a tile over the whole view is a full sky, and the most more the haze of a thinner one shows. */
const EYE_FULL = 0.9;
const EYE = 2.2;
const HAZE_TONES: readonly number[] = [0.1, 0.19, 0.29, 0.42, 0.56, 0.72];
const SHADES = HAZE_TONES.length;
/** The haze's colours: the mean of its grains', made stronger, each of its three lights to one of this many steps. */
const STEPS = 5;
const KEEP_GREY = 0.8;

/** How much a cloud of dust stops, at its middle. */
const DUST = 0.85;
/** None nearer than this, or whole nearer than twice it: the dust close by would put out half the sky. */
const DUST_NEAR = 420;

/** Where on the colour wheel a grain is by its heat (0 to 1), in a COLOURS of the wheel's: red to gold for the old, teal to violet for the young; the suns it is near give it the rest. */
export const grainHue = (heat: number): number => (heat < 0.5 ? heat * 0.3 : 0.45 + (heat - 0.5) * 0.5);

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
/** A grain's own number, 0 to 255, as if at random. */
const own = (n: number): number => Math.imul(n + 1, 0x9e3779b1) >>> 24;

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
/** What the table was last made from: the inks, the suns. */
const madeFrom = new Float64Array(256 + MOST_SUNS).fill(-1);

/** The table of colours, made again only when a colour it is made from has changed. */
function fillTable(inks: Uint32Array, suns: ArrayLike<number> | null | undefined): void {
  let same = true;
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
        table[at + g * LIT_HEATS + n] = sun === 0 ? ink : mix(ink, sun, (STAIN * (g + 1)) / GLOWS);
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

/** A tile map spread into a glow: part close round each tile, part (`WIDE`) much wider, so thin stars make a smooth one. */
function glowOf(map: Float32Array, tw: number, th: number): void {
  soften(map, tw, th, 1);
  soften(map, tw, th, 1);
  close.set(map);
  soften(map, tw, th, 2);
  soften(map, tw, th, 4);
  for (let t = 0; t < tw * th; t += 1) map[t] = close[t] + (map[t] - close[t]) * WIDE;
}
const WIDE = 0.3;

/** The share of a galaxy's grains drawn with the camera `away` radii from the planet followed (Infinity: none): `least` close up, all of them farther out. */
export const BODY_CLOSE = 0.35;
export const closeShare = (away: number): number => (away >= 40 ? 1 : away <= 14 ? BODY_CLOSE : BODY_CLOSE + ((1 - BODY_CLOSE) * (away - 14)) / 26);

/** Draws a galaxy's body into `pixels`, over what is there (its grains) and where nothing is (its haze). Says how many grains it drew. */
export function drawBody(pixels: Uint32Array, w: number, h: number, camera: Camera, portrait: Portrait & { readonly grains: BodyGrains }, view: BodyView): number {
  hazeInks.length = 0;
  const { grains } = portrait;
  const count = Math.min(grains.n, view.count);
  if (count <= 0 || view.light <= 0) return 0;
  const { x, y, z, light } = grains;
  const { x: cx, y: cy, z: cz, rx, ry, rz, ux, uy, uz, fx, fy, fz, focal } = camera;
  const near = Math.max(BODY_NEAR, BODY_SHARE * Math.hypot(view.sun.x - cx, view.sun.y - cy, view.sun.z - cz));
  const near2 = near * near;
  const whole = Math.max(BODY_WHOLE, near * 1.25);
  const whole2 = whole * whole;
  const halfW = w / 2;
  const halfH = h / 2;

  // The colours: a grain's own by its heat, and toward each sun's by how near it is.
  const inkOf = inkedOf(grains);
  fillTable(view.inks, grains.sun === undefined ? null : view.suns);
  // How much of it each shade shows (0 to 256), and how white.
  const tones = [...(view.tones ?? GRAIN_TONES), ...PILED];
  const lights = tones.length - PILED.length;
  const shows = tones.map((t) => Math.round((t + (1 - t) * GATHER * view.small) * view.light * 256));
  const whites = tones.map((_, n) => (n >= lights ? PILE_WHITE * (n - lights + 1) * 0.6 : n === lights - 1 ? GATHER_WHITE * view.small : 0));
  const groundRB = view.ground & 0xff00ff;
  const groundG = view.ground & 0xff00;

  const cells = w * h;
  if (struck.length < cells) {
    struck = new Uint8Array(cells);
    best = new Uint8Array(cells);
  } else struck.fill(0, 0, cells);
  const tw = Math.ceil(w / TILE);
  const th = Math.ceil(h / TILE);
  if (tiles < tw * th) {
    tiles = tw * th;
    [many, red, green, blue, spread, close, shut, shutAt] = Array.from({ length: 8 }, () => new Float32Array(tiles));
    hazeAt = new Uint16Array(tiles);
  } else for (const map of [many, red, green, blue, shut, shutAt]) map.fill(0);

  // The dust: how much each tile's lets through (1 - `shut`, later), and how far off it is.
  const { dust } = grains;
  let dusty = false;
  const dustNear = Math.max(near, DUST_NEAR);
  if (dust !== undefined) {
    for (let n = 0; n < dust.n; n += 1) {
      const dx = dust.x[n] - cx;
      const dy = dust.y[n] - cy;
      const dz = dust.z[n] - cz;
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

  // The grains.
  let drawn = 0;
  for (let n = 0; n < count; n += 1) {
    const dx = x[n] - cx;
    const dy = y[n] - cy;
    const dz = z[n] - cz;
    const depth = dx * fx + dy * fy + dz * fz;
    if (depth <= 1) continue;
    const scale = focal / depth;
    const sx = Math.floor(halfW + (dx * rx + dy * ry + dz * rz) * scale);
    if (sx < 0 || sx >= w) continue;
    const sy = Math.floor(halfH - (dx * ux + dy * uy + dz * uz) * scale);
    if (sy < 0 || sy >= h) continue;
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
    const ink = table[inkOf[n]];
    const t = Math.floor(sy / TILE) * tw + Math.floor(sx / TILE);
    let fade = 1;
    if (d2 < whole2) fade = (Math.sqrt(d2) - near) / (whole - near);
    many[t] += fade;
    red[t] += (ink & 255) * fade;
    green[t] += ((ink >>> 8) & 255) * fade;
    blue[t] += ((ink >>> 16) & 255) * fade;
    drawn += 1;
    const i = sy * w + sx;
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
    const k = Math.min(256, (shows[level] * fade) | 0);
    const colour = whites[level] > 0 ? mix(ink, view.white, whites[level]) : ink;
    const rb = ((Math.imul(groundRB, 256 - k) + Math.imul(colour & 0xff00ff, k)) >>> 8) & 0xff00ff;
    const g = ((groundG * (256 - k) + (colour & 0xff00) * k) >>> 8) & 0xff00;
    pixels[i] = (0xff000000 | rb | g) >>> 0;
  }

  // The haze.
  const haze = (view.haze ?? 1) * view.light;
  if (haze <= 0) return drawn;
  for (const map of [many, red, green, blue]) glowOf(map, tw, th);
  // As the eye gets used to a darker way to look: few stars in view, and what glow there is shows a little more.
  let all = 0;
  for (let t = 0; t < tw * th; t += 1) all += many[t];
  const eye = Math.max(1, Math.min(EYE, Math.sqrt(EYE_FULL / Math.max(1e-6, all / (tw * th)))));
  hazePlace.fill(0xffff);
  const gain = HAZE_GAIN * Math.sqrt(view.stands * eye);
  const thick = many;
  for (let t = 0; t < tw * th; t += 1) {
    const m = thick[t];
    const shade = gain * Math.sqrt(m) - HAZE_LESS;
    if (shade <= 0) {
      thick[t] = -1;
      continue;
    }
    // The mean colour of its grains, with most of the grey in it taken out and brought up to full.
    let [r, g, b] = [red[t] / m, green[t] / m, blue[t] / m];
    const grey = Math.min(r, g, b) * KEEP_GREY;
    const most = Math.max(r, g, b) - grey;
    [r, g, b] = [(r - grey) / most, (g - grey) / most, (b - grey) / most];
    const place = Math.round(r * (STEPS - 1)) * STEPS * STEPS + Math.round(g * (STEPS - 1)) * STEPS + Math.round(b * (STEPS - 1));
    if (hazePlace[place] === 0xffff) {
      hazePlace[place] = hazeInks.length;
      const of = (v: number): number => Math.round((255 * Math.round(v * (STEPS - 1))) / (STEPS - 1));
      const ink = pixel(of(r), of(g), of(b));
      for (const tone of HAZE_TONES) hazeInks.push(mix(view.ground, ink, tone * haze));
    }
    hazeAt[t] = hazePlace[place];
    thick[t] = shade;
  }
  const inks = Uint32Array.from(hazeInks);
  for (let sy = 0; sy < h; sy += 2) {
    const row = sy * w;
    const py = ((sy >> 1) & 3) << 2;
    for (let sx = (sy >> 1) & 1; sx < w; sx += 2) {
      const i = row + sx;
      if (pixels[i] !== 0) continue;
      const p = py + ((sx >> 1) & 3);
      let ty = ((sy + JITTER_Y[p]) / TILE) | 0;
      let tx = ((sx + JITTER_X[p]) / TILE) | 0;
      if (ty >= th) ty = th - 1;
      if (tx >= tw) tx = tw - 1;
      const t = ty * tw + tx;
      let shade = thick[t] + ROUND[p];
      if (shade < 1) continue;
      if (shade > SHADES) shade = SHADES;
      pixels[i] = inks[hazeAt[t] + (shade | 0) - 1];
    }
  }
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
