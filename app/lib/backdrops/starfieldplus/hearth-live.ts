/**
 * HEARTH on the page (docs/lanes/hearth/BRIEF.md): how much of a galaxy is drawn as a galaxy from here (`hearthNow`), which maps it has by now, and the drawing itself
 * (`drawHearth`), called by `draw-behind.ts` beside today's body. The sums are in `hearth.ts`, the maps in `../cyclical/hearth-map.ts`, the gas in a helper (`hearth-helper.ts`).
 *
 * THE HAND-OVER. The disc is one flat sheet, true only from outside: whole while one looks down on it steeply enough and its nearest gas is far enough off; nearer or flatter than
 * that today's body, which has depth, comes in its place, evenly, dot by dot; and while both are there the body's grains wear the disc's own colours.
 * THE GAS ARRIVES. In the first picture the maps are the smooth ones; when the gas has run, each place goes over to its own in its own time, all within two seconds.
 */
import { type Palette, dye, mix, pixel } from '../engine';
import { coarseMap, unitOf } from '../cyclical/hearth-map';
import { askGas, gasAsked } from './hearth-helper';
import { BOX, HEARTH, MAPS, SIDE, drawDisc, dress, heartTable, inksAt, newDress, type Dress, type Heart, type Inks } from './hearth';
import type { Portrait, PortraitGrains } from './portrait';
import type { StarState } from './state';
import type { Camera } from './universe';

/**
 * How steeply one looks down, in degrees, and how far off the nearest gas is, in radii: gone at the first, whole at the second. (OMEGA's own road out of a spiral looks down at 13 to 27
 * degrees, `Temp/hearth/angles.cjs`: 14 for whole, as first thought, would never have been whole on some.)
 */
export const HANDS = { flat: [7, 12], near: [0.25, 0.55], ball: [0.5, 0.95] } as const;
/** How long the gas takes to arrive (seconds), how long each place of it, and how often a new dress is made meanwhile. */
export const ARRIVES = { all: 2, each: 1.3, every: 0.1 };
/** A new dress when the slant has changed by this share; the flattest one that is reckoned with. */
const SLANT_STEP = 1.02;
const FLATTEST = 0.14;
/** So many of its own suns are single points on a disc; a giant is hardly anything else. */
const POINTS = { disc: 700, giant: 2600 };

type Kind = 'dwarf' | 'spiral' | 'giant';
type Point = { readonly x: number; readonly y: number; readonly z: number; readonly ink: number; readonly much: number };
type Look = {
  kind: Kind; seed: number;
  /** What is drawn now: the smooth maps, the gas's, or on the way; and when the gas began to arrive (the sky's clock; NaN: it hasn't). */
  map: Float32Array | null; coarse: Float32Array | null; gas: Float32Array | null; from: number; mixedAt: number;
  dress: Dress | null; slant: number; heart: Heart | null; inks: Inks | null; key: string;
  points: Point[] | null; tints: Uint32Array | null; tinted: Dress | null; tintKey: string;
  /** How much of it the last picture had. */
  last: number;
};
/** By the galaxy: kept with it, for whoever looks at it again. */
const LOOKS = new Map<number, Look>();
const KEPT = 6;
function lookOf(kind: Kind, seed: number): Look {
  let look = LOOKS.get(seed);
  if (look !== undefined && look.kind === kind) {
    LOOKS.delete(seed);
    LOOKS.set(seed, look);
    return look;
  }
  look = { kind, seed, map: null, coarse: null, gas: null, from: Number.NaN, mixedAt: Number.NaN, dress: null, slant: 0, heart: null, inks: null, key: '', points: null, tints: null, tinted: null, tintKey: '', last: 0 };
  LOOKS.set(seed, look);
  if (LOOKS.size > KEPT) LOOKS.delete(LOOKS.keys().next().value as number);
  return look;
}
/** Forgets every galaxy's look (the checks). */
export const forgetHearth = (): void => LOOKS.clear();

/** Spiral `seed` is being made ahead: its gas may run. */
export function hearthAhead(kind: Kind, seed: number): void {
  if (!HEARTH.on || kind !== 'spiral') return;
  const look = lookOf(kind, seed);
  if (look.gas === null && !gasAsked(seed)) askGas(seed, (map) => void (look.gas = map));
}

const over = ([a, b]: readonly [number, number], v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How much of the galaxy is drawn as a galaxy, from where `camera` stands (0 to 1): by how steeply one looks down on it, and how far off its nearest gas is. */
export function outsideNow(kind: Kind, camera: { readonly x: number; readonly y: number; readonly z: number }, unit: number): number {
  const [rho, high] = [Math.hypot(camera.x, camera.z) / unit, Math.abs(camera.y) / unit];
  const far = Math.hypot(rho, high);
  if (kind === 'giant') return over(HANDS.ball, far);
  const near = Math.hypot(Math.max(0, rho - 1), high);
  return over(HANDS.near, near) * over(HANDS.flat, (Math.asin(high / Math.max(1e-6, far)) * 180) / Math.PI);
}

/** How long each place of the maps waits before its gas arrives, 0 to 1: by lumps some ten places wide, so that it comes in patches and not as a curtain. */
let waits: Float32Array | null = null;
function waitsNow(): Float32Array {
  if (waits !== null) return waits;
  waits = new Float32Array(SIDE * SIDE);
  const at = (x: number, y: number): number => ((Math.imul(Math.imul(x + 37, 374761393) ^ Math.imul(y + 91, 668265263), 1274126177) >>> 8) & 0xffff) / 65535;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const [u, v] = [x / 10, y / 10];
    const [X, Y] = [Math.floor(u), Math.floor(v)];
    const [p, q] = [u - X, v - Y].map((t) => t * t * (3 - 2 * t));
    waits[y * SIDE + x] = (at(X, Y) * (1 - p) + at(X + 1, Y) * p) * (1 - q) + (at(X, Y + 1) * (1 - p) + at(X + 1, Y + 1) * p) * q;
  }
  return waits;
}
/** The maps `since` seconds after the gas began to arrive, place by place, into `out`. */
export function arriving(coarse: Float32Array, gas: Float32Array, since: number, out: Float32Array): void {
  const wait = waitsNow();
  for (let i = 0, q = 0; i < wait.length; i += 1, q += MAPS) {
    const t = Math.max(0, Math.min(1, (since - wait[i] * (ARRIVES.all - ARRIVES.each)) / ARRIVES.each));
    for (let k = q; k < q + MAPS; k += 1) out[k] = coarse[k] + (gas[k] - coarse[k]) * t;
  }
}

export type HearthAsk = { /** How far the view has risen out of the galaxy (`waveOf`). */ readonly wave: number; readonly palette: Palette; readonly still: boolean; readonly ground: number; /** 0 its first suns, 1 burnt out. */ readonly age: number; /** How much of its gas, and of its young suns, it has left. */ readonly gas: number; readonly young: number };
/** The maps, the dress and the heart brought up to this picture. */
function readied(look: Look, camera: Camera, clock: number, ask: HearthAsk): void {
  const inkKey = `${Math.round(ask.age * 50)}`;
  const key = `${inkKey}|${Math.round(ask.gas * 50)}|${Math.round(ask.young * 50)}`;
  if (look.inks === null || look.key.split('|')[0] !== inkKey) {
    look.inks = inksAt((name) => dye(ask.palette, name), Math.round(ask.age * 50) / 50);
    look.heart = look.kind === 'dwarf' ? null : heartTable(look.inks, look.kind === 'giant' ? 'giant' : 'disc');
  }
  let anew = look.key !== key;
  look.key = key;
  if (look.kind === 'giant') return;
  if (look.map === null) {
    look.map = look.gas ?? coarseMap(look.kind, look.seed);
    anew = true;
  }
  if (look.kind === 'spiral') {
    if (look.gas === null) hearthAhead(look.kind, look.seed);
    else if (look.map !== look.gas) {
      // (Motion off: when one has looked away.)
      if (ask.still) {
        if (look.last === 0) {
          look.map = look.gas;
          anew = true;
        }
      } else {
        if (Number.isNaN(look.from) || clock < look.from) {
          look.from = look.mixedAt = clock;
          look.coarse = look.map;
          look.map = Float32Array.from(look.map);
        }
        if (clock - look.mixedAt >= ARRIVES.every) {
          look.mixedAt = clock;
          if (clock - look.from >= ARRIVES.all) [look.map, look.coarse] = [look.gas, null];
          else arriving(look.coarse as Float32Array, look.gas, clock - look.from, look.map);
          anew = true;
        }
      }
    }
  }
  const slant = 1 / Math.max(FLATTEST, Math.abs(camera.y) / Math.max(1e-6, Math.hypot(camera.x, camera.y, camera.z)));
  if (anew || look.dress === null || slant / look.slant > SLANT_STEP || look.slant / slant > SLANT_STEP) {
    look.slant = slant;
    look.dress = dress(look.map, SIDE, slant, look.inks, { gas: ask.gas, young: ask.young }, look.dress ?? newDress(SIDE));
    look.tinted = null;
  }
}

/** The brightest of its grains that show from far outside, spread as they lie: the single suns on top. */
function pointsOf(kind: Kind, grains: PortraitGrains & { readonly far?: Uint8Array }, unit: number, palette: Palette): Point[] {
  const most = kind === 'giant' ? POINTS.giant : POINTS.disc;
  const { far, light, heat } = grains;
  const by: number[] = [];
  for (let n = 0; n < grains.n; n += 1) if (far === undefined || far[n] > 0) by.push(n);
  // (The sort keeps their own order among equals, which is a seeded shuffle.)
  by.sort((a, b) => light[b] - light[a]);
  const scale = (kind === 'giant' ? ['light-red', 'tangerine', 'vellum'] as const : ['light-red', 'tangerine', 'vellum', 'white', 'light-blue'] as const).map((name) => dye(palette, name));
  return by.slice(0, most).map((n) => {
    const at = (heat[n] / 255) * (scale.length - 1);
    const i = Math.min(scale.length - 2, Math.floor(at));
    const luck = ((Math.imul(n + 5, 0x9e3779b1) >>> 16) & 255) / 255;
    return { x: grains.x[n] / unit, y: grains.y[n] / unit, z: grains.z[n] / unit, ink: mix(scale[i], scale[i + 1], at - i), much: 0.25 + 0.55 * luck ** 3 };
  });
}
/** A place of the dress (its four bytes), or nothing outside it. */
const placeOf = (d: Dress, x: number, z: number): number => {
  const [u, v] = [Math.round((x / BOX + 0.5) * d.n - 0.5), Math.round((z / BOX + 0.5) * d.n - 0.5)];
  return u < 0 || v < 0 || u >= d.n || v >= d.n ? 0xff000000 : d.cells[v * d.n + u];
};
function drawPoints(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, look: Look, by: number, ground: number): void {
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  // (From very far they would cover it: as many as its size on the screen has room for.)
  const wide = focal / Math.max(1e-6, Math.hypot(ox, oy, oz));
  const points = look.points as Point[];
  const many = Math.min(points.length, Math.round(wide * wide * 0.06));
  for (let n = 0; n < many; n += 1) {
    const p = points[n];
    const [x, y, z] = [p.x - ox, p.y - oy, p.z - oz];
    const depth = x * fx + y * fy + z * fz;
    if (depth < 0.01) continue;
    const X = Math.floor(w / 2 + ((x * rx + y * ry + z * rz) * focal) / depth);
    const Y = Math.floor(h / 2 - ((x * ux + y * uy + z * uz) * focal) / depth);
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    // (Behind the gas it is dimmed by it; before it, hardly.)
    const comes = look.dress === null ? 1 : Math.max(0, ((placeOf(look.dress, p.x, p.z) >>> 24) / 255 - 0.5) * 2);
    const much = by * p.much * (p.y * oy > 0 ? 0.5 + 0.5 * comes : comes);
    const i = Y * w + X;
    const under = pixels[i] === 0 ? ground : pixels[i];
    const laid = mix(under, p.ink, much);
    // (The brighter of the two in each channel: a sun never darkens the light it stands before.)
    pixels[i] = pixel(Math.max(under & 255, laid & 255), Math.max((under >>> 8) & 255, (laid >>> 8) & 255), Math.max((under >>> 16) & 255, (laid >>> 16) & 255));
  }
}

/** The grains' inks while both are there: the disc's own where each stands (made again with the dress). */
function tintsOf(look: Look, grains: PortraitGrains, unit: number): Uint32Array | null {
  const d = look.dress;
  if (d === null) return null;
  if (look.tinted === d && look.tints !== null && look.tints.length === grains.n) return look.tints;
  const out = look.tints !== null && look.tints.length === grains.n ? look.tints : new Uint32Array(grains.n);
  const heart = look.inks === null ? 0 : pixel(255 * look.inks.amber[0], 255 * look.inks.amber[1], 255 * look.inks.amber[2]);
  for (let n = 0; n < grains.n; n += 1) {
    const c = placeOf(d, grains.x[n] / unit, grains.z[n] / unit);
    const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
    const top = Math.max(r, g, b);
    const near = look.kind === 'spiral' ? Math.max(0, 1 - Math.hypot(grains.x[n], grains.z[n]) / (0.3 * unit)) : 0;
    const own = top < 6 ? pixel(120, 90, 150) : pixel((r * 255) / top, (g * 255) / top, (b * 255) / top);
    out[n] = near > 0 ? mix(own, heart, Math.min(1, near * 1.6)) : own;
  }
  look.tints = out;
  look.tinted = d;
  return out;
}

export type Hearth = { /** How much of the galaxy is HEARTH's, 0 to 1; today's body is the rest. */ readonly by: number; /** What the body's grains wear meanwhile. */ readonly tints: Uint32Array | null; draw(): void };
const NONE: Hearth = { by: 0, tints: null, draw: () => undefined };
/** This picture's: asked before today's body is drawn, `draw` after it. */
export function hearthNow(state: StarState, portrait: Portrait, camera: Camera, pixels: Uint32Array, w: number, h: number, ask: HearthAsk): Hearth {
  const field = portrait.field as { readonly kind?: Kind; readonly seed: number } | undefined;
  if (!HEARTH.on || field?.kind === undefined) return NONE;
  const unit = unitOf(field.kind, portrait.radius);
  // (Never beside a sun one is at, however far out of the disc it stands.)
  const by = over([0, 0.3], ask.wave) * outsideNow(field.kind, camera, unit);
  const kept = LOOKS.get(field.seed);
  if (by <= 0) {
    if (kept !== undefined) kept.last = 0;
    else hearthAhead(field.kind, field.seed);
    return NONE;
  }
  const look = lookOf(field.kind, field.seed);
  readied(look, camera, state.clock, ask);
  look.last = by;
  look.points ??= pointsOf(look.kind, portrait.grains, unit, ask.palette);
  return {
    by,
    tints: by < 1 ? tintsOf(look, portrait.grains, unit) : null,
    draw() {
      drawDisc(pixels, w, h, camera, unit, look.kind === 'giant' ? null : look.dress, look.heart, by, ask.ground);
      drawPoints(pixels, w, h, camera, unit, look, by, ask.ground);
    },
  };
}
