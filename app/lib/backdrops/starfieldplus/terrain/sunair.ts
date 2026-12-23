/**
 * SECOND SUNS 4: WHAT AIR DOES TO A SUN (Luke, 2026-12-12: "imagine tattoine with two suns"), one sun or several, on every world with air, seen from inside that air.
 *
 * A sun's disc is its true size, a cell or two. What makes it a sun is the light the air throws round it:
 *  - HIGH, it can't be looked at: a white-hot core that spills over its cells, in a wide soft glow that lifts the whole sky.
 *  - LOW, its light comes through as much as forty times the air: blue goes first, then green, so it reddens (`through`); the glow grows wide and flat along the horizon, redder the farther
 *    from it, layers of haze cut across it, and the clouds over it take its fire.
 *  - The AIR decides how much: thin, a small hard sun in a dark sky; deep or dusty, a great soft one.
 * Each sun by its own height, heat and brightness; where two glows cross, both colours. In clear steps of tone, the edge between two of them alone dithered.
 *
 * And what those suns give the land, as numbers any ground can use (`SUNLIGHT`, `sunlightAt`): nothing here knows how a ground is drawn.
 */
import { mix, pixel } from '../../engine';

/** A sun as the air is given it: the way to it (the facing frame, a unit vector), its own colour, how bright its light is there as the eye has it (0 to 1). */
export type AirSun = { x: number; y: number; z: number; ink: number; lit: number };

/**
 * A sun's light, for a ground to use: the way to it in the facing frame (`GlobeView.lx`'s), how bright (0 to 1), and how much its light has reddened where the camera is (`red`: 0 high up, 1 on the
 * horizon). Its colour and strength at another place, where it stands at another height: `sunlightAt`.
 */
export type SunLight = AirSun & { red: number; /** The air it comes through there (`sunlightAt` reads it), and whether colours are not light (HEAT). */ depth: number; plain: boolean };
/** The most suns a world has. */
export const MOST_SUNS = 3;
/** The last picture's suns (none: no air, or from outside it), the world's first one first. */
export const SUNLIGHT: SunLight[] = [];
/** The suns of the picture being drawn: a small one out of sight has its own, and leaves SUNLIGHT as it was. */
const SUNS: SunLight[] = [];
/** Whether any sun stands low enough to redden: an evening, for the land. */
export const evenings = (): boolean => SUNS.some((s) => s.red > 0);

/** Steps of tone from the sky to a sun's core. */
export const STEPS = 14;
/** How much of a step is dithered into the next: the rest is flat. */
const SOFT = 0.6;
/** What each colour loses by each airmass, in deep air: red least, blue most. */
const TAKEN = [0.004, 0.028, 0.065];
/** The least air a sun's light comes through is 1; on the horizon some forty times that. */
const airmass = (up: number): number => 1 / (Math.max(0, up) + 0.025);
/** From this height (the sine of it) down a sun is a low one, and wholly so on the horizon. */
const LOW_FROM = 0.42;
/** How far under the horizon (sine) the last of its glow goes. */
const GONE = 0.2;

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** A sun's colour once its light has come through `mass` of air `depth` deep: as bright as it was, only its colour changed. */
export function through(ink: number, mass: number, depth: number): number {
  const of = [0, 8, 16].map((k, i) => ((ink >>> k) & 255) * Math.exp(-TAKEN[i] * mass * depth));
  // (A blue-white sun goes to yellow through white, as the eye has it, never through green.)
  of[1] = Math.min(of[1], (of[0] + Math.max(of[0], of[2])) / 2);
  const k = 255 / Math.max(1, ...of);
  return pixel(Math.round(of[0] * k), Math.round(of[1] * k), Math.round(of[2] * k));
}

/** What of a sun `up` (its sine over level) falls on open ground there: its colour, how strong (0 night, 1 full), and how red (0 to 1). */
export function sunlightAt(sun: SunLight, up: number, out: { ink: number; strength: number; red: number }): void {
  out.red = 1 - smooth(up / LOW_FROM);
  out.ink = sun.plain ? sun.ink : through(sun.ink, airmass(up), sun.depth);
  out.strength = sun.lit * smooth((up + 0.01) / 0.1);
}

/** One sun's glow this frame. */
type Glow = {
  x: number; y: number; z: number; up: number; flat: number;
  /** How low (0 high, 1 on the horizon or under it), and how much of its glow there is. */
  low: number; lit: number;
  /** How much of its middle and of its core there is: a dim sun is as hard to look at as a bright one, only its glow is less. */
  litMid: number; litCore: number;
  lift: number; wide: number; wideBy: number; mid: number; midBy: number; core: number; coreBy: number;
  /** Where it stands on the screen (in half heights from the middle), and how far its core reaches there; none behind the camera. */
  sx: number; sy: number; reach: number;
  /** Its colours, a step each, and the clouds' over it. */
  ramp: Uint32Array; fire: number;
};
const GLOWS: Glow[] = [];
/** The frame's air: how deep, how soft it makes a sun (0 to 1), and what says which way is up, and where the horizon is. */
const LOOK = { depth: 0, soft: 0, plain: false, ux: 0, uy: 0, uz: 0, dip: 0, ex: 0, ey: 0, ez: 0, nx: 0, ny: 0, nz: 0, turn: 0 };
/** The suns that have a glow to draw. */
export const glows = (): number => GLOWS.length;

export type AirFrame = {
  suns: readonly AirSun[];
  /** Up at the camera, and the world's own pole, both in the facing frame; the horizon's height (a sine, under level). */
  up: readonly [number, number, number];
  pole: readonly [number, number, number];
  dip: number;
  /** The camera's right, down and ahead there, and half its height as a slope. */
  cam: ArrayLike<number>;
  camK: number;
  /** How deep the air is (`airDepth`), whether it is full of dust, how far into it the camera is (0 to 1), and its seed. */
  depth: number;
  dusty: boolean;
  within: number;
  seed: number;
  /** The air's own colour by day, and what a dusty air makes of a low sun. */
  sky: number;
  dusk: number;
  white: number;
  /** Colours here are not light (HEAT): a sun's glow in its own ink alone. */
  plain: boolean;
  /** A picture nobody sees (`warmUp`): its suns are not handed on. */
  unseen: boolean;
};

/** The frame's suns taken: before any sky is drawn. */
export function airFrame(f: AirFrame): void {
  GLOWS.length = 0;
  SUNS.length = 0;
  if (!f.unseen) SUNLIGHT.length = 0;
  if (!(f.within > 0)) return;
  const soft = Math.min(1, smooth((f.depth - 0.25) / 0.65) + (f.dusty ? 0.3 : 0));
  [LOOK.ux, LOOK.uy, LOOK.uz] = f.up;
  Object.assign(LOOK, { depth: f.depth + (f.dusty ? 0.15 : 0), soft, plain: f.plain, dip: f.dip, turn: (f.seed & 1023) * 0.0061 });
  // (East and north there, for the haze's layers: they stand over the land, not on the screen.)
  let [ex, ey, ez] = [f.pole[1] * f.up[2] - f.pole[2] * f.up[1], f.pole[2] * f.up[0] - f.pole[0] * f.up[2], f.pole[0] * f.up[1] - f.pole[1] * f.up[0]];
  const el = Math.hypot(ex, ey, ez);
  if (el < 1e-6) [ex, ey, ez] = [1, 0, 0];
  else [ex, ey, ez] = [ex / el, ey / el, ez / el];
  [LOOK.ex, LOOK.ey, LOOK.ez] = [ex, ey, ez];
  [LOOK.nx, LOOK.ny, LOOK.nz] = [f.up[1] * ez - f.up[2] * ey, f.up[2] * ex - f.up[0] * ez, f.up[0] * ey - f.up[1] * ex];
  for (const s of f.suns) {
    const up = s.x * f.up[0] + s.y * f.up[1] + s.z * f.up[2];
    // (Its height over the horizon that is seen, which from high up is lower than level.)
    const over = up - f.dip;
    const low = 1 - smooth(over / LOW_FROM);
    SUNS.push({ ...s, red: low, depth: LOOK.depth, plain: f.plain });
    if (!f.unseen) SUNLIGHT.push(SUNS[SUNS.length - 1]);
    const lit = f.within * s.lit * (over >= 0 ? 1 : over <= -GONE ? 0 : (1 + over / GONE) ** 2);
    if (lit < 0.01) continue;
    const between = (high: number, down: number): number => high + (down - high) * low;
    const ahead = s.x * f.cam[9] + s.y * f.cam[10] + s.z * f.cam[11];
    const coreBy = between(0.007 + 0.011 * soft, 0.008 + 0.007 * soft);
    // (A core goes with its disc: as the disc sinks behind the edge of the world.)
    const core = 0.98 * smooth((over + 0.012) / 0.016);
    const mass = airmass(over);
    const of = (more: number): number => (f.plain ? s.ink : through(s.ink, mass * more, LOOK.depth));
    const [own, far] = [mix(of(1), f.dusk, (f.dusty ? 0.35 : 0) * low), mix(of(1.7), f.dusk, (f.dusty ? 0.5 : 0.3) * low)];
    // (By day its glow is the air's own colour, whitened by it; low down its light's, redder outwards.)
    const outer = f.plain ? s.ink : mix(mix(mix(f.sky, f.white, 0.2), mix(own, f.white, 0.5), 0.2), far, low);
    // (A red sun's middle is orange, never white: how white a sun is, by how much green there is to its red.)
    const cool = 0.3 + 0.7 * smooth((((s.ink >>> 8) & 255) / Math.max(1, s.ink & 255) - 0.3) / 0.45);
    const pale = f.plain ? mix(s.ink, f.white, 0.4) : mix(own, f.white, between(0.72, 0.15) * cool);
    const hot = mix(own, f.white, between(0.96, 0.8) * cool);
    const ramp = new Uint32Array(STEPS + 1);
    for (let n = 0; n <= STEPS; n += 1) {
      const k = n / STEPS;
      ramp[n] = k < 0.45 ? mix(outer, own, smooth(k / 0.45) * (0.35 + 0.65 * low)) : k < 0.8 ? mix(mix(outer, own, 0.35 + 0.65 * low), pale, (k - 0.45) / 0.35) : mix(pale, hot, (k - 0.8) / 0.2);
    }
    GLOWS.push({
      x: s.x, y: s.y, z: s.z, up, flat: Math.sqrt(Math.max(1e-9, 1 - up * up)), low, lit, litMid: f.within * s.lit ** 0.6 * (over >= 0 ? 1 : over <= -GONE ? 0 : (1 + over / GONE) ** 3), litCore: f.within * Math.min(1, s.lit * 2.2),
      lift: between(0.04 + 0.26 * soft, 0.05 * soft), wide: between(0.08 + 0.42 * soft, 0.2 + 0.55 * soft), wideBy: between(0.16 + 0.26 * soft, 0.13 + 0.13 * soft),
      mid: between(0.3 + 0.35 * soft, 0.4 + 0.3 * soft), midBy: between(0.028 + 0.055 * soft, 0.045 + 0.055 * soft), core, coreBy,
      sx: ahead > 0.05 ? (s.x * f.cam[3] + s.y * f.cam[4] + s.z * f.cam[5]) / ahead / f.camK : Infinity, sy: ahead > 0.05 ? (s.x * f.cam[6] + s.y * f.cam[7] + s.z * f.cam[8]) / ahead / f.camK : Infinity, reach: (coreBy * 3 + 0.01) / f.camK,
      ramp, fire: mix(own, f.white, between(0.6, 0.04) * cool),
    });
  }
}

/** Whether the core of any sun reaches within `more` of (u, v) on the screen (half heights from the middle): there the glow is asked for every cell. */
export function coreNear(u: number, v: number, more: number): boolean {
  for (const g of GLOWS) if (Math.abs(u - g.sx) < g.reach + more && Math.abs(v - g.sy) < g.reach + more) return true;
  return false;
}

/** How strong the core of sun `n` alone is at (u, v) on the screen. */
export function coreAt(u: number, v: number, n: number): number {
  const g = GLOWS[n];
  return g.litCore * g.core * Math.exp(-(((u - g.sx) ** 2 + (v - g.sy) ** 2) * 9.5) / (g.reach * g.reach));
}

/** How much the haze's layers cut out of a low sun's glow, the way (x, y, z), `over` the horizon: long flat streaks, standing over the land. */
function layers(x: number, y: number, z: number, over: number): number {
  if (over <= 0 || over > 0.24) return 0;
  const e = x * LOOK.ex + y * LOOK.ey + z * LOOK.ez;
  const n = x * LOOK.nx + y * LOOK.ny + z * LOOK.nz;
  const t = LOOK.turn;
  const bend = 0.5 * Math.sin(e * 5 + n * 3 + t * 9) + 0.35 * Math.sin(n * 9 - e * 4 + t * 17);
  const cut = Math.sin(over * 105 + bend * 2.2 + t * 5) + 0.75 * Math.sin(over * 47 - bend * 3 + t * 11);
  return smooth((cut - 0.35) / 0.7) * (1 - smooth((over - 0.05) / 0.19));
}

/** How strong the glow of sun `n` is toward the unit way (x, y, z), 0 to 1; `core` false: without the core (what a cloud before it takes). */
export function glowAt(n: number, x: number, y: number, z: number, core = true): number {
  const g = GLOWS[n];
  const v = x * LOOK.ux + y * LOOK.uy + z * LOOK.uz;
  const c = x * g.x + y * g.y + z * g.z;
  const round = Math.max(0, 2 - 2 * c);
  let [wide, near] = [round, round];
  if (g.low > 0) {
    // (Wide and flat: along the horizon it falls off slowly, upward fast.)
    const h = Math.sqrt(Math.max(1e-9, 1 - v * v));
    const across = Math.max(0, 2 - 2 * Math.min(1, (c - v * g.up) / (h * g.flat)));
    const rise = v - g.up;
    const [a, b] = [1 / (1 + 2.6 * LOOK.soft), 1 + 0.7 * LOOK.soft];
    wide += (across * a * a + rise * rise * b * b - wide) * g.low;
    near += (across * 0.5 + rise * rise * 1.2 - near) * g.low;
  }
  const cut = g.low > 0 ? 1 - 0.62 * g.low * LOOK.soft * layers(x, y, z, v - LOOK.dip) : 1;
  const rest = (1 - g.lit * g.lift) * (1 - g.lit * g.wide * Math.exp(-Math.sqrt(wide) / g.wideBy) * cut) * (1 - g.litMid * g.mid * Math.exp(-Math.sqrt(near) / g.midBy) * (0.4 + 0.6 * cut));
  return 1 - rest * (core && round < 0.02 ? 1 - g.litCore * g.core * Math.exp(-round / (g.coreBy * g.coreBy)) : 1);
}

/** How strong each sun's glow is on the cell being drawn: put here, then `lit`. */
export const HERE = new Float64Array(MOST_SUNS);
/** Colour `c` in the glows HERE, its cell's dither `bayer`: each sun's colour by how much of the light is its. */
export function lit(c: number, bayer: number): number {
  const off = 0.5 + (bayer - 0.47) * SOFT;
  let [ink, sum, dark] = [0, 0, 1];
  for (let n = 0; n < GLOWS.length; n += 1) {
    const p = Math.min(STEPS, (HERE[n] * STEPS + off) | 0);
    if (p === 0) continue;
    const k = p / STEPS;
    sum += k;
    dark *= 1 - k;
    ink = sum === k ? GLOWS[n].ramp[p] : over(ink, GLOWS[n].ramp[p], k / sum);
  }
  return sum === 0 ? c : over(c, ink, 1 - dark);
}
/** The same evenly, with no steps in it (what the sea mirrors is dithered there): `c` red, green and blue, changed in place. */
export function litEven(c: Float64Array): void {
  let [r, g, b, sum, dark] = [0, 0, 0, 0, 1];
  for (let n = 0; n < GLOWS.length; n += 1) {
    const k = Math.min(1, Math.max(0, HERE[n]));
    const at = Math.min(STEPS - 1e-6, k * STEPS);
    const [from, to, t] = [GLOWS[n].ramp[at | 0], GLOWS[n].ramp[(at | 0) + 1], at - (at | 0)];
    r += k * ((from & 255) * (1 - t) + (to & 255) * t);
    g += k * (((from >>> 8) & 255) * (1 - t) + ((to >>> 8) & 255) * t);
    b += k * (((from >>> 16) & 255) * (1 - t) + ((to >>> 16) & 255) * t);
    sum += k;
    dark *= 1 - k;
  }
  if (sum <= 0) return;
  c[0] = c[0] * dark + (r / sum) * (1 - dark);
  c[1] = c[1] * dark + (g / sum) * (1 - dark);
  c[2] = c[2] * dark + (b / sum) * (1 - dark);
}
/** `from` gone `t` of the way to `to` (0 to 1). */
export function over(from: number, to: number, t: number): number {
  const k = (t * 256) | 0;
  const r = (from & 255) + ((((to & 255) - (from & 255)) * k) >> 8);
  const g = ((from >>> 8) & 255) + ((((to >>> 8) & 255) - ((from >>> 8) & 255)) * k >> 8);
  const b = ((from >>> 16) & 255) + ((((to >>> 16) & 255) - ((from >>> 16) & 255)) * k >> 8);
  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}
/** A cloud's colour before the glow `k` (no core) of sun `n`: its underside alight by a low one, its edge by a high one; `thick` 0 to 1 how much of it there is to come through. */
export function alight(c: number, k: number, n: number, thick: number, bayer: number): number {
  const g = GLOWS[n];
  const t = k * (0.45 + 0.55 * g.low) * (1 - (0.6 - 0.35 * g.low) * thick);
  const p = Math.min(8, (t * 8 + 0.5 + (bayer - 0.47) * SOFT) | 0);
  return p === 0 ? c : over(c, g.fire, p / 8);
}
/** A cloud before a sun itself (`k` its core: `coreAt`): thin, it hardly dims it; thick, a pale place shows where it is. */
export function burning(c: number, k: number, n: number, thick: number, bayer: number): number {
  const t = k * (1 - 0.62 * thick);
  const p = Math.min(STEPS, (t * STEPS + 0.5 + (bayer - 0.47) * SOFT) | 0);
  return p === 0 ? c : over(c, GLOWS[n].ramp[p], p / STEPS);
}

/**
 * THE LAND IN THAT LIGHT, for any ground that is drawn and then lit (globe.ts's): `warmth` is how much of a low sun's own light falls on a slope (0 to 1), `inWarmth` lays it over the drawn colour.
 * `up` the sun's height over level there, `face` how squarely the slope looks at it (both sines). Long, warm, and on one side of every rise.
 */
export function warmth(n: number, up: number, face: number): number {
  const s = SUNS[n];
  if (s === undefined || up <= -0.01 || up >= 0.4) return 0;
  // (The slope in steps, level ground and a gentle one alike; the light itself evenly, or a whole country would warm in one step.)
  const d = (face - up) * 3.2;
  const lean = d < -0.22 ? 0 : d < 0.22 ? 0.34 : d < 0.55 ? 0.67 : 1;
  return s.lit * (1 - smooth(up / 0.4)) * smooth((up + 0.01) / 0.1) * lean;
}
/** Steps of it: so fine that none is seen; the clear ones are the slope's (`warmth`). */
export const WARMTHS = 16;
/** For each sun and step: what the ground's red, green and blue are times (of 256), and what is added. */
const WARM = [0, 1, 2].map(() => new Int32Array((WARMTHS + 1) * 6));
/** The frame's tables, `within` how far into the air the camera is. */
export function warmFrame(within: number): void {
  const out = { ink: 0, strength: 0, red: 0 };
  for (let n = 0; n < Math.min(WARM.length, SUNS.length); n += 1) {
    const s = SUNS[n];
    const up = s.x * LOOK.ux + s.y * LOOK.uy + s.z * LOOK.uz;
    // (By its height over the horizon seen, as its own colour in the sky is.)
    sunlightAt(s, Math.max(0.02, up - LOOK.dip), out);
    for (let k = 0; k <= WARMTHS; k += 1) for (let i = 0; i < 3; i += 1) {
      const c = ((out.ink >>> (i * 8)) & 255) / 255;
      const w = (k / WARMTHS) * within;
      WARM[n][k * 6 + i] = Math.round(256 * (1 + w * (1.9 * c - 0.35)));
      WARM[n][k * 6 + 3 + i] = Math.round(46 * w * c);
    }
  }
}
/** What is bright already (snow) gets no brighter than its light allows, so it keeps its tones: over KNEE only a third of what more there would be. */
const KNEE = 205;
const bright = (v: number, was: number): number => {
  const from = Math.max(KNEE, was & 255);
  return v <= from ? v : Math.min(255, from + (((v - from) * 85) >> 8));
};
/** A drawn colour with `w` (0 to 1) of sun `n`'s low light on it. */
export function inWarmth(c: number, w: number, n: number): number {
  const k = Math.min(WARMTHS, (w * WARMTHS + 0.5) | 0) * 6;
  if (k === 0) return c;
  const t = WARM[n];
  const [r, g, b] = [(((c & 255) * t[k]) >> 8) + t[k + 3], ((((c >>> 8) & 255) * t[k + 1]) >> 8) + t[k + 4], ((((c >>> 16) & 255) * t[k + 2]) >> 8) + t[k + 5]];
  return (0xff000000 | (bright(b, c >>> 16) << 16) | (bright(g, c >>> 8) << 8) | bright(r, c)) >>> 0;
}
