/**
 * C8 part 2 (COSMOLOGY.md, INSIDE AN UNLIT GALAXY): the gas that falls toward a heart that has no suns yet. Pure arithmetic, no clock,
 * no Math.random, no colours, no engine: where each of the 96 places of gas is, which way it falls, how fast, what the nearest streamers
 * (`heartgas.ts`) do, and the one ripple of the well locking. What it looks like drawn is `sim.ts`'s.
 *
 *   THE GROOVE  heart 0           gas drifts in along three to five lanes at 0.05 of the rush's top speed; streamers about 1 a second
 *   THE RUSH    heart 0 to 0.12   the gas falls in from every side, hardest down the lanes: top x (R / r) ^ 0.5, at most 6 times;
 *                                 streamers about 10 a second; drawn out up to 4 times its width
 *   THE SEED    heart 0.12 to 1   slower infall (a quarter of the rush's), streamers about 1 a second
 *
 * The well: the moment `heart` rises above 0 (kept: `was`) a ring 1.6 times the hole's full radius snaps in and one ripple runs out.
 */
import { edgeOf, HEARTGAS, newHeartGas, stepHeartGas, hash01, unitOf, type HeartGas } from './heartgas';
import type { Wisp } from './wisps';

export const UNLIT = {
  /** The places of gas (SKY 50's count: `wisps.ts`'s 96), and how many lie inside the streamers' reach at the start (so every slot has one). */
  places: 96,
  inside: 40,
  /** How far out the gas lies, in reaches (the first `inside` of them within one). */
  outTo: 2.2,
  lanesLeast: 3,
  lanesMost: 5,
  /** The share of the places dealt to a lane (the rest fall from anywhere), the angle a lane's gas is spread by (radians), and a lane's extra speed. */
  onLanes: 0.7,
  spread: 0.12,
  laneSpeed: 1.4,
  /** The groove's speed as a share of the rush's top, the seed's, and the cap on the rush's `(R / r) ^ 0.5` (times the top). */
  groove: 0.05,
  seed: 0.25,
  cap: 6,
  /** Seconds the rush's top speed takes to cross one reach. */
  crossing: 12,
  /** How many times `HEARTGAS.inward` the streamers fall in each state to begin with (1: about 1.1 a second for a heart of radius 10; 9: about 10)... */
  rate: { groove: 1, rush: 9, seed: 1 },
  /** ...and how many go down into the disc a second, which each state steers its rate to (a big heart has a disc that fills its reach, so a rate of 1 is many a second there): the rate is kept by `g.gain`. */
  perSecond: { groove: 1, rush: 10, seed: 1 },
  gainLeast: 0.005,
  gainMost: 30,
  /**
   * The steer's window, seconds, and its largest move a window (and the move for a window where none fell). A streamer takes
   * seconds to fall, so what a rate does shows seconds later: steered every second by halves and doubles it wound up (17 times
   * the rate, then bursts of 10 to 16 a second: 2.6 a second in the groove, 2026-12-18). Over 4 seconds by at most 1.4, it holds.
   */
  steerSeconds: 4,
  steerMost: 1.4,
  /** A run is drawn out up to this many times its width in the rush. */
  streak: 4,
  /** `heart` at the end of the rush (`heartShareAt`: 0.12 at `born`). */
  rushTo: 0.12,
  /** The well: the ring is this many times the hole's full radius (`grandRadius`), the ripple runs out to this many times the ring over this many seconds. */
  ring: 1.6,
  rippleTo: 5,
  rippleSeconds: 2.5,
} as const;

export type UnlitPhase = 'groove' | 'rush' | 'seed';

/** Which of the three it is, from the phase layer's `heart`. */
export const phaseOf = (heart: number): UnlitPhase => (!(heart > 0) ? 'groove' : heart < UNLIT.rushTo ? 'rush' : 'seed');

export type UnlitGas = {
  /** Which galaxy it was made for (the caller's number) and the heart it was last given (0 to 1). */
  seed: number;
  was: number;
  /** The places, lit all (`light` 1), what is read by `stepHeartGas` and drawn by the caller. */
  list: Wisp[];
  /** Each place's unit direction out from the heart, its distance, the lane it falls along (-1: none), and which turn of being dealt it is on. */
  dx: Float32Array;
  dy: Float32Array;
  dz: Float32Array;
  rho: Float32Array;
  lane: Int8Array;
  cycle: Uint32Array;
  /** The lanes' unit directions (three numbers each) and how many there are (3 to 5). */
  lanes: Float32Array;
  laneCount: number;
  /** The streamers. */
  streams: HeartGas;
  /** The disc's plane's normal. */
  normal: [number, number, number];
  /** The one ripple of the well: seconds since it began, or -1 for none. */
  ripple: number;
  /** What each state's rate has been steered to (times `UNLIT.rate`), and the window it is steered over (seconds, streamers gone down in it). */
  gain: { groove: number; rush: number; seed: number };
  window: { t: number; fell: number };
  /** What this frame did: the phase, the places' mean inward speed (units a second) and how many streamers went down since the start. */
  phase: UnlitPhase;
  lastPhase: UnlitPhase;
  speed: number;
};

const unit3 = (a: number, b: number, c: number): [number, number, number] => {
  const l = Math.hypot(a, b, c) || 1;
  return [a / l, b / l, c / l];
};
/** A seeded unit vector on the sphere from three numbers. */
function sphere(seed: number, a: number, b: number): [number, number, number] {
  const z = hash01(seed + a * 7, b * 3 + 1) * 2 - 1;
  const t = hash01(seed + a * 11, b * 5 + 2) * Math.PI * 2;
  const s = Math.sqrt(Math.max(0, 1 - z * z));
  return [s * Math.cos(t), s * Math.sin(t), z];
}

/** A place dealt (again): its direction, lane and distance, by its own seeded numbers. `at` is where along the reach (1: at the reach and out to 2.2 of it). */
function deal(g: UnlitGas, i: number, reach: number, first: boolean): void {
  g.cycle[i] += 1;
  const c = g.cycle[i];
  const key = g.seed;
  const onLane = hash01(key + i * 5 + 1, c * 3 + 1) < UNLIT.onLanes;
  const lane = onLane ? Math.min(g.laneCount - 1, Math.floor(hash01(key + i * 5 + 2, c * 3 + 2) * g.laneCount)) : -1;
  let d: [number, number, number];
  if (lane >= 0) {
    const side = hash01(key + i * 5 + 3, c * 3 + 3) < 0.5 ? -1 : 1;
    const r = sphere(key + 99, i, c);
    d = unit3(side * g.lanes[lane * 3] + UNLIT.spread * r[0], side * g.lanes[lane * 3 + 1] + UNLIT.spread * r[1], side * g.lanes[lane * 3 + 2] + UNLIT.spread * r[2]);
  } else d = sphere(key, i, c);
  g.dx[i] = d[0];
  g.dy[i] = d[1];
  g.dz[i] = d[2];
  g.lane[i] = lane;
  // The first deal lays the places out (the first `inside` within one reach, the rest out to `outTo`); a place dealt again starts at the far edge.
  const u = hash01(key + i * 5 + 4, c * 3 + 4);
  g.rho[i] = first ? (i < UNLIT.inside ? reach * (0.3 + 0.7 * u) : reach * (1 + (UNLIT.outTo - 1) * u)) : reach * UNLIT.outTo * (0.95 + 0.05 * u);
}

/** A new one for a galaxy: its places, lanes and streamers. `reach` is `HEARTGAS.reach x gulf`. */
export function newUnlitGas(seed: number, reach: number): UnlitGas {
  const n = UNLIT.places;
  const laneCount = UNLIT.lanesLeast + Math.floor(hash01(seed + 41, 7) * (UNLIT.lanesMost - UNLIT.lanesLeast + 1));
  const lanes = new Float32Array(UNLIT.lanesMost * 3);
  for (let k = 0; k < laneCount; k += 1) {
    const d = sphere(seed + 17, k, 3);
    lanes[k * 3] = d[0];
    lanes[k * 3 + 1] = d[1];
    lanes[k * 3 + 2] = d[2];
  }
  const g: UnlitGas = {
    seed,
    was: 0,
    list: Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, size: 24, light: 1, ink: 0 })),
    dx: new Float32Array(n),
    dy: new Float32Array(n),
    dz: new Float32Array(n),
    rho: new Float32Array(n),
    lane: new Int8Array(n).fill(-1),
    cycle: new Uint32Array(n),
    lanes,
    laneCount,
    streams: newHeartGas(n),
    normal: unit3(...sphere(seed + 5, 1, 1)),
    ripple: -1,
    gain: { groove: 1, rush: 1, seed: 1 },
    window: { t: 0, fell: 0 },
    phase: 'groove',
    lastPhase: 'groove',
    speed: 0,
  };
  for (let i = 0; i < n; i += 1) deal(g, i, reach, true);
  return g;
}

/** The speed (units a second) of a place `rho` out from the heart, in this phase: 0.05 of the top in the groove; `top x (R / r) ^ 0.5` (at most 6 times) in the rush. */
export function speedAt(phase: UnlitPhase, rho: number, reach: number, onLane: boolean): number {
  const top = reach / UNLIT.crossing;
  if (phase === 'groove') return top * UNLIT.groove * (onLane ? UNLIT.laneSpeed : 1);
  const fall = Math.min(UNLIT.cap, Math.sqrt(reach / Math.max(1e-6, rho)));
  return top * fall * (onLane ? UNLIT.laneSpeed : 1) * (phase === 'seed' ? UNLIT.seed : 1);
}

export type UnlitInput = {
  /** The heart: where, and its true radius (`hole.r`); the phase layer's `heart` (0 to 1). */
  heart: { x: number; y: number; z: number; r: number };
  share: number;
  /** Seconds since the last frame (0: none moves: motion off, or the first). */
  dt: number;
};

/** The gulf round a heart of radius `r` (`cyclical/layout.ts`'s `gulfOf`: kept here so this file imports nothing of CYCLICAL's). */
export const gulfOf = (r: number): number => Math.max(6 * r, 240);

/** One frame: the places fall, the streamers stream, the well's ripple runs. Returns `g`. */
export function stepUnlit(g: UnlitGas, input: UnlitInput): UnlitGas {
  const { heart, dt } = input;
  const share = Math.max(0, Math.min(1, Number.isFinite(input.share) ? input.share : 0));
  const gulf = gulfOf(heart.r);
  const reach = HEARTGAS.reach * gulf;
  const edge = edgeOf(heart.r, gulf);
  const phase = phaseOf(share);
  g.phase = phase;
  // The well locks: heart rises above 0 (kept), one ripple from then (never again for a heart that falls and rises: only from none to some).
  if (g.was <= 0 && share > 0) g.ripple = 0;
  else if (g.ripple >= 0) g.ripple += dt;
  if (g.ripple > UNLIT.rippleSeconds) g.ripple = -1;
  g.was = share;
  let sum = 0;
  for (let i = 0; i < UNLIT.places; i += 1) {
    if (dt > 0) {
      const v = speedAt(phase, g.rho[i], reach, g.lane[i] >= 0);
      const was = g.rho[i];
      g.rho[i] -= v * dt;
      sum += (was - g.rho[i]) / dt;
      if (g.rho[i] <= edge) deal(g, i, reach, false);
    }
    const w = g.list[i];
    w.x = heart.x + g.dx[i] * g.rho[i];
    w.y = heart.y + g.dy[i] * g.rho[i];
    w.z = heart.z + g.dz[i] * g.rho[i];
    w.light = 1;
    w.size = 24;
  }
  if (dt > 0) g.speed = sum / UNLIT.places;
  const fell = g.streams.fallen;
  stepHeartGas(g.streams, { heart, gulf, normal: g.normal, way: 1, dt, share: 1, list: g.list, rate: UNLIT.rate[phase] * g.gain[phase] });
  // Steer this state's rate so that about `perSecond` go down a second (over `steerSeconds`, a move of at most `steerMost` either way).
  if (dt > 0) {
    if (g.lastPhase !== phase) {
      g.window.t = 0;
      g.window.fell = 0;
    }
    g.window.t += dt;
    g.window.fell += g.streams.fallen - fell;
    if (g.window.t >= UNLIT.steerSeconds) {
      const seen = g.window.fell / g.window.t;
      const move = seen > 0 ? Math.max(1 / UNLIT.steerMost, Math.min(UNLIT.steerMost, UNLIT.perSecond[phase] / seen)) : UNLIT.steerMost;
      g.gain[phase] = Math.max(UNLIT.gainLeast, Math.min(UNLIT.gainMost, g.gain[phase] * move));
      g.window.t = 0;
      g.window.fell = 0;
    }
  }
  g.lastPhase = phase;
  return g;
}

/** Heat of something `rho` from the heart: its ink mixed toward white by `ease(1 - rho / (3 x ring))` (0 far out, 1 at the ring). */
export function heatOf(rho: number, ring: number): number {
  const k = Math.max(0, Math.min(1, 1 - rho / (3 * ring)));
  return k * k * (3 - 2 * k);
}

/** The ring's world radius: 1.6 times the hole's full drawn radius (`grandRadius(r)`, 5.6 r). */
export const ringOf = (r: number): number => UNLIT.ring * 5.6 * r;

/** The ripple's world radius now, and how much of it is left (1 to 0), or null when none runs. */
export function rippleOf(g: UnlitGas, r: number): { radius: number; left: number } | null {
  if (g.ripple < 0) return null;
  const p = Math.max(0, Math.min(1, g.ripple / UNLIT.rippleSeconds));
  const e = 1 - (1 - p) * (1 - p);
  return { radius: ringOf(r) * (1 + (UNLIT.rippleTo - 1) * e), left: 1 - p };
}

export { unitOf };
