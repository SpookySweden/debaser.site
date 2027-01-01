import type { Values } from '../knobs';
import { GO_ACTION } from '../marks';
import { newSandbox, stepSandbox, type Free, type Sandbox, type Stepper } from '../starfieldplus/powers';
import type { Camera, StarSystem } from '../starfieldplus/universe';
import { EVERY_SUN, orbitAt } from '../starfieldplus/world-pace';
import { describe, HEART_KEY, type Candidate, type CrashLog, type CrashRecord } from './crash-log';
import type { Heart } from './live-step';
import type { Snapshot } from './sandbox-rewind';

/**
 * CRASH MARKS X3, CLICK TO SEE (TURNS-AND-CRASHES.md; Luke, 2026-12-11: "click to see"; his answers: a past crash "Ghost replay",
 * a coming one "Fly, follow, slow"). PORTABLE: plain numbers, no clock of its own, no browser.
 *
 *   - A COMING crash (red): the camera flies to where both bodies are in view and follows them in; a fast TIME eases down to 1
 *     for the last of it and goes back 2 s after the hit (a key press on TIME cancels the easing).
 *   - A PAST crash (purple), young (under two minutes): it plays again as faint dots, three seconds before to three after, from
 *     a COPY of the rewind's snapshot nearest three seconds before (the real sandbox is never touched), and fades.
 *   - An older one: the camera flies to the place and stays.
 */

/** Seconds the camera takes to arrive, and how long it holds an old crash's place before it is let go. */
export const FLY_S = 1.8;
export { GO_ACTION };
export const HOLD_S = 8;
/** Real seconds after a coming crash that the camera follows, and that time stays at 1. */
export const AFTER_S = 2;
/** A past crash this young (real seconds of the galaxy) is replayed; older, it is flown to. */
export const YOUNG_S = 120;
/** The ghost's length each side of the crash (seconds), most dots, and the most steps flown to find the crash. */
export const GHOST_SIDE_S = 3;
export const GHOST_DOTS = 64;
export const GHOST_FIND = 900;
/** The two bodies are within this share of the picture's width when the camera has arrived. */
export const IN_VIEW = 0.6;

export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };
type Vec = { x: number; y: number; z: number };

export type Go = {
  key: string;
  /** Coming (follow, slow) or old (fly to and stay). */
  soon: boolean;
  who: [string, string];
  /** The crash's place, and its time in the galaxy's time (kept right from the foresight's latest word). */
  x: number;
  y: number;
  z: number;
  t: number;
  /** Galaxy seconds a real second at the click, and the TIME knob then (a change of it cancels the easing). */
  rate0: number;
  timeWas: number;
  easing: boolean;
  from: Pose;
  /** Unit way from the target to the camera, kept. */
  dir: Vec;
  /** Real seconds since the click, and since the crash was reached. */
  age: number;
  after: number;
  /** The camera's distance the last step, for the check. */
  dist: number;
  /** A second sun's flight: how far off the view stands, come to a little at a time (`STAND_EASE`). */
  stand?: number;
};

const turn = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const ease = (k: number): number => k * k * (3 - 2 * k);

/** V4b: a second sun's key (`fw:<its event's id>`), and who knows where it is (`fated-hookup.ts` says): it is one of its system's suns, not a loose body. */
export const WANDER_KEY = 'fw:';
/** Its flight's own IN_VIEW: the two suns may lie one above the other, and a picture is a good deal wider than it is high. */
export const WANDER_VIEW = 0.3;
/**
 * ...and how much of the way to its distance the view goes a step. How wide a system is drawn goes by how far off the view stands, and here
 * the view stands off by how wide the two are drawn: gone to at once, each step made up for the one before and the view flipped between two places.
 */
export const STAND_EASE = 0.06;
export const WANDER_AT: { of: ((sb: Sandbox, id: string) => Vec | null) | null } = { of: null };

/** Where a body is, by its key (`f12` a free body, `s3` a system's sun); null when it is gone or the heart. */
export function bodyAt(sb: Sandbox, systems: readonly StarSystem[], key: string): Vec | null {
  if (key === HEART_KEY) return null;
  if (key.startsWith(WANDER_KEY)) return WANDER_AT.of?.(sb, key.slice(WANDER_KEY.length)) ?? null;
  if (key[0] === 'f') {
    const id = Number(key.slice(1));
    for (const b of sb.free) if (b.alive && b.id === id) return b;
    return null;
  }
  if (key[0] === 's') {
    const k = Number(key.slice(1));
    const s = systems[k];
    return s === undefined ? null : { x: s.x + sb.off[k * 3], y: s.y + sb.off[k * 3 + 1], z: s.z + sb.off[k * 3 + 2] };
  }
  return null;
}

/** TRUE BODIES: where a body or a place is DRAWN, in the camera's numbers (sim.ts `seenPlace`): what the flight goes to. */
type SeenAt = (b: Vec) => Vec;
const asItIs: SeenAt = (b) => b;

/** The camera flight begun for a mark (`rate0`: galaxy seconds a real second now). */
export function startGo(c: Candidate, camera: Camera, rate0: number, timeWas: number, seen: SeenAt = asItIs): Go {
  const at = seen({ x: c.x, y: c.y, z: c.z });
  let dx = camera.x - at.x;
  let dy = camera.y - at.y;
  let dz = camera.z - at.z;
  let len = Math.hypot(dx, dy, dz);
  if (!(len > 1e-6)) [dx, dy, dz, len] = [0, 0, 1, 1];
  return {
    key: c.key,
    soon: c.soon,
    who: c.who,
    x: c.x,
    y: c.y,
    z: c.z,
    t: c.t,
    rate0,
    timeWas,
    easing: c.soon && rate0 > 1,
    from: { x: camera.x, y: camera.y, z: camera.z, yaw: camera.yaw, pitch: camera.pitch },
    dir: { x: dx / len, y: dy / len, z: dz / len },
    age: 0,
    after: 0,
    dist: len,
  };
}

/** TIME as it should run while the camera follows a coming crash: the knob eased down to 1 over what is left, back after `AFTER_S`. */
export function easedTime(go: Go, now: number, time: number): number {
  if (!go.easing) return time;
  const left = go.t - now;
  if (left <= 0) return 1;
  return Math.min(time, Math.max(1, left / 2));
}

export function goValues(go: Go | undefined, now: number, values: Values): Values {
  if (go === undefined || !go.easing) return values;
  const time = values.time as number;
  const eased = easedTime(go, now, time);
  return eased === time ? values : { ...values, time: eased };
}

/**
 * One step after the galaxy's: the camera put on its way (blended from where it was over `FLY_S`), the time easing kept or let
 * go. Returns false when the go is over (the caller then lets the camera glide back).
 */
export function stepGo(go: Go, sb: Sandbox, systems: readonly StarSystem[], camera: Camera, now: number, dt: number, time: number, w: number, seen: SeenAt = asItIs): boolean {
  go.age += dt;
  if (go.easing && time !== go.timeWas) go.easing = false;
  // The target: midway between the two while they live, else the crash's own place.
  const [aAt, bAt] = [bodyAt(sb, systems, go.who[0]), bodyAt(sb, systems, go.who[1])];
  const a = aAt === null ? null : seen(aAt);
  const b = bAt === null ? null : seen(bAt);
  const done = go.soon && now >= go.t;
  if (done) go.after += dt;
  const met = seen({ x: go.x, y: go.y, z: go.z });
  let tx = met.x;
  let ty = met.y;
  let tz = met.z;
  let gap = 0;
  // (V4b: nothing is met when a second sun goes, so the view stays on the two of them to the end.)
  if (a !== null && b !== null && (!done || go.who[0].startsWith(WANDER_KEY))) {
    [tx, ty, tz] = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
    gap = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  // Far enough that both are inside IN_VIEW of the picture, never nearer than a few units.
  let far = Math.max(5, (1.15 * gap * camera.focal) / ((go.who[0].startsWith(WANDER_KEY) ? WANDER_VIEW : IN_VIEW) * w));
  if (go.who[0].startsWith(WANDER_KEY)) {
    go.stand ??= far;
    go.stand += (far - go.stand) * STAND_EASE;
    far = go.stand;
  }
  go.dist = far;
  const p = ease(Math.min(1, go.age / FLY_S));
  const goal = { x: tx + go.dir.x * far, y: ty + go.dir.y * far, z: tz + go.dir.z * far };
  camera.x = go.from.x + (goal.x - go.from.x) * p;
  camera.y = go.from.y + (goal.y - go.from.y) * p;
  camera.z = go.from.z + (goal.z - go.from.z) * p;
  const [fx, fy, fz] = [tx - camera.x, ty - camera.y, tz - camera.z];
  const yawTo = Math.atan2(fx, fz);
  const pitchTo = Math.atan2(fy, Math.hypot(fx, fz));
  camera.yaw = go.from.yaw + turn(go.from.yaw, yawTo) * p;
  camera.pitch = go.from.pitch + (pitchTo - go.from.pitch) * p;
  if (go.soon) return !(done && go.after >= AFTER_S);
  return go.age < HOLD_S;
}

// ---- the ghost: a past crash played again ----

export type Ghost = {
  key: string;
  /** Where the crash was. */
  x: number;
  y: number;
  z: number;
  /** The scratch copy, being flown (null when it is done), and the dots tracked. */
  sb: Sandbox | null;
  ids: number[];
  /** Steps flown, the step the crash was met at (-1: not yet), and the steps flown after it. */
  k: number;
  met: number;
  extra: number;
  dt: number;
  t: number;
  /** Positions of each tracked body at each step: [step][body][xyz]. */
  pos: Float32Array;
  last: Float32Array;
  frames: number;
  bodies: number;
  /** Playing: the first and last step shown, real seconds into it, and whether there is anything to show. */
  from: number;
  to: number;
  clock: number;
  state: 'making' | 'playing' | 'none';
  /** The two that met, by key, and the step each was at the crash (for the check). */
  who: [string, string];
  /** What the copy was made of (the snapshot's age, for the check). */
  stepper: Stepper | null;
};

/** The snapshot of the rewind nearest `sec` real seconds before a crash (null when the ring does not reach). `last`: the ring's newest snapshot's clock. */
export function snapshotFor(snaps: readonly Snapshot[], last: number, every: number, crashLs: number, sec: number): Snapshot | null {
  const n = snaps.length;
  if (n === 0 || !Number.isFinite(last) || !(every > 0)) return null;
  const back = Math.round((last - (crashLs - sec)) / every);
  const at = n - 1 - back;
  if (at < 0 || back < 0) return at < 0 && back >= 0 ? null : snaps[n - 1];
  return snaps[at];
}

/** Whether a crash is young enough to play again and the ring reaches back to it. */
export const young = (log: CrashLog, rec: CrashRecord): boolean => log.ls - rec.ls <= YOUNG_S && log.ls - rec.ls >= 0;

type Make = { systems: readonly StarSystem[]; count: number; shown: number; pull: number; dt: number; t: number; edge: number | undefined; mostFree: number; nextId: number; hearts: readonly Heart[]; stepper: Stepper; random: () => number };

/** A ghost begun from a snapshot (COPIED: its arrays are the scratch's own; the snapshot is not touched). */
export function newGhost(snap: Snapshot, rec: CrashRecord, m: Make): Ghost {
  const sb = newSandbox();
  sb.edge = m.edge;
  sb.mostFree = m.mostFree;
  sb.nextId = m.nextId;
  sb.touched = true;
  sb.off.set(snap.off);
  sb.vel.set(snap.vel);
  sb.how.set(snap.how);
  sb.grown.set(snap.grown);
  sb.moving.length = 0;
  for (const k of snap.moving) sb.moving.push(k);
  sb.well = snap.well === null ? null : { x: snap.well.x, y: snap.well.y, z: snap.well.z };
  sb.free.length = 0;
  for (const f of snap.free) sb.free.push({ ...f });
  sb.stepper = m.stepper;
  // The dots: the bodies nearest the crash (the two that met first), as many as the cap.
  const near = sb.free.filter((f) => f.alive && f.id !== undefined).map((f) => ({ f, d: (f.x - rec.x) ** 2 + (f.y - rec.y) ** 2 + (f.z - rec.z) ** 2 }));
  const named = new Set([rec.light.key, rec.heavy.key]);
  near.sort((p, q) => Number(named.has(`f${q.f.id}`)) - Number(named.has(`f${p.f.id}`)) || p.d - q.d);
  const ids = near.slice(0, GHOST_DOTS).map((e) => e.f.id as number);
  const frames = GHOST_FIND + 600;
  const g: Ghost = {
    key: `c${rec.n}`,
    x: rec.x,
    y: rec.y,
    z: rec.z,
    sb,
    ids,
    k: 0,
    met: -1,
    extra: 0,
    dt: m.dt,
    t: rec.t,
    pos: new Float32Array(frames * ids.length * 3),
    last: new Float32Array(ids.length * 3),
    frames: 0,
    bodies: ids.length,
    from: 0,
    to: 0,
    clock: 0,
    state: 'making',
    who: [rec.light.key, rec.heavy.key],
    stepper: m.stepper,
  };
  sb.onCrash = (e) => {
    if (g.met >= 0) return;
    const d = describe(new Set(), sb, m.systems, rec.t, 0, 0, e);
    if ((d.light.key === rec.light.key && d.heavy.key === rec.heavy.key) || (d.light.key === rec.heavy.key && d.heavy.key === rec.light.key)) g.met = g.k;
  };
  g.sb = sb;
  put(g);
  // (A lump made by a crash is not tracked: only what was there at the start.)
  return g;
}

function put(g: Ghost): void {
  const sb = g.sb as Sandbox;
  const n = g.ids.length;
  for (let i = 0; i < n; i += 1) {
    let f: Free | undefined;
    for (const b of sb.free) if (b.id === g.ids[i]) f = b;
    if (f !== undefined && f.alive) [g.last[i * 3], g.last[i * 3 + 1], g.last[i * 3 + 2]] = [f.x, f.y, f.z];
    const at = (g.frames * n + i) * 3;
    g.pos[at] = g.last[i * 3];
    g.pos[at + 1] = g.last[i * 3 + 1];
    g.pos[at + 2] = g.last[i * 3 + 2];
  }
  g.frames += 1;
}

/** The ghost made on: steps of the copy (at least one) while `budgetMs` lasts; when the crash is met and its after is flown, it plays. */
export function stepGhostMaking(g: Ghost, m: Pick<Make, 'systems' | 'count' | 'shown' | 'pull' | 'random'>, budgetMs: number, clock: () => number): void {
  if (g.state !== 'making' || g.sb === null) return;
  const from = clock();
  do {
    stepSandbox(g.sb, m.systems, m.count, m.shown, orbitAt(g.t + (g.k - 180) * g.dt, EVERY_SUN), g.dt, m.pull, m.random);
    g.k += 1;
    put(g);
    if (g.met >= 0) g.extra += 1;
    const side = Math.min(g.met >= 0 ? g.met : 0, Math.round(GHOST_SIDE_S * 60));
    if (g.met >= 0 && g.extra >= side) {
      g.from = Math.max(0, g.met - side);
      g.to = Math.min(g.frames - 1, g.met + side);
      g.sb = null;
      g.state = 'playing';
      return;
    }
    if (g.k >= GHOST_FIND && g.met < 0) {
      g.sb = null;
      g.state = 'none';
      return;
    }
  } while (clock() - from < budgetMs);
}

/** The ghost's frame at `clock` real seconds into its six (the crash at the middle). */
export function ghostFrame(g: Ghost): number {
  const span = g.to - g.from;
  return g.from + Math.min(span, Math.round((g.clock / (GHOST_SIDE_S * 2)) * span));
}

/** The playing ghost's step on: false when it has faded out (the sixth second and a little more). */
export function stepGhost(g: Ghost, dt: number): boolean {
  if (g.state !== 'playing') return g.state === 'making';
  g.clock += dt;
  return g.clock < GHOST_SIDE_S * 2 + 0.6;
}

/** How strong the dots are: 0.45 at most, in over a quarter second, out over the last half. */
export function ghostStrength(g: Ghost): number {
  const end = GHOST_SIDE_S * 2;
  return 0.45 * Math.min(1, g.clock / 0.25, Math.max(0, (end + 0.6 - g.clock) / 0.5));
}

/** Where the tracked body `i` is at the ghost's frame. */
export function ghostAt(g: Ghost, i: number, out: Vec): Vec {
  const at = (ghostFrame(g) * g.bodies + i) * 3;
  out.x = g.pos[at];
  out.y = g.pos[at + 1];
  out.z = g.pos[at + 2];
  return out;
}
