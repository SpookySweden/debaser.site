import { dye, mix, type Palette } from '../engine';
import type { Values } from '../knobs';
import { ownStep, PLANET, pullOf, type Free, type Sandbox, type Stepper } from '../starfieldplus/powers';
import { seenPlace, handShare, THROW, type StarState } from '../starfieldplus/sim';
import { NEAR_PLANE, project, type Projected } from '../starfieldplus/universe';
import { aimAhead, newAim, type Aim } from './aim-ahead';
import { heartsOf } from './hearts';
import { makeLiveStepper, type Heart } from './live-step';

/**
 * CYCLICAL OMEGA push 4, AIM (SPEC-starfield-3, "Push 4"): while a free body is held inside a galaxy, a dotted line shows
 * where it flies if let go now (`aim-ahead.ts` flies a scratch copy of the sandbox ahead; nothing real is moved).
 *
 * - The throw is the one the let-go gives (`THROW` times the hand's eased speed, STARFIELDPLUS's own `letGo`); a planet let
 *   go slowly that would be set on an orbit shows no line.
 * - The substep is the one the galaxy's own step takes next (a sixtieth of a second stretched by TIME, or the sim rate held to
 *   3x, then halved: STARFIELDPLUS's two substeps), so the line is the flight itself. BACKWARDS, a stopped clock and RUSH
 *   (whose wrapped picture the line would not follow) show none.
 * - The other loose planets are left out of the copy: flying hundreds of them 1200 substeps ahead is too dear, and a planet's
 *   pull is small. Suns, black holes, the well and the systems are all in it, so with no other planets about the line is
 *   the flight exactly (the check holds it to the real one).
 * - D7 (poorer hardware): the line is built over frames, `AIM_MS` of each (pieces of `AIM_PIECE` substeps, at least one a
 *   frame; the copy's flight resumed where it stopped, the same numbers as in one go), so a slower machine takes more frames,
 *   not longer ones. A new hold shows its line growing at once; after that the last whole line stays up, moved with the held
 *   body, while the next is built from where it is now. Anything added, or TIME, PULL or SYSTEMS changed, starts it again.
 */

/** The most substeps flown ahead (ten seconds at TIME 1), a point every this many (200 points at most). */
export const AIM_SUBSTEPS = 1200;
export const AIM_EVERY = 6;
/**
 * The time a frame the line may take, in ms (coordinator-1206: holding keeps the frame budget, capped by time; a frame in a
 * visit is ~7.7 ms on SERVER with LIVE_MOST bodies and no line, so the line gets what is left of 8), and the substeps a
 * piece (one point; about 0.2 ms with 320 systems shown on SERVER). The clock is read through AIM_CLOCK (a check sets it).
 */
export const AIM_MS = 0.3;
export const AIM_PIECE = 6;
export const AIM_CLOCK = { now: (): number => performance.now() };
const AIM_MOST = AIM_SUBSTEPS / AIM_EVERY + 1;

export type AimPath = {
  aim: Aim;
  /** The line shown: its points (x, y, z each), `points` of them, `hit` the system whose sun it ends in (or -1), and where
   * the held body was when it was flown from (drawn moved by how far the body has gone since). */
  path: Float32Array;
  points: number;
  hit: number;
  from: number[];
  /** The body the line shown is for; whether a whole line has been shown for it yet. */
  body: Free | null;
  whole: boolean;
  /** The line being built: for which body, substep, systems and pull; how far; its points so far and its start. */
  building: boolean;
  bBody: Free | null;
  bH: number;
  bCount: number;
  bStrength: number;
  /** The newest loose body when the line was begun (one added since starts it again; bodies merging do not). */
  bLast: Free | null;
  bDone: number;
  bPoints: number;
  bHit: number;
  bPath: Float32Array;
  bFrom: number[];
  /** A chunk's own points, before they join the line. */
  chunk: Float32Array;
  /** The sandbox as the aim sees it (the real one's fields, its free list cut to `others`), the throw, and the aim's stepper. */
  view: Sandbox;
  others: Free[];
  v: number[];
  /** Part 9: the galaxy's hearts, which the aim's stepper reads (a body one swallows ends the line at its rim). */
  hearts: Heart[];
  stepper: Stepper;
};

export function newAimPath(): AimPath {
  const aim = newAim(AIM_MOST);
  const hearts: Heart[] = [];
  return {
    aim,
    path: new Float32Array(3 * AIM_MOST),
    points: 0,
    hit: -1,
    from: [0, 0, 0],
    body: null,
    whole: false,
    building: false,
    bBody: null,
    bH: 0,
    bCount: 0,
    bStrength: 0,
    bLast: null,
    bDone: 0,
    bPoints: 0,
    bHit: -1,
    bPath: new Float32Array(3 * AIM_MOST),
    bFrom: [0, 0, 0],
    chunk: new Float32Array(3 * AIM_MOST),
    view: { ...aim.sb },
    others: [],
    v: [0, 0, 0],
    hearts,
    stepper: makeLiveStepper({ hearts, quiet: true }),
  };
}

/** The substep the galaxy's next step takes (stepStars' sandbox step, halved); 0 when time stands or runs backwards. */
export function aimStep(galaxy: StarState, values: Values): number {
  if (values.backwards === true) return 0;
  const rate = galaxy.simRate;
  // (Below TIME 1's share, REAL TIME's and paused's, the line is still the path, only taken slower: the knob's own substep.)
  const step = rate === undefined || rate < 1 ? (1 / 60) * (values.time as number) : Math.min(3 / 60, rate / 60);
  return step > 0 && Number.isFinite(step) ? step / 2 : 0;
}

function none(ap: AimPath): void {
  ap.points = 0;
  ap.hit = -1;
  ap.body = null;
  ap.whole = false;
  ap.building = false;
}

/** The line shown becomes the one built so far (`whole`: it is all there). */
function show(ap: AimPath, whole: boolean): void {
  ap.path.set(ap.bPath.subarray(0, ap.bPoints * 3));
  ap.points = ap.bPoints;
  ap.hit = ap.bHit;
  [ap.from[0], ap.from[1], ap.from[2]] = ap.bFrom;
  ap.body = ap.bBody;
  ap.whole = ap.whole || whole;
}

/** After a galaxy step: one frame's work on the line for what is held now (none when nothing free is held). */
export function stepAimPath(ap: AimPath, galaxy: StarState, values: Values): void {
  const sb = galaxy.sb;
  const grab = sb.grab;
  if (grab === null || grab.what !== 'free' || grab.body === null || !grab.body.alive || galaxy.rushing) return none(ap);
  const h = aimStep(galaxy, values);
  if (h <= 0) return none(ap);
  const body = grab.body;
  const v = ap.v;
  const thrown = THROW * handShare(galaxy, body);
  v[0] = grab.vx * thrown;
  v[1] = grab.vy * thrown;
  v[2] = grab.vz * thrown;
  if (body.kind === PLANET && grab.orbit && Math.hypot(v[0], v[1], v[2]) < 3) return none(ap);
  const count = Math.min(galaxy.systems.length, Math.round(values.systems as number));
  const strength = pullOf(values.pull as number);
  if (ap.body !== null && ap.body !== body) none(ap);
  const fresh = !ap.building || ap.bBody !== body || ap.bH !== h || ap.bCount !== count || ap.bStrength !== strength || ap.bLast !== (sb.free.length > 0 ? sb.free[sb.free.length - 1] : null);
  if (fresh && ap.building && ap.bBody === body) ap.whole = false; // what it was flown in changed: the line grows again
  const stepper = sb.stepper === null ? ownStep : ap.stepper;
  const hearts = heartsOf(galaxy);
  ap.hearts.length = hearts.length;
  for (let i = 0; i < hearts.length; i += 1) ap.hearts[i] = hearts[i];
  const t0 = AIM_CLOCK.now();
  let first = fresh;
  do {
    const steps = Math.min(AIM_PIECE, AIM_SUBSTEPS - (first ? 0 : ap.bDone));
    let r: { points: number; hit: number };
    let mine: Free;
    if (first) {
      first = false;
      ap.building = true;
      ap.bBody = body;
      ap.bH = h;
      ap.bCount = count;
      ap.bStrength = strength;
      ap.bLast = sb.free.length > 0 ? sb.free[sb.free.length - 1] : null;
      ap.bDone = 0;
      ap.bPoints = 0;
      ap.bHit = -1;
      [ap.bFrom[0], ap.bFrom[1], ap.bFrom[2]] = [body.x, body.y, body.z];
      ap.others.length = 0;
      for (const b of sb.free) if (b === body || b.kind !== PLANET) ap.others.push(b);
      Object.assign(ap.view, sb);
      ap.view.free = ap.others;
      r = aimAhead(ap.aim, ap.view, galaxy.systems, count, strength, stepper, body, v, steps * h, h, ap.chunk, AIM_EVERY);
      mine = ap.aim.sb.free[ap.others.indexOf(body)];
    } else {
      // Resumed: the scratch copy flies on from where it was left (its own copy of the body, at its own speed).
      mine = ap.aim.sb.free[ap.others.indexOf(body)];
      v[0] = mine.vx;
      v[1] = mine.vy;
      v[2] = mine.vz;
      r = aimAhead(ap.aim, ap.aim.sb, galaxy.systems, count, strength, stepper, mine, v, steps * h, h, ap.chunk, AIM_EVERY);
    }
    const take = Math.min(r.points, AIM_MOST - ap.bPoints);
    for (let i = 0; i < take * 3; i += 1) ap.bPath[ap.bPoints * 3 + i] = ap.chunk[i];
    ap.bPoints += take;
    ap.bDone += steps;
    if (r.hit >= 0) ap.bHit = r.hit;
    const edge = galaxy.sb.edge ?? 1500; // where a free body is lost: the galaxy's own (span times 1500), not a fixed 1500
    const lost = Math.abs(mine.x) > edge || Math.abs(mine.y) > edge || Math.abs(mine.z) > edge;
    if (r.hit >= 0 || lost || !mine.alive || r.points < steps / AIM_EVERY || ap.bDone >= AIM_SUBSTEPS || ap.bPoints >= AIM_MOST) {
      show(ap, true);
      ap.building = false;
      return;
    }
  } while (AIM_CLOCK.now() - t0 < AIM_MS);
  if (!ap.whole) show(ap, false);
}

const where: Projected = { sx: 0, sy: 0, depth: 0 };
const lineAt = { x: 0, y: 0, z: 0 };

/** The line as dots at least two cells apart, fading along; where it ends in a sun, four dots round the end. */
export function drawAimPath(ap: AimPath, galaxy: StarState, pixels: Uint32Array, palette: Palette, w: number, h: number): void {
  if (ap.points === 0 || ap.body === null) return;
  const white = dye(palette, 'white');
  const camera = galaxy.camera;
  const path = ap.path;
  const ox = ap.body.x - ap.from[0];
  const oy = ap.body.y - ap.from[1];
  const oz = ap.body.z - ap.from[2];
  let lastX = -9;
  let lastY = -9;
  let endX = Number.NaN;
  let endY = Number.NaN;
  for (let p = 0; p < ap.points; p += 1) {
    [lineAt.x, lineAt.y, lineAt.z] = [path[p * 3] + ox, path[p * 3 + 1] + oy, path[p * 3 + 2] + oz];
    seenPlace(galaxy, lineAt, lineAt); // (TRUE BODIES: among the worlds as they are drawn)
    project(camera, lineAt.x, lineAt.y, lineAt.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    const x = Math.floor(where.sx);
    const y = Math.floor(where.sy);
    if (p === ap.points - 1) [endX, endY] = [x, y];
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    if (Math.max(Math.abs(x - lastX), Math.abs(y - lastY)) < 2) continue;
    [lastX, lastY] = [x, y];
    const i = y * w + x;
    pixels[i] = mix(pixels[i], white, 0.9 - (0.6 * p) / AIM_MOST);
  }
  if (ap.hit < 0 || Number.isNaN(endX)) return;
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
    const x = endX + dx;
    const y = endY + dy;
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = white;
  }
}
