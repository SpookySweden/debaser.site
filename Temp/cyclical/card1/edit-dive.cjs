// Card 1 (THE SPEED SELECTOR) in dive.ts: the galaxy's bodies at the asked pace (TIME = pace / 1 HOUR/S, up to TIME's top),
// and the RUNNING and FRAME readings. Applied to the file named (default: Temp/cyclical/card1/dive.ts).
const fs = require('fs');
const f = process.argv[2] || 'Temp/cyclical/card1/dive.ts';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`not once: ${a.slice(0, 120)}`);
  s = s.replace(a, b);
};
rep(
  "import { cycleMs, readSandboxAction, REWIND_ACTION, REWIND_S, speedNow } from './sandbox';",
  "import { cycleMs, HOUR_S, readSandboxAction, REWIND_ACTION, REWIND_S, speedNow, worldSince, type SimClock } from './sandbox';",
);
// The phase remembers the TIME it was laid at.
rep(
  'export type GalaxyPhase = { place: Place; age: number | undefined; own: Values | null; laid: Values; tick: number;',
  'export type GalaxyPhase = { place: Place; age: number | undefined; own: Values | null; laid: Values; tick: number; time?: number;',
);
rep(
  `export function galaxyValues(state: OmegaState, values: Values): Values {
  const phase = state.phase;
  if (phase === null || phase === undefined) return values;
  if (phase.own !== values) {
    phase.laid = layFor(phase.place, state.seed, values).laid;
    phase.own = values;
  }`,
  `export function galaxyValues(state: OmegaState, values: Values): Values {
  const phase = state.phase;
  if (phase === null || phase === undefined) return paced(values, paceTime(state.cosmos.root.sandbox.clock));
  const time = paceTime(state.cosmos.root.sandbox.clock);
  if (phase.own !== values || phase.time !== time) {
    phase.laid = layFor(phase.place, state.seed, paced(values, time)).laid;
    phase.own = values;
    phase.time = time;
  }`,
);
rep(
  `  const { laid, age } = layFor(phase.place, state.seed, values);
  phase.laid = laid;
  phase.own = values;`,
  `  const time = paceTime(cosmos.root.sandbox.clock);
  const { laid, age } = layFor(phase.place, state.seed, paced(values, time));
  phase.laid = laid;
  phase.own = values;
  phase.time = time;`,
);
// The helpers, before galaxyValues.
rep(
  `export function galaxyValues(state: OmegaState, values: Values): Values {`,
  `/**
 * Card 1, THE SPEED SELECTOR (LIFE-LAYER.md §14.1): on a pace clock the galaxy's bodies go at the asked pace, today's motion
 * at TIME 1 being 1 HOUR/S (until card 2 gives each world its own day and year), up to TIME's top (\`TIME_MOST\`, the most its
 * step takes): asked for more, RUNNING says how far short it falls. Not paused, not on LIVE's multiples: TIME as it is set.
 */
export const TIME_MOST = 3;
function paceTime(clock: SimClock): number | undefined {
  if (!clock.own || !(clock.pace > 0) || clock.paused) return undefined;
  return Math.min(TIME_MOST, clock.pace / HOUR_S);
}
/** The values with TIME at the pace's (one object for each values and TIME, so what is kept by them stays kept). */
const PACED = new WeakMap<Values, { time: number; values: Values }>();
function paced(values: Values, time: number | undefined): Values {
  if (time === undefined) return values;
  const kept = PACED.get(values);
  if (kept !== undefined && kept.time === time) return kept.values;
  const out = { ...values, time };
  PACED.set(values, { time, values: out });
  return out;
}

/**
 * Card 1's RUNNING and FRAME, measured: the world time a pace clock actually advanced a real second (inside a galaxy, its
 * bodies' own time, an hour for each second of it at TIME 1; on the web, the clock's, as the rails cost the same at any
 * pace), and what a frame takes from its first step to its picture (ms, eased), in SANDBOX too, where AUTO's governor counts
 * nothing. Both eased over about half a second.
 */
const PACE_METER = { from: -1, frameMs: 0, real: -1, world: 0, running: -1, inside: false };
function frameDone(state: OmegaState): void {
  const now = CYCLICAL_CLOCK.perf();
  if (PACE_METER.from >= 0) {
    const cost = now - PACE_METER.from;
    PACE_METER.frameMs = PACE_METER.frameMs === 0 ? cost : PACE_METER.frameMs + (cost - PACE_METER.frameMs) * 0.1;
  }
  PACE_METER.from = -1;
  const clock = state.cosmos.root.sandbox.clock;
  if (!clock.own || !(clock.pace > 0)) {
    PACE_METER.real = -1;
    PACE_METER.running = -1;
    return;
  }
  const galaxy = state.rung === 'galaxy' ? state.galaxy : null;
  const world = galaxy !== null ? simTime(galaxy) * HOUR_S : worldSince(clock, CYCLICAL_CLOCK.now());
  // Gone in or out: the other time is counted, from the next frame.
  if (PACE_METER.inside !== (galaxy !== null)) PACE_METER.real = -1;
  PACE_METER.inside = galaxy !== null;
  const real = CYCLICAL_CLOCK.now();
  const was = PACE_METER.real;
  const moved = world - PACE_METER.world;
  PACE_METER.real = real;
  PACE_METER.world = world;
  // (The first frame, or one after the rung changed which time is counted: nothing to say yet.)
  if (was < 0 || real - was <= 0 || real - was > 1000 || moved < 0) return;
  const pace = (moved * 1000) / (real - was);
  PACE_METER.running = PACE_METER.running < 0 ? pace : PACE_METER.running + (pace - PACE_METER.running) * 0.1;
}
/** RUNNING (world seconds a real second; only on a pace clock) and FRAME (ms) for the selector, quiet (the readout's). */
function paceReadings(): Reading[] {
  const out: Reading[] = [{ id: 'frame-ms', label: 'FRAME', value: PACE_METER.frameMs, most: 16, quiet: true }];
  if (PACE_METER.running >= 0) out.push({ id: 'pace-running', label: 'RUNNING', value: PACE_METER.running, most: 1, quiet: true });
  return out;
}

export function galaxyValues(state: OmegaState, values: Values): Values {`,
);
// The frame's start: its first step.
rep(
  `export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {
`,
  `export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {
  if (PACE_METER.from < 0) PACE_METER.from = CYCLICAL_CLOCK.perf();
`,
);
rep(
  `  render: renderOmega,`,
  `  render: (state, values, pixels, palette, env) => {
    renderOmega(state, values, pixels, palette, env);
    frameDone(state);
  },`,
);
rep(
  `    if (state.galaxy === null || state.rung !== 'galaxy') return [...cosmos, scaleReading(state)];`,
  `    if (state.galaxy === null || state.rung !== 'galaxy') return [...cosmos, scaleReading(state), ...paceReadings()];`,
);
rep(
  `    return [...(starfieldplusEngine.meters?.(state.galaxy, galaxyValues(state, values), env) ?? []), ...bars, ...galaxyReadings(state, values)];`,
  `    return [...(starfieldplusEngine.meters?.(state.galaxy, galaxyValues(state, values), env) ?? []), ...bars, ...galaxyReadings(state, values), ...paceReadings()];`,
);
// On a pace clock the galaxy's rate on the readout is the pace's (TIME 1 named 1 HOUR/S, LIFE-LAYER §14.5 card 1).
rep(
  `  if (!sped) out.push({ id: 'galaxy-rate', label: 'RATE', value: galaxyRate(values) * (galaxy?.ease ?? 1), most: 3 * GALAXY_DAY_S, quiet: true });`,
  `  const time = paceTime(state.cosmos.root.sandbox.clock);
  if (time !== undefined) out.push({ id: 'galaxy-rate', label: 'RATE', value: time * HOUR_S * (galaxy?.ease ?? 1), most: TIME_MOST * HOUR_S, quiet: true });
  else if (!sped) out.push({ id: 'galaxy-rate', label: 'RATE', value: galaxyRate(values) * (galaxy?.ease ?? 1), most: 3 * GALAXY_DAY_S, quiet: true });`,
);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok', f);
