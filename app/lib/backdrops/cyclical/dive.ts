import type { Engine, EngineEnv, Palette, Reading } from '../engine';
import type { Values } from '../knobs';
import { bodyUnder, goTo, newStars, starfieldplusEngine, zoomMost, type StarState } from '../starfieldplus/sim';
import { enterGalaxy, galaxySeed, HOME_SEED, leaveGalaxy, sunOf } from './galaxies';
import { OMEGA_ATLAS } from './omega-atlas';
import { readSandboxAction } from './sandbox';
import { cyclicalEngine, dotUnder, ZOOM, type CyclicalState } from './sim';

/**
 * CYCLICAL OMEGA's dive (SPEC-starfield-3, push 2a; Luke, 2026-12-06: "cyclical omega is supposed to be a new itteration of
 * starfieldplus, i want it to retain the planets and stars and the controls we have there too", and "i want the process of
 * zooming in to have the same inspiration as we had in starfield plus when loading lods and zooming on a planet"). One engine,
 * `cyclical`, wrapping two: the cosmos (CYCLICAL's own state, as pushes 1-4 built it) and, once you roll in on a dot of the
 * web at the cosmos's deepest zoom, ONE STARFIELDPLUS state, made and run exactly as STARFIELDPLUS makes and runs its own
 * (`starfieldplusEngine`, by import: never copied, no gate touched). It arrives at the far end of STARFIELDPLUS's PULL-BACK
 * (the whole cloud a disc of coloured stars round one sun) and from there it IS STARFIELDPLUS: roll in to the system, FIND,
 * FOLLOW, close-up suns, SKYLINE, DESCENT into the air, every knob. Rolling out past the PULL-BACK's far end (or ESC from the
 * open sky) climbs back out: the galaxy shrinks into its dot and the web comes back round it.
 *
 * - The hand-over (`DIVE.steps`, 1.2 s): both drawn once a frame, the cosmos first, STARFIELDPLUS last (its hover lookup
 *   reads the last sky drawn), mixed cell by cell by a 4x4 ordered dither, so the fade is made of the site's own dots.
 * - Rate 60, STARFIELDPLUS's own (its flight is stepped a sixtieth at a time); the cosmos is stepped every second step, its
 *   30 a second as before, and not at all while it is out of sight (its rails run on the clock, so it is where it should be
 *   when it comes back).
 * - Push 2b: each dot holds a galaxy of its own (`galaxies.ts`: its seed from the universe, the cycle and where the dot
 *   started, the same on every machine), made through STARFIELD's R1 (`newStars(w, h, { systems, holes })`) and kept loaded,
 *   so diving back is instant. The dot the universe's middle starts in holds the HOME galaxy (THE universe, seed 1998:
 *   STARFIELDPLUS's own, its pictures dot for dot).
 * - The atlas: STARFIELDPLUS's own store is never written. Each galaxy is made with OMEGA's own store under its own key
 *   (STARFIELD's R1, `newStars(w, h, { atlas })`: its finds kept in `debaser-cyclical`).
 * - SANDBOX's time keys drive the cosmos; a galaxy runs on its own time, never frozen (D7).
 */

export const DIVE = { steps: 72, reach: 6 };

export type Rung = 'cosmos' | 'in' | 'galaxy' | 'out';

export type OmegaState = {
  cosmos: CyclicalState;
  galaxy: StarState | null;
  rung: Rung;
  /** Steps into the hand-over (0 to DIVE.steps). */
  fade: number;
  /** The dot dived into (a matter index of the cosmos), -1 before the first dive. */
  dot: number;
  /** The galaxy's seed (`galaxies.ts`; HOME_SEED for the home galaxy), -1 before the first dive. */
  seed: number;
  odd: boolean;
  /** The cosmos's picture during a hand-over. */
  under: Uint32Array | null;
};

/** The 4x4 ordered dither's thresholds (0 to 15), for the hand-over's mix. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** How far into the galaxy the picture is: 0 the cosmos, 1 the galaxy. */
export function galaxyShare(state: OmegaState): number {
  if (state.rung === 'cosmos') return 0;
  if (state.rung === 'galaxy') return 1;
  const t = Math.min(1, state.fade / DIVE.steps);
  return state.rung === 'in' ? t : 1 - t;
}

/** The sky of galaxy `seed`: the HOME galaxy as STARFIELDPLUS makes its own, any other from the keep (or made now). */
export function galaxyOf(seed: number, env: EngineEnv): StarState {
  // SKY SOUND's readings in the meters (R1205-18, STARFIELD's): every galaxy's, while OMEGA's `skysound` knob is up.
  const features = { skySound: true };
  if (seed === HOME_SEED) return newStars(env.w, env.h, { atlas: OMEGA_ATLAS.of('home'), features });
  const { systems, holes } = enterGalaxy(seed);
  return newStars(env.w, env.h, { systems, holes, atlas: OMEGA_ATLAS.of(`g${seed}`), features });
}

/** Into the galaxy under `dot`, at the far end of the PULL-BACK round the dot's sun. */
export function dive(state: OmegaState, dot: number, values: Values, env: EngineEnv): void {
  const cosmos = state.cosmos;
  const seed = galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
  if (state.seed >= 0 && state.seed !== seed) leaveGalaxy(state.seed);
  const galaxy = galaxyOf(seed, env);
  // The suns SYSTEMS shows (STARFIELDPLUS draws the first that many).
  const asked = typeof values.systems === 'number' ? values.systems : galaxy.systems.length;
  const shown = Math.max(1, Math.min(galaxy.systems.length, Math.round(asked)));
  goTo(galaxy, sunOf(cosmos.cycle.matter, dot, seed, shown), values);
  if (galaxy.visit !== null) galaxy.visit.arrive = 1;
  holdFar(galaxy, values);
  state.galaxy = galaxy;
  state.dot = dot;
  state.seed = seed;
  state.rung = 'in';
  state.fade = 0;
  // Motion off: no steps run between the still frames, so the hand-over is made at once, the galaxy let settle as
  // STARFIELDPLUS lets its own (its `stillSteps`).
  if (env.still === true) {
    for (let n = 0; n < starfieldplusEngine.stillSteps; n += 1) {
      starfieldplusEngine.step(galaxy, values, env);
      holdFar(galaxy, values);
    }
    settle(state);
  }
}

/**
 * The galaxy held as far out as the PULL-BACK goes round its sun (the disc of the whole cloud), already there. Held on every
 * step of the hand-over in, not set once: how far that is depends on the galaxy's framing (`aim`), which it works out only
 * when it is first stepped.
 */
function holdFar(galaxy: StarState, values: Values): void {
  const visit = galaxy.visit;
  if (visit === null || visit.planet >= 0) return;
  visit.zoom = zoomMost(galaxy, visit, values);
  visit.shown = visit.zoom;
  visit.swing = 0;
}

/**
 * Back out to the web: the cosmos brought to the moment now (it was not stepped while out of sight, and the web moves on the
 * real clock), its camera at rest where the dive left it aimed (the deepest zoom, the dot dived into under the pointer as it
 * was: a dive taken mid-zoom, or with motion off, would otherwise come back still easing), and the galaxy faded into it.
 */
export function climb(state: OmegaState, values: Values, env: EngineEnv): void {
  cyclicalEngine.step(state.cosmos, values, env);
  const root = state.cosmos.root;
  root.cam = { ...root.camTo };
  state.rung = 'out';
  state.fade = 0;
  if (env.still === true) settle(state);
}

/** Whether the galaxy's camera is as far out as the PULL-BACK goes (rolling out further climbs back to the web). */
export function atFarEnd(state: OmegaState, values: Values): boolean {
  const galaxy = state.galaxy;
  const visit = galaxy?.visit ?? null;
  if (galaxy === null || visit === null || visit.planet >= 0) return false;
  return visit.zoom >= zoomMost(galaxy, visit, values) * 0.999;
}

function settle(state: OmegaState): void {
  if (state.rung === 'in') state.rung = 'galaxy';
  else if (state.rung === 'out') {
    state.rung = 'cosmos';
    state.galaxy = null;
    // Kept, no longer pinned: the keep may let it go when it needs the room.
    leaveGalaxy(state.seed);
  }
  state.fade = 0;
}

export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {
  state.odd = !state.odd;
  if (state.rung !== 'galaxy' && state.odd) cyclicalEngine.step(state.cosmos, values, env);
  const galaxy = state.galaxy;
  if (galaxy !== null) {
    starfieldplusEngine.step(galaxy, values, env);
    if (state.rung === 'in') holdFar(galaxy, values);
  }
  if (state.rung === 'in' || state.rung === 'out') {
    state.fade += 1;
    if (state.fade >= DIVE.steps) settle(state);
  }
}

export function renderOmega(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const galaxy = state.galaxy;
  if (state.rung === 'cosmos' || galaxy === null) {
    cyclicalEngine.render(state.cosmos, values, pixels, palette, env);
    return;
  }
  if (state.rung === 'galaxy') {
    starfieldplusEngine.render(galaxy, values, pixels, palette, env);
    return;
  }
  if (state.under === null || state.under.length !== pixels.length) state.under = new Uint32Array(pixels.length);
  const under = state.under;
  under.fill(0);
  cyclicalEngine.render(state.cosmos, values, under, palette, env);
  starfieldplusEngine.render(galaxy, values, pixels, palette, env);
  // Row by row, the dither's four columns worked out once a row (no division per cell: this runs on every cell of a frame).
  const share = galaxyShare(state) * 16;
  const w = env.w;
  const h = Math.floor(pixels.length / w);
  for (let y = 0, i = 0; y < h; y += 1) {
    const row = (y & 3) * 4;
    const k0 = BAYER[row] + 0.5 >= share;
    const k1 = BAYER[row + 1] + 0.5 >= share;
    const k2 = BAYER[row + 2] + 0.5 >= share;
    const k3 = BAYER[row + 3] + 0.5 >= share;
    for (let x = 0; x < w; x += 1, i += 1) {
      const c = x & 3;
      if (c === 0 ? k0 : c === 1 ? k1 : c === 2 ? k2 : k3) pixels[i] = under[i];
    }
  }
}

export function actOmega(state: OmegaState, action: string, values: Values, env: EngineEnv): void {
  // SANDBOX's clock and tools are the cosmos's, whatever is in view.
  if (readSandboxAction(action) !== null) {
    cyclicalEngine.action?.(state.cosmos, action, values, env);
    return;
  }
  if (state.rung === 'cosmos') {
    // The wheel dives into the dot under the pointer. The + key (which zooms at the middle) has nothing to aim with, and at the
    // deepest zoom the dots lie some 40 cells apart: it dives into the dot nearest the middle, anywhere on the screen.
    if ((action === 'wheel-in' || action === 'zoom-in') && state.cosmos.root.camTo.z >= ZOOM.most * 0.999) {
      const aimed = action === 'wheel-in' ? env.pointer : null;
      const at = aimed ?? { x: env.w / 2, y: env.h / 2 };
      const dot = dotUnder(state.cosmos, at.x, at.y, env, aimed !== null ? DIVE.reach : Math.min(env.w, env.h) / 2);
      if (dot >= 0) {
        dive(state, dot, values, env);
        return;
      }
    }
    cyclicalEngine.action?.(state.cosmos, action, values, env);
    return;
  }
  const galaxy = state.galaxy;
  if (state.rung !== 'galaxy' || galaxy === null) return;
  if ((action === 'wheel-out' || action === 'zoom-out') && atFarEnd(state, values)) {
    climb(state, values, env);
    return;
  }
  if (action === 'wide' && galaxy.visit === null) {
    climb(state, values, env);
    return;
  }
  starfieldplusEngine.action?.(galaxy, action, values, env);
}

/** Roman numerals for a planet's place round its sun, as the site names them (`TOVUM-29 III`). */
function roman(n: number): string {
  const marks: readonly [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  let left = n;
  for (const [value, mark] of marks)
    while (left >= value) {
      out += mark;
      left -= value;
    }
  return out;
}

/** The hover label inside a galaxy: the sun or planet drawn under the cell (STARFIELD's R5 `bodyUnder`), in words. */
export function probeGalaxy(galaxy: StarState, x: number, y: number): string | null {
  const under = bodyUnder(galaxy, x, y);
  if (under === null) return null;
  const [k, p] = under;
  const system = galaxy.systems[k];
  if (system === undefined) return null;
  if (p < 0) return `${system.name} · SUN · ${system.planets.length} ${system.planets.length === 1 ? 'PLANET' : 'PLANETS'}`;
  const planet = system.planets[p];
  if (planet === undefined) return null;
  const moons = planet.moons.length;
  return `${system.name} ${roman(p + 1)} · PLANET · ${moons} ${moons === 1 ? 'MOON' : 'MOONS'}${planet.ring ? ' · RINGED' : ''}`;
}

export const omegaEngine: Engine<OmegaState> = {
  id: 'cyclical',
  cell: (values) => cyclicalEngine.cell(values),
  rate: () => 60,
  init: (env, values) => ({ cosmos: cyclicalEngine.init(env, values), galaxy: null, rung: 'cosmos', fade: 0, dot: -1, seed: -1, odd: false, under: null }),
  step: stepOmega,
  render: renderOmega,
  action: actOmega,
  press: (state, x, y, values, env, move) => {
    if (state.rung === 'cosmos') cyclicalEngine.press?.(state.cosmos, x, y, values, env, move);
    else if (state.rung === 'galaxy' && state.galaxy !== null) starfieldplusEngine.press?.(state.galaxy, x, y, values, env, move);
  },
  probe: (state, x, y, values, env) => {
    if (state.rung === 'cosmos') return cyclicalEngine.probe?.(state.cosmos, x, y, values, env) ?? null;
    return state.rung === 'galaxy' && state.galaxy !== null ? probeGalaxy(state.galaxy, x, y) : null;
  },
  meters: (state, values, env): Reading[] =>
    state.galaxy !== null && state.rung === 'galaxy'
      ? (starfieldplusEngine.meters?.(state.galaxy, values, env) ?? [])
      : (cyclicalEngine.meters?.(state.cosmos, values, env) ?? []),
  stillSteps: 2,
};
