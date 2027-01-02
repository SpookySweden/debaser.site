import type { Look } from './edits';
import type { LooseSystem } from './loose';
import { placeOnOrbit, KEPLER, MOST_SYSTEMS, type Camera, type Orbit, type StarSystem, type Vec } from './universe';

/**
 * STARFIELDPLUS's sandbox (step 4; Luke, 2026-11-29: "the other interactions need to be massively reworked to be more fun
 * powerful and meaningfully interactive"): what you add to the universe and what you do to it. The seeded systems go on
 * their rails (`./universe.ts`) until something disturbs them: then a whole system (its sun, with its planets still going
 * round it) is pushed about by gravity, flung, merged into another, shattered, swallowed or blown apart. What you add (suns,
 * planets, black holes) and what is set loose (the planets of a sun that went nova) are free bodies, moved by real gravity
 * (the same strength the rails are made with), and collide: slow, they merge; fast, the smaller shatters into sparks.
 *
 * Nothing here is drawn: `./sim.ts` draws it. Every number is in the universe's own units and seconds.
 */

/** The strength of gravity: the rails' own (a planet's turn rate is KEPLER times the root of its sun's mass over a cubed). */
export const G = KEPLER * KEPLER;
/** The most free bodies at once (the oldest goes first), sparks and flashes. */
export const MOST_FREE = 160;
/** R4: the most free bodies a state may be given room for (`sb.mostFree`); what the drawing makes room for. */
export const MOST_FREE_EVER = 2000;
export const MOST_SPARKS = 2400;
const MOST_FLASHES = 24;
/** What a free body is. */
export const SUN = 0;
export const PLANET = 1;
export const HOLE = 2;
/** How a system is: on its rails (or pushed about, still whole), gone (swallowed or merged away), or a dead sun after a nova. */
export const WHOLE = 0;
export const GONE = 1;
export const DWARF = 2;

export type Free = {
  kind: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  m: number;
  r: number;
  tone: number;
  heat: number;
  /** TRUE COLOUR: the planet of a system it was (the system x 16 + the planet), so it keeps its colour; unset for one added. */
  of?: number;
  /** Toward what pulls it hardest (unit, in the universe), for which side of a planet is lit. */
  lx: number;
  ly: number;
  lz: number;
  alive: boolean;
  /** Where it was drawn last (NaN when not), so a press can take hold of it; and how big. */
  sx: number;
  sy: number;
  sr: number;
  /** CRASH MARKS (X1): its number, handed out by `addFree` and carried by a rewind's copy; and the planet it was set loose from. */
  id?: number;
  from?: { k: number; p: number };
  /** BODY EDITOR B6 (`loose.ts`): which body of which system it is, set loose by an edit: planet `p` (-1 a sun), moon `m` (-1 none; a second sun 1). A rewind's copy and a saved scene keep it. */
  part?: { k: number; p: number; m: number };
  /** ...and what was set of how it looks since (its AIR, RINGS, TYPE, SPIN, AXIS): a new one each time, so a rewind's copy has the old. */
  look?: Look;
  /** Kept on its own orbit round what it goes round while another body of its system flies free (`cyclical/keep-rails.ts`): the orbit, the system's time on it, and what it and that one weighed then. */
  rail?: Orbit;
  railAt?: number;
  railM?: number;
  railBy?: number;
};

/** CRASH MARKS (X1): one of the two that met: a free body, or a railed sun (`system`, `body` null) or planet. */
export type CrashWho = { kind: number; m: number; body: Free | null; system: number; planet: number; heart?: boolean };
/** CRASH MARKS (X1): a crash, told to `sb.onCrash` once its outcome is known. `lumps`: the free bodies the crash made. */
export type CrashEvent = { t: number; x: number; y: number; z: number; a: CrashWho; b: CrashWho; fast: boolean; outcome: 'merged' | 'shattered' | 'swallowed' | 'blown'; lumps: Free[] };

export type Flash = { x: number; y: number; z: number; age: number; size: number; heat: number };

/** What the pointer holds: a system, a free body, or the gravity well; how far in front of the camera; how it was moving. */
export type Grab = {
  what: 'system' | 'free' | 'well';
  /** The system held (what: system), or the free body held (what: free). */
  index: number;
  body: Free | null;
  depth: number;
  /** How the hand moves (units a second, eased), where it was last step (in dots), and how far it has gone in all. */
  vx: number;
  vy: number;
  vz: number;
  handX: number;
  handY: number;
  moved: number;
  /** In RUSH, from the repeat the camera is in to the universe's own (the cosmos repeats; the sandbox has one copy). */
  shiftX: number;
  shiftY: number;
  shiftZ: number;
  /** A held system's push when it was taken (a press without a drag puts it back); whether a planet let go still is set on an orbit. */
  startX: number;
  startY: number;
  startZ: number;
  orbit: boolean;
};

export type Sandbox = {
  /** Each system's push away from its seeded place, its speed, how it is (WHOLE, GONE, DWARF), and its sun's mass grown by mergers. */
  off: Float32Array;
  vel: Float32Array;
  how: Uint8Array;
  /** BODY EDITOR B6: the systems off their rails that are drawn as themselves (`loose.ts`, which alone writes it). */
  loose?: Map<number, LooseSystem>;
  grown: Float32Array;
  /** SKY (LIVING SKY part 9): the suns the dial must not hide, drawn and stepped beyond the first `count` shown (1 each), and the highest of them (-1: none). Set by OMEGA's `skyValues`; nothing else writes them. */
  pins: Uint8Array;
  pinTop: number;
  /** The systems that move (pushed or flung): only these are moved and tested for collisions. */
  moving: number[];
  free: Free[];
  /** Sparks: x, y, z, vx, vy, vz, seconds left, colour (0 to 1), eight numbers each, a ring of them. */
  sparks: Float32Array;
  sparkNext: number;
  flashes: Flash[];
  grab: Grab | null;
  well: Vec | null;
  /** Whether anything has been done to the universe since the last CLEAR (a clean universe skips all of this). */
  touched: boolean;
  /**
   * R4 (SPEC-starfield-3, for CYCLICAL OMEGA's live gravity): what moves things for each substep; null, this file's own
   * (`ownStep`). Collisions, sparks, flashes and the drawing stay STARFIELDPLUS's either way. CLEAR keeps it.
   */
  stepper: Stepper | null;
  /**
   * R4: the most free bodies at once (past it the oldest that is not a black hole goes); MOST_FREE unless set, read through
   * `freeCap` (1 to MOST_FREE_EVER; not a number: MOST_FREE). Free bodies meet each other pair by pair, so 2000 is about two
   * million tests a substep: what a state can afford is the state's to measure. CLEAR keeps it.
   */
  mostFree: number;
  /** How far out (each way from the middle) a free body is lost: EDGE, times the galaxy's `span` (R1207-02); none is EDGE. CLEAR keeps it. */
  edge?: number;
  /** C7 (OMEGA-STRUCTURE, for CYCLICAL OMEGA): who decides what a crash leaves; none, this file's own rule. CLEAR keeps it. */
  crash?: Crash | null;
  /** CRASH MARKS X2: a flight of the galaxy ahead (`cyclical/foresee.ts`) leaves out the suns meeting suns (the dear part of a step); free bodies still meet everything. Only that copy sets it. */
  skipSunCrashes?: boolean;
  /** CRASH MARKS (X1): told of every crash (the record's writer: `cyclical/crash-log.ts`); the next free number; none by default. */
  onCrash?: ((event: CrashEvent) => void) | null;
  nextId?: number;
};

/**
 * C7 (OMEGA-STRUCTURE CROWD.md, R11): asked when two free bodies meet (neither a black hole: a hole swallows), `big` the
 * heavier, `fast` whether this file's own rule would shatter the smaller (else they merge). True: the caller has done it
 * all (what dies, the mass, the momentum, the light); false: this file's own rule, as with no hook. What it adds meets
 * nothing until the next substep.
 */
export type Crash = (sb: Sandbox, big: Free, small: Free, fast: boolean) => boolean;

/** How far out a free body is lost, in a galaxy of THE universe's size. */
export const EDGE = 1500;

/** R4: the free-body cap a sandbox holds to: its `mostFree`, whole, from 1 to MOST_FREE_EVER (Infinity: MOST_FREE_EVER; MOST_FREE when it is not a number). */
export const freeCap = (sb: Sandbox): number =>
  typeof sb.mostFree === 'number' && !Number.isNaN(sb.mostFree) ? Math.min(MOST_FREE_EVER, Math.max(1, Math.floor(sb.mostFree))) : MOST_FREE;

/**
 * R4: moves the free bodies and the pushed systems through one substep of `h` seconds of the universe's time (negative when
 * it runs backwards). `count`: the systems shown; `strength`: GRAVITY's pull (`pullOf`). It may change positions and
 * speeds (`sb.off`, `sb.vel`, `sb.moving`, each free body's x/y/z, vx/vy/vz and its light lx/ly/lz), never add or remove
 * anything: collisions come after it.
 */
export type Stepper = (sb: Sandbox, systems: readonly StarSystem[], count: number, h: number, strength: number) => void;

export function newSandbox(span = 1): Sandbox {
  return {
    edge: EDGE * span,
    off: new Float32Array(MOST_SYSTEMS * 3),
    vel: new Float32Array(MOST_SYSTEMS * 3),
    how: new Uint8Array(MOST_SYSTEMS),
    grown: new Float32Array(MOST_SYSTEMS).fill(1),
    pins: new Uint8Array(MOST_SYSTEMS),
    pinTop: -1,
    moving: [],
    free: [],
    sparks: new Float32Array(MOST_SPARKS * 8),
    sparkNext: 0,
    flashes: [],
    grab: null,
    well: null,
    touched: false,
    stepper: null,
    mostFree: MOST_FREE,
  };
}

/** CLEAR: every system back on its rails, everything added gone. */
export function clearSandbox(sb: Sandbox): void {
  sb.off.fill(0);
  sb.vel.fill(0);
  sb.how.fill(WHOLE);
  sb.grown.fill(1);
  sb.moving = [];
  sb.free = [];
  sb.sparks.fill(0);
  sb.flashes = [];
  sb.grab = null;
  sb.well = null;
  sb.touched = false;
}

/** A system's sun where it is now: its seeded place and its push. */
export function centreOf(sb: Sandbox, system: StarSystem, k: number, out: Vec): Vec {
  out.x = system.x + sb.off[k * 3];
  out.y = system.y + sb.off[k * 3 + 1];
  out.z = system.z + sb.off[k * 3 + 2];
  return out;
}

/** A sun's mass now (grown by what it swallowed; a dead sun keeps some). */
export const massOf = (sb: Sandbox, system: StarSystem, k: number): number => system.mass * sb.grown[k] * (sb.how[k] === DWARF ? 0.6 : 1);
/** A sun's size now: grown with the cube root of its mass. */
export const sunRadiusOf = (sb: Sandbox, system: StarSystem, k: number): number => (sb.how[k] === DWARF ? system.radius * 0.3 : system.radius * Math.cbrt(sb.grown[k]));

/** How strongly what you add pulls (GRAVITY): a quarter as hard at 0, about twice as hard at 100. */
export const pullOf = (pull: number): number => 0.25 + 1.75 * (pull / 100);

function setMoving(sb: Sandbox, k: number): void {
  if (!sb.moving.includes(k)) sb.moving.push(k);
}

/** A new free body; past the most, the oldest go (more than one when the cap was lowered since). */
export function addFree(sb: Sandbox, kind: number, at: Vec, v: Vec, m: number, r: number, tone: number, heat: number): Free {
  const body: Free = { kind, x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, m, r, tone, heat, lx: 0, ly: 1, lz: 0, alive: true, sx: Number.NaN, sy: Number.NaN, sr: 0 };
  body.id = sb.nextId = (sb.nextId ?? 1) + 1;
  sb.free.push(body);
  for (const cap = freeCap(sb); sb.free.length > cap; ) sb.free.splice(Math.max(0, sb.free.findIndex((b) => b.kind !== HOLE)), 1);
  sb.touched = true;
  return body;
}

/** A spark, flying out from a place. */
function spark(sb: Sandbox, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, tone: number): void {
  const n = sb.sparkNext * 8;
  const s = sb.sparks;
  [s[n], s[n + 1], s[n + 2], s[n + 3], s[n + 4], s[n + 5], s[n + 6], s[n + 7]] = [x, y, z, vx, vy, vz, life, tone];
  sb.sparkNext = (sb.sparkNext + 1) % MOST_SPARKS;
}

/** A burst of sparks in every direction (a shell, with some slower inside it), carried along at a speed. */
export function burst(sb: Sandbox, at: Vec, carry: Vec, count: number, speed: number, tone: number, random: () => number): void {
  for (let n = 0; n < count; n += 1) {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    const v = speed * (0.35 + 0.65 * Math.sqrt(random()));
    spark(sb, at.x, at.y, at.z, carry.x + r * Math.cos(turn) * v, carry.y + z * v, carry.z + r * Math.sin(turn) * v, 1.2 + random() * 1.8, (tone + random() * 0.25) % 1);
  }
  sb.touched = true;
}

/** A flash: a ring that grows and fades. */
export function flash(sb: Sandbox, at: Vec, size: number, heat: number): void {
  sb.flashes.push({ x: at.x, y: at.y, z: at.z, age: 0, size, heat });
  if (sb.flashes.length > MOST_FLASHES) sb.flashes.shift();
  sb.touched = true;
}

const here: Vec = { x: 0, y: 0, z: 0 };
const there: Vec = { x: 0, y: 0, z: 0 };
const ahead: Vec = { x: 0, y: 0, z: 0 };

/**
 * A system's planets set loose: each goes on as a free body from where it was, at the speed it had on its orbit (plus the
 * system's own and a kick outward), so a sun gone nova or swallowed leaves its planets flying.
 */
export function releasePlanets(sb: Sandbox, system: StarSystem, k: number, shown: number, t: number, kick: number): void {
  centreOf(sb, system, k, here);
  const count = Math.min(shown, system.planets.length);
  for (let p = 0; p < count; p += 1) {
    const planet = system.planets[p];
    placeOnOrbit(planet, t, there);
    placeOnOrbit(planet, t + 0.01, ahead);
    const [ox, oy, oz] = [there.x, there.y, there.z];
    const out = Math.hypot(ox, oy, oz) || 1;
    const loose = addFree(
      sb,
      PLANET,
      { x: here.x + ox, y: here.y + oy, z: here.z + oz },
      {
        x: sb.vel[k * 3] + (ahead.x - ox) / 0.01 + (ox / out) * kick,
        y: sb.vel[k * 3 + 1] + (ahead.y - oy) / 0.01 + (oy / out) * kick,
        z: sb.vel[k * 3 + 2] + (ahead.z - oz) / 0.01 + (oz / out) * kick,
      },
      0.04 + planet.radius * 0.1,
      planet.radius,
      planet.tone,
      0,
    );
    loose.from = { k, p };
    loose.of = k * 16 + p;
  }
}

/** NOVA: the sun blows apart, its planets thrown out, a dead white sun left where it was. */
export function nova(sb: Sandbox, system: StarSystem, k: number, shown: number, t: number, random: () => number): void {
  if (sb.how[k] !== WHOLE) return;
  releasePlanets(sb, system, k, shown, t, 7);
  centreOf(sb, system, k, here);
  burst(sb, here, { x: sb.vel[k * 3], y: sb.vel[k * 3 + 1], z: sb.vel[k * 3 + 2] }, 420, 26, system.heat * 0.4, random);
  flash(sb, here, system.reach * 1.6 + 6, system.heat);
  sb.how[k] = DWARF;
}

/** A free sun blown apart. */
export function novaFree(sb: Sandbox, body: Free, random: () => number): void {
  burst(sb, body, { x: body.vx, y: body.vy, z: body.vz }, 260, 20, body.heat * 0.4, random);
  flash(sb, body, 14, body.heat);
  body.alive = false;
}

/** A system gone: swallowed or merged away. What was on its rails is lost in sparks, or (merged) set loose. */
function lose(sb: Sandbox, system: StarSystem, k: number, shown: number, t: number, setLoose: boolean, random: () => number): void {
  if (setLoose) releasePlanets(sb, system, k, shown, t, 1.5);
  centreOf(sb, system, k, here);
  burst(sb, here, { x: sb.vel[k * 3], y: sb.vel[k * 3 + 1], z: sb.vel[k * 3 + 2] }, setLoose ? 120 : 220, setLoose ? 8 : 14, system.heat * 0.4, random);
  flash(sb, here, setLoose ? system.radius * 6 : system.reach, system.heat);
  sb.how[k] = GONE;
  sb.vel[k * 3] = sb.vel[k * 3 + 1] = sb.vel[k * 3 + 2] = 0;
}

/** What pulls: black holes, free suns and the gravity well (planets are too light to pull). */
type Puller = { x: number; y: number; z: number; m: number };
const pullers: Puller[] = [];

/**
 * One step of the sandbox: `dt` of the universe's time (negative when it runs backwards), `count` the systems shown, `shown`
 * the planets each keeps, `pull` how strongly what you add pulls. A universe nobody has touched costs nothing; the one held
 * is moved by the hand, not by gravity. `fire` is the step the sparks and flashes go by, where it is not `dt` (SANDBOX's REAL
 * TIME: bodies creep, fire burns at its own pace).
 */
export function stepSandbox(sb: Sandbox, systems: readonly StarSystem[], count: number, shown: number, t: number, dt: number, pull: number, random: () => number, fire: number = dt): void {
  if (!sb.touched) return;
  const strength = pullOf(pull);
  // Sparks and flashes age on the clock, whichever way time runs.
  const real = Math.abs(fire);
  const s = sb.sparks;
  for (let n = 0; n < MOST_SPARKS; n += 1) {
    const i = n * 8;
    if (s[i + 6] <= 0) continue;
    s[i] += s[i + 3] * fire;
    s[i + 1] += s[i + 4] * fire;
    s[i + 2] += s[i + 5] * fire;
    s[i + 6] -= real;
  }
  for (const f of sb.flashes) f.age += real;
  sb.flashes = sb.flashes.filter((f) => f.age < 1.6);

  const SUBSTEPS = 2;
  const h = dt / SUBSTEPS;
  const move = sb.stepper ?? ownStep;
  for (let step = 0; step < SUBSTEPS; step += 1) {
    move(sb, systems, count, h, strength);
    collide(sb, systems, count, shown, t, random);
  }
  if (sb.skipSunCrashes !== true) collideSystems(sb, systems, count, shown, t, random);
  // Gone far out of the universe: lost. The dead are cleared out, and one held that died is let go.
  const edge = sb.edge ?? EDGE;
  for (const b of sb.free) if (Math.abs(b.x) > edge || Math.abs(b.y) > edge || Math.abs(b.z) > edge) b.alive = false;
  if (sb.free.some((b) => !b.alive)) sb.free = sb.free.filter((b) => b.alive);
  if (sb.grab !== null && ((sb.grab.body !== null && !sb.grab.body.alive) || (sb.grab.what === 'system' && sb.how[sb.grab.index] === GONE))) sb.grab = null;
}

/** STARFIELDPLUS's own substep (R4's default stepper): a free sun pulls nearby, a black hole and the well from anywhere. */
export const ownStep: Stepper = (sb, systems, count, h, strength) => {
  pullers.length = 0;
  for (const b of sb.free) if (b.alive && b.kind !== PLANET) pullers.push({ x: b.x, y: b.y, z: b.z, m: b.m * (b.kind === HOLE ? strength : 1) });
  if (sb.well !== null) pullers.push({ x: sb.well.x, y: sb.well.y, z: sb.well.z, m: 45 * strength });

  // Whole systems pulled about by what you added (a free sun only nearby; a black hole and the well from anywhere).
  if (pullers.length > 0) {
    for (let k = 0; k < count; k += 1) {
      if (sb.how[k] === GONE || (sb.grab !== null && sb.grab.what === 'system' && sb.grab.index === k)) continue;
      const system = systems[k];
      const cx = system.x + sb.off[k * 3];
      const cy = system.y + sb.off[k * 3 + 1];
      const cz = system.z + sb.off[k * 3 + 2];
      let moved = false;
      for (const p of pullers) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dz = p.z - cz;
        const r2 = dx * dx + dy * dy + dz * dz + 1;
        if (p.m < 10 && r2 > 70 * 70) continue;
        const a = (G * p.m) / (r2 * Math.sqrt(r2));
        sb.vel[k * 3] += dx * a * h;
        sb.vel[k * 3 + 1] += dy * a * h;
        sb.vel[k * 3 + 2] += dz * a * h;
        moved = true;
      }
      if (moved) setMoving(sb, k);
    }
  }
  for (const k of sb.moving) {
    if (sb.grab !== null && sb.grab.what === 'system' && sb.grab.index === k) continue;
    sb.off[k * 3] += sb.vel[k * 3] * h;
    sb.off[k * 3 + 1] += sb.vel[k * 3 + 1] * h;
    sb.off[k * 3 + 2] += sb.vel[k * 3 + 2] * h;
  }

  // Free bodies: pulled by the suns of the systems near them and by what pulls.
  for (const b of sb.free) {
    if (!b.alive || (sb.grab !== null && sb.grab.body === b)) continue;
    // Plain numbers in these loops, never little arrays: they run for every body against every sun, twice a step.
    let ax = 0;
    let ay = 0;
    let az = 0;
    let hardest = 0;
    for (let k = 0; k < count; k += 1) {
      if (sb.how[k] === GONE) continue;
      const system = systems[k];
      const dx = system.x + sb.off[k * 3] - b.x;
      const dy = system.y + sb.off[k * 3 + 1] - b.y;
      const dz = system.z + sb.off[k * 3 + 2] - b.z;
      if (dx > 90 || dx < -90 || dz > 90 || dz < -90) continue;
      const r2 = dx * dx + dy * dy + dz * dz + 0.25;
      if (r2 > 90 * 90) continue;
      const d = Math.sqrt(r2);
      const a = (G * massOf(sb, system, k)) / (r2 * d);
      ax += dx * a;
      ay += dy * a;
      az += dz * a;
      if (a * d > hardest) {
        hardest = a * d;
        b.lx = dx / d;
        b.ly = dy / d;
        b.lz = dz / d;
      }
    }
    for (const p of pullers) {
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dz = p.z - b.z;
      const r2 = dx * dx + dy * dy + dz * dz + 0.25;
      if (r2 < 0.3) continue;
      const a = (G * p.m) / (r2 * Math.sqrt(r2));
      ax += dx * a;
      ay += dy * a;
      az += dz * a;
    }
    b.vx += ax * h;
    b.vy += ay * h;
    b.vz += az * h;
  }
  for (const b of sb.free) {
    if (!b.alive || (sb.grab !== null && sb.grab.body === b)) continue;
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.z += b.vz * h;
  }
};

/** Faster than this (units a second, one against the other) a collision shatters; slower, it merges. */
const SHATTER = 22;

/** CRASH MARKS (X1): the two that met, as the record keeps them (read before anything is changed); null when nobody is listening. */
const whoFree = (sb: Sandbox, b: Free): CrashWho | null => (sb.onCrash ? { kind: b.kind, m: b.m, body: b, system: -1, planet: -1 } : null);
const whoSun = (sb: Sandbox, systems: readonly StarSystem[], k: number): CrashWho | null => (sb.onCrash ? { kind: SUN, m: massOf(sb, systems[k], k), body: null, system: k, planet: -1 } : null);
/** Told to `sb.onCrash`: where, who, how fast, what came of it, and the free bodies it made (those numbered above `since`). */
function told(sb: Sandbox, t: number, at: Vec, a: CrashWho | null, b: CrashWho | null, fast: boolean, outcome: CrashEvent['outcome'], since: number): void {
  if (!sb.onCrash || a === null || b === null) return;
  sb.onCrash({ t, x: at.x, y: at.y, z: at.z, a, b, fast, outcome, lumps: sb.free.filter((f) => (f.id ?? 0) > since) });
}

function collide(sb: Sandbox, systems: readonly StarSystem[], count: number, shown: number, t: number, random: () => number): void {
  // A free body against the suns.
  for (const b of sb.free) {
    if (!b.alive) continue;
    for (let k = 0; k < count && b.alive; k += 1) {
      if (sb.how[k] === GONE) continue;
      const system = systems[k];
      const dx = system.x + sb.off[k * 3] - b.x;
      const dy = system.y + sb.off[k * 3 + 1] - b.y;
      const dz = system.z + sb.off[k * 3 + 2] - b.z;
      if (dx > 20 || dx < -20 || dz > 20 || dz < -20 || dy > 20 || dy < -20) continue;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const sunR = sunRadiusOf(sb, system, k);
      if (b.kind === HOLE) {
        // A black hole swallows a whole system that comes within its reach.
        if (d > b.r * 2.2 + sunR) continue;
        const [wh, ws] = [whoFree(sb, b), whoSun(sb, systems, k)];
        b.m += massOf(sb, system, k) * 0.5;
        b.r = Math.min(4, b.r * 1.06);
        lose(sb, system, k, shown, t, false, random);
        told(sb, t, b, wh, ws, true, 'swallowed', Infinity);
        continue;
      }
      if (d > sunR + b.r) continue;
      const fast = Math.hypot(b.vx - sb.vel[k * 3], b.vy - sb.vel[k * 3 + 1], b.vz - sb.vel[k * 3 + 2]) > SHATTER;
      const [wb, wk, since] = [whoFree(sb, b), whoSun(sb, systems, k), sb.nextId ?? 1];
      if (b.kind === SUN && fast) {
        // A sun thrown into a sun: both blow.
        nova(sb, system, k, shown, t, random);
        novaFree(sb, b, random);
        told(sb, t, b, wk, wb, true, 'blown', since);
      } else {
        // Swallowed by the sun: it grows a little, with a flash.
        sb.grown[k] += b.m / Math.max(0.3, system.mass);
        burst(sb, b, { x: sb.vel[k * 3], y: sb.vel[k * 3 + 1], z: sb.vel[k * 3 + 2] }, b.kind === SUN ? 160 : 30, b.kind === SUN ? 12 : 6, b.tone, random);
        flash(sb, b, b.kind === SUN ? 10 : 3, system.heat);
        b.alive = false;
        told(sb, t, b, wk, wb, fast, 'swallowed', since);
      }
    }
  }
  // Free bodies against each other.
  const free = sb.free;
  // Only the bodies here as it starts (C7: a hook may add some, and at the cap that lets the oldest go).
  const met = free.length;
  for (let i = 0; i < met && i < free.length; i += 1) {
    const a = free[i];
    if (!a.alive) continue;
    let handled = false;
    for (let j = i + 1; j < met && j < free.length; j += 1) {
      const b = free[j];
      if (!b.alive) continue;
      // One whose crash the hook took, and that died of it, meets nothing more (its mass has gone into what it left).
      if (handled && !a.alive) break;
      const reach = a.kind === HOLE || b.kind === HOLE ? Math.max(a.kind === HOLE ? a.r * 2.2 : 0, b.kind === HOLE ? b.r * 2.2 : 0) + Math.min(a.r, b.r) : a.r + b.r;
      // R5 (CYCLICAL's ask): farther than the reach along any one axis is farther than it altogether (the distance is never
      // less than its biggest part), so the pair is passed over before the square root; the same pairs meet as before.
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dz = a.z - b.z;
      if (dx > reach || dx < -reach || dy > reach || dy < -reach || dz > reach || dz < -reach) continue;
      const d = Math.hypot(dx, dy, dz);
      if (d > reach) continue;
      if (onRailsWith(a, b) || onRailsWith(b, a)) continue;
      if (a.kind === HOLE || b.kind === HOLE) {
        const [hole, food] = a.kind === HOLE && (b.kind !== HOLE || a.m >= b.m) ? [a, b] : [b, a];
        const [wh, wf] = [whoFree(sb, hole), whoFree(sb, food)];
        hole.m += food.m;
        burst(sb, food, { x: hole.vx, y: hole.vy, z: hole.vz }, 40, 5, food.tone, random);
        food.alive = false;
        told(sb, t, food, wh, wf, Math.hypot(a.vx - b.vx, a.vy - b.vy, a.vz - b.vz) > SHATTER, 'swallowed', Infinity);
        continue;
      }
      const fast = Math.hypot(a.vx - b.vx, a.vy - b.vy, a.vz - b.vz) > SHATTER;
      const [big, small] = a.m >= b.m ? [a, b] : [b, a];
      const [wg, wl, since] = [whoFree(sb, big), whoFree(sb, small), sb.nextId ?? 1];
      if (sb.crash && a.alive && sb.crash(sb, big, small, fast)) {
        handled = true;
        told(sb, t, small, wg, wl, fast, 'shattered', since);
        continue;
      }
      if (fast) {
        // The smaller shatters; the bigger goes on.
        burst(sb, small, { x: small.vx, y: small.vy, z: small.vz }, small.kind === SUN ? 220 : 70, 14, small.tone, random);
        flash(sb, small, small.r * 5 + 2, small.heat);
        small.alive = false;
        told(sb, t, small, wg, wl, true, 'shattered', since);
      } else {
        // They merge: the momentum kept, the mass added, the size by volume.
        const m = big.m + small.m;
        big.vx = (big.vx * big.m + small.vx * small.m) / m;
        big.vy = (big.vy * big.m + small.vy * small.m) / m;
        big.vz = (big.vz * big.m + small.vz * small.m) / m;
        big.m = m;
        big.r = Math.cbrt(big.r ** 3 + small.r ** 3);
        burst(sb, small, { x: big.vx, y: big.vy, z: big.vz }, 24, 4, small.tone, random);
        small.alive = false;
        told(sb, t, small, wg, wl, false, 'merged', since);
      }
    }
  }
}

/** Whether `a`, kept on its orbit (`cyclical/keep-rails.ts`), never meets `b`: another of its system kept so, or what it goes round. On the system's own rails nothing meets either; whatever flies free, and a hole, still does. */
const onRailsWith = (a: Free, b: Free): boolean =>
  a.rail !== undefined && a.part !== undefined && b.part !== undefined && a.part.k === b.part.k && b.kind !== HOLE && (b.rail !== undefined || (a.part.m >= 0 ? b.part.m < 0 && b.part.p === a.part.p : b.part.p < 0));

/** Where every sun is now, worked out once a step for the test of system against system. */
const centres = new Float64Array(MOST_SYSTEMS * 3);

/**
 * A moving system against the others (once a step: systems move slowly enough): slow, the bigger takes the smaller in (its
 * planets set loose round the bigger sun); fast, the smaller blows apart.
 */
function collideSystems(sb: Sandbox, systems: readonly StarSystem[], count: number, shown: number, t: number, random: () => number): void {
  if (sb.moving.length === 0) return;
  for (let k = 0; k < count; k += 1) {
    centres[k * 3] = systems[k].x + sb.off[k * 3];
    centres[k * 3 + 1] = systems[k].y + sb.off[k * 3 + 1];
    centres[k * 3 + 2] = systems[k].z + sb.off[k * 3 + 2];
  }
  for (const k of sb.moving) {
    if (sb.how[k] === GONE || k >= count) continue;
    const one = systems[k];
    const cx = centres[k * 3];
    const cy = centres[k * 3 + 1];
    const cz = centres[k * 3 + 2];
    for (let j = 0; j < count; j += 1) {
      const dx = centres[j * 3] - cx;
      if (dx > 20 || dx < -20) continue;
      const dz = centres[j * 3 + 2] - cz;
      if (dz > 20 || dz < -20) continue;
      if (j === k || sb.how[j] === GONE || sb.how[k] === GONE) continue;
      const other = systems[j];
      const dy = centres[j * 3 + 1] - cy;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > (sunRadiusOf(sb, one, k) + sunRadiusOf(sb, other, j)) * 1.4) continue;
      const fast = Math.hypot(sb.vel[k * 3] - sb.vel[j * 3], sb.vel[k * 3 + 1] - sb.vel[j * 3 + 1], sb.vel[k * 3 + 2] - sb.vel[j * 3 + 2]) > SHATTER;
      const [bigK, smallK] = massOf(sb, one, k) >= massOf(sb, other, j) ? [k, j] : [j, k];
      const [big, small] = [systems[bigK], systems[smallK]];
      const [wbig, wsmall, since] = [whoSun(sb, systems, bigK), whoSun(sb, systems, smallK), sb.nextId ?? 1];
      const where = { x: centres[smallK * 3], y: centres[smallK * 3 + 1], z: centres[smallK * 3 + 2] };
      if (fast) {
        nova(sb, small, smallK, shown, t, random);
        sb.how[smallK] = GONE;
        told(sb, t, where, wbig, wsmall, true, 'blown', since);
      } else {
        const [mb, ms] = [massOf(sb, big, bigK), massOf(sb, small, smallK)];
        for (let c = 0; c < 3; c += 1) sb.vel[bigK * 3 + c] = (sb.vel[bigK * 3 + c] * mb + sb.vel[smallK * 3 + c] * ms) / (mb + ms);
        sb.grown[bigK] += ms / big.mass;
        setMoving(sb, bigK);
        lose(sb, small, smallK, shown, t, true, random);
        told(sb, t, where, wbig, wsmall, false, 'merged', since);
      }
    }
  }
  if (sb.moving.some((k) => sb.how[k] === GONE)) sb.moving = sb.moving.filter((k) => sb.how[k] !== GONE);
}

/** A world place `depth` in front of the camera, under a spot on the screen (in dots). */
export function underScreen(camera: Camera, w: number, h: number, x: number, y: number, depth: number, out: Vec): Vec {
  const [sx, sy] = [(x - w / 2) / camera.focal, -(y - h / 2) / camera.focal];
  out.x = camera.x + depth * (camera.fx + sx * camera.rx + sy * camera.ux);
  out.y = camera.y + depth * (camera.fy + sx * camera.ry + sy * camera.uy);
  out.z = camera.z + depth * (camera.fz + sx * camera.rz + sy * camera.uz);
  return out;
}

/** The speed of a round orbit `r` out from a mass. */
export const roundSpeed = (m: number, r: number): number => Math.sqrt((G * m) / Math.max(0.3, r));
