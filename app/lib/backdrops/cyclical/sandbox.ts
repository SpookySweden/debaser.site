import { YEAR_S } from '../shared/time-scale';
import { CYCLE_EPOCH, CYCLE_MINUTES, ease, SPREAD_TO } from './cycle';
import { YEARS_PER_CYCLE } from './fate';

/**
 * CYCLICAL OMEGA's SANDBOX time (SPEC-starfield-3.md, push 1; Luke, 2026-12-06: "scale it up to be like universe sandbox 2"):
 * in SANDBOX the time is yours (pause, the speed ladder, the cycle strip scrubbed, WATCH THE CYCLE); the calm background never
 * leaves the shared moment (SPEC-starfield-2's "Real clock, same for all"). On leaving, or with [ NOW ], the universe glides
 * back to the shared moment in about two seconds, eased, with no cut.
 *
 * A clock here is a plain description (an anchor and a speed), so the page's strip and readout and the sky's thread, each
 * reading the same real clock, always agree on the moment without sending it every frame. Plain numbers, no browser: the
 * checks run the same code the site does.
 */

/** The speed ladder (the rails work out any moment straight from the seed, so every speed costs the same). */
export const SPEEDS = [1, 10, 100, 1_000, 10_000, 100_000, 1_000_000] as const;
export const SPEED_WORDS = ['x1', 'x10', 'x100', 'x1K', 'x10K', 'x100K', 'x1M'] as const;
/** [ NOW ] and leaving SANDBOX: how long the glide back to the shared moment takes. */
export const GLIDE_MS = 2_000;
/** WATCH THE CYCLE: one whole cycle in about a minute. */
export const WATCH_MS = 60_000;

/**
 * A clock. `own`: SANDBOX's own time, `sim = anchorSim + (real - anchorReal) * speed` (held at `anchorSim` while paused);
 * otherwise the shared moment (the real clock), reached through `glide` when one is under way. `watch`: WATCH THE CYCLE's end,
 * in sim time: past it the clock carries on at x1 (the strip says so).
 */
export type SimClock = {
  own: boolean;
  anchorReal: number;
  anchorSim: number;
  speed: number;
  paused: boolean;
  watch: { to: number } | null;
  glide: { fromSim: number; startReal: number } | null;
};

export const SHARED: SimClock = { own: false, anchorReal: 0, anchorSim: 0, speed: 1, paused: false, watch: null, glide: null };

/** One cycle's length in ms (CYCLE knob, clamped as the sky clamps it). */
export function cycleMs(minutes: number): number {
  return Math.max(CYCLE_MINUTES.least, Math.min(CYCLE_MINUTES.most, minutes)) * 60_000;
}

/** The moment (sim ms, on the same footing as the real clock) a clock shows at real time `real`. */
export function simNow(clock: SimClock, real: number): number {
  if (!clock.own) {
    const glide = clock.glide;
    if (glide === null) return real;
    const u = (real - glide.startReal) / GLIDE_MS;
    if (u >= 1) return real;
    // From where you were to the moment as it moves: eased, so the glide starts and lands with no jolt.
    return glide.fromSim + (real - glide.fromSim) * ease(u);
  }
  if (clock.paused) return clock.anchorSim;
  const sim = clock.anchorSim + (real - clock.anchorReal) * clock.speed;
  const watch = clock.watch;
  if (watch !== null && clock.speed > 1 && sim > watch.to) {
    // WATCH THE CYCLE has gone round: from its end the clock runs at x1.
    const endReal = clock.anchorReal + (watch.to - clock.anchorSim) / clock.speed;
    return watch.to + (real - endReal);
  }
  return sim;
}

/** The speed the clock runs at now (0 paused); x1 once WATCH THE CYCLE is over. */
export function speedNow(clock: SimClock, real: number): number {
  if (!clock.own) return 1;
  if (clock.paused) return 0;
  if (clock.watch !== null && clock.speed > 1 && simNow(clock, real) >= clock.watch.to) return 1;
  return clock.speed;
}

/** True while WATCH THE CYCLE is going round. */
export function watching(clock: SimClock, real: number): boolean {
  return clock.own && !clock.paused && clock.watch !== null && clock.speed > 1 && simNow(clock, real) < clock.watch.to;
}

/** True while the glide back to the shared moment is under way. */
export function gliding(clock: SimClock, real: number): boolean {
  return !clock.own && clock.glide !== null && real - clock.glide.startReal < GLIDE_MS;
}

/** The clock held where it shows now, on its own time. */
function anchored(clock: SimClock, real: number, change: Partial<SimClock>): SimClock {
  const at = simNow(clock, real);
  return { own: true, anchorReal: real, anchorSim: at, speed: speedNow(clock, real) || clock.speed, paused: clock.own && clock.paused, watch: null, glide: null, ...change };
}

/** Push 7: a saved scene's clock, held at moment `sim` at its saved speed (0 paused; a speed the ladder hasn't got: x1). */
export function loadedClock(real: number, sim: number, speed: number): SimClock {
  const known = SPEEDS.find((each) => each === speed);
  return { own: true, anchorReal: real, anchorSim: sim, speed: known ?? 1, paused: speed === 0, watch: null, glide: null };
}

/** [ || ]: pause, or go on from where it is held. */
export function togglePause(clock: SimClock, real: number): SimClock {
  const held = clock.own && clock.paused;
  return anchored(clock, real, { paused: !held, speed: held ? clock.speed : speedNow(clock, real) || clock.speed });
}

/** The speed ladder: one of `SPEEDS`. Not paused by it (a paused clock stays paused at its new speed). */
export function setSpeed(clock: SimClock, real: number, speed: number): SimClock {
  return anchored(clock, real, { speed });
}

/** The cycle strip dragged: the clock to sim moment `sim` (paused stays paused; running runs on from there). */
export function scrubTo(clock: SimClock, real: number, sim: number): SimClock {
  return anchored(clock, real, { anchorSim: sim });
}

/**
 * The sim moment at point `f` (0 to 1) of the cycle the clock is in now: what the cycle strip's cells stand for. Kept a hair
 * short of the next cycle's start, so the end of the strip is this cycle's last moment.
 */
export function momentAt(clock: SimClock, real: number, minutes: number, f: number): number {
  const length = cycleMs(minutes);
  const n = Math.floor((simNow(clock, real) - CYCLE_EPOCH) / length);
  return CYCLE_EPOCH + (n + Math.min(1 - 1e-9, Math.max(0, f))) * length;
}

/**
 * WATCH THE CYCLE: from the OPEN MOMENT of the cycle shown now, the whole cycle in about a minute, and on through the turn to
 * the end of the next cycle's spreading out, where it carries on at x1.
 */
export function watchCycle(clock: SimClock, real: number, minutes: number): SimClock {
  const length = cycleMs(minutes);
  const start = momentAt(clock, real, minutes, 0);
  return { own: true, anchorReal: real, anchorSim: start, speed: length / WATCH_MS, paused: false, watch: { to: start + length * (1 + SPREAD_TO) }, glide: null };
}

/** Any touch while WATCH THE CYCLE goes round stops it where it is (paused there). A clock not watching is left as it is. */
export function stopWatch(clock: SimClock, real: number): SimClock {
  return watching(clock, real) ? anchored(clock, real, { paused: true, speed: 1 }) : clock;
}

/**
 * [ NOW ], and leaving SANDBOX: glide back to the shared moment. More than two cycles away (x1M left running), the glide
 * starts from the same point of the cycle before the shared one, so it crosses at most two turns (each turn makes a cycle,
 * about 80 ms on the thread); going round the turns is the cycle's own zoom, so even that has no cut in the picture's size.
 */
export function backToNow(clock: SimClock, real: number, minutes: number): SimClock {
  if (!clock.own && clock.glide === null) return clock;
  let from = simNow(clock, real);
  const length = cycleMs(minutes);
  if (Math.abs(real - from) > 2 * length) from = real - length - fold(real - from, length);
  return { ...SHARED, glide: { fromSim: from, startReal: real } };
}

/** `v` folded into 0 to `span`. */
const fold = (v: number, span: number): number => v - span * Math.floor(v / span);

/**
 * How many years one cycle stands for: the footing of the time-scale line (`../shared/time-scale.ts`). A choice, not a
 * measurement (the coordinator's to change): a cycle long enough for suns to burn out and holes to swallow the rest.
 */
export const CYCLE_YEARS = YEARS_PER_CYCLE;

/** The cosmos's rate at real time `real`, in sim seconds a real second: the cycle's years over its real length, times the speed. */
export function cosmosRate(clock: SimClock, real: number, minutes: number): number {
  return (speedNow(clock, real) * CYCLE_YEARS * YEAR_S) / (cycleMs(minutes) / 1000);
}

/** The words of a speed on the ladder (or of one between, by the nearest below). */
export function speedWord(speed: number): string {
  if (speed <= 0) return 'PAUSED';
  let word: string = SPEED_WORDS[0];
  for (let i = 0; i < SPEEDS.length; i += 1) if (speed >= SPEEDS[i] * 0.999) word = SPEED_WORDS[i];
  return word;
}

/** What a press does in SANDBOX (push 1: the cosmic tools; STAR, PLANET and the rest come with the galaxies). */
export type Tool = 'look' | 'friction' | 'hole';
export const TOOLS: readonly { id: Tool; word: string; tip: string }[] = [
  { id: 'look', word: 'LOOK', tip: 'DRAG TO MOVE ACROSS THE UNIVERSE, THE WHEEL ZOOMS WHERE THE POINTER IS' },
  { id: 'friction', word: 'FRICTION', tip: 'DRAG TO MAKE THE MATTER UNDER THE POINTER BURN. IT FADES BACK INTO THE TIMELINE' },
  { id: 'hole', word: 'HOLE', tip: 'A PRESS DROPS A SMALL BLACK HOLE THAT GROWS LIKE THE OTHERS, THEN FADES BACK' },
];

/** SANDBOX as the page holds it: on or not, its clock, its tool. */
export type Sandbox = { on: boolean; clock: SimClock; tool: Tool };

export const CALM: Sandbox = { on: false, clock: SHARED, tool: 'look' };

/** The action that carries it to the sky's thread (`sandbox {...}`), and back from it. */
export const SANDBOX_ACTION = 'sandbox';
/** Push 4 (SPEC-starfield-3): `[ < ]`, inside a galaxy, takes what POWERS added back REWIND_S seconds (up to two minutes). */
export const REWIND_ACTION = 'rewind';
export const REWIND_S = 5;
export function sandboxAction(sandbox: Sandbox): string {
  return `${SANDBOX_ACTION} ${JSON.stringify(sandbox)}`;
}
export function readSandboxAction(action: string): Sandbox | null {
  if (!action.startsWith(`${SANDBOX_ACTION} `)) return null;
  try {
    const raw = JSON.parse(action.slice(SANDBOX_ACTION.length + 1)) as Partial<Sandbox>;
    const c = raw.clock as Partial<SimClock> | undefined;
    if (typeof c !== 'object' || c === null) return null;
    const n = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
    const clock: SimClock = {
      own: c.own === true,
      anchorReal: n(c.anchorReal, 0),
      anchorSim: n(c.anchorSim, 0),
      speed: Math.max(0, Math.min(SPEEDS[SPEEDS.length - 1], n(c.speed, 1))),
      paused: c.paused === true,
      watch: c.watch !== null && typeof c.watch === 'object' ? { to: n(c.watch.to, 0) } : null,
      glide: c.glide !== null && typeof c.glide === 'object' ? { fromSim: n(c.glide.fromSim, 0), startReal: n(c.glide.startReal, 0) } : null,
    };
    const tool: Tool = raw.tool === 'friction' || raw.tool === 'hole' ? raw.tool : 'look';
    return { on: raw.on === true, clock, tool };
  } catch {
    return null;
  }
}

/** The page's one SANDBOX (only one sky runs at a time): the strip, the readout and the sky's hookup read it. */
let current: Sandbox = CALM;
const listeners = new Set<() => void>();
export function sandboxNow(): Sandbox {
  return current;
}
export function setSandbox(next: Sandbox): void {
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}
export function subscribeToSandbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
