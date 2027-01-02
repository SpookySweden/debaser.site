/**
 * R12 PORTRAIT (OMEGA-STRUCTURE GALAXY-VIEW.md, V4; for CYCLICAL OMEGA): a galaxy seen from outside. A state made with
 * `world.portrait` shows, as the wheel rolls out past its system view, the galaxy's other suns (its grains, heart first), and
 * the camera lifts over the disc, turns to the galaxy's middle and settles to the size, flatness and tilt of the oval the
 * cosmos draws for it, so the two pictures hand over without a jump. With none (STARFIELDPLUS's own sky) nothing here runs.
 *
 * Everything goes by `p`, how far out the wheel is: 0 at the system view, 1 at the far end, in even steps of the wheel. Below
 * `OUT_FROM` the picture is as it always was. `sim.ts` calls these; nothing here knows the sky's state.
 */
import { mix } from '../engine';
import { farCell, STAGE_FAR, type FarCells } from './stages';
import type { Camera, Vec } from './universe';

/** A galaxy's other suns, in the galaxy's units, its heart at 0, 0, 0 (CYCLICAL's `grains.ts` makes them, in a seeded shuffle: any first part is an even sample). */
export type PortraitGrains = {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  /** Its heat, 0 (red) to 255 (blue-white). */
  readonly heat: Uint8Array;
  /** How far from the galaxy's middle it is, over the galaxy's radius: 0 to 255. */
  readonly rank: Uint8Array;
  /** Which of `GRAIN_INK` it is. */
  readonly light: Uint8Array;
  /** How tall the galaxy is for its width, where that was worked out as it was made (`thickOf`). */
  readonly thick?: number;
};

/** What a galaxy seen from outside needs: its radius, its grains, and the oval the cosmos draws for it. */
export type Portrait = {
  /** The galaxy's radius, in its own units. */
  readonly radius: number;
  /** The oval's long half, in cells; its short half over its long; its turn, clockwise on the screen from level, in radians. */
  readonly endCells: number;
  readonly endFlat: number;
  readonly endTilt: number;
  readonly grains: PortraitGrains;
  /** Its nebulae (`./nebulae.ts`), in place of STARFIELDPLUS's nine. */
  readonly clouds?: readonly import('./nebulae').Cloud[];
  /** The extra clouds the SKY dial shows over 50, dealt when first asked for (CYCLICAL's `structure.ts`). */
  readonly moreClouds?: () => readonly import('./nebulae').Cloud[];
  /** Its field for the far stars (`./starsky.ts`, LIVING SKY part 3), at the stage an age is at; none: the old FAR STARS knob. */
  readonly skyField?: (age: number | undefined, form?: import('../cyclical/form-look').Form | null) => import('./starsky').SkyField;
  /**
   * LIVING SKY: the galaxy's field (CYCLICAL's `field.ts`, as it is young: the sim takes the share of its gas left from the
   * values), which the near wisps read; with none there are no wisps.
   */
  readonly field?: { readonly seed: number; readonly at: (x: number, y: number, z: number, out?: { stars: number; gas: number; dust: number; young: number; arm: number }, only?: 'gas') => { gas: number }; /** No place in it has more gas than this (none given: not known). */ readonly gasMost?: number };
};

/** Where the wave of grains starts and ends; where the camera starts to rise, is up, and has settled (at 1). */
export const OUT_FROM = 0.2;
export const OUT_TO = 0.55;
/** Where the sky's own band is gone, and how much of the painted far galaxies' light the wave takes: the galaxy is the brightest thing there is from outside. */
export const BAND_TO = 0.5;
export const FAR_DIM = 0.6;
export const RISE_FROM = 0.35;
export const RISE_TO = 0.7;
/** How high over the disc it rises. */
export const RISE_PITCH = (50 * Math.PI) / 180;
/** A grain shows once the wave has passed this share of how far out it is, and is whole this much later. */
export const WAVE_AT = 0.85;
export const WAVE_FADE = 0.15;
/** A grain nearer than this share of the camera's distance to the sun followed is not drawn. */
export const GRAIN_NEAR = 0.4;
/** At most this many grains to a cell of the galaxy's oval on the screen. */
export const GRAINS_A_CELL = 0.6;
/** How much of its ink a grain shows (`PortraitGrains.light`), and how much of it an age of 1 takes. */
export const GRAIN_INK: readonly number[] = [0.28, 0.5, 0.85];
export const GRAIN_AGE = 0.5;
/** On the way to the far end, where it is small: how much of the rest of its ink a grain gains, and how white the brightest tenth turn. */
const GATHER = 0.4;
const GATHER_WHITE = 0.45;
/**
 * A galaxy with no sun lit yet shows its gas instead: its grains in one quiet ink (the cosmos's own for a place that has not
 * burned), this much of it; its heart this much dimmer; the first few of its suns, and the one followed, as embers.
 */
export const GAS_INK: readonly number[] = [0.2, 0.3, 0.42];
export const GAS_DYE = 'light-blue';
/** How much of the light a lit galaxy's grains gain on the way to the far end its gas gains. */
export const GAS_GATHER = 0.25;
export const GAS_HEART = 0.85;
export const EMBERS = 5;
const EMBER = 0.5;
/** In a COLOURS of its own (RAINBOW, as OMEGA comes), a grain's hue still goes by its heat, over this much of the wheel: red and gold in a bulge, blue on the arms. */
export const GRAIN_HUES = 0.7;
/** The least a real system shows once outside: this, and this much more when the wave is through. */
const SYSTEM_LEAST = 0.12;
const SYSTEM_MORE = 0.48;
/** At this many systems shown, the SYSTEMS knob's least, no sun is lit: a galaxy with no grains. */
export const UNLIT = 20;
/** The most grains a galaxy has (room for their cells). */
export const MOST_GRAINS = 12_000;
/** How far past the far end a system is still drawn. */
const EDGE = 1.1;

/** The least the heart's glow reaches from outside, in cells, and as a share of the galaxy's radius on the screen (it comes up with the wave). */
export const KNOT_LEAST = 3;
export const KNOT_SHARE = 0.12;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (k: number): number => k * k * (3 - 2 * k);

/** `p`: how far out of its system view (`from`) a zoom is, on the way to the far end (`to`). */
export const outwards = (zoom: number, from: number, to: number): number => (zoom <= from || to <= from ? 0 : clamp01(Math.log(zoom / from) / Math.log(to / from)));
/** The wave, 0 to 1. */
export const waveOf = (p: number): number => clamp01((p - OUT_FROM) / (OUT_TO - OUT_FROM));
/** How much of the sky's own band is left. */
export const bandOf = (p: number): number => 1 - clamp01((p - OUT_FROM) / (BAND_TO - OUT_FROM));
/** How far the camera's aim has gone from the sun followed to the galaxy's middle. */
export const aimOf = (p: number): number => ease(clamp01((p - RISE_FROM) / (RISE_TO - RISE_FROM)));
/** How far the view has settled to the far end's, 0 to 1. */
export const settled = (p: number): number => ease(clamp01((p - RISE_TO) / (1 - RISE_TO)));

/** Whether what shows from outside is gas: no sun lit, and none ever burned (a swallowed galaxy has an age). */
export const gasOnly = (shown: number, all: number, age: number | undefined): boolean => age === undefined && litShare(shown, all) <= 0;
/** How much of its light sun `k` of such a galaxy keeps once outside: an ember, or (`ember` false) none. */
export const emberOf = (ember: boolean, wave: number): number => 1 - wave * (ember ? 1 - EMBER : 1);

const thick = new WeakMap<PortraitGrains, number>();
/** How tall a galaxy is for its width, by where its grains are (0 to 0.95). */
export function thickOf({ grains }: Pick<Portrait, 'grains'>): number {
  let known = grains.thick ?? thick.get(grains);
  if (known === undefined) {
    let [wide, tall] = [0, 0];
    for (let n = 0; n < grains.n; n += 1) {
      wide += (grains.x[n] * grains.x[n] + grains.z[n] * grains.z[n]) / 2;
      tall += grains.y[n] * grains.y[n];
    }
    known = wide > 0 ? Math.min(0.95, Math.sqrt(tall / wide)) : 0;
    thick.set(grains, known);
  }
  return known;
}

/** The far end's pitch, on `side` of the disc: it looks as flat from there as the oval. */
export function endPitchOf(portrait: Portrait, side: number, most: number): number {
  // The disc is a little thick, so it looks as flat as the oval from a little lower than a thin one would.
  const t2 = thickOf(portrait) ** 2;
  return side * Math.min(most, Math.asin(Math.sqrt(clamp01((portrait.endFlat ** 2 - t2) / (1 - t2)))));
}

/**
 * The pitch on OMEGA's road (DIVE.md): its own all the way, settling to the far end's over the last stretch out. `turned`:
 * how far settled it already was when what is followed last changed (that change never moves the camera).
 */
export function roadPitch(portrait: Portrait, p: number, own: number, side: number, most: number, turned: number): number {
  const s = turned >= 0.999 ? 0 : Math.max(0, (settled(p) - turned) / (1 - turned));
  return s <= 0 ? own : own + (endPitchOf(portrait, side, most) - own) * s;
}

/** The camera's pitch: its own, then up over the disc on `side` of it (-1: from above), then the oval's, held to `most`. */
export function pitchOf(portrait: Portrait, p: number, own: number, side: number, most: number): number {
  if (p <= RISE_FROM) return own;
  const up = own + (side * RISE_PITCH - own) * aimOf(p);
  if (p <= RISE_TO) return up;
  return up + (endPitchOf(portrait, side, most) - up) * settled(p);
}

/** The camera's roll: none until it is up, then the oval's tilt, the short way round (an oval turned half round is itself). */
export function rollOf(portrait: Portrait, p: number): number {
  if (p <= RISE_TO) return 0;
  return (portrait.endTilt - Math.PI * Math.round(portrait.endTilt / Math.PI)) * settled(p);
}

/** Turns the camera about the way it looks, so what it shows is turned `roll` clockwise on the screen. */
export function rollCamera(camera: Camera, roll: number): void {
  if (roll === 0) return;
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  const [rx, ry, rz, ux, uy, uz] = [camera.rx, camera.ry, camera.rz, camera.ux, camera.uy, camera.uz];
  [camera.rx, camera.ry, camera.rz] = [rx * c + ux * s, ry * c + uy * s, rz * c + uz * s];
  [camera.ux, camera.uy, camera.uz] = [ux * c - rx * s, uy * c - ry * s, uz * c - rz * s];
}

/** How far off the far end is: where the galaxy's radius is as long on the screen as the oval's long half. */
export const farEnd = (portrait: Portrait, focal: number): number => (portrait.radius * focal) / Math.max(1, portrait.endCells);

/** The far stages' ratio (how many times longer than STARFIELDPLUS's their distances are): the span's, moved out with the wave to past the far end. */
export function reachRatio(portrait: Portrait, wave: number, focal: number, span: number): number {
  const edge = (EDGE * farEnd(portrait, focal) + portrait.radius) / STAGE_FAR;
  return edge > span ? span + (edge - span) * wave : span;
}

/** The least of its colour a real system shows, by the wave (none before it). */
export const systemLeast = (wave: number): number => (wave > 0 ? SYSTEM_LEAST + SYSTEM_MORE * wave : 0);

/** The share of the galaxy's suns that are lit, by how many of them its stage shows. */
export const litShare = (shown: number, all: number): number => (all <= UNLIT ? (shown > 0 ? 1 : 0) : clamp01((shown - UNLIT) / (all - UNLIT)));

/** The least the glow of the galaxy's heart reaches, in cells (`StarState.heartKnot`): none before the wave. */
export const knotOf = (portrait: Portrait, camera: Camera, wave: number): number =>
  wave > 0 ? Math.max(KNOT_LEAST, (wave * KNOT_SHARE * portrait.radius * camera.focal) / Math.max(1, Math.hypot(camera.x, camera.y, camera.z))) : 0;

/** How many grains are drawn: the lit share, and no more than fill `GRAINS_A_CELL` of the galaxy's oval as it stands on the screen. */
export function grainCount(portrait: Portrait, camera: Camera, share: number): number {
  const away = Math.hypot(camera.x, camera.y, camera.z);
  const lit = Math.round(portrait.grains.n * clamp01(share));
  if (away <= portrait.radius) return lit;
  const long = (portrait.radius * camera.focal) / away;
  const high = camera.y / away;
  const flat = Math.sqrt(high * high + (1 - high * high) * thickOf(portrait) ** 2);
  return Math.min(lit, Math.floor(GRAINS_A_CELL * Math.PI * long * long * flat));
}

/** Each ink at each of `GRAIN_INK`'s lights, this frame. */
const whole = new Uint32Array(GRAIN_INK.length * 256);

/**
 * The grains, drawn under everything nearer as far cells (so AFTERGLOW leaves them alone), how many (`count`, `grainCount`'s)
 * and how far the wave is. `sun`: the sun followed; `light`: 1, less for an old galaxy; `inks`: a sun's colour by its heat, 256 of them.
 * `small`: how far it has settled to the far end (`settled`). Says how many it drew.
 */
export function drawGrains(portrait: Portrait, camera: Camera, w: number, h: number, pixels: Uint32Array, cells: FarCells, count: number, wave: number, sun: Vec, light: number, small: number, ground: number, white: number, inks: Uint32Array, tones: readonly number[] = GRAIN_INK): number {
  if (wave <= 0 || light <= 0 || count <= 0) return 0;
  const { x, y, z, heat, rank, light: ink } = portrait.grains;
  const { x: cx, y: cy, z: cz, rx, ry, rz, ux, uy, uz, fx, fy, fz, focal } = camera;
  const nearest = (GRAIN_NEAR * Math.hypot(sun.x - cx, sun.y - cy, sun.z - cz)) ** 2;
  const halfW = w / 2;
  const halfH = h / 2;
  for (let n = 0; n < whole.length; n += 1) {
    const share = tones[n >> 8];
    const hue = n >> 8 === GRAIN_INK.length - 1 ? mix(inks[n & 255], white, GATHER_WHITE * small) : inks[n & 255];
    whole[n] = mix(ground, hue, (share + (1 - share) * GATHER * small) * light);
  }
  let drawn = 0;
  for (let n = 0; n < count; n += 1) {
    const shown = wave >= 1 ? 1 : (wave - (rank[n] / 255) * WAVE_AT) / WAVE_FADE;
    if (shown <= 0) continue;
    const dx = x[n] - cx;
    const dy = y[n] - cy;
    const dz = z[n] - cz;
    const depth = dx * fx + dy * fy + dz * fz;
    if (depth <= 1 || dx * dx + dy * dy + dz * dz < nearest) continue;
    const scale = focal / depth;
    const sx = Math.floor(halfW + (dx * rx + dy * ry + dz * rz) * scale);
    const sy = Math.floor(halfH - (dx * ux + dy * uy + dz * uz) * scale);
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const colour = whole[(ink[n] << 8) | heat[n]];
    farCell(cells, pixels, w, h, sx, sy, shown < 1 ? mix(ground, colour, shown) : colour);
    drawn += 1;
  }
  return drawn;
}
