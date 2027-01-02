import { EVEN_WHEEL, glide } from '../even-wheel';
import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { fallOf, glareCross, glareOf, newGlareCells, sunTiers } from '../starfieldplus/beacons';
import { drawnBy, drawnLast, farPick, scratch } from '../starfieldplus/draw-lists';
import { deckEase } from '../starfieldplus/giants';
import { bareSpot, planetMost, visitDistance, ZOOM_SYSTEM } from '../starfieldplus/framing';
import { bendPoint, grand, spot } from '../starfieldplus/grand';
import { darkOf } from '../starfieldplus/hole-far';
import { CLICK, notInFront } from '../starfieldplus/hands-picks';
import { laidOn } from '../starfieldplus/on-page';
import { BAYER } from '../starfieldplus/draw-marks';
import { gone } from '../starfieldplus/loose';
import { bodyUnder, galaxyCameraOf, goTo, inFrameOf, outOf, planetPlace, rushMode, setGalaxyCamera, syncRuler, zoomMost, type StarState, type Visit } from '../starfieldplus/sim';
import { aimCamera, NEAR_PLANE, newCamera, project, type Camera, type Projected, type Vec } from '../starfieldplus/universe';
import { num } from '../starfieldplus/state';
import { clampPitch, poseOf, starsOf, sunIn } from '../starfieldplus/whereabouts';
import { fatedFollowing } from './fated-hookup';
import { type EditLive, pickAt } from './edit-live';
import { edged } from './map-marks';
import { FACE, LETTER, wordWidth } from './map-words';
import { leftAt, markOf, MARKGO, planLeg, rollT, stepT, type Leg } from './mark-go';
import { postSunAt } from './post-map';
import { letTurnGo, stopFlight } from './road';
import { TO_HEART } from './structure';
import { kelvinOf } from './variety';

/**
 * MARK AND GO, live (Luke, 2026-12-12: "click to engage, makes it marked, then wheel to centre and go towards"; the sums:
 * `mark-go.ts`). Inside a galaxy a press let go on another system's sun marks it and moves nothing. Rolled in, the view turns
 * until it is in the middle, then goes to it till its system opens; rolled out it goes back the same way. `dive.ts` has single
 * lines for it: `markBefore` and `markAfter` round the galaxy's step, `markAct` at the keys and the wheel, `drawMark` after the picture.
 *
 * WHO HAS THE CAMERA (one rule): a crash mark's flight, a followed comet, a held body and RUSH come first, and end the mark. Else,
 * once a roll toward the star is made, the leg has it, until it arrives or is let go. Else the sky's own visit or drift, as ever.
 * While the leg has it the sky still steps the visit it hangs on (the one he was in up to half way, the star's own from there), and
 * the leg then puts the camera where it goes: so each END of the leg is a live view of the sky's own, and to be at an end IS to be
 * in that view. That is why nothing jumps at the hand-over and no flight plays: there is nothing to hand over but the wheel.
 * - From: the view he rolled from (`home`), held still. Rolled back to 0 the camera is not written at all.
 * - To: a visit of the star with its system just in view (`there`), on the side he comes from.
 * - Half way the two are as far off as each other, so the ruler and "how far in" read the same from either.
 * Any other hand (a drag, the arrows) ends the leg where it is, and the mark stays; a key that flies ends both.
 */

/** The one switch. Off, a press, a roll and a picture are as they were without this file. */
export const MARK_LIVE = {
  on: true,
  /** The mark's corners: half their square's side at the least (cells), and the dots of each arm, a dot apart: the middle of each side stays open. */
  corner: 12,
  arm: 3,
  /** Its breath: once in so many seconds, down to this much of its ink. */
  breath: 3,
  least: 0.62,
  /** Under this GRID (screen pixels a cell) a letter's dot is 2 cells wide. */
  big: 5,
  /** The chosen one's light: its cell never under this, its cross this many cells longer (never longer than it truly has there). */
  light: 0.85,
  longer: 1.5,
  /** The leg passes a sun at least this many of its radii off, and another's system outside its orbits. */
  clear: 4,
  wide: 1.2,
  /** ...and a black hole this many of the radii it is drawn with. */
  hole: 6,
  /** How much of what is still to roll is gone in one frame, at the most. */
  ease: 0.2,
  /** The view stands still while a star is marked and nothing is rolled (off: it turns slowly by itself, as ever, and the star drifts off the screen). */
  hold: true,
  /** The click that marks opens no big card; a second one on the marked star does (off: the first does). */
  quiet: true,
  /** Up to this zoom of his system its worlds keep their clicks: the corner says SYSTEM (`SYSTEM_TO`, `dive.ts`). */
  worlds: 8,
  /** Over so many rolls the way joins a view that has moved on meanwhile (a world's). */
  join: 2,
};

type Frame = { fx: number; fy: number; fz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number };
type Quat = [number, number, number, number];
/** Something the way goes round: so far along it, reached and left over so much, pushed so far aside. */
type Round = { at: number; before: number; after: number; by: number; x: number; y: number; z: number };

type Go = {
  leg: Leg;
  /** The rolls asked for and the rolls reached. */
  goal: number;
  t: number;
  /** The visit it began in (null: the drift, or a galaxy place), and the view it began from: in the galaxy's numbers, from its sun. */
  home: Visit | null;
  view: Camera;
  /**
   * Where that view stood, from its sun, when the way left it. A world goes on round its sun while he is away, and the view of it with it: the way
   * goes from where he left, and comes round to where the world has got to over its first `join` rolls (rolling out: its last), round the sun, never by it.
   */
  stood: Vec;
  /** That visit's own `from`, in its own ruler's numbers (a ruler changed and changed back is a last digit off), and the turn aside the view had already. */
  pose: Visit['from'] | null;
  aside: Quat | null;
  /** What is left of the sky's own speed as he set off. */
  speed: number;
  /** The way the camera looked in the last picture, and where it stood. */
  look: Vec;
  last: Vec;
  /** How far out toward the galaxy's far end that view was (`outer.p`). */
  outer: number;
  drift: { along: number; gaze: number; back: number };
  /** The visit of the star, how far off it stands at the end (its zoom), and whether that is where he is. */
  there: Visit;
  zoom: number;
  arrived: boolean;
  /** The star's own visit is the one the sky steps now (past half way). */
  far: boolean;
  round: Round[];
};

type Live = {
  galaxy: StarState;
  /** The system whose sun is marked (-1: none). */
  star: number;
  go: Go | null;
  /** The view turned aside from the visit's own: a leg let go before it had left. The next roll turns it back (`back`). */
  aside: Quat | null;
  back: boolean;
  /** The visit left in the sky after the last step: another there, and somebody else has the camera. */
  left: Visit | null;
  /** The star's colour at its brightest since it was marked. */
  ink: number;
  /** Whether a press was on as the sky was stepped: another visit after it may be his click's. */
  pressed: boolean;
  /** The visit held still, and with none the drift: where it is set back to before each step, and where the step left it. */
  held: Visit | null;
  drift: { along: number; gaze: number; to: number; look: number } | null;
};

/** What of OMEGA's state is read here (its own type is `dive.ts`'s, which imports this). */
type Omega = { rung: string; galaxy: StarState | null; go?: unknown; held?: unknown; edit?: EditLive | null; editShut?: boolean; drift?: { alone: number } };

const LIVE = new WeakMap<object, Live>();
/** The system marked in this sky (-1: none), the rolls made toward it and the whole way in rolls: for the checks. */
export const markNow = (state: object): { star: number; t: number; rolls: number; arrived: boolean } => {
  const live = LIVE.get(state);
  return { star: live?.star ?? -1, t: live?.go?.t ?? 0, rolls: live?.go?.leg.rolls ?? 0, arrived: live?.go?.arrived === true };
};

/* ---- frames */

const quatOf = (f: Frame): Quat => {
  // (The matrix whose columns are right, up and forward: right x up is forward here, so a turn, never a mirror.)
  const [a, b, c, d, e, g, h, i, j] = [f.rx, f.ux, f.fx, f.ry, f.uy, f.fy, f.rz, f.uz, f.fz];
  const trace = a + e + j;
  let q: Quat;
  if (trace > 0) q = [trace + 1, i - g, c - h, d - b];
  else if (a > e && a > j) q = [i - g, 1 + a - e - j, b + d, c + h];
  else if (e > j) q = [c - h, b + d, 1 + e - a - j, g + i];
  else q = [d - b, c + h, g + i, 1 + j - a - e];
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
const times = (p: Quat, q: Quat): Quat => [
  p[0] * q[0] - p[1] * q[1] - p[2] * q[2] - p[3] * q[3],
  p[0] * q[1] + p[1] * q[0] + p[2] * q[3] - p[3] * q[2],
  p[0] * q[2] - p[1] * q[3] + p[2] * q[0] + p[3] * q[1],
  p[0] * q[3] + p[1] * q[2] - p[2] * q[1] + p[3] * q[0],
];
const undo = (q: Quat): Quat => [q[0], -q[1], -q[2], -q[3]];
/** The turn from one frame to another, the short way. */
const between = (from: Frame, to: Frame): Quat => {
  const q = times(quatOf(to), undo(quatOf(from)));
  return q[0] < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q;
};
const angleOf = (q: Quat): number => 2 * Math.atan2(Math.hypot(q[1], q[2], q[3]), Math.abs(q[0]));
/** `part` of a turn. */
const partOf = (q: Quat, part: number): Quat => {
  const half = angleOf(q) / 2;
  if (half < 1e-9) return [1, 0, 0, 0];
  const s = Math.sin(half * part) / Math.sin(half);
  return [Math.cos(half * part), q[1] * s, q[2] * s, q[3] * s];
};
/** The camera's frame turned by `q`; its yaw and pitch told too. */
function turnBy(camera: Camera, q: Quat): void {
  for (const k of ['r', 'u', 'f'] as const) {
    const [x, y, z] = [camera[`${k}x`], camera[`${k}y`], camera[`${k}z`]];
    const [tx, ty, tz] = [2 * (q[2] * z - q[3] * y), 2 * (q[3] * x - q[1] * z), 2 * (q[1] * y - q[2] * x)];
    camera[`${k}x`] = x + q[0] * tx + q[2] * tz - q[3] * ty;
    camera[`${k}y`] = y + q[0] * ty + q[3] * tx - q[1] * tz;
    camera[`${k}z`] = z + q[0] * tz + q[1] * ty - q[2] * tx;
  }
  camera.yaw = Math.atan2(camera.fx, camera.fz);
  camera.pitch = Math.asin(Math.max(-1, Math.min(1, camera.fy)));
}

const facing = newCamera();
const seen: Projected = { sx: 0, sy: 0, depth: 0 };
/** `facing`: upright, the line (dx, dy, dz) in the middle of the bare patch of desk, by the very sums a visit looks at its sun with (`visitStep`). */
function face(galaxy: StarState, dx: number, dy: number, dz: number): Camera {
  const { w, h, aim } = galaxy;
  const by = 1000 / Math.hypot(dx, dy, dz);
  facing.focal = Math.max(w, h) * 0.55;
  facing.yaw = Math.atan2(dx, dz);
  facing.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  aimCamera(facing);
  for (let n = 0; n < 2; n += 1) {
    project(facing, dx * by, dy * by, dz * by, w, h, seen);
    if (seen.depth <= NEAR_PLANE) break;
    facing.yaw += Math.atan((seen.sx - aim.x) / facing.focal);
    facing.pitch = Math.max(-1.5, Math.min(1.5, facing.pitch - Math.atan((seen.sy - aim.y) / facing.focal)));
    aimCamera(facing);
  }
  return facing;
}

/* ---- where things are, in the galaxy's own numbers */

const sunAt = (galaxy: StarState, k: number): Vec => {
  const { off } = galaxy.sb;
  const s = galaxy.systems[k];
  return { x: s.x + off[k * 3], y: s.y + off[k * 3 + 1], z: s.z + off[k * 3 + 2] };
};
/** A system's worlds as they are drawn. */
function worldsOf(galaxy: StarState, k: number): Vec[] {
  const g = starsOf(galaxy);
  const sun = sunAt(galaxy, k);
  const drawn = inFrameOf(galaxy, sun.x, sun.y, sun.z, k, { x: 0, y: 0, z: 0 });
  return galaxy.systems[k].planets.flatMap((planet, p) => {
    if (planet.gone === true) return [];
    const at = planetPlace(galaxy, k, p, { x: 0, y: 0, z: 0 });
    // (In the galaxy's ruler a world stands at its true place already; in a system's, `g` times as far from its sun.)
    const by = galaxy.ruler.of >= 0 ? 1 / g : 1;
    return [{ x: sun.x + (at.x - drawn.x) * by, y: sun.y + (at.y - drawn.y) * by, z: sun.z + (at.z - drawn.z) * by }];
  });
}
/** A system's own unit of zoom in the galaxy's numbers: how far off its visit stands with all of it just in view. */
const unitOf = (galaxy: StarState, visit: Visit, values: Values): number => visitDistance(galaxy, visit, values, Number.isNaN(galaxy.aim.r) ? Math.min(galaxy.w, galaxy.h) / 2 : galaxy.aim.r, 1) / starsOf(galaxy);
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const lerpTurn = (a: Vec, b: Vec, part: number): Vec => {
  const cos = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const angle = Math.acos(cos);
  if (angle < 1e-9 || part <= 0) return a;
  if (part >= 1) return b;
  // (Right across: by way of overhead.)
  if (Math.PI - angle < 1e-6) return part < 0.5 ? lerpTurn(a, { x: 0, y: 1, z: 0 }, part * 2) : lerpTurn({ x: 0, y: 1, z: 0 }, b, part * 2 - 1);
  const [p, q] = [Math.sin(angle * (1 - part)) / Math.sin(angle), Math.sin(angle * part) / Math.sin(angle)];
  return { x: a.x * p + b.x * q, y: a.y * p + b.y * q, z: a.z * p + b.z * q };
};
const smooth = (u: number): number => {
  const k = Math.min(1, Math.max(0, u));
  return k * k * (3 - 2 * k);
};

/* ---- the leg */

/** What stands so near the straight way that it is gone round (the star itself never: the way ends short of it). */
function roundsOf(galaxy: StarState, from: Vec, to: Vec, star: number, end: number, home: number): Round[] {
  const g = starsOf(galaxy);
  const D = far(from, to);
  const [lx, ly, lz] = [(to.x - from.x) / D, (to.y - from.y) / D, (to.z - from.z) / D];
  const out: Round[] = [];
  const round = (s: Vec, clearOf: (near: number) => number): void => {
    const [dx, dy, dz] = [s.x - from.x, s.y - from.y, s.z - from.z];
    const at = dx * lx + dy * ly + dz * lz;
    if (at <= 0 || at >= D - end || out.length >= 8) return;
    const near = Math.hypot(dx, dy, dz);
    const clear = Math.min(near * 0.8, (D - at) * 0.8, clearOf(near));
    let [mx, my, mz] = [from.x + lx * at - s.x, from.y + ly * at - s.y, from.z + lz * at - s.z];
    const miss = Math.hypot(mx, my, mz);
    if (miss >= clear) return;
    if (miss > near * 1e-6) [mx, my, mz] = [mx / miss, my / miss, mz / miss];
    else {
      const l = Math.hypot(lx, lz);
      [mx, my, mz] = l > 0.1 ? [lz / l, 0, -lx / l] : [1, 0, 0];
    }
    out.push({ at, before: Math.min(at, clear * 3), after: Math.min(D - end - at, clear * 3), by: clear - miss, x: mx, y: my, z: mz });
  };
  for (const hole of galaxy.holes) round(hole, () => MARK_LIVE.hole * darkOf(hole));
  galaxy.systems.forEach((system, k) => {
    if (k === star || gone(galaxy.sb, k)) return;
    // (Its orbits, as wide as they are drawn, in the galaxy's numbers; of his own system, which he is in, its sun alone.)
    const disc = (MARK_LIVE.clear * system.radius) / g;
    round(sunAt(galaxy, k), (near) => Math.max(disc, k === home ? near * 0.3 : (MARK_LIVE.wide * system.reach * sunIn(galaxy)) / g));
  });
  return out;
}
/** How near anything is to `at`: the suns, and the worlds of system `k`. */
function nearest(galaxy: StarState, at: Vec, k: number): number {
  let least = Infinity;
  for (const hole of galaxy.holes) least = Math.min(least, far(at, hole));
  for (let n = 0; n < galaxy.systems.length; n += 1) if (!gone(galaxy.sb, n)) least = Math.min(least, far(at, sunAt(galaxy, n)));
  if (k >= 0) for (const world of worldsOf(galaxy, k)) least = Math.min(least, far(at, world));
  return least;
}

/** The view he set off from, where it is now (its sun may have moved). */
const viewOf = (galaxy: StarState, go: Go, view: Vec = go.view): Vec => {
  const k = go.home === null || go.home.spot !== undefined || go.home.heart !== undefined ? -1 : go.home.system;
  if (k < 0) return view;
  const sun = sunAt(galaxy, k);
  return { x: view.x + sun.x, y: view.y + sun.y, z: view.z + sun.z };
};
const pick = ({ x, y, z }: Vec): Vec => ({ x, y, z });
/** Kept as `viewOf` reads it. */
function keepView(galaxy: StarState, go: Go, camera: Camera): void {
  Object.assign(go.view, camera);
  const k = go.home === null || go.home.spot !== undefined || go.home.heart !== undefined ? -1 : go.home.system;
  if (k < 0) return;
  const sun = sunAt(galaxy, k);
  go.view.x -= sun.x;
  go.view.y -= sun.y;
  go.view.z -= sun.z;
}

/** The leg's sums, for the view it began from and the star as they stand now (its rolls stay as they were first counted). */
function measure(galaxy: StarState, go: Go, values: Values, star: number): { from: Vec; to: Vec; end: number } {
  // (Not left yet: from where the view is.)
  if (go.t <= go.leg.turnRolls) go.stood = pick(go.view);
  const from = viewOf(galaxy, go, go.stood);
  const to = sunAt(galaxy, star);
  const end = Math.min(far(from, to), unitOf(galaxy, go.there, values) * go.zoom);
  return { from, to, end };
}
function plan(galaxy: StarState, go: Go, values: Values, star: number, leave: number): void {
  const { from, to, end } = measure(galaxy, go, values, star);
  const first = go.leg.rolls === 0;
  const start = face(galaxy, to.x - from.x, to.y - from.y, to.z - from.z);
  const turn = angleOf(between(go.view, start));
  const next = planLeg({ ...go.view, ...from }, to, { standOff: end, leave, turn });
  if (first) {
    go.leg = next;
    return;
  }
  // The same rolls, each a little longer or shorter: `t` means what it did.
  const { turnRolls, goRolls, rolls } = go.leg;
  const all = Math.log((next.distance - next.standOff + next.leave) / next.standOff) - Math.log(next.leave / next.distance);
  go.leg = { ...next, turnRolls, goRolls, rolls, rate: goRolls > 0 ? Math.exp(Math.max(1e-9, all) / goRolls) : 1 };
}

const posed = newCamera();
/** Where the leg has the camera at `t`, in the galaxy's numbers, into `out`. */
function poseOn(galaxy: StarState, go: Go, t: number, out: Camera): Camera {
  const { leg } = go;
  const to = leg.target;
  const from = leg.from;
  Object.assign(out, go.view, { x: from.x, y: from.y, z: from.z });
  if (t <= 0) return out;
  if (t < leg.turnRolls) {
    const look = face(galaxy, to.x - from.x, to.y - from.y, to.z - from.z);
    turnBy(out, partOf(between(out, look), t / leg.turnRolls));
    out.focal = look.focal;
    return out;
  }
  const left = leftAt(leg, t);
  const away: Vec = { x: -leg.line[0], y: -leg.line[1], z: -leg.line[2] };
  // At the end it stands where the star's own visit has it: on the side that visit looks from, come round to over the last of the way.
  const cos = Math.cos(go.there.pitch);
  const side: Vec = { x: -Math.sin(go.there.yaw) * cos, y: -Math.sin(go.there.pitch), z: -Math.cos(go.there.yaw) * cos };
  const near = Math.log(Math.max(1.0001, Math.min(8, leg.distance / leg.standOff)));
  const d = lerpTurn(away, side, 1 - smooth(Math.log(Math.max(1, left / leg.standOff)) / near));
  [out.x, out.y, out.z] = [to.x + d.x * left, to.y + d.y * left, to.z + d.z * left];
  const past = leg.distance - left;
  for (const r of go.round) {
    const u = past < r.at ? (r.at - past) / Math.max(1e-12, r.before) : (past - r.at) / Math.max(1e-12, r.after);
    if (u >= 1) continue;
    const by = r.by * (1 - u * u) ** 2;
    [out.x, out.y, out.z] = [out.x + r.x * by, out.y + r.y * by, out.z + r.z * by];
  }
  const on = goneOn(galaxy, go, t);
  [out.x, out.y, out.z] = [out.x + on.x, out.y + on.y, out.z + on.z];
  const look = face(galaxy, to.x - out.x, to.y - out.y, to.z - out.z);
  const { x, y, z } = out;
  Object.assign(out, look, { x, y, z });
  return out;
}

/** How far the view he set off from has gone, of the way from where he left it to where it is now (`Go.stood`), at `t`. */
function goneOn(galaxy: StarState, go: Go, t: number): Vec {
  const { stood, view, leg } = go;
  if (go.home === null || go.home.planet < 0) return { x: 0, y: 0, z: 0 };
  const part = 1 - smooth((t - leg.turnRolls) / MARK_LIVE.join);
  if (part <= 0) return { x: 0, y: 0, z: 0 };
  const [a, b] = [Math.hypot(stood.x, stood.y, stood.z), Math.hypot(view.x, view.y, view.z)];
  if (!(a > 0) || !(b > 0)) return { x: 0, y: 0, z: 0 };
  const d = lerpTurn({ x: stood.x / a, y: stood.y / a, z: stood.z / a }, { x: view.x / b, y: view.y / b, z: view.z / b }, part);
  const r = Math.exp(Math.log(a) * (1 - part) + Math.log(b) * part);
  return { x: d.x * r - stood.x, y: d.y * r - stood.y, z: d.z * r - stood.z };
}

const poseA = newCamera();
const poseB = newCamera();
/** The furthest `t` may go this frame toward `goal`: the planner's caps, and then nothing (a sun, a world) nearer or farther by more than `MARKGO.rate`, nor the view turned by more than `turnStep`, whatever the way goes round. */
function stepGo(galaxy: StarState, go: Go, star: number): number {
  // (A flight to a world still playing is let come to it first: the rolls are kept.)
  if (go.t <= 0 && go.home !== null && go.home.arrive < 1) return 0;
  // (Slowing as it comes to where the rolls end, never a dead stop.)
  const gap = go.goal - go.t;
  // (EVEN WHEEL: by the one law; the way's own caps stand, and what they hold back is made up.)
  const by = EVEN_WHEEL.on ? glide(go, 'leg', go.t, go.goal) : null;
  const want = stepT(go.leg, go.t, by ?? (Math.abs(gap) < 0.004 ? go.goal : go.t + gap * MARK_LIVE.ease));
  if (want === go.t) return want;
  const a = poseOn(galaxy, go, go.t, poseA);
  poseOn(galaxy, go, want, poseB);
  // Only what is close beside the step can come nearer by so much. (In the turn he stands where he stood.)
  const going = go.t > go.leg.turnRolls || want > go.leg.turnRolls;
  const { last } = go;
  const reach = Math.max(far(a, poseB), far(last, poseB)) * (1 / (MARKGO.rate - 1) + 1);
  const suns: Vec[] = [];
  const worlds: Vec[] = [];
  if (going) {
    for (let k = 0; k < galaxy.systems.length; k += 1) if (!gone(galaxy.sb, k)) {
      const { off } = galaxy.sb;
      const s = galaxy.systems[k];
      if (Math.abs(s.x + off[k * 3] - a.x) < reach && Math.abs(s.z + off[k * 3 + 2] - a.z) < reach) suns.push(sunAt(galaxy, k));
    }
    for (const hole of galaxy.holes) if (far(a, hole) < reach) suns.push(hole);
    const home = go.home === null ? -1 : go.home.system;
    for (const k of home === star ? [star] : [home, star]) if (k >= 0) for (const world of worldsOf(galaxy, k)) if (far(a, world) < reach) worlds.push(world);
  }
  const within = (p: Vec, q: Vec, v: Vec): boolean => far(q, v) * MARKGO.rate >= far(p, v) && far(p, v) * MARKGO.rate >= far(q, v);
  const may = (t: number): boolean => {
    const b = poseOn(galaxy, go, t, poseB);
    // (From the last picture: the view he set off from may be moving by itself, after a world. The worlds from where it is now, for it goes with them.)
    if (go.look.x * b.fx + go.look.y * b.fy + go.look.z * b.fz < Math.cos(MARKGO.turnStep)) return false;
    return suns.every((v) => within(last, b, v)) && worlds.every((v) => within(a, b, v));
  };
  if (may(want)) return want;
  let [least, most] = [go.t, want];
  for (let n = 0; n < 12; n += 1) {
    const mid = (least + most) / 2;
    if (may(mid)) least = mid;
    else most = mid;
  }
  // (Never stood still: a world that comes at the camera by itself is let pass.)
  return least === go.t ? go.t + (want - go.t) / 512 : least;
}

/** A world's visit held still: what kept its day side in view, the way it is held at, and where the last step left it. */
const WORLDS = new WeakMap<Visit, { aside: Visit['aside']; eye: Visit['eye']; day: boolean; yaw: number; out: number }>();
/**
 * THE VIEW STANDS STILL while a star is marked (the coordinator, 2026-12-23): before the step, so that the step turns nothing by itself. A drag, the arrows
 * and a flight move it as ever, and it is held from where they leave it. A sun's visit: `still`. A world's: its day side is not kept meanwhile, and the
 * slow turn any other visit has is taken off first. The drift: set back to where it was.
 */
function hold(live: Live, values: Values, env: EngineEnv): void {
  const { galaxy } = live;
  const { visit } = galaxy;
  if (live.held !== visit) {
    free(live.held);
    live.held = null;
  }
  if (!MARK_LIVE.hold || env.still === true) return;
  if (visit === null) {
    const d = live.drift;
    if (d === null || d.to !== galaxy.along || d.look !== galaxy.gaze) live.drift = { along: galaxy.along, gaze: galaxy.gaze, to: NaN, look: NaN };
    else Object.assign(galaxy, { along: d.along, gaze: d.gaze });
    return;
  }
  live.drift = null;
  if (visit.arrive < 1 || (visit.terrain ?? null) !== null || galaxy.storms.ride !== null) return;
  live.held = visit;
  if (visit.planet < 0) return still(visit);
  let was = WORLDS.get(visit);
  if (was === undefined) {
    was = { aside: visit.aside, eye: visit.eye, day: visit.aside !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch, yaw: visit.yaw, out: visit.yaw };
    WORLDS.set(visit, was);
    delete visit.aside;
    delete visit.eye;
  }
  // (Turned by a hand: held from there, and its day side is his no more, as after any drag.)
  if (visit.yaw !== was.out) [was.yaw, was.day] = [visit.yaw, false];
  // (Under a hand nothing turns by itself.)
  const own = env.pointer?.down === true && galaxy.sb.grab === null ? 0 : ((0.05 + (num(values, 'spin') / 100) * 0.3) / 60) * deckEase(visit.deck);
  visit.yaw = was.yaw - own;
}
/** After it: where the step left what is held. */
function heldTo(live: Live): void {
  const { galaxy, drift, held } = live;
  // (Dragged in the step: held from there.)
  const dragged = galaxy.dragX !== null;
  if (drift !== null) {
    [drift.to, drift.look] = [galaxy.along, galaxy.gaze];
    if (dragged) drift.gaze = galaxy.gaze;
  }
  const was = held === null ? undefined : WORLDS.get(held);
  if (held === null || was === undefined) return;
  if (dragged && held.yaw !== was.yaw) [was.yaw, was.day] = [held.yaw, false];
  was.out = held.yaw;
}

/** A visit held still: its own slow turn stopped (`keepDay` turns nothing at a sun), as long as the leg has the camera. */
function still(visit: Visit | null): void {
  if (visit !== null && visit.planet < 0) Object.assign(visit, { aside: 0, heading: visit.yaw, lean: visit.pitch });
}
function free(visit: Visit | null): void {
  if (visit === null) return;
  if (visit.planet >= 0) {
    const was = WORLDS.get(visit);
    if (was === undefined) return;
    WORLDS.delete(visit);
    // (Its day side kept again, from the view as it stands.)
    Object.assign(visit, { aside: was.aside, eye: was.eye });
    if (was.day) Object.assign(visit, { heading: visit.yaw, lean: visit.pitch });
    return;
  }
  delete visit.aside;
  delete visit.heading;
  delete visit.lean;
}

/** A leg from the view as it is, to the star marked. False: there is no way to go (he is there). */
function setOff(live: Live, values: Values): boolean {
  const { galaxy, star } = live;
  let visit = galaxy.visit;
  if (visit !== null && visit.arrive < 1) {
    stopFlight(galaxy, visit, values);
    visit = galaxy.visit;
  }
  if (Number.isNaN(galaxy.aim.x) || visit === null) Object.assign(galaxy.aim, bareSpot(galaxy.w, galaxy.h, SOLIDS.is));
  // (What was still to be rolled is let go, or the view the way starts from would go on moving.)
  if (visit !== null) visit.zoom = visit.shown;
  const camera = galaxyCameraOf(galaxy, newCamera());
  const to = sunAt(galaxy, star);
  const [dx, dy, dz] = [to.x - camera.x, to.y - camera.y, to.z - camera.z];
  const there: Visit = {
    system: star, planet: -1, yaw: Math.atan2(dx, dz), pitch: clampPitch(Math.atan2(dy, Math.hypot(dx, dz))), zoom: 1, shown: 1, swing: 0,
    ox: 0, oy: 0, oz: 0, arrive: 1, seconds: 1, from: poseOf(camera), turned: 0,
  };
  still(there);
  const go: Go = {
    leg: planLeg(camera, camera), goal: 0, t: 0, home: visit, view: newCamera(), stood: { x: 0, y: 0, z: 0 }, pose: visit === null ? null : { ...visit.from }, aside: live.aside, speed: galaxy.velocity, look: { x: camera.fx, y: camera.fy, z: camera.fz }, last: pick(camera), outer: galaxy.outer.p, drift: { along: galaxy.along, gaze: galaxy.gaze, back: galaxy.back },
    there, zoom: 1, arrived: false, far: false, round: [],
  };
  keepView(galaxy, go, camera);
  const { end } = measure(galaxy, go, values, star);
  if (!(far(camera, to) > end * 1.0001)) return false;
  plan(galaxy, go, values, star, nearest(galaxy, camera, visit === null || visit.heart !== undefined || visit.spot !== undefined ? -1 : visit.system));
  if (!(go.leg.goRolls > 0)) return false;
  go.round = roundsOf(galaxy, camera, to, star, end, go.home === null || go.home.spot !== undefined ? -1 : go.home.system);
  // (A world's view keeps its day side again as he goes: held to the stars it would fall behind the world, and the way out of it with it.)
  if (visit !== null && visit.planet >= 0) free(visit);
  still(visit);
  live.aside = null;
  live.go = go;
  live.left = visit;
  return true;
}
/** The windows on the desk, as the last step had them. */
const SOLIDS: { is: EngineEnv['solids'] } = { is: [] };

/**
 * The leg given up where it is, the picture as it stands: not left yet, his own visit again with the view turned aside as it is;
 * on its way, a visit of the star from just where the camera is (the road's own `stopFlight`), which the wheel then has.
 */
function endGo(live: Live, values: Values): void {
  const { galaxy, go } = live;
  if (go === null) return;
  live.go = null;
  if (go.arrived) return free(go.there);
  if (go.t <= go.leg.turnRolls) {
    galaxy.visit = live.left = go.home;
    free(go.home);
    if (go.home !== null && go.pose !== null) Object.assign(go.home.from, go.pose);
    live.aside = go.t > 0 ? times(between(go.view, galaxy.camera), go.aside ?? [1, 0, 0, 0]) : go.aside;
    return;
  }
  free(go.home);
  free(go.there);
  letTurnGo(galaxy);
  const visit = go.there;
  const at = galaxyCameraOf(galaxy, posed);
  const to = sunAt(galaxy, visit.system);
  const away = far(at, to);
  Object.assign(visit, { arrive: 0.5, zoom: away / unitOf(galaxy, visit, values), from: poseOf(at), yaw: Math.atan2(to.x - at.x, to.z - at.z), pitch: Math.asin(Math.max(-1, Math.min(1, (to.y - at.y) / away))) });
  visit.shown = visit.zoom;
  galaxy.visit = live.left = visit;
  stopFlight(galaxy, visit, values);
  visit.arrive = 1;
  // (It stands in the middle of the bare desk already. Close by, the road cannot tell: nearer than its near plane it keeps the last cell it asked about.)
  Object.assign(visit, { off: { x: 0, y: 0 }, trail: [] });
  // (And it stands, until a hand turns it: its slow turn would be round a star far off, and what he has just left would fly past him.)
  still(visit);
}

/**
 * The world he set off from has ended on the way (its sun has it), and the sky went off to its sun by itself: he goes on to the star, from where he is,
 * over the rolls still to come. (Rolling back out: he stops there, for there is no world to go back to.)
 */
function goOn(live: Live, values: Values): void {
  const { galaxy } = live;
  const go = live.go as Go;
  const [left, end] = [go.goal - go.t, go.goal >= go.leg.rolls];
  setGalaxyCamera(galaxy, { ...poseOn(galaxy, go, go.t, posed) });
  endGo(live, values);
  if (left <= 0 || !setOff(live, values)) return;
  const next = live.go as unknown as Go;
  next.goal = end ? next.leg.rolls : rollT(next.leg, 0, left);
}

/** The mark let go. The view stays where it is. */
function letGo(live: Live, values: Values): void {
  endGo(live, values);
  free(live.held);
  live.held = live.drift = null;
  live.star = -1;
}

/* ---- dive.ts's lines */

/** Keys that fly somewhere: they take the camera, and the mark with it. */
const FLIES: ReadonlySet<string> = new Set(['nearest', 'next', 'big', 'unseen', 'follow', TO_HEART]);
const ARROWS: ReadonlySet<string> = new Set(['left', 'right', 'up', 'down']);

/** A key or a roll, in a galaxy. True: it was the mark's, and goes no further. */
export function markAct(state: Omega & object, action: string, valuesNow: () => Values, env: EngineEnv): boolean {
  const live = LIVE.get(state);
  if (live === undefined || !MARK_LIVE.on || state.rung !== 'galaxy' || live.galaxy !== state.galaxy) return false;
  const { galaxy, go } = live;
  const inward = action === 'wheel-in' || action === 'zoom-in';
  const outward = action === 'wheel-out' || action === 'zoom-out';
  if (go?.arrived === true) {
    // There: the visit is the sky's, and so are the wheel and the keys, until it is rolled out past where he arrived.
    if (galaxy.visit !== go.there || action === 'wide' || FLIES.has(action)) {
      letGo(live, valuesNow());
      return false;
    }
    if (!outward || go.there.zoom * 1.25 <= 1.0001) return false;
    if (go.there.zoom < 0.9999) {
      go.there.zoom = 1;
      return true;
    }
    if (go.home !== null && gone(galaxy.sb, go.home.system)) {
      letGo(live, valuesNow());
      return false;
    }
    go.arrived = false;
    go.zoom = go.there.zoom = go.there.shown;
    still(go.there);
    go.goal = rollT(go.leg, go.leg.rolls, -1);
    return true;
  }
  if (live.star < 0) {
    if (inward || outward || action === 'wide' || FLIES.has(action)) live.back = live.aside !== null;
    return false;
  }
  if (action === 'wide' || FLIES.has(action)) {
    letGo(live, valuesNow());
    if (action === 'wide') return true;
    live.back = live.aside !== null;
    return false;
  }
  if (ARROWS.has(action)) {
    endGo(live, valuesNow());
    return false;
  }
  if (go !== null) {
    if (!inward && !outward) return false;
    // (A flick of more rolls than the way has ends with it, as one stops at a system's far zoom.)
    go.goal = rollT(go.leg, go.goal, inward ? 1 : -1);
    return true;
  }
  if (outward) live.back = live.aside !== null;
  if (!inward) return false;
  SOLIDS.is = env.solids;
  if (!setOff(live, valuesNow()) || live.go === null) return false;
  (live.go as Go).goal = rollT((live.go as Go).leg, 0, 1);
  return true;
}

/** Before the galaxy's step: a click told, and the visit the leg hangs on put back for the sky to step. */
export function markBefore(state: Omega & object, galaxy: StarState, values: Values, env: EngineEnv): void {
  if (!MARK_LIVE.on) return;
  let live = LIVE.get(state);
  if (live !== undefined && (state.rung !== 'galaxy' || live.galaxy !== galaxy)) {
    LIVE.delete(state);
    live = undefined;
  }
  if (state.rung !== 'galaxy') return;
  SOLIDS.is = env.solids;
  const taken = state.go !== undefined || (state.held ?? null) !== null || (state.edit?.hold ?? null) !== null || fatedFollowing(galaxy) || galaxy.rushing || rushMode(values);
  if (live !== undefined && (taken || (live.go !== null && galaxy.visit !== live.left) || (live.star >= 0 && gone(galaxy.sb, live.star)))) {
    // Somebody else has the camera (or the star is no more).
    if (live.go !== null && galaxy.visit === live.left && !taken) letGo(live, values);
    if (live.go !== null) {
      free(live.go.home);
      free(live.go.there);
    }
    free(live.held);
    LIVE.delete(state);
    live = undefined;
  }
  const { pending } = galaxy;
  if (!taken && pending !== null) {
    const hand = env.pointer;
    if (hand === null || !hand.down) {
      const pressed = PRESSED.get(state);
      PRESSED.delete(state);
      if (pending.moved < CLICK && click(state, galaxy, live, pending.x, pending.y, values, pressed)) galaxy.pending = null;
      live = LIVE.get(state);
    } else if (live !== undefined && live.go !== null && !live.go.arrived && Math.hypot(hand.x - pending.x, hand.y - pending.y) >= CLICK) endGo(live, values);
  }
  if (live === undefined) return;
  live.pressed = galaxy.pending !== null;
  if (live.star >= 0 && state.drift !== undefined) state.drift.alone = 0;
  const { go } = live;
  if (go === null) {
    if (live.star >= 0) hold(live, values, env);
    return;
  }
  if (go.arrived) return;
  galaxy.visit = go.far ? go.there : go.home;
  // (A flight begun in this step, a click's or the sky's own, sets off from the view as it is drawn, not from where the visit he left last looked: up to 80 degrees off.)
  if (go.t > 0 && galaxy.visit !== null && galaxy.visit.behind !== true) delete galaxy.visit.looked;
  if (!go.far && go.home !== null && go.pose !== null) Object.assign(go.home.from, go.pose);
  live.left = galaxy.visit;
}

type Hit = readonly [number, number];
/** What was under the last press, and where that was. */
const PRESSED = new WeakMap<object, { x: number; y: number; hit: Hit | null }>();

/**
 * Whether a click on it is the mark's: any body of another system marks its star (a world drawn beside its sun out there is a cell or two of it, and
 * nothing is flown to). The system he is in keeps its clicks; out in the galaxy he is in none, whichever sun is followed.
 */
function marks({ visit }: StarState, [k, planet]: Hit): boolean {
  if (visit === null || visit.spot !== undefined || visit.heart !== undefined || k !== visit.system) return true;
  return visit.planet < 0 && Math.min(visit.zoom, visit.shown) > (planet >= 0 ? MARK_LIVE.worlds : ZOOM_SYSTEM);
}

/**
 * A press, as it is made: what is under it is what the click will be about. (Asked again when it was let go, a star could have slid from under the hand:
 * the EDIT card opened on the press, the bare desk was another, and the view moves to its middle. Out at GALAXY a click on nothing leaves the visit, so it flew off.)
 * True: it will mark a star, and opens no card.
 */
export function markPress(state: Omega & object, galaxy: StarState, x: number, y: number, values: Values, move: boolean): boolean {
  PRESSED.delete(state);
  if (!MARK_LIVE.on || move || (values.press ?? 'look') !== 'look' || state.rung !== 'galaxy' || (galaxy.visit?.terrain ?? null) !== null) return false;
  // (THE GALAXY'S MAP: a great sun's rings on the map are that sun, where no star is under the hand itself: the hover names that one.)
  const under = bodyUnder(galaxy, x, y);
  const ringed = under === null ? postSunAt(galaxy, x, y) : -1;
  const hit: Hit | null = ringed >= 0 ? [ringed, -1] : under;
  PRESSED.set(state, { x, y, hit });
  const told = (globalThis as Record<string, unknown>).__debaserMarkSeen;
  if (typeof told === 'object' && told !== null) Object.assign(told, { clicked: { star: hit?.[0] ?? -1, planet: hit?.[1] ?? -1 } }); // (The drive's window: `tellDrive`.)
  if (!MARK_LIVE.quiet || hit === null || !marks(galaxy, hit)) return false;
  // (Somebody else has the camera: the click is not the mark's, and the card is as ever. An edited body's hold is let go by the next card, as ever.)
  if (state.go !== undefined || (state.held ?? null) !== null || (state.edit?.hold ?? null) !== null || galaxy.rushing || rushMode(values)) return false;
  const live = LIVE.get(state);
  if (live !== undefined && live.galaxy === galaxy && live.star === hit[0] && live.go?.arrived !== true) return false;
  // (A body let loose, a comet, over the star: its own card.)
  const picked = pickAt(galaxy, x, y);
  if (picked !== null && 'free' in picked && picked.free.part?.k !== hit[0]) return false;
  return true;
}

/** A press let go where it was made. True: it marked, or let go of the mark, and the sky is not to act on it. */
function click(state: Omega & object, galaxy: StarState, live: Live | undefined, x: number, y: number, values: Values, pressed?: { x: number; y: number; hit: Hit | null }): boolean {
  const { visit } = galaxy;
  const now = bodyUnder(galaxy, x, y);
  const hit = (pressed !== undefined && pressed.x === x && pressed.y === y ? pressed.hit : null) ?? now;
  if (hit === null) {
    if (live === undefined || live.star < 0 || live.go?.arrived === true) return false;
    letGo(live, values);
    return true;
  }
  const [k, planet] = hit;
  if (!marks(galaxy, hit)) {
    // (One of his own system's, and it has slid from under the hand since, for another system's star or for nothing: it is still the one pressed.)
    if (visit === null || now?.[0] === k || (now === null && pressed?.hit !== hit)) return false;
    if (planet !== visit.planet) goTo(galaxy, k, values, planet);
    return true;
  }
  return markIt(state, galaxy, live, k, values);
}
/** Star `k` marked: the wheel goes to it. */
function markIt(state: Omega & object, galaxy: StarState, live: Live | undefined, k: number, values: Values): boolean {
  if (live !== undefined && live.star === k && live.go?.arrived !== true) return true;
  if (live !== undefined) letGo(live, values);
  const mark = live ?? { galaxy, star: -1, go: null, aside: null, back: false, left: null, ink: 0, pressed: false, held: null, drift: null };
  Object.assign(mark, { star: k, back: false, ink: 0 });
  // (Another body's card is put away, now that it is a click and no drag; `editShut`: the page is told.)
  if (MARK_LIVE.quiet && state.edit) [state.edit, state.editShut] = [null, true];
  LIVE.set(state, mark);
  return true;
}
/** THE GALAXY'S MAP: a great sun's name clicked on a galaxy's map: as a click on that sun. */
export function markStar(state: Omega & object, galaxy: StarState, k: number, values: Values): void {
  if (!MARK_LIVE.on || galaxy.systems[k] === undefined || gone(galaxy.sb, k)) return;
  const live = LIVE.get(state);
  markIt(state, galaxy, live?.galaxy === galaxy ? live : undefined, k, values);
}

/** After the galaxy's step: the leg goes on, and the camera is put where it goes. */
export function markAfter(state: Omega & object, galaxy: StarState, values: Values, env: EngineEnv): void {
  const live = LIVE.get(state);
  if (live === undefined || !MARK_LIVE.on || live.galaxy !== galaxy || state.rung !== 'galaxy') return;
  heldTo(live);
  const { go } = live;
  if (go === null) {
    // (Off to something else from a view turned aside: the turn is given back on the way, or it would stand beside the middle there too.)
    if (live.aside !== null && galaxy.visit !== live.left) live.back = true;
    live.left = galaxy.visit;
  }
  if (live.aside !== null && go === null) {
    // (A view let go turned aside: held so, and turned back at the leg's own pace once the wheel is his visit's again.)
    if (live.back) {
      const angle = angleOf(live.aside);
      live.aside = env.still === true || angle <= MARKGO.turnStep ? null : partOf(live.aside, 1 - MARKGO.turnStep / angle);
    }
    if (live.aside !== null) turnBy(galaxy.camera, live.aside);
  }
  if (go === null) return;
  if (galaxy.visit !== live.left && !go.arrived) {
    if (!live.pressed && go.t > go.leg.turnRolls) return goOn(live, values);
    // A click in the step went somewhere: that flight has it, from where the camera was.
    free(go.home);
    free(go.there);
    LIVE.delete(state);
    return;
  }
  if (go.arrived) return;
  const star = live.star;
  if (!go.far) {
    if (go.home === null) {
      // (The drift goes by itself, and the flight back to it: stopped, and taken up again from there.)
      Object.assign(galaxy, go.drift);
    } else {
      galaxyCameraOf(galaxy, posed);
      if (go.aside !== null) turnBy(posed, go.aside);
      keepView(galaxy, go, posed);
    }
    go.outer = galaxy.outer.p;
  }
  plan(galaxy, go, values, star, go.leg.leave);
  // (What it goes round, from where the view of a world has got to.)
  if (go.home !== null && go.home.planet >= 0 && go.t <= go.leg.turnRolls) go.round = roundsOf(galaxy, viewOf(galaxy, go), sunAt(galaxy, star), star, go.leg.standOff, go.home.system);
  if (Number.isNaN(go.leg.distance) || go.leg.distance === 0) return letGo(live, values);
  go.t = env.still === true ? go.goal : stepGo(galaxy, go, star);
  if (go.t <= 0 && go.goal <= 0) {
    // Back where he rolled from: his own view, as the sky has it.
    const back = go.far;
    galaxy.visit = go.home;
    free(go.home);
    if (back) {
      syncRuler(galaxy);
      if (go.home !== null && go.pose !== null) Object.assign(go.home.from, go.pose);
    }
    if (go.home === null || back) setGalaxyCamera(galaxy, { ...go.view, ...pick(viewOf(galaxy, go)) });
    else if (go.aside !== null) turnBy(galaxy.camera, go.aside);
    live.go = null;
    live.left = galaxy.visit;
    live.aside = go.aside;
    return;
  }
  const pose = poseOn(galaxy, go, go.t, posed);
  const left = leftAt(go.leg, go.t);
  // (Half way. But the sky bends no light of the star it visits: while a great hole still bends this one's, not yet, or it would jump on the screen.)
  go.far = left <= go.leg.standOff * 6 || (left < go.leg.distance / 2 && bentBy(galaxy, pose, star) <= 0.5);
  const { there } = go;
  there.zoom = there.shown = go.t >= go.leg.rolls ? go.zoom : left / unitOf(galaxy, there, values);
  const outFrom = outOf(galaxy, there, go.leg.distance / unitOf(galaxy, there, values), zoomMost(galaxy, there, values));
  const outNow = outOf(galaxy, there, there.shown, zoomMost(galaxy, there, values));
  galaxy.visit = go.far ? there : dressed(galaxy, go, values, pose);
  live.left = galaxy.visit;
  syncRuler(galaxy);
  setGalaxyCamera(galaxy, { ...pose });
  [go.look.x, go.look.y, go.look.z] = [pose.fx, pose.fy, pose.fz];
  go.last = pick(pose);
  // How far out toward the galaxy's far end the picture is drawn: from his view's own down to the star's, none.
  galaxy.outer.p = go.outer * (outFrom > 0 ? Math.min(1, outNow / outFrom) : left / go.leg.distance);
  if (go.far) Object.assign(galaxy.outer.sun, sunAt(galaxy, star));
  // (The near dust is laid in the ruler's own numbers, so it would change with the ruler: it dies away as he sets off, as a crash mark's flight has none.)
  go.speed *= 0.85;
  galaxy.velocity = go.speed;
  if (go.t < go.leg.rolls) return;
  // There. The star's own visit has the camera from here, and it already stands where that visit puts it.
  letTurnGo(galaxy);
  const own = there;
  goTo(galaxy, star, values, -1, true);
  galaxy.visit = own;
  live.left = own;
  free(own);
  go.arrived = true;
}

/** How far on the screen the great hole's bending of its light puts sun `k` from where it is, in cells (as the last picture had the hole). */
function bentBy(galaxy: StarState, camera: Camera, k: number): number {
  if (!grand.on) return 0;
  const sun = sunAt(galaxy, k);
  project(camera, sun.x, sun.y, sun.z, galaxy.w, galaxy.h, seen);
  return seen.depth > NEAR_PLANE && bendPoint(camera, sun.x, sun.y, sun.z, galaxy.w, galaxy.h) ? Math.hypot(spot.x - seen.sx, spot.y - seen.sy) : 0;
}

/** His own visit as it stands while the leg has the camera: as far out as the camera now is, for the ruler, the scale and the wheel to read. */
function dressed(galaxy: StarState, go: Go, values: Values, at: Vec): Visit | null {
  const { home } = go;
  if (home === null || go.t <= go.leg.turnRolls) return home;
  const from = viewOf(galaxy, go);
  if (home.planet >= 0) {
    const world = planetPlace(galaxy, home.system, home.planet, { x: 0, y: 0, z: 0 });
    const sun = sunAt(galaxy, home.system);
    const g = starsOf(galaxy);
    const by = far(at, { x: sun.x + (world.x - sun.x) / g, y: sun.y + (world.y - sun.y) / g, z: sun.z + (world.z - sun.z) / g }) / unitOf(galaxy, home, values);
    if (by <= planetMost(galaxy, home, values)) return { ...home, zoom: by, shown: by };
    const out: Visit = { ...home, planet: -1 };
    out.zoom = out.shown = far(at, sun) / unitOf(galaxy, out, values);
    return out;
  }
  const on = home.spot ?? home.heart ?? sunAt(galaxy, home.system);
  const by = (home.shown * far(at, on)) / Math.max(1e-9, far(from, on));
  return { ...home, zoom: by, shown: by };
}

/* ---- the mark */

const brightest = (v: number): number => Math.max(v & 255, (v >>> 8) & 255, (v >>> 16) & 255);
const cross = newGlareCells();
const place: Vec = { x: 0, y: 0, z: 0 };
/** A comma, which the map's letters have not. */
const COMMA = ['000', '000', '000', '010', '100'];

function letters(cells: Set<number>, text: string, x0: number, y0: number, size: number, w: number, h: number): void {
  [...text.toUpperCase()].forEach((ch, n) => {
    const rows = ch === ',' ? COMMA : FACE[ch];
    rows?.forEach((row, ry) => {
      for (let c = 0; c < LETTER.w * size; c += 1) for (let r = 0; r < size; r += 1) {
        if (row[Math.floor(c / size)] !== '1') continue;
        const [x, y] = [x0 + n * (LETTER.w + LETTER.gap) * size + c, y0 + ry * size + r];
        if (x >= 0 && x < w && y >= 0 && y < h) cells.add(y * w + x);
      }
    });
  });
}

/** The local drive's window (`scripts/drive-omega-mark.cjs`): what is marked, and the suns a click would mark, by the cell. Nothing shipped sets it. */
function tellDrive(state: Omega & object): void {
  const told = (globalThis as Record<string, unknown>).__debaserMarkSeen;
  if (typeof told !== 'object' || told === null || drawnBy.is !== state.galaxy) return;
  const suns: number[][] = [];
  for (let n = 0; n < drawnLast.is; n += 1) if (scratch.kind[n] === 0 && scratch.system[n] >= 0) suns.push([scratch.system[n], scratch.sx[n], scratch.sy[n]]);
  for (let n = 0; n < farPick.n; n += 1) suns.push([farPick.k[n], farPick.sx[n], farPick.sy[n]]);
  const { galaxy } = state;
  if (galaxy === null) return;
  // (One behind a hole's disc is not there to point at, nor one a nearer one stands over.)
  const clicked = suns.filter(([k, x, y]) => { const hit = bodyUnder(galaxy, x, y); return hit !== null && hit[0] === k && hit[1] < 0; });
  Object.assign(told, { mark: markNow(state), visit: galaxy.visit?.system ?? -1, suns: clicked });
}

/** The mark, over the finished sky: the star's light, its corners, its name and how far; or the way to it, when it is not in view. `cell`: GRID, screen pixels a cell. */
export function drawMark(state: Omega & object, pixels: Uint32Array, palette: Palette, env: EngineEnv, cell: number): void {
  const live = LIVE.get(state);
  tellDrive(state);
  if (live === undefined || !MARK_LIVE.on || live.star < 0 || live.galaxy !== state.galaxy || live.go?.arrived === true) return;
  const { galaxy, star, go } = live;
  const { w, h } = env;
  const system = galaxy.systems[star];
  const camera = galaxyCameraOf(galaxy, posed);
  const sun = sunAt(galaxy, star);
  const mark = markOf(sun, camera, w, h);
  // Where it was drawn (a great hole may have bent its light aside), else where it is.
  let [sx, sy, shown] = [0, 0, false];
  let near = -1;
  inFrameOf(galaxy, sun.x, sun.y, sun.z, star, place);
  project(galaxy.camera, place.x, place.y, place.z, w, h, seen);
  if (seen.depth >= NEAR_PLANE) [sx, sy, shown] = [seen.sx, seen.sy, true];
  if (drawnBy.is === galaxy) {
    for (let n = 0; n < drawnLast.is; n += 1) if (scratch.kind[n] === 0 && scratch.system[n] === star) near = n;
    if (near >= 0) [sx, sy, shown] = [scratch.sx[near], scratch.sy[near], true];
    else for (let n = 0; n < farPick.n; n += 1) if (farPick.k[n] === star) [sx, sy, shown] = [farPick.sx[n], farPick.sy[n], true];
  }
  const ground = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  // It breathes, and goes dot by dot as the system opens (never darker: a mark faded to black is black dots on the page).
  const last = go === null ? 1 : Math.min(1, (go.leg.rolls - go.t) / 2);
  const breath = env.still === true ? 1 : MARK_LIVE.least + (1 - MARK_LIVE.least) * (0.5 + 0.5 * Math.cos((2 * Math.PI * galaxy.clock) / MARK_LIVE.breath));
  const ink = mix(ground, dye(palette, 'moon-ink'), 0.95 * breath);
  // (At the finest dots its name would be a few screen pixels high: twice as many dots to a stroke there, and its corners as much wider.)
  const fine = cell <= 1 && w >= 480 ? 2 : 1;
  const size = (cell < MARK_LIVE.big && w >= 240 ? 2 : 1) * fine;
  const cells = new Set<number>();
  const put = (x: number, y: number): void => {
    for (let a = 0; a < size; a += 1) for (let b = 0; b < size; b += 1) if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) cells.add((y + b) * w + x + a);
  };
  if (!shown || sx < 0 || sx >= w || sy < 0 || sy >= h) {
    // Not in view: one small arrow of dots at the sky's edge, on its side.
    const [dx, dy, dz] = [sun.x - camera.x, sun.y - camera.y, sun.z - camera.z];
    let [ax, ay] = [dx * camera.rx + dy * camera.ry + dz * camera.rz, -(dx * camera.ux + dy * camera.uy + dz * camera.uz)];
    const l = Math.hypot(ax, ay);
    [ax, ay] = l > 1e-9 * mark.units ? [ax / l, ay / l] : [1, 0];
    const inset = 4 * size;
    const by = Math.min(ax === 0 ? Infinity : (w / 2 - inset) / Math.abs(ax), ay === 0 ? Infinity : (h / 2 - inset) / Math.abs(ay));
    const [x, y] = [w / 2 + ax * by, h / 2 + ay * by];
    for (let k = 0; k <= 4; k += 1) for (const s of k === 0 ? [0] : [-1, 1]) put(Math.round(x - (ax * k - ay * s * k) * 2 * size), Math.round(y - (ay * k + ax * s * k) * 2 * size));
    edged(pixels, w, h, cells, ink, ground);
    return;
  }
  const [cx, cy] = [Math.round(sx - 0.5), Math.round(sy - 0.5)];
  drawLight(live, pixels, palette, w, h, cx, cy, near, last);
  const open = Number.isFinite(galaxy.stageShown[star]) ? Math.round(galaxy.stageShown[star]) + 3 : 0;
  const r = Math.min(Math.max(MARK_LIVE.corner * fine, open), Math.floor(Math.min(w, h) * 0.4));
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (let k = 0; k < MARK_LIVE.arm * 2; k += 2) {
    put(cx + x * (r - k * size) - (size - 1), cy + y * r - (size - 1));
    put(cx + x * r - (size - 1), cy + y * (r - k * size) - (size - 1));
  }
  // Its name over how far it is, beside the corners, on the side with room, never off the edge.
  const lines = [system.name, mark.words];
  const wide = Math.max(...lines.map((line) => wordWidth(line))) * size;
  const high = (LETTER.h * 2 + 2) * size;
  const right = cx + r + 3 * size;
  const x0 = Math.max(1, Math.min(w - wide - 1, right + wide < w ? right : cx - r - 3 * size - wide));
  const y0 = Math.max(1, Math.min(h - high - 1, cy - Math.round(high / 2)));
  lines.forEach((line, n) => letters(cells, line, x0, y0 + n * (LETTER.h + 2) * size, size, w, h));
  if (last < 1) for (const at of cells) if (BAYER[((Math.floor(at / w) >> (size - 1)) & 3) * 4 + (((at % w) >> (size - 1)) & 3)] >= last) cells.delete(at);
  edged(pixels, w, h, cells, ink, ground);
}

/** The chosen one's own light: its cell never under `MARK_LIVE.light` of its colour and steady, its cross a little longer, never past what it has there. */
function drawLight(live: Live, pixels: Uint32Array, palette: Palette, w: number, h: number, cx: number, cy: number, near: number, last: number): void {
  const { galaxy, star } = live;
  if (cx < 0 || cx >= w || cy < 0 || cy >= h || last <= 0) return;
  // (Not through what stands before it.)
  if (drawnBy.is === galaxy) for (let n = 0; n < drawnLast.is; n += 1) if (n !== near && !(scratch.kind[n] === 0 && scratch.system[n] === star) && !notInFront(n) && scratch.rad[n] >= 0.5 && (near < 0 ? scratch.kind[n] !== 0 : scratch.depth[n] < scratch.depth[near]) && Math.hypot(scratch.sx[n] - cx - 0.5, scratch.sy[n] - cy - 0.5) <= scratch.rad[n] + 0.5) return;
  const at = cy * w + cx;
  let ink: number;
  if (near >= 0) {
    if (scratch.rad[near] >= 1.5) return;
    // (Its whole colour, out of the paler one its night is given: `s.night` is six tenths white.)
    const white = dye(palette, 'white');
    const part = (shift: number): number => Math.max(0, Math.min(255, Math.round((((scratch.night[near] >>> shift) & 255) - 0.6 * ((white >>> shift) & 255)) / 0.4)));
    ink = pixel(part(0), part(8), part(16));
  } else {
    // (Too far off to be listed: the colour of its cell, at its brightest since it was marked.)
    if (brightest(pixels[at]) > brightest(live.ink)) live.ink = pixels[at];
    ink = live.ink;
  }
  const system = galaxy.systems[star];
  const g = starsOf(galaxy);
  const reach = Number.isFinite(galaxy.stageShown[star]) ? galaxy.stageShown[star] : 0;
  const kelvin = kelvinOf(system.heat);
  const radius = system.radius / galaxy.span;
  const most = glareOf(radius, kelvin, 1).arm;
  const fall = reach > 0 ? fallOf(reach, star, g) : 0;
  const now = glareOf(radius, kelvin, fall);
  const light = Math.max(MARK_LIVE.light, now.light);
  const own = (reach > 0 ? 1 - sunTiers(reach, star, g).spark : 0) * now.arm;
  pixels[at] = laidOn(pixels[at], mix(pixel(0, 0, 0), ink, light));
  const n = glareCross(cross, Math.min(most, own + MARK_LIVE.longer * Math.min(1, last)), light);
  for (let c = 0; c < n; c += 1) {
    const [x, y] = [cx + cross.dx[c], cy + cross.dy[c]];
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = laidOn(pixels[y * w + x], mix(pixel(0, 0, 0), ink, cross.w[c]));
  }
}
