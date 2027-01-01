/* OMEGA, THE KEYS: what each of the action buttons and keys does (`actOn`). (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { EVEN_WHEEL } from '../even-wheel';
import { photographer } from './photo';
import { AIR } from './air';
import { CAMERA_FROM, cameraClimb, cameraPan, cameraWheel, isEyeBody } from './terrain';
import { turnBody } from './turns';
import { aimCamera } from './universe';
import { HOLE, PLANET, WHOLE, addFree, clearSandbox, nova, underScreen } from './powers';
import { novaInGas } from './draw-gas';
import { FOLLOW_SKIM_SIZE, goTo, leaveVisit, nearestTo, swallowed } from './flights';
import { skylineZoom, zoomLeast, zoomMost } from './framing';
import { holdDepth } from './hands';
import { wheelAt } from './hands-picks';
import { ageStars, keepAtlas } from './new-stars';
import { type StarState, num, orbitTime, rushMode } from './state';
import { stormAct } from './storms';
import { TERRAIN_KEY_NOTCHES, TERRAIN_NOTCH, TERRAIN_PAN, rolledOver, terrainPoint } from './step-ground';
import { fromDrawn, sizeOf, sunIn, tipPitch, toUniverse, visitTarget } from './whereabouts';

/**
 * The FIND and POWERS keys, the wheel and the keyboard (`../../components/backdrops/CanvasBackdrop.tsx` hands the last two
 * in).
 */
export function actOn(state: StarState, action: string, values: Values, env?: EngineEnv): void {
  const visit = state.visit;
  // (Before TERRAIN's keys, or ESC would climb as well as let go of a storm.)
  if (state.features.omega && stormAct(state.storms, action, visit)) return;
  const { camera, sb } = state;
  const most = Math.round(num(values, 'planets'));
  const random = env?.random ?? Math.random;
  const here = visit === null ? null : visitTarget(state, visit, { x: 0, y: 0, z: 0 });
  // TERRAIN H3: while the terrain camera holds the view, the wheel, the zoom keys, the arrows and ESC are its (ESC climbs back
  // up to the hand-over, where H2's back-out gives the view to the orbit; the next ESC leaves). Every other key as ever.
  const terrain = visit?.terrain;
  if (terrain !== undefined && terrain !== null) {
    const c = terrain.c;
    const [u, v] = terrainPoint(state, env);
    if (action === 'wide') return void cameraClimb(c, CAMERA_FROM);
    const notches = action === 'wheel-in' ? TERRAIN_NOTCH : action === 'wheel-out' ? -TERRAIN_NOTCH : action === 'zoom-in' ? TERRAIN_KEY_NOTCHES : action === 'zoom-out' ? -TERRAIN_KEY_NOTCHES : 0;
    if (EVEN_WHEEL.on && state.features.omega && notches !== 0 && rolledOver(terrain, notches)) return;
    if (action === 'wheel-in' || action === 'wheel-out') return void cameraWheel(c, action === 'wheel-in' ? TERRAIN_NOTCH : -TERRAIN_NOTCH, u, v);
    if (action === 'zoom-in' || action === 'zoom-out') return void cameraWheel(c, action === 'zoom-in' ? TERRAIN_KEY_NOTCHES : -TERRAIN_KEY_NOTCHES, 0, 0);
    if (action === 'left' || action === 'right' || action === 'up' || action === 'down') terrain.sun = null;
    if (action === 'left' || action === 'right') return void cameraPan(c, action === 'left' ? -TERRAIN_PAN : TERRAIN_PAN, 0);
    if (action === 'up' || action === 'down') return void cameraPan(c, 0, action === 'up' ? TERRAIN_PAN : -TERRAIN_PAN);
  }
  // THE ESC CLIMB REMEMBERED (`features.terrain` only, coordinator-1206's ruling on CYCLICAL's drive): any zoom forgets it.
  if (visit !== null && state.features.terrain && (action === 'zoom-in' || action === 'zoom-out' || action === 'wheel-in' || action === 'wheel-out')) visit.climbed = false;
  switch (action) {
    case 'nova': {
      // The sun you are at, or the nearest one ahead, blows apart.
      const k = visit !== null && sb.how[visit.system] === WHOLE ? visit.system : nearestTo(state, values, camera.x, camera.y, camera.z, [], (n) => sb.how[n] === WHOLE);
      if (k >= 0) {
        nova(sb, state.systems[k], k, most, orbitTime(state, k), random);
        novaInGas(state, k);
      }
      return;
    }
    case 'hole': {
      if (values.showing === true) return; // (SHOW VIEW: no hole is dropped unseen.)
      // A black hole: beside the system you are at (off to the right, as far out again as its planets go), or ahead of you.
      const at = { x: 0, y: 0, z: 0 };
      if (visit !== null && here !== null) {
        const out = state.systems[visit.system].reach * 1.6 + 6;
        [at.x, at.y, at.z] = [here.x + camera.rx * out, here.y + camera.ry * out, here.z + camera.rz * out];
      } else [at.x, at.y, at.z] = [camera.x + camera.fx * 70, camera.y + camera.fy * 70, camera.z + camera.fz * 70];
      toUniverse(state, at);
      addFree(sb, HOLE, at, { x: 0, y: 0, z: 0 }, 25, 1.2, 0, 0);
      return;
    }
    case 'shower': {
      // A dozen planets thrown in from the sides, across what you look at.
      const depth = holdDepth(state, values, state.w / 2, state.h / 2);
      const from = { x: 0, y: 0, z: 0 };
      const to = { x: 0, y: 0, z: 0 };
      for (let n = 0; n < 12; n += 1) {
        const left = n % 2 === 0;
        underScreen(camera, state.w, state.h, left ? -state.w * 0.1 : state.w * 1.1, state.h * (0.15 + random() * 0.7), depth * (0.8 + random() * 0.4), from);
        underScreen(camera, state.w, state.h, state.w * (0.3 + random() * 0.4), state.h * (0.3 + random() * 0.4), depth, to);
        fromDrawn(state, null, from);
        fromDrawn(state, null, to);
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dz = to.z - from.z;
        const length = Math.hypot(dx, dy, dz) || 1;
        // Fast enough to cross the view in about four seconds.
        const speed = (length / 4) * (0.8 + random() * 0.5);
        toUniverse(state, from);
        addFree(sb, PLANET, from, { x: (dx / length) * speed, y: (dy / length) * speed, z: (dz / length) * speed }, 0.06, 0.2 + random() * 0.35, random(), 0);
      }
      return;
    }
    case 'clear':
      clearSandbox(sb);
      // R3: CLEAR puts back what POWERS did, not the galaxy's age.
      if (state.age !== undefined) {
        state.agedDwarf.fill(0);
        ageStars(state, state.age);
      }
      return;
    case 'nearest': {
      const k = nearestTo(state, values, camera.x, camera.y, camera.z, visit === null ? [] : [visit.system]);
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'next': {
      // A tour: the nearest one not yet seen on it, from where you are; when every one has been seen, it starts again.
      const from = here ?? camera;
      // OMEGA: suns with planets first, round and round them; those without only where there are no others.
      const full = (n: number): boolean => state.sb.how[n] === WHOLE && state.systems[n].planets.length > 0;
      let k = nearestTo(state, values, from.x, from.y, from.z, state.visited, state.features.omega ? full : undefined);
      if (k < 0 && state.features.omega) {
        const again = visit === null ? [] : [visit.system];
        k = nearestTo(state, values, from.x, from.y, from.z, again, full);
        if (k >= 0) state.visited = again;
        else k = nearestTo(state, values, from.x, from.y, from.z, state.visited);
      }
      if (k < 0) {
        state.visited = visit === null ? [] : [visit.system];
        k = nearestTo(state, values, from.x, from.y, from.z, state.visited);
      }
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'big': {
      // The nearest of the fullest systems: as many planets as PLANETS lets a sun keep (six at most asked).
      const want = Math.min(6, most);
      const k = nearestTo(state, values, camera.x, camera.y, camera.z, visit === null ? [] : [visit.system], (n) => state.sb.how[n] === WHOLE && state.systems[n].planets.length >= want);
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'unseen': {
      // The nearest sun never visited (in this browser): the goal of the atlas.
      const from = here ?? camera;
      const k = nearestTo(state, values, from.x, from.y, from.z, visit === null ? [] : [visit.system], (n) => state.atlas[n] === 0 && state.sb.how[n] === WHOLE);
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'photo':
      // PHOTO (`./photo.ts`): the sky as it is on the screen, saved as a picture.
      photographer.current?.();
      return;
    case 'forget':
      state.atlas.fill(0);
      state.atlasCount = 0;
      state.newFind = -1;
      if (state.atlasWait !== 'none') state.atlasWait = 'forgot';
      keepAtlas(state, true);
      return;
    case 'follow': {
      // Each planet in turn, outward, then the sun again. Out in the open: the nearest system first.
      if (visit === null) {
        actOn(state, 'nearest', values);
        return;
      }
      const planets = state.sb.how[visit.system] === WHOLE ? Math.min(most, state.systems[visit.system].planets.length) : 0;
      let next = visit.planet + 1 < planets ? visit.planet + 1 : -1;
      // OMEGA: not one skimming its sun, drawn as big as SIZE makes it (round in seconds, and nothing else in the picture),
      // while there are others; nor ever one its sun has swallowed. An EYE world is gone to however near: the view keeps up with it (`keepEye`).
      if (state.features.omega) {
        let room = 1.1;
        const skim = sunIn(state) === 1 ? sizeOf(state, values) : Math.max(sizeOf(state, values), FOLLOW_SKIM_SIZE);
        for (let n = 0; n < planets; n += 1) if (!swallowed(state, visit.system, n, values, 1.6, skim)) room = 1.6;
        const eye = (n: number): boolean => isEyeBody(turnBody(state.systems, visit.system, n)) && !swallowed(state, visit.system, n, values);
        while (next >= 0 && !eye(next) && swallowed(state, visit.system, next, values, room, skim)) next = next + 1 < planets ? next + 1 : -1;
      }
      goTo(state, visit.system, values, next);
      return;
    }
    case 'wide':
      // INTO THE AIR: down in a planet's air, ESC (WIDE) climbs back up to SKYLINE first; the next one leaves.
      if (AIR.on && visit !== null && visit.planet >= 0) {
        const skyline = skylineZoom(state, visit, values);
        // With `features.terrain` (CYCLICAL OMEGA's) a climb is remembered: SKYLINE follows the bare patch of desk, which eases
        // for a second or two after the windows move, so a second ESC could find itself under it again and climb again
        // (CYCLICAL's drive: hide and show every window, then two ESCs did not leave). STARFIELDPLUS as frozen: as ever.
        if (visit.zoom < skyline * 0.999 && !(state.features.terrain && visit.climbed === true)) {
          visit.zoom = skyline;
          if (state.features.terrain) visit.climbed = true;
          return;
        }
      }
      leaveVisit(state);
      return;
    case 'zoom-in':
    case 'zoom-out':
      if (visit !== null) visit.zoom = Math.max(zoomLeast(state, visit, values), Math.min(zoomMost(state, visit, values), visit.zoom * (action === 'zoom-in' ? 0.82 : 1.22)));
      return;
    case 'wheel-in':
    case 'wheel-out':
      wheelAt(state, action === 'wheel-in', values, env?.pointer ?? null);
      return;
    case 'left':
    case 'right':
    case 'up':
    case 'down': {
      const [sideways, upward] = action === 'left' ? [-0.18, 0] : action === 'right' ? [0.18, 0] : action === 'up' ? [0, 0.12] : [0, -0.12];
      if (visit !== null) {
        visit.yaw += sideways;
        visit.pitch = tipPitch(visit.pitch, visit.pitch - upward);
      } else if (rushMode(values)) {
        camera.yaw += sideways;
        camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + upward));
        aimCamera(camera);
      } else state.gaze += sideways;
      return;
    }
    default:
  }
}
