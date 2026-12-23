/**
 * GL8a, THE FOLD (GALAXY-LIFE sections 20.3, 20.7, 20.9 and 20.10; `thinkers/OMEGA-STRUCTURE/GALAXY-LIFE.md`). The tide (tide.ts) is physics
 * and is trusted only to `tide.fold`, the end of the last pass's stage. After it the merger is DESIGNED: every grain of both discs is
 * carried from where the tide left it, at the speed it was drawn moving, to ONE home in one remnant, winding about ITS OWN heart and never
 * through it. Nothing is integrated: a grain's place is a pure function of the moment (dragging the clock, reading backwards or in any order
 * all give the same places). A pure module: no clock, no random, no DOM, no input changed. Nothing on the site reads it yet (DARK): GL8
 * moves a colliding galaxy's grains with it. THE FOLD is for GRAINS: a test star in a check is folded as the grain at its dealt place, and
 * HOME's suns are not folded here (a sun is one thing all the way through: GL12a's question).
 *
 * THE FRAME. BY FATE (20.11): up to `tide.fold` a grain's shift is `tideFated`'s (it is tied to fixed stars for the whole event, each drawn in a
 * frame that turns with it only once it is thrown, so a grain moves only as fast as stars do), each disc in its own frame (the disc in x and z, angle atan2(z, x), the heart at the origin, y up). What this module returns is
 * the SHIFT to add to the grain's own place, in `tideFated`'s terms, so for `f` up to `tide.fold` it IS `tideFated`. Its fourth number, `out[3]`, is the
 * grain's LIGHT (20.13): `tideFated`'s up to `fold`, then eased from its hand-over value to 1 at its home (late on the way in; a tail grain's
 * over the whole way to `fEnd`, for it is home only when it has fallen back). After it the grain's
 * place is a winding from its start (its drawn place at `fold` and the speed it was drawn moving just before) to its home.
 *
 * THE WINDING. About its own heart, in polar terms (the two hearts are one from `meet`): its DISTANCE is a base easing from the start
 * distance to the home's (flat at both ends) plus a SWING that leaves at the drawn radial speed, inward or outward, and dies away (a
 * grain rushing inward swings round: it is not stopped, bounced or floored); the swing's time is the largest, up to the whole span, for
 * which its deepest point is no nearer the heart than HALF the lesser of its start and home distances (found once, kept). Its ANGLE runs
 * from the start's to the home's on a curve that begins at its drawn turning rate and ends at rest; the whole sweep is the one that
 * reaches the home's angle nearest a wanted sweep `S` (kept grains: the short way; the swarm and the shells: half the drawn rate times the
 * time left, within `FOLD.turns.most` turns either way and at least `FOLD.turns.least` of a turn in the disc's own turning sense; the
 * stream: within `FOLD.turns.stream` turns either way). Its HEIGHT likewise. No jump in speed at the join, for any grain.
 *
 * THE HOMES. `remnantOf` gives each grain a kind and a 16-bit rank (3 bytes), and keeps its START (32 bytes: place, speed, swing's time;
 * made once, in slices, freed with the Remnant); where a home IS is worked out on read from (seed, kind, rank, the disc's stream numbers):
 * never stored, never re-dealt. TAIL grains (past `FOLD.reachOut` radii from their own heart at the hand-over AND in their disc's
 * farthest tenth there; taken before KEPT; a disc that turned against throws none) go to one stream a disc: an arc from the remnant,
 * trailing, that falls back to its root, inside the remnant's edge, by `fEnd`. HOST: KEPT (16.8's share of the host's disc that survives, of the WHOLE disc,
 * dealt by seed, innermost first among the grains the tail left) stay at their dealt place in a thicker disc; the rest go to a round
 * swarm about the joined heart. VISITOR: a share onto two shells (caps of a sphere about the joined heart, their axis along the hearts'
 * line at the last pass, outer on the visitor's side), the most to the swarm. A short event (one pass) has one shell and no stream. A
 * tearing is not folded (GL10's).
 *
 * NOTHING IS CUT OFF (chosen on the sheet, 2026-12-22, within the design's own numbers): the kept disc, the swarm and the shells thin out at
 * their rims and the stream is a band thickest along its middle; with hard rims the remnant read as cut paper and the stream as a rope.
 *
 * UNITS. As the tide's: layout lengths (a spiral's radius is 2,200), a moment `f` of the event, a rate per unit of time times `tide.length`
 * is per moment. Radians, unwrapped. The scratch arrays below make the reads cheap and not re-entrant.
 */
import { hash } from './rails';
import { tideFated } from './tide';
import type { Fate, Swing, Tide, TideDisc } from './tide';

/** The design's numbers, named (lengths in the host's radius R). The ones a ruling may move are settings, not code. */
export const FOLD = {
  /** A tail grain is past this many radii of its own disc from its own heart at the hand-over ... */
  reachOut: 2,
  /** ... and in this share of its disc that is farthest there. */
  tenth: 0.1,
  /** The wanted sweeps, in turns (20.9 T2). */
  turns: { least: 0.5, most: 0.7, stream: 0.5 },
  /** The most of its turning (turns over the span) a grain carries far out; one swinging close by its heart at the hand-over turns faster, and loses the rest within a third of `spend` radians. */
  whirl: { most: 2, spend: 1.5 },
  /** How near its own heart a grain may swing: this share of the lesser of its start and home distances (20.9 T1). */
  swingFloor: 0.5,
  /** A kept grain's height is this many times its dealt height; a grain dealt flat gets a height by seed within `flat` R. */
  deep: 3,
  flat: 0.06,
  /** A dimmed grain gets its light back late (the power of its way home): a grain still far out stays faint. */
  lightLate: 3,
  /** The most of the host's disc that can be kept (the tail's tenth comes first). */
  keptMax: 0.9,
  /** How much a seed shuffles the inner-first order, as a share of a grain's own radius: the kept disc thins out at its rim, it is not cut off. */
  jitter: 0.6,
  shell: {
    /** 'cap' (a cap of a sphere about the joined heart: the default) or 'flat' (an arc in the host's plane). */
    shape: 'cap' as 'cap' | 'flat',
    /** The inner and outer shells' radii; a short event's one shell. */
    inner: 1.2,
    outer: 1.8,
    short: 1.5,
    /** A cap is this many radians either side of its axis; its thickness, all of it inward: trailing off inside, as real shells do. */
    half: 1.35,
    thick: 0.85,
    /** How much its grains crowd to its outside (3: a sharp line, which on the map read as a pair of brackets beside the galaxy; GALAXIES MEET ON THE MAP, 2026-12-23). */
    sharp: 1.4,
    /** A cap thins toward its rim, to nothing (1: even to a hard rim, which from above is a straight cut across the sky). */
    fade: 2,
    /** Of the visitor's grains not on the stream: the share on the outer and the inner shell; a short event's one. */
    shareOuter: 0.12,
    shareInner: 0.08,
    shareShort: 0.1,
    /** Heights are squashed to this (the swarm's too). */
    squash: 0.6,
    /** After `meet` the shells widen by this share a third of the way through what is left, and are home at the end. */
    breath: 0.1,
    breathAt: 1 / 3,
  },
  swarm: {
    /** Half the swarm's grains lie within `median` R, none inside `clear` units, none past `reach` R (the remnant's edge). */
    median: 0.3,
    clear: 110,
    reach: 1.4,
    /** It thins to nothing at `reach` (1: a hard rim). */
    fade: 2,
  },
  stream: {
    /** Its root (inside the remnant's edge, where the swarm is still seen: a stream that began at the edge itself would begin in the empty), how far it reaches past the root (a share of the tail's own length at the hand-over), how far round it trails (against the disc's turning sense), how its grains crowd toward the root (1: evenly along), its full width at the root and at the tip (thickest along its middle), and its height. */
    root: 1.1,
    reach: 0.4,
    trail: Math.PI / 2,
    crowd: 1.6,
    widthRoot: 0.6,
    widthTip: 0.5,
    height: 0.15,
  },
};

/** What a home is. */
export const KIND = { none: 0, kept: 1, swarm: 2, inner: 3, outer: 4, stream: 5 } as const;

/** A grain list as fold.ts reads it (grains.ts's `Grains` has these fields): a reference, never a copy. */
export type FoldGrains = { readonly n: number; readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array };

export type FoldPair = {
  /** Host (0) and visitor (1): the same discs the tide was made with. A visitor of radius 0 is a tearing's hole: not folded. */
  discs: [TideDisc, TideDisc];
  /** The tide's fate table (`fateOf(tide, { pass1, pass2, apo })`): the reader the fold starts from. */
  fate: Fate;
  /** The swing the tide was made with: its moments and its path (the line of the last pass). */
  swing: Pick<Swing, 'path' | 'moments'>;
  seed: number;
  /** KEPT: the share of the host's disc that survives (16.8), 0 to 1. */
  kept: number;
  /** Each disc's grains (the whole list: the tenth and the inner-first share rank a whole disc), or null. */
  grains: [FoldGrains | null, FoldGrains | null];
  /** The moment the fall-back ends (POINT B's, from the caller; HOME's is 1.875), held after. Must be past 1. */
  fEnd: number;
};

/** Per disc: the stream's own numbers, worked out from the tail at the hand-over. */
export type StreamOf = { count: number; root: number; length: number };

export type Remnant = {
  fate: Fate;
  seed: number;
  kept: number;
  fold: number;
  meet: number;
  fEnd: number;
  /** A short event (one pass): one shell, no stream. */
  short: boolean;
  /** The host's radius: the remnant's scale. */
  R: number;
  /** The visitor's side of the hearts' line at the last pass, a unit vector in the HOST's own frame. */
  axis: [number, number, number];
  discs: [TideDisc, TideDisc];
  grains: [FoldGrains | null, FoldGrains | null];
  /** Per disc and grain: its kind and its rank (16 bits). */
  gk: [Uint8Array | null, Uint8Array | null];
  gr: [Uint16Array | null, Uint16Array | null];
  /** Per disc and grain, 8 floats: the start place (x, y, z), the start speed a moment (x, y, z), the swing's time, the start light. */
  start: [Float32Array | null, Float32Array | null];
  stream: [StreamOf, StreamOf];
  /** How many of KEPT's share the host could not keep (the tail's tenth went first). */
  shortfall: number;
  /** Per disc and kind (index KIND): how many grains. */
  counts: [number[], number[]];
  /** The tail's radius at the hand-over per disc (the farthest tenth begins here), and the bytes the kinds, ranks and starts take. */
  tail: [number, number];
  bytes: number;
};

/** A tearing (a visitor of radius 0) has no fold: its stream into the hole is GL10's. */
export class FoldError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FoldError';
  }
}

const TAU = Math.PI * 2;
const u01 = (...parts: number[]): number => hash(...parts) / 4294967296;
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (s: number): number => s * s * (3 - 2 * s);

/** A world vector to a disc's own frame, and back (the exact inverse): the tide's frames, Ry(bearing) . Rx(tilt) . own. */
function toOwn(d: TideDisc, x: number, y: number, z: number, out: number[]): void {
  const cb = Math.cos(d.bearing);
  const sb = Math.sin(d.bearing);
  const x1 = x * cb - z * sb;
  const z1 = x * sb + z * cb;
  const ct = Math.cos(d.tilt);
  const st = Math.sin(d.tilt);
  out[0] = x1;
  out[1] = y * ct + z1 * st;
  out[2] = -y * st + z1 * ct;
}
function toWorld(d: TideDisc, x: number, y: number, z: number, out: number[]): void {
  const ct = Math.cos(d.tilt);
  const st = Math.sin(d.tilt);
  const yy = y * ct - z * st;
  const z1 = y * st + z * ct;
  const cb = Math.cos(d.bearing);
  const sb = Math.sin(d.bearing);
  out[0] = x * cb + z1 * sb;
  out[1] = yy;
  out[2] = -x * sb + z1 * cb;
}

// ---------------------------------------------------------------------------------------------------------------------------
// The homes.

const HO = [0, 0, 0];
const HW = [0, 0, 0];

/** A cap's or arc's place about the joined heart, in the HOST's own frame: radius `rho`, `a` and `b` two uniforms. */
function shellPoint(rem: Remnant, sign: number, rho: number, a: number, b: number, out: number[]): void {
  const ax = sign * rem.axis[0];
  const ay = sign * rem.axis[1];
  const az = sign * rem.axis[2];
  if (FOLD.shell.shape === 'flat') {
    // an arc in the host's plane: the axis laid flat, `a` the angle either side
    const l = Math.hypot(ax, az) || 1;
    const alpha = (a * 2 - 1) * FOLD.shell.half;
    const ux = ax / l;
    const uz = az / l;
    out[0] = rho * (Math.cos(alpha) * ux - Math.sin(alpha) * uz);
    out[1] = 0;
    out[2] = rho * (Math.cos(alpha) * uz + Math.sin(alpha) * ux);
    return;
  }
  // a cap of a sphere: the direction within `half` of the axis, thinning toward its rim
  const cosT = 1 - (1 - Math.pow(1 - a, 1 / FOLD.shell.fade)) * (1 - Math.cos(FOLD.shell.half));
  const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
  let hx = 0;
  let hy = 1;
  const hz = 0;
  if (Math.abs(ay) > 0.99) { hx = 1; hy = 0; }
  // e1 = h x axis (normalised), e2 = axis x e1
  let e1x = hy * az - hz * ay;
  let e1y = hz * ax - hx * az;
  let e1z = hx * ay - hy * ax;
  const l1 = Math.hypot(e1x, e1y, e1z) || 1;
  e1x /= l1; e1y /= l1; e1z /= l1;
  const e2x = ay * e1z - az * e1y;
  const e2y = az * e1x - ax * e1z;
  const e2z = ax * e1y - ay * e1x;
  const phi = TAU * b;
  const cp = Math.cos(phi) * sinT;
  const sp = Math.sin(phi) * sinT;
  out[0] = rho * (cosT * ax + cp * e1x + sp * e2x);
  out[1] = rho * (cosT * ay + cp * e1y + sp * e2y);
  out[2] = rho * (cosT * az + cp * e1z + sp * e2z);
}

/** A grain's home at rest at the event's end in the HOST's own frame (a stream's is carried in its own disc's frame: see `homeOwn`). */
function homeHost(rem: Remnant, disc: 0 | 1, kind: number, rank: number, dx: number, dy: number, dz: number, out: number[]): void {
  const R = rem.R;
  const seed = rem.seed;
  if (kind === KIND.kept) {
    // its dealt place in a thicker disc: a grain keeps its sign and is `deep` times as high; one dealt flat is given a height by seed
    out[0] = dx;
    out[2] = dz;
    out[1] = Math.abs(dy) < 1e-6 ? (u01(seed, 0x6b, rank, disc) * 2 - 1) * FOLD.flat * R : FOLD.deep * dy;
  } else if (kind === KIND.swarm) {
    const c = u01(seed, 0x53, rank, disc);
    const cz = 2 * u01(seed, 0x51, rank, disc) - 1;
    const b = u01(seed, 0x52, rank, disc);
    const lo = FOLD.swarm.clear;
    const hi = FOLD.swarm.reach * R;
    // the share of the way out is 1 - (1 - c^p)^(1 / fade), `p` set so that the median grain is at `median`
    const p = Math.log(1 - Math.pow(1 - Math.max(0.01, (FOLD.swarm.median * R - lo) / (hi - lo)), FOLD.swarm.fade)) / Math.log(0.5);
    const rho = lo + (hi - lo) * (1 - Math.pow(1 - Math.pow(c, p), 1 / FOLD.swarm.fade));
    const sz = Math.sqrt(Math.max(0, 1 - cz * cz));
    out[0] = rho * sz * Math.cos(TAU * b);
    out[1] = FOLD.shell.squash * rho * cz;
    out[2] = rho * sz * Math.sin(TAU * b);
    const n = Math.hypot(out[0], out[1], out[2]);
    if (n < lo && n > 0) { out[0] *= lo / n; out[1] *= lo / n; out[2] *= lo / n; }
  } else {
    // a shell: a cap of a sphere about the joined heart (the outer on the visitor's side, the inner opposite); a short event's one at 1.5 R
    const outer = kind === KIND.outer;
    const at = rem.short ? FOLD.shell.short : outer ? FOLD.shell.outer : FOLD.shell.inner;
    const inward = u01(seed, 0x62, rank, disc);
    const rho = R * (at - Math.pow(inward, FOLD.shell.sharp) * FOLD.shell.thick);
    shellPoint(rem, rem.short || outer ? 1 : -1, rho, u01(seed, 0x61, rank, disc), u01(seed, 0x63, rank, disc), out);
    out[1] *= FOLD.shell.squash;
  }
}

/** The stream's place at the event's end (shrink 0) or part-way through its fall-back (shrink 1: on the remnant's edge), in the disc's OWN frame. */
function streamHome(rem: Remnant, disc: 0 | 1, rank: number, shrink: number, out: number[]): void {
  const st = rem.stream[disc];
  const d = rem.discs[disc];
  const q = Math.pow(rank / 65535, FOLD.stream.crowd);
  const R = rem.R;
  const reach = FOLD.stream.reach * st.length * (1 - shrink);
  const dist = R * FOLD.stream.root + q * reach;
  const trail = FOLD.stream.trail;
  const angle = st.root - d.turn * q * trail;
  // across: perpendicular to the arc's own direction (it runs outward and round), narrowing from the root to the tip
  const dDist = reach;
  const dAng = -d.turn * trail;
  const tx = dDist * Math.cos(angle) - dist * dAng * Math.sin(angle);
  const tz = dDist * Math.sin(angle) + dist * dAng * Math.cos(angle);
  const tl = Math.hypot(tx, tz) || 1;
  const width = R * (FOLD.stream.widthRoot + (FOLD.stream.widthTip - FOLD.stream.widthRoot) * q);
  const across = ((u01(rem.seed, 0x71, rank, disc) + u01(rem.seed, 0x73, rank, disc)) / 2 - 0.5) * width;
  out[0] = dist * Math.cos(angle) + (across * -tz) / tl;
  out[2] = dist * Math.sin(angle) + (across * tx) / tl;
  out[1] = (u01(rem.seed, 0x72, rank, disc) * 2 - 1) * FOLD.stream.height * R;
}

/** A grain's home at rest at the event's end, in its own disc's frame (a stream's is the far end of its arc). */
function homeOwn(rem: Remnant, disc: 0 | 1, kind: number, rank: number, dx: number, dy: number, dz: number, out: number[]): void {
  if (kind === KIND.stream) {
    streamHome(rem, disc, rank, 0, out);
    return;
  }
  homeHost(rem, disc, kind, rank, dx, dy, dz, HO);
  if (disc === 0 || kind === KIND.kept) {
    out[0] = HO[0];
    out[1] = HO[1];
    out[2] = HO[2];
    return;
  }
  toWorld(rem.discs[0], HO[0], HO[1], HO[2], HW);
  toOwn(rem.discs[1], HW[0], HW[1], HW[2], out);
}

// ---------------------------------------------------------------------------------------------------------------------------
// The winding.

/** A cubic Hermite from (p0, slope m0 per unit s) to (p1, slope m1) at s. */
function herm(p0: number, m0: number, p1: number, m1: number, s: number): number {
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1;
}

/** The swing's shape: leaves at slope 1, dies away at x = 1 with value 0 and slope 0. */
const swingShape = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 0 : x * (1 - x) * (1 - x));

/** The distance at `s` (0 to 1 of the span) for a base from r0 to r1 and a swing of radial speed `v` (per span) and time `tau`. */
const distanceAt = (r0: number, r1: number, v: number, tau: number, s: number): number => r0 + (r1 - r0) * ease(s) + v * tau * swingShape(s / tau);

/**
 * The largest swing time (0 to 1) whose deepest point is no nearer the heart than `FOLD.swingFloor` of the lesser of r0 and r1. Found by a coarse
 * bisection and then VERIFIED against the true least distance (a dense scan, then the scan's lowest stretch refined: a sharp dip can fall between
 * sample points), the time shrunk until the true dip holds.
 */
function swingTime(r0: number, r1: number, v: number): number {
  if (v >= 0) return 1;
  const floor = FOLD.swingFloor * Math.min(r0, r1);
  const at = (tau: number, s: number): number => distanceAt(r0, r1, v, tau, s);
  const coarse = (tau: number): number => {
    let least = Infinity;
    for (let k = 0; k <= 48; k += 1) least = Math.min(least, at(tau, k / 48));
    return least;
  };
  const truth = (tau: number): number => {
    const n = 240;
    let best = Infinity;
    let bestK = 0;
    for (let k = 0; k <= n; k += 1) {
      const d = at(tau, k / n);
      if (d < best) { best = d; bestK = k; }
    }
    // refine the lowest stretch by a golden-section search between its two neighbours
    let lo = Math.max(0, (bestK - 1) / n);
    let hi = Math.min(1, (bestK + 1) / n);
    for (let i = 0; i < 24; i += 1) {
      const m1 = lo + (hi - lo) * 0.382;
      const m2 = lo + (hi - lo) * 0.618;
      if (at(tau, m1) < at(tau, m2)) hi = m2;
      else lo = m1;
    }
    return Math.min(best, at(tau, 0.5 * (lo + hi)));
  };
  if (coarse(1) >= floor && truth(1) >= floor) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (coarse(mid) >= floor) lo = mid;
    else hi = mid;
  }
  // the coarse answer may still dip below the floor between its samples: bisect again on the TRUE least distance, between a vanishing swing and it
  let top = Math.max(lo, 1e-4);
  if (truth(top) >= floor) return top;
  let bottom = 1e-4;
  for (let i = 0; i < 20; i += 1) {
    const mid = 0.5 * (bottom + top);
    if (truth(mid) >= floor) bottom = mid;
    else top = mid;
  }
  return bottom;
}

const HOME = [0, 0, 0];
const POS = [0, 0, 0];
/** The grain's light at the moment last wound (the start's, eased to 1 at its home). */
let LIGHT = 1;

/** The sweep of the angle (radians) a grain of this kind makes: the one that reaches the home's angle nearest the wanted sweep. */
function sweepOf(kind: number, d0: number, rate: number, span: number, turn: number): number {
  if (kind === KIND.kept) return d0;
  let S = (rate * span) / 2;
  if (kind === KIND.stream) {
    const m = FOLD.turns.stream * TAU;
    S = Math.max(-m, Math.min(m, S));
  } else {
    const m = FOLD.turns.most * TAU;
    S = Math.max(-m, Math.min(m, S));
    const least = FOLD.turns.least * TAU;
    if (S * turn < least) S = turn * least;
  }
  return d0 + TAU * Math.round((S - d0) / TAU);
}

/** The grain's place at moment `f` (past `fold`), into POS, from its stored start (ST, at `base` in the Float32Array). */
function windInto(rem: Remnant, f: number, disc: 0 | 1, grain: number): void {
  const st = rem.start[disc] as Float32Array;
  const kind = (rem.gk[disc] as Uint8Array)[grain];
  const rank = (rem.gr[disc] as Uint16Array)[grain];
  const g = rem.grains[disc] as FoldGrains;
  const at = grain * 8;
  const x0 = st[at];
  const y0 = st[at + 1];
  const z0 = st[at + 2];
  const vx = st[at + 3];
  const vy = st[at + 4];
  const vz = st[at + 5];
  const tau = st[at + 6];
  const light0 = st[at + 7];
  const stream = kind === KIND.stream;
  // a tail grain is home only when it has fallen back: its light returns over the whole way there, so a tail never brightens out of nothing
  LIGHT = light0 + (1 - light0) * ease(clamp01((f - rem.fold) / Math.max(1e-9, rem.fEnd - rem.fold)));
  if (stream && f > 1) {
    // the fall-back: the arc's length eases to nothing by `fEnd`, every tail grain ending on the remnant's edge at the root's angle spread over the trail
    const s2 = clamp01((f - 1) / Math.max(1e-9, rem.fEnd - 1));
    streamHome(rem, disc, rank, ease(s2), POS);
    return;
  }
  homeOwn(rem, disc, kind, rank, g.x[grain], g.y[grain], g.z[grain], HOME);
  const t1 = stream ? 1 : rem.meet;
  const span = Math.max(1e-9, t1 - rem.fold);
  const s = clamp01((f - rem.fold) / span);
  const r0 = Math.hypot(x0, z0) || 1e-9;
  const a0 = Math.atan2(z0, x0);
  const vr = (x0 * vx + z0 * vz) / r0;
  const va = (x0 * vz - z0 * vx) / (r0 * r0);
  const r1 = Math.hypot(HOME[0], HOME[2]);
  const a1 = Math.atan2(HOME[2], HOME[0]);
  let d0 = a1 - a0;
  d0 -= TAU * Math.round(d0 / TAU);
  const sweep = sweepOf(kind, d0, va, span, rem.discs[disc].turn);
  // Its turning falls as it goes out (it would else be whipped round at the rate it had beside the heart): what is over `whirl.most` is spent at once.
  const m0 = va * span;
  const over = m0 - Math.max(-FOLD.whirl.most * TAU, Math.min(FOLD.whirl.most * TAU, m0));
  const spend = over === 0 ? 1 : Math.min(1, FOLD.whirl.spend / Math.abs(over));
  const spent = (over * spend) / 3;
  const a = herm(a0, m0 - over, a0 + sweep - spent, 0, s) + spent * (1 - Math.pow(1 - Math.min(1, s / spend), 3));
  const r = distanceAt(r0, r1, vr * span, tau, s);
  const y = herm(y0, vy * span, HOME[1], 0, s);
  if (!stream) LIGHT = light0 + (1 - light0) * Math.pow(ease(s), FOLD.lightLate);
  POS[0] = r * Math.cos(a);
  POS[1] = y;
  POS[2] = r * Math.sin(a);
  if ((kind === KIND.inner || kind === KIND.outer) && f > rem.meet) {
    // the shells breathe once: out to a tenth wider a third of the way through what is left, and home at the end
    const sb = clamp01((f - rem.meet) / Math.max(1e-9, 1 - rem.meet));
    const at3 = FOLD.shell.breathAt;
    const bump = sb <= at3 ? ease(sb / at3) : 1 - ease((sb - at3) / (1 - at3));
    const k = 1 + FOLD.shell.breath * bump;
    POS[0] *= k;
    POS[1] *= k;
    POS[2] *= k;
  }
}

/**
 * A grain's shift at moment `f` (and its light, `out[3]`), in `tideFated`'s terms (add it to the grain's own place): up to `tide.fold` it IS `tideFated` at the
 * grain's place; after it the winding from its stored start.
 */
export function foldGrainAt(tide: Tide, rem: Remnant, f: number, disc: 0 | 1, grain: number, out: number[] | Float64Array): number[] | Float64Array {
  const g = rem.grains[disc];
  if (!g || !rem.start[disc] || grain < 0 || grain >= g.n) {
    out[0] = out[1] = out[2] = 0;
    out[3] = 1;
    return out;
  }
  const x = g.x[grain];
  const y = g.y[grain];
  const z = g.z[grain];
  if (!(f > tide.fold)) return tideFated(tide, rem.fate, f, disc, Math.hypot(x, z), Math.atan2(z, x), out);
  windInto(rem, f, disc, grain);
  out[0] = POS[0] - x;
  out[1] = POS[1] - y;
  out[2] = POS[2] - z;
  out[3] = LIGHT;
  return out;
}

/** A grain's HOME (where it is at rest at the event's end, in its own disc's frame; the shells unwidened): for the checks and the sheet. */
export function homeOf(rem: Remnant, disc: 0 | 1, grain: number, out: number[] | Float64Array): number[] | Float64Array {
  const g = rem.grains[disc] as FoldGrains;
  homeOwn(rem, disc, (rem.gk[disc] as Uint8Array)[grain], (rem.gr[disc] as Uint16Array)[grain], g.x[grain], g.y[grain], g.z[grain], HOME);
  out[0] = HOME[0];
  out[1] = HOME[1];
  out[2] = HOME[2];
  return out;
}

/** A grain's start (its drawn place at `fold`, x y z, and the speed it was drawn moving, a moment, x y z), its swing's time and its start light. */
export function startOf(rem: Remnant, disc: 0 | 1, grain: number, out: number[] | Float64Array): number[] | Float64Array {
  const st = rem.start[disc] as Float32Array;
  for (let i = 0; i < 8; i += 1) out[i] = st[grain * 8 + i];
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------
// The remnant: every grain's start, kind and rank.

const SLICE_DEFAULT = 2000;
const SH = [0, 0, 0, 1];
const SA = [0, 0, 0, 1];
const SB = [0, 0, 0, 1];

/**
 * Make the remnant. A generator: it yields (the grains done so far) after every `perSlice` reads of the tide or work that costs as much, and between its sorts, and returns the Remnant. First each
 * grain's START (the drawn place at `fold` by `tideFated`, its light, and the speed it was drawn moving just before: the one-sided second-order
 * difference of a reading that is smooth, e 1e-7); then the tail, KEPT and the visitor's shells dealt and every grain's kind and rank given; then each grain's swing
 * time. Throws a `FoldError` for a tearing (a visitor of radius 0), and for a fall-back that does not end after the event.
 */
export function* remnantOf(tide: Tide, pair: FoldPair, perSlice: number = SLICE_DEFAULT): Generator<number, Remnant, void> {
  const [host, visitor] = pair.discs;
  if (visitor.radius === 0) throw new FoldError("a tearing is not folded: after its own reliable the stream into the hole is GL10's");
  if (!(pair.fEnd > 1)) throw new FoldError(`the fall-back must end after the event does (fEnd ${pair.fEnd}): ending with it, the tail would jump home`);
  const m = pair.swing.moments;
  const short = m.apo <= m.pass1 + 1e-9;
  const slice = Math.max(1, Math.floor(perSlice));
  let work = 0;
  const hand = (reads = 1): boolean => {
    work += reads;
    if (work >= slice) { work = 0; return true; }
    return false;
  };
  // the visitor's side of the hearts' line at the last pass, in the host's own frame
  const p6 = new Float64Array(6);
  pair.swing.path(m.pass2, p6);
  const lx = p6[3] - p6[0];
  const lz = p6[5] - p6[2];
  const ll = Math.hypot(lx, lz) || 1;
  const own = [0, 0, 0];
  toOwn(host, lx / ll, 0, lz / ll, own);
  const an = Math.hypot(own[0], own[1], own[2]) || 1;
  const rem: Remnant = {
    fate: pair.fate,
    seed: pair.seed,
    kept: pair.kept,
    fold: tide.fold,
    meet: m.meet,
    fEnd: pair.fEnd,
    short,
    R: host.radius,
    axis: [own[0] / an, own[1] / an, own[2] / an],
    discs: pair.discs,
    grains: pair.grains,
    gk: [null, null],
    gr: [null, null],
    start: [null, null],
    stream: [{ count: 0, root: 0, length: 0 }, { count: 0, root: 0, length: 0 }],
    shortfall: 0,
    counts: [new Array<number>(6).fill(0), new Array<number>(6).fill(0)],
    tail: [0, 0],
    bytes: 0,
  };
  const e = 1e-7;
  for (const disc of [0, 1] as const) {
    const g = pair.grains[disc];
    if (!g || g.n === 0) continue;
    const d = pair.discs[disc];
    const n = g.n;
    const st = new Float32Array(n * 8);
    const kinds = new Uint8Array(n);
    const ranks = new Uint16Array(n);
    rem.start[disc] = st;
    rem.gk[disc] = kinds;
    rem.gr[disc] = ranks;
    // 1. the starts
    const rStart = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      const x = g.x[i];
      const z = g.z[i];
      const rg = Math.hypot(x, z);
      const ag = Math.atan2(z, x);
      tideFated(tide, pair.fate, tide.fold, disc, rg, ag, SH);
      tideFated(tide, pair.fate, tide.fold - e, disc, rg, ag, SA);
      tideFated(tide, pair.fate, tide.fold - 2 * e, disc, rg, ag, SB);
      const at = i * 8;
      st[at] = x + SH[0];
      st[at + 1] = g.y[i] + SH[1];
      st[at + 2] = z + SH[2];
      // the speed it was drawn moving just before: the shift's one-sided second-order difference (a grain stands still at its own place)
      st[at + 3] = (3 * SH[0] - 4 * SA[0] + SB[0]) / (2 * e);
      st[at + 4] = (3 * SH[1] - 4 * SA[1] + SB[1]) / (2 * e);
      st[at + 5] = (3 * SH[2] - 4 * SA[2] + SB[2]) / (2 * e);
      st[at + 7] = SH[3];
      rStart[i] = Math.hypot(st[at], st[at + 2]);
      if (hand(3)) yield i;
    }
    yield n;
    // 2. the tail: past `reachOut` radii at the hand-over and in the disc's farthest tenth there (taken before KEPT; a short event has none)
    const sorted = Float64Array.from(rStart).sort();
    yield n;
    const tenthAt = sorted[Math.max(0, Math.floor(n * (1 - FOLD.tenth)))];
    const tailR = short ? Infinity : Math.max(FOLD.reachOut * d.radius, tenthAt);
    rem.tail[disc] = tailR;
    const tailRadii: number[] = [];
    let cx = 0;
    let cz = 0;
    for (let i = 0; i < n; i += 1) {
      if (rStart[i] > tailR) {
        tailRadii.push(rStart[i]);
        cx += st[i * 8] / rStart[i];
        cz += st[i * 8 + 2] / rStart[i];
      }
    }
    yield n;
    const tr = Float64Array.from(tailRadii).sort();
    rem.stream[disc] = { count: tr.length, root: tr.length > 0 ? Math.atan2(cz, cx) : 0, length: tr.length > 0 ? Math.max(0, tr[tr.length - 1] - FOLD.reachOut * d.radius) : 0 };
    yield n;
    // 3. kinds and ranks
    const keys = new Float64Array(n);
    const free: number[] = [];
    for (let i = 0; i < n; i += 1) {
      keys[i] = Math.hypot(g.x[i], g.z[i]) * (1 + FOLD.jitter * (u01(pair.seed, 0x4a, i, disc) - 0.5));
      if (!(rStart[i] > tailR)) free.push(keys[i]);
      if (hand()) yield i;
    }
    yield n;
    let cutoff = -Infinity;
    let keptN = 0;
    if (disc === 0) {
      const want = Math.round(Math.min(pair.kept, FOLD.keptMax) * n);
      keptN = Math.min(want, free.length);
      rem.shortfall = want - keptN;
      const ordered = Float64Array.from(free).sort();
      cutoff = keptN > 0 ? ordered[keptN - 1] : -Infinity;
      yield n;
    }
    for (let i = 0; i < n; i += 1) {
      let kind: number;
      if (rStart[i] > tailR) {
        kind = KIND.stream;
        // ranked by its distance at the hand-over: 0 the nearest, 1 the farthest
        let lo = 0;
        let hi = tr.length;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (tr[mid] < rStart[i]) lo = mid + 1; else hi = mid; }
        ranks[i] = Math.min(65535, Math.round((tr.length > 1 ? lo / (tr.length - 1) : 0) * 65535));
      } else {
        if (disc === 0) kind = keptN > 0 && keys[i] <= cutoff ? KIND.kept : KIND.swarm;
        else {
          const u = u01(pair.seed, 0x5c, i, disc);
          if (short) kind = u < FOLD.shell.shareShort ? KIND.outer : KIND.swarm;
          else if (u < FOLD.shell.shareOuter) kind = KIND.outer;
          else if (u < FOLD.shell.shareOuter + FOLD.shell.shareInner) kind = KIND.inner;
          else kind = KIND.swarm;
        }
        ranks[i] = Math.min(65535, Math.floor(u01(pair.seed, 0x4b, i, disc) * 65536));
      }
      kinds[i] = kind;
      rem.counts[disc][kind] += 1;
      if (hand()) yield i;
    }
    yield n;
    // 4. the swing's time: the largest whose deepest point is no nearer the heart than half the lesser of the start's and the home's distance
    const home = [0, 0, 0];
    for (let i = 0; i < n; i += 1) {
      const at = i * 8;
      homeOwn(rem, disc, kinds[i], ranks[i], g.x[i], g.y[i], g.z[i], home);
      const r0 = Math.hypot(st[at], st[at + 2]) || 1e-9;
      const r1 = Math.hypot(home[0], home[2]);
      const t1 = kinds[i] === KIND.stream ? 1 : m.meet;
      const span = Math.max(1e-9, t1 - tide.fold);
      const vr = (st[at] * st[at + 3] + st[at + 2] * st[at + 5]) / r0;
      st[at + 6] = swingTime(r0, r1, vr * span);
      if (hand(vr < 0 ? 12 : 1)) yield i;
    }
  }
  let bytes = 0;
  for (const disc of [0, 1] as const) bytes += (rem.gk[disc]?.byteLength ?? 0) + (rem.gr[disc]?.byteLength ?? 0) + (rem.start[disc]?.byteLength ?? 0);
  rem.bytes = bytes;
  return rem;
}

/** Make the remnant to its end (a caller that does not slice). */
export function runRemnant(tide: Tide, pair: FoldPair): Remnant {
  const it = remnantOf(tide, pair, 1e9);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}
