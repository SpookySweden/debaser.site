/**
 * SECOND SUNS 4: WHAT AIR DOES TO A SUN (Luke, 2026-12-12: "imagine tattoine with two suns"), one sun or several, on every world with air, seen from inside that air.
 *
 * A sun's disc is its true size, a cell or two. What makes it a sun is the light the air throws round it:
 *  - HIGH, it can't be looked at: a white-hot core that spills over its cells, in a narrow pale glow. The open sky away from it is as blue as with no glow at all (SECOND SUNS 7).
 *  - LOW, its light comes through as much as forty times the air: blue goes first, then green, so it reddens (`through`); the glow grows wide and flat along the horizon, redder the farther
 *    from it, layers of haze cut across it, and the clouds over it take its fire.
 *  - The AIR decides how much: thin, a small hard sun in a dark sky; deep or dusty, a great soft one.
 * Each sun by its own height, heat and brightness; where two glows cross, both colours. In clear steps of tone, the edge between two of them alone dithered.
 *
 * And what those suns give the land, as numbers any ground can use (`SUNLIGHT`, `sunlightAt`): nothing here knows how a ground is drawn.
 */
import { mix, pixel } from '../../engine';
import { BAYER4 } from './dither';

/**
 * THE NEW EVENING SKY (SECOND SUNS 4 to 6), its one switch: each sun's glow, the haze's streaks, and the light in the clouds. Off: the sky over every
 * world is cell for cell the one there was, by day and by night (`check-terrain-evening-off`). On since 2026-12-24, with Luke's yes of that day.
 */
export const EVENING = { on: true as boolean };
/**
 * A SECOND SUN IN VISITORS' SKY (2026-12-25), its one switch: on the ground visitors have (READ off) a second sun lights the sky, the land and the sea, each sun by its height and its colour, their light
 * added; and under any sun the evening's glow has no rings (every step dithered whole) and the low sky's colour glides with the sun's height. Off: that ground and its sky are cell for cell what they were. On since 2026-12-26 (Luke: "Put it live").
 */
export const SECOND_SKY = { on: true as boolean };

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
/** How much of a step is dithered into the next, the rest flat: 0.6 was, and the flat rest of each step stood round a low sun as a ring one could follow; with `SECOND_SKY` all of it. */
const SOFT = { was: 0.6, all: 1 };
let soft = SOFT.was;
/** What each colour loses by each airmass, in deep air: red least, blue most. */
const TAKEN = [0.004, 0.028, 0.065];
/** The least air a sun's light comes through is 1; on the horizon some forty times that. */
const airmass = (up: number): number => 1 / (Math.max(0, up) + 0.025);
/** From this height (the sine of it) down a sun is a low one, and wholly so on the horizon. */
const LOW_FROM = 0.42;
/** How far under the horizon (sine) the last of its glow goes. */
const GONE = 0.2;

/**
 * SECOND SUNS 7: A GLOW ONLY WHERE THE AIR MAKES ONE. How strong, wide and coloured a sun's glow is goes by how much air its light comes through (`airmass` of its height, times the world's depth of air):
 * from HIGH up (25 degrees, as a sine) there is only a narrow pale one, from LOW down (6 degrees) it is the whole evening's, and between them it grows with the way through the air.
 */
const HIGH = 0.4226;
const LOW = 0.1045;
/** How soon a deep air's evening begins, and a thin one's: how far its growing bends from a straight line. At this it grows by nearly the same with every degree in deep air; at a third of it the sky went dark at 12 degrees and light again at 6. */
const SOONER = 0.6;
/** How much of the evening's glow a sun `up` high has in air `depth` deep: 0 from HIGH up, 1 from LOW down. */
export function eveningOf(up: number, depth: number): number {
  if (up >= HIGH) return 0;
  if (up <= LOW) return 1;
  const by = (mass: number): number => 1 - Math.exp(-SOONER * depth * (mass - airmass(HIGH)));
  return depth > 0 ? by(airmass(up)) / by(airmass(LOW)) : 0;
}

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
  /** Its way by the camera's: ahead, and to the right and down by a half height's slope. */
  ahead: number; right: number; down: number;
  /** Its colours, a step each, and the clouds' over it. */
  ramp: Uint32Array; fire: number;
};
const GLOWS: Glow[] = [];
/** The frame's air: how deep, how soft it makes a sun (0 to 1), and what says which way is up, and where the horizon is. */
const LOOK = { depth: 0, soft: 0, plain: false, ux: 0, uy: 0, uz: 0, dip: 0, ex: 0, ey: 0, ez: 0, nx: 0, ny: 0, nz: 0, turn: 0, wide: 0, along: 0, upward: 0 };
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

/** What the last picture's air was made of, a number each: the same again, and its glow stands as it was worked out. */
let MADE_OF: number[] = [];
/** The frame's suns taken: before any sky is drawn. Whether all of it is as it was for the picture before (a view at rest: three pictures of four). */
export function airFrame(f: AirFrame): boolean {
  softBy(SECOND_SKY.on);
  const of = [SECOND_SKY.on ? 1 : 0, f.within, f.dip, f.camK, f.depth, f.dusty ? 1 : 0, f.seed, f.sky, f.dusk, f.white, f.plain ? 1 : 0, ...f.up, ...f.pole, f.cam[3], f.cam[4], f.cam[5], f.cam[6], f.cam[7], f.cam[8], f.cam[9], f.cam[10], f.cam[11]];
  for (const s of f.suns) of.push(s.x, s.y, s.z, s.ink, s.lit);
  const same = of.length === MADE_OF.length && of.every((k, i) => k === MADE_OF[i]);
  MADE_OF = of;
  takeSuns(f);
  if (!same) {
    cloudFrame();
    if (inksMoved()) {
      LAID.fill(0);
      shadeless();
      FIRED.fill(0);
    }
  }
  return same;
}
/** The suns' own colours as they were when what is laid with them was last thrown away. A view that turns or goes on leaves them as they are: only as a sun sinks or rises do they change. */
const INKS_WERE = new Float64Array(MOST_SUNS * 17 + 1);
function inksMoved(): boolean {
  let moved = INKS_WERE[0] !== GLOWS.length;
  INKS_WERE[0] = GLOWS.length;
  let at = 1;
  for (const g of GLOWS) {
    for (let n = 0; n <= STEPS; n += 1, at += 1) {
      if (INKS_WERE[at] !== g.ramp[n]) moved = true;
      INKS_WERE[at] = g.ramp[n];
    }
    if (INKS_WERE[at] !== g.fire) moved = true;
    INKS_WERE[at] = g.fire;
    at += 1;
  }
  return moved;
}
function takeSuns(f: AirFrame): void {
  GLOWS.length = 0;
  SUNS.length = 0;
  if (!f.unseen) SUNLIGHT.length = 0;
  if (!(f.within > 0)) return;
  const soft = Math.min(1, smooth((f.depth - 0.25) / 0.65) + (f.dusty ? 0.3 : 0));
  [LOOK.ux, LOOK.uy, LOOK.uz] = f.up;
  Object.assign(LOOK, { depth: f.depth + (f.dusty ? 0.15 : 0), soft, plain: f.plain, dip: f.dip, turn: (f.seed & 1023) * 0.0061, wide: f.camK * f.camK, along: (1 / (1 + 2.6 * soft)) ** 2, upward: (1 + 0.7 * soft) ** 2 });
  // (The way of a cell: ahead, and by half heights to the right and down.)
  for (let n = 0; n < 9; n += 1) CAM[n] = f.cam[n + 3] * (n < 6 ? f.camK : 1);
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
    const red = 1 - smooth(over / LOW_FROM);
    // (How far its evening has come: by its height over level, which is what the way through the air goes by. Until it is all there its glow goes in a straight line from the day's to the one it has at LOW.)
    const evening = eveningOf(up, LOOK.depth);
    const atLow = evening < 1 ? 1 - smooth((LOW - f.dip) / LOW_FROM) : red;
    const low = evening * atLow;
    SUNS.push({ ...s, red, depth: LOOK.depth, plain: f.plain });
    if (!f.unseen) SUNLIGHT.push(SUNS[SUNS.length - 1]);
    const lit = f.within * s.lit * (over >= 0 ? 1 : over <= -GONE ? 0 : (1 + over / GONE) ** 2);
    if (lit < 0.01) continue;
    const between = (high: number, down: number): number => high + (down - high) * low;
    /** ...of the glow in the air: `day` with the sun high, then what an evening makes of `high` and `down`. */
    const grown = (day: number, high: number, down: number): number => day + (high + (down - high) * atLow - day) * evening;
    // (By day: a small glow, a little smaller still with the sun overhead.)
    const day = 0.85 + (0.15 * (airmass(Math.max(up, HIGH)) - airmass(1))) / (airmass(HIGH) - airmass(1));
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
    const [toRight, toDown] = [s.x * f.cam[3] + s.y * f.cam[4] + s.z * f.cam[5], s.x * f.cam[6] + s.y * f.cam[7] + s.z * f.cam[8]];
    GLOWS.push({
      x: s.x, y: s.y, z: s.z, up, flat: Math.sqrt(Math.max(1e-9, 1 - up * up)), low, lit, litMid: f.within * s.lit ** 0.6 * (over >= 0 ? 1 : over <= -GONE ? 0 : (1 + over / GONE) ** 3), litCore: f.within * Math.min(1, s.lit * 2.2),
      lift: grown(0, 0.04 + 0.26 * soft, 0.05 * soft), wide: grown(0, 0.08 + 0.42 * soft, 0.2 + 0.55 * soft), wideBy: grown(0.13 + 0.13 * soft, 0.16 + 0.26 * soft, 0.13 + 0.13 * soft),
      mid: grown((0.68 + 0.2 * soft) * day, 0.3 + 0.35 * soft, 0.4 + 0.3 * soft), midBy: grown((0.02 + 0.026 * soft) * day, 0.028 + 0.055 * soft, 0.045 + 0.055 * soft), core, coreBy,
      sx: ahead > 0.05 ? toRight / ahead / f.camK : Infinity, sy: ahead > 0.05 ? toDown / ahead / f.camK : Infinity, reach: (coreBy * 3 + 0.01) / f.camK, ahead, right: toRight * f.camK, down: toDown * f.camK,
      ramp, fire: mix(own, f.white, between(0.6, 0.04) * cool),
    });
  }
}

/** Which suns' cores reach within `more` of (u, v) on the screen (half heights from the middle), a bit each: there the core is asked for every cell. */
export function coresNear(u: number, v: number, more: number): number {
  let which = 0;
  for (let n = 0; n < GLOWS.length; n += 1) {
    const g = GLOWS[n];
    if (Math.abs(u - g.sx) < g.reach + more && Math.abs(v - g.sy) < g.reach + more) which |= 1 << n;
  }
  return which;
}

/** ...reach into the block whose middle is there, `more` a little over half of its diagonal: a circle, and not a square, for in its corners nothing of a core is left (`nearGlow`), and each cell there cost four of the plain sky's. */
export function coresOver(u: number, v: number, more: number): number {
  let which = 0;
  for (let n = 0; n < GLOWS.length; n += 1) {
    const g = GLOWS[n];
    const far = g.reach + more;
    if ((u - g.sx) * (u - g.sx) + (v - g.sy) * (v - g.sy) < far * far) which |= 1 << n;
  }
  return which;
}

/** Whether any does anywhere along that row of it. */
export const coreAcross = (v: number, more: number): boolean => GLOWS.some((g) => Math.abs(v - g.sy) < g.reach + more);

/** Whether any does anywhere between `from` and `to` of that row (it may say so where one only comes near). */
export function coreBetween(from: number, to: number, v: number, more: number): boolean {
  for (const g of GLOWS) if (Math.abs(v - g.sy) < g.reach + more && to > g.sx - g.reach - more && from < g.sx + g.reach + more) return true;
  return false;
}

/** How strong the core of sun `n` alone is at (u, v) on the screen. */
export function coreAt(u: number, v: number, n: number): number {
  const g = GLOWS[n];
  const out = (((u - g.sx) * (u - g.sx) + (v - g.sy) * (v - g.sy)) * 9.5) / (g.reach * g.reach);
  return out < 9 ? g.litCore * g.core * Math.exp(-out) : 0;
}

/** A sine, from a table of 4,096 of them and a straight line between two: a third of a millionth off at the most, and a fifth of the time. */
const SINES = Float64Array.from({ length: 4097 }, (_, n) => Math.sin((n / 4096) * Math.PI * 2));
const TURNS = 4096 / (Math.PI * 2);
function sine(t: number): number {
  const at = t * TURNS;
  const n = Math.floor(at);
  const k = n & 4095;
  return SINES[k] + (SINES[k + 1] - SINES[k]) * (at - n);
}

/** `Math.exp(-t)` for t from 0 up: a sixteenth of the way from a table, the rest by its series: right to some billionths, and a quarter of the time. */
const FALLS = Float64Array.from({ length: 1025 }, (_, n) => Math.exp(-n / 16));
function fall(t: number): number {
  if (!(t < 64)) return 0;
  const n = (t * 16) | 0;
  const f = t - n * 0.0625;
  return FALLS[n] * (1 - f * (1 - f * (0.5 - f * (1 / 6 - f * (1 / 24 - f / 120)))));
}

/** How much the haze's layers cut out of a low sun's glow, the way (x, y, z), `over` the horizon: long flat streaks, standing over the land. */
function layers(x: number, y: number, z: number, over: number): number {
  if (over <= 0 || over > 0.24) return 0;
  const e = x * LOOK.ex + y * LOOK.ey + z * LOOK.ez;
  const n = x * LOOK.nx + y * LOOK.ny + z * LOOK.nz;
  const t = LOOK.turn;
  const bend = 0.5 * sine(e * 5 + n * 3 + t * 9) + 0.35 * sine(n * 9 - e * 4 + t * 17);
  const cut = sine(over * 105 + bend * 2.2 + t * 5) + 0.75 * sine(over * 47 - bend * 3 + t * 11);
  return smooth((cut - 0.35) / 0.7) * (1 - smooth((over - 0.05) / 0.19));
}

/**
 * THE GOLD OF AN EVENING IS THE SUN'S OWN LIGHT, THROWN FORWARD BY THE HAZE (the coordinator, 2026-12-24: caused, never laid over): how much of it comes from a piece of sky by how far that is from the sun (`c`, its cosine): 1
 * toward the sun, less with every degree away from it, nothing at one's back (Henyey and Greenstein's curve, less what it throws straight back). What the low sun gives one side the rest of the sky has less of: the whole dome
 * together only loses light as it goes down (`check-terrain-evening-dome`). `FORWARD`: how much forward, 0 every way alike to 1. (Till then a third of it lay over all of the sky alike, and the dome grew lighter by 10 of 255.)
 */
const FORWARD = 0.55;
const STRAIGHT_BACK = ((1 - FORWARD) / (1 + FORWARD)) ** 3;
function thrown(c: number): number {
  const q = (1 - FORWARD) ** 2 / (1 + FORWARD * FORWARD - 2 * FORWARD * c);
  const by = (q * Math.sqrt(q) - STRAIGHT_BACK) / (1 - STRAIGHT_BACK);
  return by > 0 ? by : 0;
}

/**
 * The last trace of a glow, less than a fifth of its first step, is none: dithered with all the rest (`SOFT.all`) it lay as a dust of gold over the whole evening's sky and took the blue out of it.
 * It goes out of the glow over the first step, never at a line.
 */
const TRACE = 0.22 / STEPS;
const seen = (k: number): number => (soft !== SOFT.all ? k : k <= TRACE ? 0 : k >= 5 * TRACE ? k : (k - TRACE) * 1.25);

/** How strong the glow of sun `g` is toward the unit way (x, y, z), `v` its height, 0 to 1, without the core; `streak` how much the haze's layers cut there. */
function glowOf(g: Glow, x: number, y: number, z: number, v: number, streak: number): number {
  const c = x * g.x + y * g.y + z * g.z;
  const round = Math.max(0, 2 - 2 * c);
  let wide = round;
  let near = round;
  if (g.low > 0) {
    // (Wide and flat: along the horizon it falls off slowly, upward fast.)
    const h = Math.sqrt(Math.max(1e-9, 1 - v * v));
    const across = Math.max(0, 2 - 2 * Math.min(1, (c - v * g.up) / (h * g.flat)));
    const rise = v - g.up;
    wide += (across * LOOK.along + rise * rise * LOOK.upward - wide) * g.low;
    near += (across * 0.5 + rise * rise * 1.2 - near) * g.low;
  }
  const cut = g.low > 0 ? 1 - 0.62 * g.low * LOOK.soft * streak : 1;
  const lit = g.lit * thrown(c);
  return seen(1 - (1 - lit * g.lift) * (1 - lit * g.wide * fall(Math.sqrt(wide) / g.wideBy) * cut) * (1 - g.litMid * g.mid * fall(Math.sqrt(near) / g.midBy) * (0.4 + 0.6 * cut)));
}
/** ...of sun `n`, toward one way. */
export function glowAt(n: number, x: number, y: number, z: number): number {
  const v = x * LOOK.ux + y * LOOK.uy + z * LOOK.uz;
  return glowOf(GLOWS[n], x, y, z, v, GLOWS[n].low > 0 ? layers(x, y, z, v - LOOK.dip) : 0);
}
/** A row of the sky's net (globe.ts): where its first place lies from the picture's middle, so many cells from one to the next, half a height of it, and how far down the row lies (`v`, half heights). */
export type NetRow = { x0: number; size: number; cx: number; r: number; v: number; cam: ArrayLike<number>; camK: number };
/**
 * ...of every sun, into `out`: the places `gi`, `gi + step`, ... to `until` of a row of the net whose first is at `row`, those that have none yet (NaN), the numbers of a place side by side. Under the horizon the
 * layers go on as they are on it, so that between two places on either side of it nothing jumps. (A row at a time: asked for one by one, through the ground's own code, the asking cost more than the answer.)
 */
export function glowsRow(out: Float32Array, row: number, gi: number, until: number, step: number, n: NetRow): void {
  const suns = GLOWS.length;
  const { x0, size, cx, r, v: down, cam, camK } = n;
  const rx = cam[3], ry = cam[4], rz = cam[5], dx0 = cam[6], dy0 = cam[7], dz0 = cam[8], ax = cam[9], ay = cam[10], az = cam[11];
  const ux = LOOK.ux, uy = LOOK.uy, uz = LOOK.uz, dip = LOOK.dip;
  let low = false;
  for (let m = 0; m < suns; m += 1) if (GLOWS[m].low > 0) low = true;
  for (let at = (row + gi) * suns; gi <= until; gi += step, at += step * suns) {
    if (out[at] === out[at]) continue;
    const u = (x0 + gi * size + 0.5 - cx) / r;
    const dx = ax + (u * rx + down * dx0) * camK;
    const dy = ay + (u * ry + down * dy0) * camK;
    const dz = az + (u * rz + down * dz0) * camK;
    const k = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
    const x = dx * k;
    const y = dy * k;
    const z = dz * k;
    const v = x * ux + y * uy + z * uz;
    const streak = low ? layers(x, y, z, Math.max(1e-9, v - dip)) : 0;
    for (let m = 0; m < suns; m += 1) out[at + m] = glowOf(GLOWS[m], x, y, z, v, streak);
  }
}

/** How strong each sun's glow is on the cell being drawn: put here, then `lit`. */
export const HERE = new Float64Array(MOST_SUNS);
/** Colour `c` in the glows' steps `key`: four bits a sun. Each sun's colour by how much of the light is its. */
function laid(c: number, key: number): number {
  let [ink, sum, dark] = [0, 0, 1];
  for (let n = 0; n < GLOWS.length; n += 1) {
    const p = (key >>> (n * 4)) & 15;
    if (p === 0) continue;
    const k = p / STEPS;
    sum += k;
    dark *= 1 - k;
    ink = sum === k ? GLOWS[n].ramp[p] : over(ink, GLOWS[n].ramp[p], k / sum);
  }
  return sum === 0 ? c : over(c, ink, 1 - dark);
}
/** Colour `c` in the glows HERE, its cell's dither `bayer`. */
export function lit(c: number, bayer: number): number {
  const off = 0.5 + (bayer - 0.47) * soft;
  let key = 0;
  for (let n = 0; n < GLOWS.length; n += 1) key |= Math.min(STEPS, (HERE[n] * STEPS + off) | 0) << (n * 4);
  return laid(c, key);
}
/** Colours laid already, by colour and steps (a place each, the last to come there), four numbers a place: its glows' steps (0: none yet), what it was, and what came of the two. A sky has few of them, over and over. */
const LAID = new Int32Array(512 * 4);
const placeOf = (c: number, key: number): number => (Math.imul(c ^ (key << 19) ^ key, 0x9e3779b1) >>> 23) << 2;
/** `laid`, from there. */
function laidOnce(c: number, key: number): number {
  const at = placeOf(c, key);
  if (LAID[at] !== key || LAID[at + 1] !== (c | 0)) {
    LAID[at] = key;
    LAID[at + 1] = c;
    LAID[at + 2] = laid(c >>> 0, key);
  }
  return LAID[at + 2];
}
/** What a cell's dither adds to its steps, by its place in the dither. */
const OFFS = Float64Array.from(BAYER4, (bayer) => 0.5 + (bayer - 0.47) * soft);
/** How much of a step is dithered in this picture (`SECOND_SKY`). */
function softBy(on: boolean): void {
  const now = on ? SOFT.all : SOFT.was;
  if (now === soft) return;
  soft = now;
  for (let d = 0; d < 16; d += 1) OFFS[d] = 0.5 + (BAYER4[d] - 0.47) * soft;
}
/** The sky of a row of blocks that is all its own (nothing shows through it), by block. */
export type PlainSky = { is: Uint8Array; one: Int32Array; two: Int32Array; from: Float64Array };
/**
 * A plain sky has some hundreds of inks, each in many cells, and nearly all of them in the next picture too: each gets a number, and a row of this table: what comes of it in each step of the glows (four bits a
 * sun, two suns at the most; 0: not known yet). (Told by its number a cell has its colour at one look; asked for by colour and steps it took three.)
 */
const SHADE = new Int32Array(1 << 18);
/** Its rows with one sun, and with two. */
const MOST_SHADES = [0, 4096, 1024];
const SHADE_INK = new Int32Array(4096);
/** Where an ink's number is (one more than it; 0: nobody's): by the ink, and on from there. */
const SHADE_AT = new Uint16Array(8192);
let shades = 0;
/** The row of the table that is ink `c`'s, made if there is none; `bits` a row's length (4 a sun). */
function shadeOf(c: number, bits: number): number {
  let k = Math.imul(c, 0x9e3779b1) >>> 19;
  while (SHADE_AT[k] !== 0) {
    const n = SHADE_AT[k] - 1;
    if (SHADE_INK[n] === c) return n << bits;
    k = (k + 1) & 8191;
  }
  const n = shades;
  shades += 1;
  SHADE_AT[k] = shades;
  SHADE_INK[n] = c;
  SHADE.fill(0, n << bits, (n + 1) << bits);
  return n << bits;
}
function shadeless(): void {
  shades = 0;
  SHADE_AT.fill(0);
}
/** (Whole numbers with a sign, all of these: an ink over 2 ** 31 goes through floating point and back for every cell it is asked for.) */
function shaded(at: number, bits: number): number {
  const c = laid(SHADE_INK[at >> bits] >>> 0, at & ((1 << bits) - 1)) | 0;
  SHADE[at] = c;
  return c;
}
/** The dither's sixteen levels in whole numbers: `BAYER4[d] >= turns` is `LEVELS[d] >= turns * 16 - 0.5`. */
const LEVELS = Int32Array.from(BAYER4, (bayer) => Math.round(bayer * 16 - 0.5));
/**
 * Cells of sky, in their suns' glows: a run of blocks `size` cells wide, their rows `ys` to `ye`, from cell `x` on to `xe` at the most. `net`: the glows at each block's upper corners, one number a
 * sun, from `at` on, and at its lower ones from `under` on. `wide`: over how many blocks, from every so-manieth on, the glows go in one straight line: those are laid at one go, whatever
 * their sky is; `straight`: which of those they do go so in (null: all). No sun's core is in them (`nearRows`). `plain`: the blocks whose sky is not in the picture yet (3 in `plain.is`, from `bi` on), and what it is: its two colours and from which dither on a cell is of
 * the second.
 */
export function litRows(pixels: Uint32Array, width: number, ys: number, ye: number, x: number, xe: number, size: number, net: Float32Array, at: number, under: number, plain: PlainSky, bi: number, wide: number, straight: Uint8Array | null): void {
  const suns = GLOWS.length;
  const most = STEPS;
  const offs = OFFS;
  const levels = LEVELS;
  const known = SHADE;
  const is = plain.is;
  const ones = plain.one;
  const twos = plain.two;
  const froms = plain.from;
  const first = FIRST_OF;
  const second = SECOND_OF;
  const turn = TURN_OF;
  const bits = suns * 4;
  let blocks = 1;
  for (let xs = x; xs <= xe; xs += size * blocks, at += suns * blocks, under += suns * blocks, bi += blocks) {
    // (Taken one by one, all of these: several at once through a list costs more in here than the cells do.)
    const later = suns < 3 && is[bi] === 3;
    blocks = 1;
    if (later && bi % wide === 0 && xs + size * wide - 1 <= xe && (straight === null || straight[bi / wide] === 1)) {
      while (blocks < wide && is[bi + blocks] === 3) blocks += 1;
      if (blocks < wide) blocks = 1;
    }
    // (Three blocks of four are as the one before.)
    let alike = later;
    if (later) {
      if (shades + 2 * wide > MOST_SHADES[suns]) shadeless();
      for (let k = 0; k < blocks; k += 1) {
        const one = ones[bi + k];
        const two = twos[bi + k];
        first[k] = k > 0 && one === ones[bi + k - 1] ? first[k - 1] : shadeOf(one, bits);
        second[k] = one === two ? first[k] : k > 0 && two === twos[bi + k - 1] ? second[k - 1] : shadeOf(two, bits);
        turn[k] = Math.round(froms[bi + k] * 16 - 0.5);
        if (k > 0 && (first[k] !== first[0] || second[k] !== second[0] || turn[k] !== turn[0])) alike = false;
      }
    }
    const next = suns * blocks;
    const per = STEPS / (size * blocks);
    const a00 = net[at];
    const a10 = net[at + next];
    const a01 = net[under];
    const a11 = net[under + next];
    for (let y = ys; y <= ye; y += 1) {
      const part = (y - ys) / size;
      const row = (y & 3) << 2;
      let i = y * width + xs;
      const left = a00 + (a01 - a00) * part;
      let a = left * STEPS;
      const da = (a10 + (a11 - a10) * part - left) * per;
      if (suns === 1) {
        // (One sun, as nearly every world has: the same, with nothing asked about another.)
        if (alike && blocks > 1) {
          // (A run of one plain sky: the dither's four columns side by side, each with its own row of colours, nothing asked again from cell to cell.)
          const one = first[0];
          const two = second[0];
          const turns = turn[0];
          const d0 = (xs & 3) + row;
          const d1 = ((xs + 1) & 3) + row;
          const d2 = ((xs + 2) & 3) + row;
          const d3 = ((xs + 3) & 3) + row;
          const o0 = offs[d0];
          const o1 = offs[d1];
          const o2 = offs[d2];
          const o3 = offs[d3];
          const b0 = levels[d0] >= turns ? two : one;
          const b1 = levels[d1] >= turns ? two : one;
          const b2 = levels[d2] >= turns ? two : one;
          const b3 = levels[d3] >= turns ? two : one;
          for (const stop = i + size * blocks; i < stop; i += 4) {
            const k0 = (a + o0) | 0;
            a += da;
            const k1 = (a + o1) | 0;
            a += da;
            const k2 = (a + o2) | 0;
            a += da;
            const k3 = (a + o3) | 0;
            a += da;
            const p0 = b0 + (k0 > most ? most : k0);
            const p1 = b1 + (k1 > most ? most : k1);
            const p2 = b2 + (k2 > most ? most : k2);
            const p3 = b3 + (k3 > most ? most : k3);
            let c0 = known[p0];
            let c1 = known[p1];
            let c2 = known[p2];
            let c3 = known[p3];
            if (c0 === 0) c0 = shaded(p0, bits);
            if (c1 === 0) c1 = shaded(p1, bits);
            if (c2 === 0) c2 = shaded(p2, bits);
            if (c3 === 0) c3 = shaded(p3, bits);
            pixels[i] = c0;
            pixels[i + 1] = c1;
            pixels[i + 2] = c2;
            pixels[i + 3] = c3;
          }
          continue;
        }
        if (later) {
          for (let k = 0, q = xs; k < blocks; k += 1) {
            const one = first[k];
            const two = second[k];
            const turns = turn[k];
            const stop = q + size <= xe ? q + size : xe + 1;
            for (; q < stop; q += 1, i += 1, a += da) {
              const d = (q & 3) + row;
              const key = (a + offs[d]) | 0;
              const place = (levels[d] >= turns ? two : one) + (key > most ? most : key);
              let c = known[place];
              if (c === 0) c = shaded(place, bits);
              pixels[i] = c;
            }
          }
          continue;
        }
        const end = xs + size - 1 < xe ? xs + size - 1 : xe;
        const plainHere = is[bi] === 3;
        for (let q = xs; q <= end; q += 1, i += 1, a += da) {
          const d = (q & 3) + row;
          let key = (a + offs[d]) | 0;
          if (key > STEPS) key = STEPS;
          const c = plainHere ? (BAYER4[d] >= froms[bi] ? twos[bi] : ones[bi]) : pixels[i] | 0;
          pixels[i] = key === 0 ? c : laidOnce(c, key);
        }
        continue;
      }
      const other = net[at + 1] + (net[under + 1] - net[at + 1]) * part;
      let b = other * STEPS;
      const db = (net[at + next + 1] + (net[under + next + 1] - net[at + next + 1]) * part - other) * per;
      if (later) {
        for (let k = 0, q = xs; k < blocks; k += 1) {
          const one = first[k];
          const two = second[k];
          const turns = turn[k];
          const stop = q + size <= xe ? q + size : xe + 1;
          for (; q < stop; q += 1, i += 1, a += da, b += db) {
            const d = (q & 3) + row;
            const off = offs[d];
            const key = (a + off) | 0;
            const p = (b + off) | 0;
            const place = (levels[d] >= turns ? two : one) + (key > most ? most : key) + ((p > most ? most : p) << 4);
            let c = known[place];
            if (c === 0) c = shaded(place, bits);
            pixels[i] = c;
          }
        }
        continue;
      }
      const third = suns > 2 ? net[at + 2] + (net[under + 2] - net[at + 2]) * part : 0;
      const beyond = suns > 2 ? net[at + next + 2] + (net[under + next + 2] - net[at + next + 2]) * part - third : 0;
      const end = xs + size - 1 < xe ? xs + size - 1 : xe;
      const plainHere = is[bi] === 3;
      for (let q = xs; q <= end; q += 1, i += 1) {
        const d = (q & 3) + row;
        const off = offs[d];
        let key = (a + off) | 0;
        if (key > STEPS) key = STEPS;
        a += da;
        const p = (b + off) | 0;
        key |= (p > STEPS ? STEPS : p) << 4;
        b += db;
        if (suns > 2) key |= Math.min(STEPS, ((third + (beyond * (q - xs)) / size) * STEPS + off) | 0) << 8;
        const c = plainHere ? (BAYER4[d] >= froms[bi] ? twos[bi] : ones[bi]) : pixels[i] | 0;
        pixels[i] = key === 0 ? c : laidOnce(c, key);
      }
    }
  }
}
/** The blocks of one straight line in hand (`litRows`): each one's two rows of SHADE, and from which level of the dither on it is the second. */
const FIRST_OF = new Int32Array(16);
const SECOND_OF = new Int32Array(16);
const TURN_OF = new Int32Array(16);
/**
 * One cell of sky, its colour `c` and its place in the dither `d`: in the glows `t` of the way from `k`'s numbers at `at` to the next ones there, and the core of each of `cores` (`coresNear`) as it is at
 * the cell's own place on the screen (`u`, `v`).
 */
export function litNear(c: number, d: number, k: Float64Array, at: number, t: number, cores: number, u: number, v: number): number {
  const suns = GLOWS.length;
  let key = 0;
  for (let n = 0; n < suns; n += 1) {
    const from = k[at + n];
    let glow = from + (k[at + suns + n] - from) * t;
    if ((cores >>> n) & 1) glow = nearGlow(GLOWS[n], glow, u, v);
    const p = (glow * STEPS + OFFS[d]) | 0;
    key |= (p > STEPS ? STEPS : p) << (n * 4);
  }
  return key === 0 ? c : laidOnce(c, key);
}
/**
 * A block of sky a sun's core reaches into (`cores`: which), its rows `ys` to `ye`, cells `xs` to `xe`: each cell as `litNear` has it. The net's numbers of its corners as in `litRows`; (`cx`, `cy`) the picture's
 * middle and `r` half its height, in cells.
 */
export function nearRows(pixels: Uint32Array, width: number, ys: number, ye: number, xs: number, xe: number, size: number, net: Float32Array, at: number, under: number, plain: PlainSky, bi: number, cores: number, cx: number, cy: number, r: number): void {
  const suns = GLOWS.length;
  const later = plain.is[bi] === 3;
  const one = plain.one[bi];
  const two = plain.two[bi];
  const turns = plain.from[bi];
  for (let n = 0; n < suns; n += 1) {
    const g = GLOWS[n];
    const core = ((cores >>> n) & 1) === 1;
    const left = net[at + n];
    const right = net[at + suns + n];
    const [down, down1] = [(net[under + n] - left) / size, (net[under + suns + n] - right) / size];
    for (let y = ys, o = 0; y <= ye; y += 1) {
      const from = left + down * (y - ys);
      const more = right + down1 * (y - ys) - from;
      const v = (y + 0.5 - cy) / r;
      const row = (y & 3) << 2;
      for (let x = xs; x <= xe; x += 1, o += 1) {
        let glow = from + (more * (x - xs)) / size;
        if (core) glow = nearGlow(g, glow, (x + 0.5 - cx) / r, v);
        const p = (glow * STEPS + OFFS[(x & 3) + row]) | 0;
        NEAR_KEY[o] = (n === 0 ? 0 : NEAR_KEY[o]) | ((p > STEPS ? STEPS : p) << (n * 4));
      }
    }
  }
  for (let y = ys, o = 0; y <= ye; y += 1) for (let x = xs, i = y * width + xs; x <= xe; x += 1, i += 1, o += 1) {
    const c = later ? (BAYER4[(x & 3) + ((y & 3) << 2)] >= turns ? two : one) : pixels[i] | 0;
    const key = NEAR_KEY[o];
    pixels[i] = key === 0 ? c : laidOnce(c, key);
  }
}
const NEAR_KEY = new Int32Array(64);
/** The sky cells of a block on the line between the ground and the sky (`which`: a bit each, row by row), where no sun's core reaches: each as `litNear` has it. The net's numbers as in `litRows`. */
export function litSome(pixels: Uint32Array, width: number, xs: number, ys: number, size: number, which: number, net: Float32Array, at: number, under: number): void {
  const suns = GLOWS.length;
  for (let j = 0; j < size; j += 1) {
    const fv = j / size;
    const row = ((ys + j) & 3) << 2;
    for (let i = 0; i < size; i += 1) {
      if (((which >>> (j * size + i)) & 1) === 0) continue;
      const t = i / size;
      const off = OFFS[((xs + i) & 3) + row];
      let key = 0;
      for (let n = 0; n < suns; n += 1) {
        const left = net[at + n] + (net[under + n] - net[at + n]) * fv;
        const right = net[at + suns + n] + (net[under + suns + n] - net[at + suns + n]) * fv;
        const p = ((left + (right - left) * t) * STEPS + off) | 0;
        key |= (p > STEPS ? STEPS : p) << (n * 4);
      }
      if (key === 0) continue;
      const cell = (ys + j) * width + xs + i;
      pixels[cell] = laidOnce(pixels[cell] | 0, key);
    }
  }
}
/** The way of the cell in hand, in the facing frame (`nearGlow`). */
const CAM = new Float64Array(9);
/** How far from a sun its glow is worked out for every cell (the square of it, in its core's widths). */
const POINT = 2;
/** A sun's glow at the place (u, v) of the screen, `glow` by the net. At the sun itself the glow comes to a point, which lies between the net's places: there it is worked out, and its core over it. */
function nearGlow(g: Glow, glow: number, u: number, v: number): number {
  const k = 1 / Math.sqrt(1 + (u * u + v * v) * LOOK.wide);
  // (Three of the core's widths off and more there is nothing of it: a five-hundredth of a step.)
  const out = (2 - 2 * (g.ahead + u * g.right + v * g.down) * k) / (g.coreBy * g.coreBy);
  if (out >= 9) return glow;
  const rest = 1 - g.litCore * g.core * Math.exp(-out);
  if (out > POINT) return 1 - (1 - glow) * rest;
  const x = (CAM[6] + u * CAM[0] + v * CAM[3]) * k;
  const y = (CAM[7] + u * CAM[1] + v * CAM[4]) * k;
  const z = (CAM[8] + u * CAM[2] + v * CAM[5]) * k;
  const up = x * LOOK.ux + y * LOOK.uy + z * LOOK.uz;
  return 1 - (1 - glowOf(g, x, y, z, up, g.low > 0 ? layers(x, y, z, up - LOOK.dip) : 0)) * rest;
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
/** The clouds' inks (`id`, under FIRE_INKS), each by the steps of the fire on it (nine a sun), two numbers a place: the ink it was (0: not known yet), and what came of it. */
const FIRE_INKS = 16;
const FIRED = new Int32Array(FIRE_INKS * 9 ** MOST_SUNS * 2);
/** How many tones a cloud has (globe.ts DECK_TONES), and for each sun and tone how much of its glow comes through as steps of fire: a low one sets its underside alight, a high one its edge. */
const TONES = 4;
const COMES = new Float64Array(MOST_SUNS * TONES);
function cloudFrame(): void {
  GLOWS.forEach((g, n) => {
    for (let tone = 0; tone < TONES; tone += 1) COMES[n * TONES + tone] = 8 * (0.45 + 0.55 * g.low) * (1 - ((0.6 - 0.35 * g.low) * tone) / TONES);
  });
}
/** A cloud's ink `c`, the `id`th of them, of tone `tone`, before its suns' glows (no core): between `k` from `at` on and the next place there, `t` of the way; `d` the cell's place in the dither. */
export function alight(c: number, id: number, tone: number, k: Float64Array, at: number, t: number, d: number): number {
  const suns = GLOWS.length;
  const off = OFFS[d];
  let key = id;
  for (let n = 0; n < suns; n += 1) {
    const from = k[at + n];
    const p = ((from + (k[at + suns + n] - from) * t) * COMES[n * TONES + tone] + off) | 0;
    key = (key * 9 + (p > 8 ? 8 : p)) | 0;
  }
  const place = key << 1;
  return FIRED[place] === (c | 0) ? FIRED[place + 1] : fire(c, key);
}
/** Each sun's glow at a block's edge, in steps of fire but for the cloud's tone, and how much more by the cell (`fireRows`). */
const FIRE_FROM = new Float64Array(MOST_SUNS);
const FIRE_STEP = new Float64Array(MOST_SUNS);
/**
 * Clouds before their sky, `alight`: a run of blocks `size` cells wide, their rows `ys` to `ye`, from cell `x` to `xe`. `deck`: how thick they are at the blocks' upper corners, from `up` on, and at the lower
 * ones from `low` on, `per` tones to one of it. `far`, from `bi` on: how much of the horizon's haze is in each block's; their `inks`, four hazes a tone. `net`: the glows
 * at the same corners, a number a sun.
 */
export function fireRows(pixels: Uint32Array, width: number, ys: number, ye: number, x: number, xe: number, size: number, deck: Float32Array, up: number, low: number, per: number, far: Float64Array, bi: number, inks: Uint32Array, net: Float32Array): void {
  const suns = GLOWS.length;
  const from = FIRE_FROM;
  const step = FIRE_STEP;
  const fired = FIRED;
  const comes = COMES;
  const offs = OFFS;
  const dither = BAYER4;
  const most = TONES;
  for (let xs = x; xs <= xe; xs += size, up += 1, low += 1, bi += 1) {
    const d00 = deck[up];
    const d10 = deck[up + 1];
    const d01 = deck[low];
    const d11 = deck[low + 1];
    const haze = far[bi];
    const many = xs + size - 1 <= xe ? size : xe - xs + 1;
    for (let y = ys; y <= ye; y += 1) {
      const part = (y - ys) / size;
      const left = (d00 + (d01 - d00) * part) * per;
      const by = ((d10 + (d11 - d10) * part) * per - left) / size;
      // (Its thinnest dither and its thickest end give no cloud: nothing of it on this row.)
      if (left < CLOUD_NONE && left + by * size < CLOUD_NONE) continue;
      const row = (y & 3) << 2;
      for (let n = 0; n < suns; n += 1) {
        const a = up * suns + n;
        const b = low * suns + n;
        const glow = net[a] + (net[b] - net[a]) * part;
        from[n] = glow;
        step[n] = (net[a + suns] + (net[b + suns] - net[a + suns]) * part - glow) / size;
      }
      const i = y * width + xs;
      if (suns === 1) {
        // (One sun, as nearly every world has.)
        const glow = from[0];
        const more = step[0];
        if (left >= most && left + by * size >= most) {
          // (Thick from end to end: one tone.)
          const through = comes[most - 1];
          for (let j = 0; j < many; j += 1) {
            const d = ((xs + j) & 3) + row;
            const id = (most - 1) * 4 + ((haze + dither[d]) | 0);
            const p = ((glow + more * j) * through + offs[d]) | 0;
            const place = (id * 9 + (p > 8 ? 8 : p)) << 1;
            pixels[i + j] = fired[place] === (inks[id] | 0) ? fired[place + 1] : fire(inks[id], place >> 1);
          }
          continue;
        }
        for (let j = 0; j < many; j += 1) {
          const d = ((xs + j) & 3) + row;
          const bayer = dither[d];
          const t = left + by * j + bayer;
          if (t < 1) continue;
          const tone = t >= most ? most - 1 : (t | 0) - 1;
          const id = tone * 4 + ((haze + bayer) | 0);
          const p = ((glow + more * j) * comes[tone] + offs[d]) | 0;
          const key = id * 9 + (p > 8 ? 8 : p);
          const place = key << 1;
          pixels[i + j] = fired[place] === (inks[id] | 0) ? fired[place + 1] : fire(inks[id], key);
        }
        continue;
      }
      for (let j = 0; j < many; j += 1) {
        const d = ((xs + j) & 3) + row;
        const t = left + by * j + BAYER4[d];
        if (t < 1) continue;
        const tone = t >= TONES ? TONES - 1 : (t | 0) - 1;
        const id = tone * 4 + ((haze + BAYER4[d]) | 0);
        let key = id;
        for (let n = 0; n < suns; n += 1) {
          const p = ((from[n] + step[n] * j) * COMES[n * TONES + tone] + OFFS[d]) | 0;
          key = (key * 9 + (p > 8 ? 8 : p)) | 0;
        }
        const place = key << 1;
        pixels[i + j] = fired[place] === (inks[id] | 0) ? fired[place + 1] : fire(inks[id], key);
      }
    }
  }
}
/**
 * All the clouds before a row of blocks' sky, `from` to `to`, whose corners' numbers begin at `up` and `low`: which blocks have any is asked once a corner. `heights`: how far up the sky each corner is. `cores`: the blocks a sun's core
 * reaches into, left to whoever called (null: none).
 */
export function fireRow(pixels: Uint32Array, width: number, ys: number, ye: number, x0: number, x1: number, size: number, deck: Float32Array, heights: ArrayLike<number>, up: number, low: number, least: number, per: number, hazes: number, far: Float64Array, from: number, to: number, inks: Uint32Array, net: Float32Array, cores: Uint8Array | null): void {
  let start = -1;
  let was = deck[up + from] >= least || deck[low + from] >= least;
  for (let bi = from; bi <= to; bi += 1) {
    const now = deck[up + bi + 1] >= least || deck[low + bi + 1] >= least;
    if ((was || now) && (cores === null || cores[bi] === 0)) {
      if (start < 0) start = bi;
      const a = (heights[up + bi] + heights[up + bi + 1] + heights[low + bi] + heights[low + bi + 1]) * 0.25;
      const l = 1 - (a < 0 ? 0 : a > 1 ? 1 : a);
      far[bi] = l * l * l * hazes;
    } else if (start >= 0) {
      fireRows(pixels, width, ys, ye, x0 + start * size, Math.min(x1, x0 + bi * size - 1), size, deck, up + start, low + start, per, far, start, inks, net);
      start = -1;
    }
    was = now;
  }
  if (start >= 0) fireRows(pixels, width, ys, ye, x0 + start * size, Math.min(x1, x0 + (to + 1) * size - 1), size, deck, up + start, low + start, per, far, start, inks, net);
}
/** Thinner than this (in tones) a cloud reaches no cell: the highest place of the dither is 31 of 32. */
const CLOUD_NONE = 1 / 32;
/** ...worked out: an ink with each sun's fire over it, in turn. */
function fire(c: number, key: number): number {
  let ink = c >>> 0;
  for (let n = 0; n < GLOWS.length; n += 1) {
    const p = Math.floor(key / 9 ** (GLOWS.length - 1 - n)) % 9;
    if (p > 0) ink = over(ink, GLOWS[n].fire, p / 8);
  }
  FIRED[key * 2] = c;
  FIRED[key * 2 + 1] = ink;
  return ink | 0;
}
/** A cloud before a sun itself (`k` its core: `coreAt`): thin, it hardly dims it; thick, a pale place shows where it is. */
export function burning(c: number, k: number, n: number, thick: number, bayer: number): number {
  const t = k * (1 - 0.62 * thick);
  const p = Math.min(STEPS, (t * STEPS + 0.5 + (bayer - 0.47) * soft) | 0);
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
