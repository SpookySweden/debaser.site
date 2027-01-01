/* OMEGA, HANDS ON THE SKY: taking hold of a body, throwing it, setting it on an orbit, and the POWERS. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { type Camera, NEAR_PLANE, type Vec } from './universe';
import { type Free, GONE, type Grab, HOLE, PLANET, SUN, type Sandbox, addFree, massOf, nova, novaFree, roundSpeed, underScreen } from './powers';
import { novaInGas } from './draw-gas';
import { goTo } from './flights';
import { type StarState, num, orbitTime, sunOn, sunTop } from './state';
import { fromDrawn, handShare, handWidened, middleOf, seenAt, seenPlace, toUniverse, visitTarget } from './whereabouts';

const holdAt: Vec = { x: 0, y: 0, z: 0 };
const handAt: Vec = { x: 0, y: 0, z: 0 };
const handWas: Vec = { x: 0, y: 0, z: 0 };
const depthOf = (camera: Camera, at: Vec): number => (at.x - camera.x) * camera.fx + (at.y - camera.y) * camera.fy + (at.z - camera.z) * camera.fz;

/** How far in front something made by a press goes: as far as what a visit looks at, a sun pressed near, or a middling way out. */
export function holdDepth(state: StarState, values: Values, x: number, y: number): number {
  const { camera, visit } = state;
  if (visit !== null) return Math.max(4, depthOf(camera, visitTarget(state, visit, holdAt)));
  const k = sunUnder(state, values, x, y, 10);
  if (k >= 0) {
    const depth = depthOf(camera, middleOf(state, k, state.rushing, holdAt));
    if (depth > NEAR_PLANE * 10) return depth;
  }
  return 60;
}

/** The sun drawn nearest a spot on the screen, within `reach` dots (-1: none). */
export function sunUnder(state: StarState, values: Values, x: number, y: number, reach: number): number {
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  let best = -1;
  let bestGap = reach;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (Number.isNaN(state.lastX[k])) continue;
    const gap = Math.hypot(state.lastX[k] - x, state.lastY[k] - y);
    if (gap < bestGap) [best, bestGap] = [k, gap];
  }
  return best;
}

/** What was added that is drawn nearest a spot on the screen (null: nothing near). */
function freeUnder(sb: Sandbox, x: number, y: number): Free | null {
  let best: Free | null = null;
  let bestGap = Infinity;
  for (const b of sb.free) {
    if (Number.isNaN(b.sx)) continue;
    const gap = Math.hypot(b.sx - x, b.sy - y);
    if (gap < Math.max(4, b.sr + 2) && gap < bestGap) [best, bestGap] = [b, gap];
  }
  return best;
}

/** Takes hold of something: from now on it follows the hand at `depth` until let go. `seen` is where it is seen now. */
function take(state: StarState, what: Grab['what'], index: number, body: Free | null, depth: number, x: number, y: number, seen: Vec, real: Vec, orbit = false): void {
  const sb = state.sb;
  sb.grab = {
    what,
    index,
    body,
    depth,
    vx: 0,
    vy: 0,
    vz: 0,
    handX: x,
    handY: y,
    moved: 0,
    shiftX: real.x - seen.x,
    shiftY: real.y - seen.y,
    shiftZ: real.z - seen.z,
    startX: what === 'system' ? sb.off[index * 3] : 0,
    startY: what === 'system' ? sb.off[index * 3 + 1] : 0,
    startZ: what === 'system' ? sb.off[index * 3 + 2] : 0,
    orbit,
  };
  sb.touched = true;
}

/**
 * A press with a POWER (Luke: "the other interactions need to be massively reworked to be more fun powerful and meaningfully
 * interactive"). FLING takes hold of a sun (a whole system) or of anything added, to throw it; a press on one without a drag
 * flies to it, and a press on nothing is as LOOK. SUN, PLANET and BLACK HOLE make one where you press, in your hand to throw
 * (a planet let go still goes into orbit round what pulls it hardest). WELL pulls everything toward the hand while held. NOVA
 * blows up the sun pressed. Returns whether the press was used.
 */
export function pressPower(state: StarState, x: number, y: number, values: Values, power: string, random: () => number): boolean {
  const { camera, sb, w, h } = state;
  const seen = { x: 0, y: 0, z: 0 };
  const real = { x: 0, y: 0, z: 0 };
  if (power === 'move' || power === 'nova') {
    const body = freeUnder(sb, x, y);
    if (body !== null) {
      if (power === 'nova') {
        if (body.kind === SUN) novaFree(sb, body, random);
        return true;
      }
      // (TRUE BODIES: held where it is drawn; `holdStep` takes the hand's place back through the widening.)
      const widened = handWidened(state);
      if (widened) seenPlace(state, body, seen);
      else seenAt(state, body.x, body.y, body.z, seen);
      take(state, 'free', -1, body, Math.max(1, depthOf(camera, seen)), x, y, seen, widened ? seen : body);
      return true;
    }
    const k = sunUnder(state, values, x, y, Math.max(6, state.visit !== null ? state.sunR + 2 : 0));
    if (k < 0) return power === 'nova';
    if (power === 'nova') {
      nova(sb, state.systems[k], k, Math.round(num(values, 'planets')), orbitTime(state, k), random);
      novaInGas(state, k);
      return true;
    }
    // The system you are at stays where it is: the view is held to it (a press on its sun looks at it again).
    if (state.visit !== null && state.visit.system === k) return false;
    middleOf(state, k, state.rushing, seen);
    const system = state.systems[k];
    [real.x, real.y, real.z] = [system.x + sb.off[k * 3], system.y + sb.off[k * 3 + 1], system.z + sb.off[k * 3 + 2]];
    take(state, 'system', k, null, Math.max(1, depthOf(camera, seen)), x, y, seen, real);
    return true;
  }
  const depth = holdDepth(state, values, x, y);
  underScreen(camera, w, h, x, y, depth, seen);
  [real.x, real.y, real.z] = [seen.x, seen.y, seen.z];
  toUniverse(state, real);
  // (TRUE BODIES: made where it will be DRAWN under the hand; the hand's own numbers go on being the drawn ones.)
  const put = { ...real };
  fromDrawn(state, null, put);
  const still = { x: 0, y: 0, z: 0 };
  switch (power) {
    case 'sun':
      take(state, 'free', -1, addFree(sb, SUN, put, still, 1.6, 0.8, random(), 0.3 + random() * 0.7), depth, x, y, seen, real);
      return true;
    case 'planet':
      take(state, 'free', -1, addFree(sb, PLANET, put, still, 0.06, 0.25 + random() * 0.3, random(), 0), depth, x, y, seen, real, true);
      return true;
    case 'hole':
      if (values.showing === true) return false; // (SHOW VIEW: no hole is dropped unseen.)
      take(state, 'free', -1, addFree(sb, HOLE, put, still, 25, 1.2, 0, 0), depth, x, y, seen, real);
      return true;
    case 'well':
      sb.well = { x: put.x, y: put.y, z: put.z };
      take(state, 'well', -1, null, depth, x, y, seen, real);
      return true;
    default:
      return false;
  }
}

/** What is in the hand follows it; let go, it flies on as the hand was moving. */
export function holdStep(state: StarState, values: Values, env: EngineEnv): void {
  const sb = state.sb;
  const grab = sb.grab;
  if (grab === null) return;
  const pointer = env.pointer;
  if (pointer === null || !pointer.down) {
    letGo(state, values);
    return;
  }
  const { camera, w, h } = state;
  // How the hand moves, the camera's own motion left out (that is no throw): eased over a few steps.
  underScreen(camera, w, h, pointer.x, pointer.y, grab.depth, handAt);
  underScreen(camera, w, h, grab.handX, grab.handY, grab.depth, handWas);
  grab.vx += ((handAt.x - handWas.x) * 60 - grab.vx) * 0.35;
  grab.vy += ((handAt.y - handWas.y) * 60 - grab.vy) * 0.35;
  grab.vz += ((handAt.z - handWas.z) * 60 - grab.vz) * 0.35;
  grab.moved += Math.hypot(pointer.x - grab.handX, pointer.y - grab.handY);
  [grab.handX, grab.handY] = [pointer.x, pointer.y];
  const x = handAt.x + grab.shiftX;
  const y = handAt.y + grab.shiftY;
  const z = handAt.z + grab.shiftZ;
  if (grab.body !== null) {
    [handAt.x, handAt.y, handAt.z] = [x, y, z];
    const share = fromDrawn(state, grab.body, handAt);
    [grab.body.x, grab.body.y, grab.body.z] = [handAt.x, handAt.y, handAt.z];
    [grab.body.vx, grab.body.vy, grab.body.vz] = [grab.vx * share, grab.vy * share, grab.vz * share];
  } else if (grab.what === 'system') {
    const k = grab.index;
    const system = state.systems[k];
    [sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2]] = [x - system.x, y - system.y, z - system.z];
    [sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2]] = [grab.vx, grab.vy, grab.vz];
    if (!sb.moving.includes(k)) sb.moving.push(k);
  } else {
    [handAt.x, handAt.y, handAt.z] = [x, y, z];
    fromDrawn(state, null, handAt);
    sb.well = { x: handAt.x, y: handAt.y, z: handAt.z };
  }
}

/** A throw is the hand's speed, a little more. Read by CYCLICAL OMEGA's aim path (where a held body flies if let go now). */
export const THROW = 1.4;

function letGo(state: StarState, values: Values): void {
  const sb = state.sb;
  const grab = sb.grab as Grab;
  sb.grab = null;
  // (TRUE BODIES: as fast as the hand on the screen, which is that much slower among orbits drawn wider: `handShare`.)
  const thrown = grab.body === null ? THROW : THROW * handShare(state, grab.body);
  const vx = grab.vx * thrown;
  const vy = grab.vy * thrown;
  const vz = grab.vz * thrown;
  if (grab.what === 'well') {
    sb.well = null;
    return;
  }
  if (grab.what === 'system') {
    const k = grab.index;
    if (grab.moved < 3) {
      // A press, not a throw: it goes back where it was, and you fly to it.
      [sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2]] = [grab.startX, grab.startY, grab.startZ];
      [sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2]] = [0, 0, 0];
      goTo(state, k, values);
      return;
    }
    [sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2]] = [vx, vy, vz];
    return;
  }
  const body = grab.body as Free;
  if (body.kind === PLANET && grab.orbit && Math.hypot(vx, vy, vz) < 3) setOnOrbit(state, values, body);
  else [body.vx, body.vy, body.vz] = [vx, vy, vz];
}

/** A planet let go still: set going round what pulls it hardest, in the plane that faces you, at the speed of a round orbit. */
export function setOnOrbit(state: StarState, values: Values, body: Free): void {
  const { sb, camera } = state;
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  let [best, cx, cy, cz, cvx, cvy, cvz, cm] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (sb.how[k] === GONE) continue;
    const system = state.systems[k];
    const x = system.x + sb.off[k * 3];
    const y = system.y + sb.off[k * 3 + 1];
    const z = system.z + sb.off[k * 3 + 2];
    const m = massOf(sb, system, k);
    const pull = m / ((x - body.x) ** 2 + (y - body.y) ** 2 + (z - body.z) ** 2 + 0.01);
    if (pull > best) [best, cx, cy, cz, cvx, cvy, cvz, cm] = [pull, x, y, z, sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2], m];
  }
  for (const other of sb.free) {
    if (other === body || !other.alive || other.kind === PLANET) continue;
    const pull = other.m / ((other.x - body.x) ** 2 + (other.y - body.y) ** 2 + (other.z - body.z) ** 2 + 0.01);
    if (pull > best) [best, cx, cy, cz, cvx, cvy, cvz, cm] = [pull, other.x, other.y, other.z, other.vx, other.vy, other.vz, other.m];
  }
  if (best === 0) return;
  const dx = body.x - cx;
  const dy = body.y - cy;
  const dz = body.z - cz;
  const r = Math.hypot(dx, dy, dz) || 1;
  // Across the line to it and across the way you look: round in the plane facing you.
  let [tx, ty, tz] = [dy * camera.fz - dz * camera.fy, dz * camera.fx - dx * camera.fz, dx * camera.fy - dy * camera.fx];
  let length = Math.hypot(tx, ty, tz);
  if (length < 1e-6) [tx, ty, tz, length] = [camera.rx, camera.ry, camera.rz, 1];
  const speed = roundSpeed(cm, r);
  [body.vx, body.vy, body.vz] = [cvx + (tx / length) * speed, cvy + (ty / length) * speed, cvz + (tz / length) * speed];
}
