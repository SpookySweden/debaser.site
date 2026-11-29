import { dye, mix, pixel, wheel, type Engine, type EngineEnv, type Palette, DYES } from '../engine';
import type { Values } from '../knobs';
import { line } from '../starfield/sim';
import {
  aimCamera,
  makeUniverse,
  newCamera,
  placeOnOrbit,
  pointOnEllipse,
  project,
  seeded,
  NEAR_PLANE,
  MOST_SYSTEMS,
  type Camera,
  type Projected,
  type StarSystem,
  type Vec,
} from './universe';

/**
 * STARFIELDPLUS (SPEC-backgrounds.md, "STARFIELDPLUS"): a universe (Luke, 2026-11-29: "instead of things rushing past make it
 * a universe with planets and systems that orbit"), a background of its own beside STARFIELD, which stays as it was. Star systems sit in a thick cloud (`./universe.ts`); each sun's planets go round it on real
 * orbits, moons round the bigger planets; the camera drifts slowly through the cloud on its own, so systems come near, show
 * their dotted orbits and pass. Behind it all the old screensaver's sky: faint far stars that twinkle.
 *
 * Still the site's own pixel style: one dot is a cell of the grid (GRID), suns are discs with a dithered glow, planets are
 * discs lit on the side that faces their sun, orbits and rings are dotted lines, all in the site's dyes. Nothing of any game
 * is copied: the ideas (real orbits, gravity, flying to a system) are Universe Sandbox's, the look is this site's.
 *
 * A press on the empty sky is a warp jump: two seconds of rushing along the way, the suns streaking.
 */

const num = (values: Values, key: string): number => values[key] as number;

/**
 * The far stars are scattered all round the sky, and about one in twelve is in view at a time: FAR STARS counts what you see
 * round you, so each one it asks for is this many round the whole sky (the old screensaver's 200 stars were all in view).
 */
const ALL_ROUND = 8;
/** How many far stars there can be, all round. */
export const MOST_STARS = 1200 * ALL_ROUND;
/** How long a warp jump lasts, in seconds. */
export const HYPER_SECONDS = 2;
/** Farther than this nothing of the universe is drawn (the far stars are drawn at any distance: they have none). */
const FAR = 1100;
/** Most things one step can draw: every sun, planet and moon there is. */
const MOST_DRAWN = 3200;

export type StarState = {
  w: number;
  h: number;
  systems: StarSystem[];
  camera: Camera;
  /** The universe's own time, in seconds: where every body is on its orbit. */
  t: number;
  /** How far along its slow loop the camera has drifted, and how far its gaze has turned (SPIN). */
  along: number;
  gaze: number;
  /** Seconds of warp jump left. */
  hyper: number;
  /** The far stars: a direction each (unit), a colour and a flicker of its own. */
  stars: Float32Array;
  starTone: Float32Array;
  /** Each sun's place on the screen last step (NaN when it was not on it), for the streaks of a warp jump. */
  lastX: Float32Array;
  lastY: Float32Array;
  /** What is in view, for the window's strips. */
  systemsInView: number;
  bodiesInView: number;
  /**
   * RUSH (step 2): flying, not drifting. The camera's own place and heading while rushing, and how fast it goes now (units a
   * second, eased toward what SPEED asks: the build-up and the slow-down). `rushing` is whether the last step was RUSH, so the
   * flight picks up from wherever the drift left the camera.
   */
  rushing: boolean;
  velocity: number;
  /** The near dust: places in a box round the camera (wrapped as it flies), and where each was on the screen last step. */
  dust: Float32Array;
  dustX: Float32Array;
  dustY: Float32Array;
  /** Where the camera was last step, to tell a speck that wrapped round the box (no streak) from one that flew past. */
  lastCamera: Vec;
};

/** How much near dust there can be (DUST at 100), all round: about one speck in thirteen is in view. */
export const MOST_DUST = 3000;
/** The box of dust round the camera: this wide each way. */
const DUST_BOX = 46;
/** In RUSH the cosmos has no end: the universe repeats every this far across, and every `REPEAT_UP` up and down. */
export const REPEAT = 900;
const REPEAT_UP = 300;
/** The fastest RUSH, in units a second (a system every second or so). */
export const TOP_SPEED = 140;

/** The one universe, made once for the page and shared by every state (it never changes; only the time does). */
let universe: StarSystem[] | null = null;
const theUniverse = () => (universe ??= makeUniverse());

export function newStars(w: number, h: number): StarState {
  const random = seeded(77);
  const stars = new Float32Array(MOST_STARS * 3);
  const starTone = new Float32Array(MOST_STARS);
  for (let n = 0; n < MOST_STARS; n += 1) {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    stars[n * 3] = r * Math.cos(turn);
    stars[n * 3 + 1] = z;
    stars[n * 3 + 2] = r * Math.sin(turn);
    starTone[n] = random();
  }
  const state: StarState = {
    w,
    h,
    systems: theUniverse(),
    camera: newCamera(),
    t: 0,
    along: 0.6,
    gaze: 0,
    hyper: 0,
    stars,
    starTone,
    lastX: new Float32Array(MOST_SYSTEMS).fill(Number.NaN),
    lastY: new Float32Array(MOST_SYSTEMS).fill(Number.NaN),
    systemsInView: 0,
    bodiesInView: 0,
    rushing: false,
    velocity: 0,
    dust: new Float32Array(MOST_DUST * 3).map(() => (random() - 0.5) * DUST_BOX),
    dustX: new Float32Array(MOST_DUST).fill(Number.NaN),
    dustY: new Float32Array(MOST_DUST).fill(Number.NaN),
    lastCamera: { x: 0, y: 0, z: 0 },
  };
  placeCamera(state);
  return state;
}

/** Whether the camera flies (RUSH) rather than drifts. */
export const rushMode = (values: Values): boolean => values.mode === 'rush';

/** A number brought within half a span either side of nothing (where a repeating thing is nearest). */
const wrap = (value: number, span: number): number => value - span * Math.round(value / span);

/**
 * RUSH: the camera flies on along its heading at the eased speed. SPEED asks how fast, REVERSE flies backwards, STEER turns
 * toward the pointer, LOOK AROUND turns the heading slowly, and the flight wanders a little on its own so the same systems are
 * not met in the same order.
 */
function fly(state: StarState, values: Values, env: EngineEnv, dt: number): void {
  const { camera } = state;
  if (!state.rushing) {
    // Picked up from wherever the drift left the camera, at the drift's own speed.
    state.rushing = true;
    state.velocity = (num(values, 'drift') / 100) * 30;
  }
  const wanted = (num(values, 'speed') / 100) * TOP_SPEED * (1 + 4 * warpOf(state.hyper)) * (values.reverse === true ? -1 : 1);
  // The build-up and the slow-down: about a second and a half to reach what is asked.
  state.velocity += (wanted - state.velocity) * Math.min(1, dt * 1.4);
  let turn = (num(values, 'spin') / 100) * 0.3 + Math.sin(state.t * 0.05) * 0.04;
  let lift = Math.sin(state.t * 0.037 + 1) * 0.02 - camera.pitch * 0.15;
  if (values.steer === true && env.pointer !== null) {
    turn += ((env.pointer.x - state.w / 2) / (state.w / 2)) * 0.7;
    lift -= ((env.pointer.y - state.h / 2) / (state.h / 2)) * 0.5;
  }
  camera.yaw += turn * dt;
  camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + lift * dt));
  aimCamera(camera);
  camera.x += camera.fx * state.velocity * dt;
  camera.y += camera.fy * state.velocity * dt;
  camera.z += camera.fz * state.velocity * dt;
  // The lens widens as the speed builds: the feel of pulling away.
  camera.focal = Math.max(state.w, state.h) * 0.55 * (1 - 0.3 * Math.min(1, Math.abs(state.velocity) / TOP_SPEED));
}

/** The loop the camera drifts round: a wandering ring through the cloud, rising and dipping. */
const LOOP = 240;

/** Where the camera is for how far along its loop it has drifted, looking along the way it goes (turned by SPIN). */
function placeCamera(state: StarState): void {
  const { camera, along } = state;
  const ring = LOOP + 70 * Math.sin(along * 0.6);
  camera.x = ring * Math.cos(along);
  camera.z = ring * Math.sin(along);
  camera.y = 18 * Math.sin(along * 1.7);
  // The way it goes, a little ahead.
  const ahead = along + 0.02;
  const ringAhead = LOOP + 70 * Math.sin(ahead * 0.6);
  const [tx, tz] = [ringAhead * Math.cos(ahead) - camera.x, ringAhead * Math.sin(ahead) - camera.z];
  camera.yaw = Math.atan2(tx, tz) + 0.35 + state.gaze;
  camera.pitch = -0.1 + 0.08 * Math.sin(along * 0.9);
  camera.focal = Math.max(state.w, state.h) * 0.55;
  aimCamera(camera);
}

/** How fast the warp jump is going: up quickly, then easing off. */
export function warpOf(hyper: number): number {
  if (hyper <= 0) return 0;
  const gone = HYPER_SECONDS - hyper;
  return Math.min(1, gone / 0.35) * Math.min(1, hyper / 0.9);
}

/** One step: a sixtieth of a second of the universe's own time, stretched by TIME. */
export function stepStars(state: StarState, values: Values, env: EngineEnv): void {
  state.w = env.w;
  state.h = env.h;
  const dt = (1 / 60) * num(values, 'time');
  state.t += dt;
  state.hyper = Math.max(0, state.hyper - 1 / 60);
  state.lastCamera.x = state.camera.x;
  state.lastCamera.y = state.camera.y;
  state.lastCamera.z = state.camera.z;
  if (rushMode(values)) {
    fly(state, values, env, dt);
    return;
  }
  if (state.rushing) {
    // Back to drifting: the drift's loop takes up from where it was, its streaks not drawn across the jump.
    state.rushing = false;
    state.lastX.fill(Number.NaN);
    state.dustX.fill(Number.NaN);
  }
  // DRIFT: up to 30 units a second along the loop; a warp jump is ten times that at its height.
  const speed = (num(values, 'drift') / 100) * 30 * (1 + 12 * warpOf(state.hyper));
  state.velocity = speed;
  state.along += (speed * dt) / LOOP;
  state.gaze += (num(values, 'spin') / 100) * 0.25 * dt;
  placeCamera(state);
}

/** A warp jump. */
export function starsPress(state: StarState): void {
  state.hyper = HYPER_SECONDS;
}

/** A press on the bare background: a warp jump. */
export function pressSky(state: StarState): void {
  starsPress(state);
}

/* ================================================================== drawing */

type DyeName = (typeof DYES)[number];

/** Suns by heat, cool to hot; planets; and the other sets COLOURS offers. */
const SUN_HEAT: readonly DyeName[] = ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'];
const PLANET_DYES: readonly DyeName[] = ['mint', 'light-blue', 'salmon', 'tangerine', 'ash', 'orchid', 'daffodil', 'coral'];
const SETS: Readonly<Record<string, readonly DyeName[]>> = {
  white: ['white'],
  dyes: ['white', 'daffodil', 'light-blue', 'brilliant-pink', 'mint'],
  warm: ['vellum', 'daffodil', 'tangerine', 'salmon'],
};

/** A 4 x 4 ordered dither: which cells of a faint glow are lit. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

function dot(pixels: Uint32Array, w: number, h: number, x: number, y: number, size: number, colour: number): void {
  const [x0, y0] = [Math.round(x), Math.round(y)];
  for (let dy = 0; dy < size; dy += 1) {
    for (let dx = 0; dx < size; dx += 1) {
      const [px, py] = [x0 + dx, y0 + dy];
      if (px >= 0 && px < w && py >= 0 && py < h) pixels[py * w + px] = colour;
    }
  }
}


/** A sun: a solid disc, and round it a glow that thins out in an ordered dither. Glow only lands on empty cells. */
function sunDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, glow: number, colour: number, core: number): void {
  const outer = Math.min(220, r * (1.6 + glow * 2.4) + glow * 3);
  const x0 = Math.max(0, Math.floor(cx - outer));
  const x1 = Math.min(w - 1, Math.ceil(cx + outer));
  const y0 = Math.max(0, Math.floor(cy - outer));
  const y1 = Math.min(h - 1, Math.ceil(cy + outer));
  const black = pixel(0, 0, 0);
  const rr = r * r;
  const inner = (r * 0.55) ** 2;
  for (let y = y0; y <= y1; y += 1) {
    const ddy = y + 0.5 - cy;
    for (let x = x0; x <= x1; x += 1) {
      const ddx = x + 0.5 - cx;
      const d2 = ddx * ddx + ddy * ddy;
      const i = y * w + x;
      if (d2 <= rr) {
        pixels[i] = d2 <= inner ? core : colour;
        continue;
      }
      if (glow <= 0 || pixels[i] !== 0) continue;
      const d = Math.sqrt(d2);
      if (d >= outer) continue;
      const k = (1 - (d - r) / (outer - r)) ** 2;
      if (k > BAYER[(x & 3) + ((y & 3) << 2)] * 1.15) pixels[i] = mix(black, colour, 0.18 + k * 0.5);
    }
  }
}

/**
 * A planet or moon: a disc lit on the side facing its sun (`lx, ly, lz`: toward the sun, in the camera's frame, screen-down
 * positive), the night side dim, the edge between dithered. Under two cells across it is one dot.
 */
function litDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, lz: number, colour: number, night: number): void {
  if (r < 1) {
    // A speck: lit if most of what faces the camera is lit.
    dot(pixels, w, h, cx - 0.5, cy - 0.5, 1, lz < 0.35 ? colour : night);
    return;
  }
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y += 1) {
    const ny = (y + 0.5 - cy) / r;
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x + 0.5 - cx) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      const lit = nx * lx + ny * ly - Math.sqrt(1 - d2) * lz;
      pixels[y * w + x] = lit > 0.12 ? colour : lit > -0.12 && BAYER[(x & 3) + ((y & 3) << 2)] < 0.5 ? colour : night;
    }
  }
}

/** Reused every step: nothing is made anew while drawing. */
const scratch = {
  kind: new Uint8Array(MOST_DRAWN),
  sx: new Float32Array(MOST_DRAWN),
  sy: new Float32Array(MOST_DRAWN),
  depth: new Float32Array(MOST_DRAWN),
  rad: new Float32Array(MOST_DRAWN),
  colour: new Uint32Array(MOST_DRAWN),
  night: new Uint32Array(MOST_DRAWN),
  /** Toward the sun, in the camera's frame (planets and moons). */
  lx: new Float32Array(MOST_DRAWN),
  ly: new Float32Array(MOST_DRAWN),
  lz: new Float32Array(MOST_DRAWN),
  /** Which system and planet, for a ring. -1: no ring. */
  ring: new Int32Array(MOST_DRAWN),
  system: new Int32Array(MOST_DRAWN),
  wx: new Float32Array(MOST_DRAWN),
  wy: new Float32Array(MOST_DRAWN),
  wz: new Float32Array(MOST_DRAWN),
  order: [] as number[],
};
const where: Projected = { sx: 0, sy: 0, depth: 0 };
const at: Vec = { x: 0, y: 0, z: 0 };
const moonAt: Vec = { x: 0, y: 0, z: 0 };

/** The universe as colours: far stars, then dotted orbits, then suns, planets and moons from the farthest to the nearest. */
export function renderStars(state: StarState, values: Values, pixels: Uint32Array, palette: Palette): void {
  const { w, h, camera } = state;
  pixels.fill(0);
  const black = pixel(0, 0, 0);
  const chosen = values.colours as string;
  const set = chosen === 'rainbow' || chosen === 'sky' ? null : (SETS[chosen] ?? SETS.white).map((name) => dye(palette, name));
  const fromSet = (tone: number) => (set === null ? wheel(tone) : set[Math.floor(tone * set.length) % set.length]);
  const sunColour = (heat: number, tone: number) => (chosen === 'sky' ? dye(palette, SUN_HEAT[Math.min(SUN_HEAT.length - 1, Math.floor(heat * SUN_HEAT.length))]) : fromSet(tone));
  const planetColour = (tone: number) => (chosen === 'sky' ? dye(palette, PLANET_DYES[Math.floor(tone * PLANET_DYES.length) % PLANET_DYES.length]) : fromSet(tone));
  const white = dye(palette, 'white');
  const size = 0.5 + 0.5 * num(values, 'size');
  const orbitsShown = num(values, 'orbits') / 100;
  const glow = num(values, 'glow') / 100;
  const twinkle = num(values, 'twinkle') / 100;
  const warp = warpOf(state.hyper);
  const focal = camera.focal;
  const rush = state.rushing;
  // In RUSH the cosmos repeats, so nothing farther than half a repeat is drawn (it fades in before that).
  const far = rush ? REPEAT / 2 : FAR;
  // How strongly things streak: a warp jump, or the speed of a rush; and how long the streaks are (WARP).
  const streak = Math.max(warp, rush ? Math.min(1, Math.abs(state.velocity) / TOP_SPEED) * 0.9 : 0);
  // WARP 0: no streaks, but a warp jump always streaks a little.
  const trail = Math.max((num(values, 'warp') / 100) * 8, warp * 3);

  // The far stars: directions only, so they turn with the camera and never come nearer.
  const starCount = Math.min(MOST_STARS, Math.round(num(values, 'stars')) * ALL_ROUND);
  for (let n = 0; n < starCount; n += 1) {
    const [x, y, z] = [state.stars[n * 3], state.stars[n * 3 + 1], state.stars[n * 3 + 2]];
    const depth = x * camera.fx + y * camera.fy + z * camera.fz;
    if (depth < 0.05) continue;
    const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
    const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const tone = state.starTone[n];
    const flicker = 1 - twinkle * 0.7 * (0.5 + 0.5 * Math.sin(state.t * (3 + tone * 7) + tone * 40));
    const base = chosen === 'sky' ? (tone < 0.8 ? white : dye(palette, SUN_HEAT[Math.floor(tone * 37) % SUN_HEAT.length])) : fromSet(tone);
    pixels[Math.floor(sy) * w + Math.floor(sx)] = mix(black, base, (0.15 + 0.4 * ((tone * 13) % 1)) * flicker);
  }

  drawNebulae(state, values, pixels, palette, rush);

  // The systems: what is near enough and in front is worked out, its orbits dotted in, its bodies listed to be drawn in depth order.
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  const most = Math.round(num(values, 'planets'));
  const moons = values.moons === true;
  let drawn = 0;
  let systemsInView = 0;
  let bodiesInView = 0;
  const s = scratch;
  for (let k = 0; k < count; k += 1) {
    const system = state.systems[k];
    // Where it is: in RUSH the nearest of its repeats, so the cosmos never ends.
    const bx = rush ? camera.x + wrap(system.x - camera.x, REPEAT) : system.x;
    const by = rush ? camera.y + wrap(system.y - camera.y, REPEAT_UP) : system.y;
    const bz = rush ? camera.z + wrap(system.z - camera.z, REPEAT) : system.z;
    project(camera, bx, by, bz, w, h, where);
    const depth = where.depth;
    const reachOnScreen = depth > NEAR_PLANE ? (system.reach * focal) / depth : Infinity;
    // Behind the camera and not reaching round it, or too far: not drawn.
    if (depth < -system.reach || depth > far) {
      state.lastX[k] = Number.NaN;
      continue;
    }
    if (depth > NEAR_PLANE && (where.sx < -reachOnScreen || where.sx > w + reachOnScreen || where.sy < -reachOnScreen || where.sy > h + reachOnScreen)) {
      state.lastX[k] = Number.NaN;
      continue;
    }
    const sunInFront = depth > NEAR_PLANE;
    if (sunInFront && where.sx >= 0 && where.sx < w && where.sy >= 0 && where.sy < h) systemsInView += 1;
    const sunCol = sunColour(system.heat, (system.heat * 7.3) % 1);
    // Far off: a sun is one dot, its planets too small to tell apart.
    const fade = Math.min(1, Math.max(rush ? 0 : 0.25, 1 - (depth - far * 0.5) / (far * 0.5)));
    if (sunInFront && drawn < MOST_DRAWN) {
      s.kind[drawn] = 0;
      s.sx[drawn] = where.sx;
      s.sy[drawn] = where.sy;
      s.depth[drawn] = depth;
      s.rad[drawn] = (system.radius * size * focal) / depth;
      s.colour[drawn] = fade < 1 ? mix(black, sunCol, fade) : sunCol;
      s.night[drawn] = mix(sunCol, white, 0.6);
      s.ring[drawn] = -1;
      s.system[drawn] = k;
      drawn += 1;
      // A warp jump, or a rush: the sun streaks back along the way it came, longer with WARP.
      if (streak > 0.05 && trail > 0.2 && !Number.isNaN(state.lastX[k])) {
        const [ex, ey] = [where.sx + (state.lastX[k] - where.sx) * trail, where.sy + (state.lastY[k] - where.sy) * trail];
        if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 3) line(pixels, w, h, where.sx, where.sy, ex, ey, 1, mix(black, sunCol, 0.25 + streak * 0.45));
      }
      state.lastX[k] = where.sx;
      state.lastY[k] = where.sy;
    } else state.lastX[k] = Number.NaN;
    if (reachOnScreen < 2.5) continue;

    const planets = Math.min(most, system.planets.length);
    for (let p = 0; p < planets; p += 1) {
      const planet = system.planets[p];
      // The orbit, dotted, once it is a few cells across: more dots the bigger it is on the screen.
      const orbitOnScreen = depth > NEAR_PLANE ? (planet.a * focal) / depth : 400;
      if (orbitsShown > 0 && orbitOnScreen > 3) {
        const dots = Math.max(10, Math.min(140, Math.round((orbitOnScreen * 6.3) / 4)));
        const orbitCol = mix(black, sunCol, 0.12 + orbitsShown * 0.32);
        for (let d = 0; d < dots; d += 1) {
          pointOnEllipse(planet, (d / dots) * Math.PI * 2, at);
          project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);
          if (where.depth < NEAR_PLANE || where.depth > far) continue;
          const [ox, oy] = [Math.floor(where.sx), Math.floor(where.sy)];
          if (ox >= 0 && ox < w && oy >= 0 && oy < h && pixels[oy * w + ox] === 0) pixels[oy * w + ox] = orbitCol;
        }
      }
      placeOnOrbit(planet, state.t, at);
      const [px, py, pz] = [bx + at.x, by + at.y, bz + at.z];
      project(camera, px, py, pz, w, h, where);
      if (where.depth < NEAR_PLANE || where.depth > far || drawn >= MOST_DRAWN) continue;
      const rad = (planet.radius * size * focal) / where.depth;
      if (where.sx < -rad * 3 || where.sx > w + rad * 3 || where.sy < -rad * 3 || where.sy > h + rad * 3) continue;
      if (where.sx >= 0 && where.sx < w && where.sy >= 0 && where.sy < h) bodiesInView += 1;
      // Toward its sun, in the camera's frame.
      const [tx, ty, tz] = [-at.x, -at.y, -at.z];
      const length = Math.hypot(tx, ty, tz) || 1;
      const col = planetColour(planet.tone);
      s.kind[drawn] = 1;
      s.sx[drawn] = where.sx;
      s.sy[drawn] = where.sy;
      s.depth[drawn] = where.depth;
      s.rad[drawn] = rad;
      s.colour[drawn] = fade < 1 ? mix(black, col, fade) : col;
      s.night[drawn] = mix(black, col, 0.22 * fade);
      s.lx[drawn] = (tx * camera.rx + ty * camera.ry + tz * camera.rz) / length;
      s.ly[drawn] = -(tx * camera.ux + ty * camera.uy + tz * camera.uz) / length;
      s.lz[drawn] = (tx * camera.fx + ty * camera.fy + tz * camera.fz) / length;
      s.ring[drawn] = planet.ring && rad > 1.2 ? p : -1;
      s.system[drawn] = k;
      s.wx[drawn] = px;
      s.wy[drawn] = py;
      s.wz[drawn] = pz;
      drawn += 1;
      if (!moons || rad < 0.6) continue;
      for (const moon of planet.moons) {
        if (drawn >= MOST_DRAWN) break;
        placeOnOrbit(moon, state.t, moonAt);
        project(camera, px + moonAt.x, py + moonAt.y, pz + moonAt.z, w, h, where);
        if (where.depth < NEAR_PLANE) continue;
        const mcol = planetColour(moon.tone * 0.3 + 0.55);
        const [mx, my, mz] = [-(at.x + moonAt.x), -(at.y + moonAt.y), -(at.z + moonAt.z)];
        const ml = Math.hypot(mx, my, mz) || 1;
        s.kind[drawn] = 2;
        s.sx[drawn] = where.sx;
        s.sy[drawn] = where.sy;
        s.depth[drawn] = where.depth;
        s.rad[drawn] = (moon.radius * size * focal) / where.depth;
        s.colour[drawn] = mix(black, mcol, 0.85 * fade);
        s.night[drawn] = mix(black, mcol, 0.18 * fade);
        s.lx[drawn] = (mx * camera.rx + my * camera.ry + mz * camera.rz) / ml;
        s.ly[drawn] = -(mx * camera.ux + my * camera.uy + mz * camera.uz) / ml;
        s.lz[drawn] = (mx * camera.fx + my * camera.fy + mz * camera.fz) / ml;
        s.ring[drawn] = -1;
        s.system[drawn] = k;
        drawn += 1;
      }
    }
  }

  // Farthest first, so nearer bodies cover farther ones.
  const order = s.order;
  order.length = drawn;
  for (let n = 0; n < drawn; n += 1) order[n] = n;
  order.sort((a, b) => s.depth[b] - s.depth[a]);
  for (const n of order) {
    if (s.kind[n] === 0) {
      const r = s.rad[n];
      if (r < 0.9) dot(pixels, w, h, s.sx[n] - 0.5, s.sy[n] - 0.5, 1, s.colour[n]);
      else sunDisc(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n]);
      continue;
    }
    const ring = s.ring[n];
    if (ring >= 0) drawRing(pixels, state, n, ring, size, true);
    litDisc(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n]);
    if (ring >= 0) drawRing(pixels, state, n, ring, size, false);
  }
  drawDust(state, values, pixels, palette, trail);
  state.systemsInView = systemsInView;
  state.bodiesInView = bodiesInView;
}

/** A planet's ring, dotted, in the plane of its orbit: the half behind it (`behind`) before the planet, the half in front after. */
function drawRing(pixels: Uint32Array, state: StarState, n: number, p: number, size: number, behind: boolean): void {
  const { w, h, camera } = state;
  const s = scratch;
  const planet = state.systems[s.system[n]].planets[p];
  const reach = planet.radius * size * 2.1;
  const dots = Math.max(12, Math.min(90, Math.round(s.rad[n] * 9)));
  const colour = mix(pixel(0, 0, 0), s.colour[n], 0.55);
  for (let d = 0; d < dots; d += 1) {
    const turn = (d / dots) * Math.PI * 2;
    const [c, sn] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
    project(camera, s.wx[n] + planet.px * c + planet.qx * sn, s.wy[n] + planet.py * c + planet.qy * sn, s.wz[n] + planet.pz * c + planet.qz * sn, w, h, where);
    if (where.depth < NEAR_PLANE || (where.depth > s.depth[n]) !== behind) continue;
    const [x, y] = [Math.floor(where.sx), Math.floor(where.sy)];
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = colour;
  }
}

/**
 * Nebulae: great faint clouds of colour among the systems, drawn as a sparse ordered dither every other cell (so even one that
 * fills the screen costs a quarter of the screen), thickest in the middle. NEBULAE sets how thick.
 */
const NEBULA_DYES: readonly DyeName[] = ['orchid', 'light-blue', 'brilliant-pink', 'mint', 'salmon', 'royal-blue'];
type Nebula = { x: number; y: number; z: number; r: number; dye: DyeName; tone: number };
const NEBULAE: readonly Nebula[] = (() => {
  const random = seeded(4242);
  return Array.from({ length: 9 }, () => {
    const turn = random() * Math.PI * 2;
    const out = 120 + random() * 320;
    return { x: out * Math.cos(turn), y: (random() - 0.5) * 120, z: out * Math.sin(turn), r: 90 + random() * 110, dye: NEBULA_DYES[Math.floor(random() * NEBULA_DYES.length)], tone: random() };
  });
})();

function drawNebulae(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, rush: boolean): void {
  const thick = num(values, 'nebulae') / 100;
  if (thick <= 0) return;
  const { w, h, camera } = state;
  const black = pixel(0, 0, 0);
  const chosen = values.colours as string;
  for (const cloud of NEBULAE) {
    const cx = rush ? camera.x + wrap(cloud.x - camera.x, REPEAT) : cloud.x;
    const cy = rush ? camera.y + wrap(cloud.y - camera.y, REPEAT_UP) : cloud.y;
    const cz = rush ? camera.z + wrap(cloud.z - camera.z, REPEAT) : cloud.z;
    project(camera, cx, cy, cz, w, h, where);
    // Close enough to be inside it: it is drawn as if a little way in front, filling the view thinly.
    const depth = Math.max(where.depth, cloud.r * 0.6);
    if (where.depth < -cloud.r) continue;
    const sx = where.depth < NEAR_PLANE ? w / 2 : where.sx;
    const sy = where.depth < NEAR_PLANE ? h / 2 : where.sy;
    const r = (cloud.r * camera.focal) / depth;
    if (r < 4 || sx < -r || sx > w + r || sy < -r || sy > h + r) continue;
    const base = chosen === 'sky' || chosen === 'dyes' ? dye(palette, cloud.dye) : chosen === 'rainbow' ? wheel(cloud.tone) : dye(palette, chosen === 'warm' ? 'tangerine' : 'white');
    // Fainter far off and up close, so it neither pops in nor smothers.
    const near = Math.min(1, Math.max(0, 1 - (where.depth - 500) / 600)) * Math.min(1, where.depth / cloud.r + 0.4);
    const strength = thick * near;
    if (strength <= 0.02) continue;
    const x0 = Math.max(0, Math.floor(sx - r)) & ~1;
    const x1 = Math.min(w - 1, Math.ceil(sx + r));
    const y0 = Math.max(0, Math.floor(sy - r)) & ~1;
    const y1 = Math.min(h - 1, Math.ceil(sy + r));
    const rr = r * r;
    for (let y = y0; y <= y1; y += 2) {
      const dy = y - sy;
      for (let x = x0 + ((y >> 1) & 1); x <= x1; x += 2) {
        const dx = x - sx;
        const d2 = (dx * dx + dy * dy) / rr;
        if (d2 >= 1) continue;
        const k = (1 - d2) * (1 - d2) * strength;
        const i = y * w + x;
        if (pixels[i] === 0 && k > BAYER[((x >> 1) & 3) + (((y >> 1) & 3) << 2)]) pixels[i] = mix(black, base, 0.1 + k * 0.22);
      }
    }
  }
}

/**
 * The near dust: specks in a box round the camera that fly past as it moves, streaking back along their way the faster it
 * goes (as long as WARP says). Only in RUSH and while drifting fast enough to show; DUST sets how many.
 */
function drawDust(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, trail: number): void {
  const { w, h, camera } = state;
  const count = Math.round((num(values, 'dust') / 100) * MOST_DUST);
  const moving = Math.abs(state.velocity);
  if (count === 0 || moving < 1) {
    state.dustX.fill(Number.NaN);
    return;
  }
  const black = pixel(0, 0, 0);
  const white = dye(palette, 'white');
  const half = DUST_BOX / 2;
  // Specks show as the speed builds: barely while drifting, bright in a rush.
  const shown = Math.min(1, moving / 40);
  const jumped = Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) > half;
  for (let n = 0; n < count; n += 1) {
    const rx = wrap(state.dust[n * 3] - camera.x, DUST_BOX);
    const ry = wrap(state.dust[n * 3 + 1] - camera.y, DUST_BOX);
    const rz = wrap(state.dust[n * 3 + 2] - camera.z, DUST_BOX);
    // Where it was relative to the camera a step ago: if that wrapped to the other side of the box, it has just come round.
    const ox = wrap(state.dust[n * 3] - state.lastCamera.x, DUST_BOX);
    const oy = wrap(state.dust[n * 3 + 1] - state.lastCamera.y, DUST_BOX);
    const oz = wrap(state.dust[n * 3 + 2] - state.lastCamera.z, DUST_BOX);
    const cameBack = jumped || Math.abs(rx - ox) > half || Math.abs(ry - oy) > half || Math.abs(rz - oz) > half;
    project(camera, camera.x + rx, camera.y + ry, camera.z + rz, w, h, where);
    const [lastX, lastY] = [state.dustX[n], state.dustY[n]];
    if (where.depth < NEAR_PLANE * 2 || where.sx < 0 || where.sx >= w || where.sy < 0 || where.sy >= h) {
      state.dustX[n] = Number.NaN;
      continue;
    }
    state.dustX[n] = where.sx;
    state.dustY[n] = where.sy;
    // Brighter near, gone at the box's edge so none pops in.
    const light = Math.max(0, 1 - where.depth / half) * shown;
    if (light <= 0.03) continue;
    const colour = mix(black, white, 0.15 + light * 0.75);
    if (trail > 0.2 && !cameBack && !Number.isNaN(lastX)) {
      const [ex, ey] = [where.sx + (lastX - where.sx) * trail, where.sy + (lastY - where.sy) * trail];
      if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 2.5) line(pixels, w, h, where.sx, where.sy, ex, ey, 1, mix(black, colour, 0.55));
    }
    dot(pixels, w, h, where.sx, where.sy, where.depth < half * 0.25 ? 2 : 1, colour);
  }
}

export const starfieldplusEngine: Engine<StarState> = {
  id: 'starfieldplus',
  cell: (values) => num(values, 'cell'),
  rate: () => 60,
  init: (env) => newStars(env.w, env.h),
  step: stepStars,
  render: renderStars,
  press: pressSky,
  meters: (state) => [
    { id: 'systems', label: 'SYSTEMS IN VIEW', value: state.systemsInView, most: MOST_SYSTEMS },
    { id: 'bodies', label: 'PLANETS IN VIEW', value: state.bodiesInView, most: 400 },
  ],
  stillSteps: 30,
};
