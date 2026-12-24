/**
 * TRUE SIZES 1, TRAILS (docs/lanes/true-sizes, 2026-12-24): with a whole system in view its worlds are under a dot, so what tells them is where each has BEEN: dots on its way
 * round, brightest at the world and fainter and fewer behind it over the whole round, in the world's own ink, with a small spark where it is. It takes the place of the dotted orbit
 * and its wake (`draw-orbits.ts`) and of a moon's rail (`draw-moons.ts`).
 *
 * A trail is where the world truly WAS, never a drawn ring: its place a while ago by its rail (`sunk`: wider then, for one that sinks), and off its rails (BODY EDITOR, a thrown
 * world, a comet) the places it was seen at (`past`), so one that has just come has a short trail.
 *
 * The dots are fixed in space, not to the world: it lays them down as it goes and nothing crawls. Each has a level (every dot, every second, every fourth...) and a level shows only
 * where its dots are far enough apart on the screen, so a way seen nearly edge-on is no solid line and none switches on or off.
 * `TRAILS.on` is its one switch.
 */
import { mix } from '../engine';
import { behindOf } from './beacons';
import { type LooseSystem, looseBody } from './loose';
import { laidOn, overPage } from './on-page';
import type { Free } from './powers';
import { type Camera, NEAR_PLANE, type Orbit, type Vec, placeOnOrbit } from './universe';
import { sunRamp } from './stretch';
import { beforeALens } from './draw-holes';
import { glintAt, glintCol, glintDepth, glintInk, glintOver, hiddenByFollowed, laterAt, laterCol, laterDepth } from './draw-lists';
import { type StarState, simTime } from './state';

export const TRAILS = { on: false };

/** The light of a trail just behind its world, and the least of it a whole round behind (of the world's ink). */
const HEAD = 0.9;
const TAIL = 0.34;
/** The one picked: a step brighter all along. */
const PICKED = { head: 1, tail: 0.6 };
/** Cells between two dots, at the world and a whole round behind it. */
const GAP = { head: 2.1, tail: 3.6 };
/** A world this many cells across its radius still has all of its trail; at the second none. */
export const TRAIL_FULL = 1.2;
export const TRAIL_GONE = 3.5;
/** The most dots one trail is worked out from. */
const MOST = 512;
const TURN = Math.PI * 2;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const soft = (from: number, to: number, v: number): number => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** How much of its trail and its spark a world drawn `disc` cells in radius still has. */
export const trailLeft = (disc: number): number => 1 - soft(TRAIL_FULL, TRAIL_GONE, disc);
/** The light of a trail `behind` (0 at the world, 1 a whole round back). */
export function trailLight(behind: number, picked: boolean): number {
  const [head, tail] = picked ? [PICKED.head, PICKED.tail] : [HEAD, TAIL];
  return tail + (head - tail) * (1 - behind) ** 2;
}

/** Which world of the system visited the pointer is on (-1: none), by where the last picture put them: it is picked, as the one followed is. */
let pointed = -1;
export function pointAt(state: StarState, pointer: { x: number; y: number } | null): void {
  pointed = -1;
  if (pointer === null || state.visit === null) return;
  let least = Infinity;
  for (let p = 0; p < state.pickX.length; p += 1) {
    const gap = Math.hypot(state.pickX[p] - pointer.x, state.pickY[p] - pointer.y);
    if (gap < Math.max(3.5, state.pickR[p] + 2) && gap < least) [pointed, least] = [p, gap];
  }
}
export const pickedAt = (p: number): boolean => p === pointed;

/** A world's ink as light: the dark ones (a deep blue, a violet) lifted toward white till they are as easy to see as the rest. */
const LIFTED = 165;
export function trailInk(ink: number): number {
  const light = 0.3 * (ink & 255) + 0.59 * ((ink >>> 8) & 255) + 0.11 * ((ink >>> 16) & 255);
  return light >= LIFTED ? ink : mix(ink, 0xffffffff, (LIFTED - light) / (255 - light));
}

/** The dots of the trail in hand: where on the screen, how far, how far behind. */
const X = new Float64Array(MOST + 1);
const Y = new Float64Array(MOST + 1);
const Z = new Float64Array(MOST + 1);
const B = new Float64Array(MOST + 1);
/** Cells already lit by the trail in hand, and by how much: two dots of it in one cell are one dot, the brighter. */
let seenNo = 0;
let seen = new Int32Array(0);
let under = new Uint32Array(0);
let lit = new Float32Array(0);

/** What a trail is drawn on and by. `world` (a moon's): its world's depth; the dots nearer than it go in among the bodies, over its face. */
export type TrailOn = {
  pixels: Uint32Array;
  w: number;
  h: number;
  camera: Camera;
  black: number;
  ink: number;
  light: number;
  picked: boolean;
  bentX: number;
  bentY: number;
  farthest: number;
  world?: { depth: number; x: number; y: number; z: number };
};

function lay(on: TrailOn, n: number, light: number): void {
  const { pixels, w, h, black, ink } = on;
  const [x, y] = [Math.floor(X[n]), Math.floor(Y[n])];
  if (x < 0 || x >= w || y < 0 || y >= h || light < 0.02) return;
  const i = y * w + x;
  if (on.world !== undefined && Z[n] < on.world.depth) {
    glintAt.push(i);
    glintCol.push(overPage(black, ink, light));
    glintDepth.push(on.world.depth * (1 - 1e-9));
    glintOver.push(light);
    glintInk[glintAt.length - 1] = ink;
    return;
  }
  if (beforeALens(X[n], Y[n], Z[n])) {
    laterAt.push(i);
    laterCol.push(overPage(black, ink, light));
    laterDepth.push(Z[n]);
    return;
  }
  if (seen[i] !== seenNo) [seen[i], under[i], lit[i]] = [seenNo, pixels[i], 0];
  // (Never on a hole's dark, and never darker than what shines there.)
  if (under[i] === black || light <= lit[i]) return;
  lit[i] = light;
  pixels[i] = under[i] === 0 ? overPage(black, ink, light) : laidOn(under[i], mix(under[i], ink, light));
}

/** The `n` dots worked out, `first` the number of the first along the way (what level each is of goes by it). `round`: the last is next to the first. */
function layAll(on: TrailOn, n: number, first: number, round: boolean): void {
  const cells = on.w * on.h;
  if (seen.length !== cells) [seen, under, lit, seenNo] = [new Int32Array(cells), new Uint32Array(cells), new Float32Array(cells), 0];
  seenNo += 1;
  for (let d = 0; d < n; d += 1) {
    if (!(Z[d] > NEAR_PLANE) || Z[d] > on.farthest || X[d] < 0 || X[d] >= on.w || Y[d] < 0 || Y[d] >= on.h) continue;
    const next = d + 1 < n ? d + 1 : round ? 0 : d - 1;
    if (next < 0) continue;
    // How far apart the dots are here, and from it whether this one's level shows.
    const step = Z[next] > NEAR_PLANE ? Math.hypot(X[next] - X[d], Y[next] - Y[d]) : Infinity;
    const gap = GAP.head + (GAP.tail - GAP.head) * B[d];
    const no = first + d;
    const level = no === 0 ? MOST : no & -no;
    const shown = clamp01((step * level - gap) / (0.3 * gap));
    if (shown > 0) lay(on, d, on.light * shown * trailLight(B[d], on.picked));
  }
}

const put = (on: TrailOn, d: number, x: number, y: number, z: number): void => {
  const camera = on.camera;
  const dx = x - camera.x;
  const dy = y - camera.y;
  const dz = z - camera.z;
  const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  Z[d] = depth;
  if (!(depth > NEAR_PLANE)) return;
  const by = camera.focal / depth;
  X[d] = on.w / 2 + (dx * camera.rx + dy * camera.ry + dz * camera.rz) * by + on.bentX;
  Y[d] = on.h / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * by + on.bentY;
};

/**
 * The trail of a body on its rail round (cx, cy, cz), which is `cells` across its radius on the screen. `m` its mean anomaly now; `wide` how much wider than today it is drawn: that
 * outright, or by the sun's ramp of a sun `sunR` across its radius (as `stretched` has it).
 */
export function railTrail(on: TrailOn, orbit: Orbit, m: number, cx: number, cy: number, cz: number, wide: number, sunR: number, cells: number): void {
  if (on.light <= 0.02) return;
  let n = 16;
  // (So near that the way round is many screens long, few of its dots are in view, however many there are.)
  const most = cells > on.w * 6 ? MOST / 4 : MOST;
  while (n < most && (n * GAP.head) / TURN < cells) n *= 2;
  const { a, e } = orbit;
  const b = a * Math.sqrt(1 - e * e);
  const sunk = orbit.sunk;
  const pace = TURN / Math.abs(orbit.n);
  const near2 = 2 * sunR;
  for (let d = 0; d < n; d += 1) {
    const E = (d / n) * TURN;
    const cos = Math.cos(E);
    // (One that sinks was farther out then.)
    const was = sunk === undefined ? 1 : sunk(behindOf(m, E, e) * pace);
    const out = was * a * (1 - e * cos);
    const by = was * (sunR > 0 && out < near2 ? sunRamp(out, sunR, wide) : wide);
    const x = a * (cos - e) * by;
    const y = b * Math.sin(E) * by;
    const px = cx + orbit.px * x + orbit.qx * y;
    const py = cy + orbit.py * x + orbit.qy * y;
    const pz = cz + orbit.pz * x + orbit.qz * y;
    put(on, d, px, py, pz);
    // (How far behind only where it is in view: near a world most of a round is not.)
    if (!(Z[d] > NEAR_PLANE) || X[d] < 0 || X[d] >= on.w || Y[d] < 0 || Y[d] >= on.h) continue;
    B[d] = behindOf(m, E, e);
    if (on.world !== undefined && Z[d] < on.world.depth && hiddenByFollowed(on.camera, px, py, pz)) Z[d] = -1;
  }
  layAll(on, n, 0, true);
}

/** Where a thing off its rails has been: places (from what it goes round) and the moments it was there, oldest first; `no` the number of the first since it was first seen. */
type Past = { x: number[]; y: number[]; z: number[]; t: number[]; no: number };
const pasts = new WeakMap<object, Past>();
/** The most places kept of one, and how far round it goes between two. */
const KEPT = 128;
const EACH = TURN / 96;

/** Its places so far, with where it is now. `round`: how long one round takes it; `began`: its rail before it was let loose, which it was on till now. */
function pastOf(key: object, now: number, at: Vec, round: number, began?: Orbit): Past {
  let past = pasts.get(key);
  if (past === undefined) {
    pasts.set(key, (past = { x: [], y: [], z: [], t: [], no: 1 }));
    if (began !== undefined) {
      const turn = TURN / Math.abs(began.n);
      const was: Vec = { x: 0, y: 0, z: 0 };
      for (let k = 96; k > 0; k -= 1) {
        placeOnOrbit(began, now - (k / 96) * turn, was);
        past.x.push(was.x);
        past.y.push(was.y);
        past.z.push(was.z);
        past.t.push(now - (k / 96) * turn);
      }
    }
  }
  const { x, y, z, t } = past;
  // (Time run backwards: it is back where it was, and has not been anywhere after.)
  while (t.length > 0 && t[t.length - 1] > now) {
    x.pop();
    y.pop();
    z.pop();
    t.pop();
  }
  const last = t.length - 1;
  const far = Math.hypot(at.x, at.y, at.z);
  if (last < 0 || Math.hypot(at.x - x[last], at.y - y[last], at.z - z[last]) > Math.max(0.02, far * EACH)) {
    x.push(at.x);
    y.push(at.y);
    z.push(at.z);
    t.push(now);
  }
  let old = 0;
  while (old < t.length - 1 && (t.length - old > KEPT || now - t[old] > round)) old += 1;
  if (old > 0) {
    for (const list of [x, y, z, t]) list.splice(0, old);
    past.no += old;
  }
  return past;
}

/** The trail of a thing off its rails, `at` it is now (today's space, from what it goes round); `drawn` puts one of its places where the picture has it. */
export function pastTrail(on: TrailOn, state: StarState, key: object, at: Vec, round: number, drawn: (place: Vec) => Vec, began?: Orbit): void {
  const now = simTime(state);
  const past = pastOf(key, now, at, round, began);
  if (on.light <= 0.02) return;
  const n = past.t.length;
  const place: Vec = { x: 0, y: 0, z: 0 };
  for (let d = 0; d < n; d += 1) {
    [place.x, place.y, place.z] = [past.x[d], past.y[d], past.z[d]];
    const to = drawn(place);
    put(on, d, to.x, to.y, to.z);
    B[d] = clamp01((now - past.t[d]) / round);
  }
  layAll(on, n, past.no, false);
}

/** Of a system set loose: the rail world `p` (or its moon) was on, and the body that is it now (what its places are kept by). */
export function wasOn(state: StarState, k: number, p: number, moon?: Orbit): { rail?: Orbit; key?: Free } {
  const one: LooseSystem | undefined = state.sb.loose?.get(k);
  const kept = one?.worlds[p];
  if (kept === undefined) return {};
  if (moon === undefined) return { rail: { ...kept.planet, ...kept.rail, loose: undefined }, key: looseBody(state.sb, k, p) };
  const its = kept.moons.find((m) => m.moon === moon);
  return its === undefined ? {} : { rail: { ...moon, ...its.rail, loose: undefined }, key: looseBody(state.sb, k, p, its.m) };
}

/** The spark of a world too small to see: four short arms round its cell, longer for a giant; laid by `cell`. */
export function trailSpark(cell: (x: number, y: number, colour: number) => void, x: number, y: number, ground: number, ink: number, light: number, giant: boolean): void {
  // (The very cell its world is put in: `dot`.)
  const [cx, cy] = [Math.round(x - 0.5), Math.round(y - 0.5)];
  for (let arm = 1; arm <= (giant ? 2 : 1); arm += 1) {
    const col = mix(ground, ink, light * (giant && arm === 1 ? 0.9 : 0.65));
    cell(cx - arm, cy, col);
    cell(cx + arm, cy, col);
    cell(cx, cy - arm, col);
    cell(cx, cy + arm, col);
  }
}
