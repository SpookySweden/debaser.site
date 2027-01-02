/* OMEGA's picture, 5c, THE MOONS of one world, their rails and their halo. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { mix } from '../engine';
import { nightShare } from '../seeing/looking';
import type { Companion } from '../cyclical/variety';
import type { Values } from '../knobs';
import { GLINT_LIGHT, LAYERS, RING_LIGHT, dataMoonsOf, railsOf } from './layers';
import { HALO_LIGHT, ORBIT_FADE, farCell } from './stages';
import { BEACONS, DISC_FULL, moonHaloWeight } from './beacons';
import { type Camera, NEAR_PLANE, type Planet, type StarSystem, type Vec, placeOnOrbit, project } from './universe';
import {
  MOON_PICKS, SUN_TINT, at, depthBehind, farCells, glintAt, glintCol, glintDepth, glintOver, haloAt, hiddenByFollowed, layerAt, layerWhere,
  moonAt, moonPick, scratch, twoLight, where,
} from './draw-lists';
import { beaconed } from './draw-marks';
import { heldCells, heldNo, layerRing, linesIn, onRing } from './draw-orbits';
import { MOST_DRAWN, type StarState, orbitTime } from './state';
import { drawnAt } from './step-visit';
import { moonGearOf, moonsIn, moonsOut, slowed, stretched } from './whereabouts';
import { overPage } from './on-page';
import { worldShare } from './true-bodies';
import { truly } from './true-worlds';
import { moonsWay, pastTrail, railTrail, trailInk, trailLeft, wasOn } from './trails';

/** The rails round one world, and its moons as cells while it is too small for them. */
export function drawRails({
  state, values, pixels, w, h, camera, black, planetColour, white, size, readable, focal, farGround, moons, visiting, airy, k, system, bx, by,
  bz, bentX, bentY, fade, p, planet, px, py, pz, rad, col,
}: {
  state: StarState;
  values: Values;
  pixels: Uint32Array<ArrayBufferLike>;
  w: number;
  h: number;
  camera: Camera;
  black: number;
  planetColour: (tone: number, k?: number, a?: number) => number;
  white: number;
  size: number;
  readable: boolean;
  focal: number;
  farGround: number;
  moons: boolean;
  visiting: number;
  airy: number;
  k: number;
  system: StarSystem;
  bx: number;
  by: number;
  bz: number;
  bentX: number;
  bentY: number;
  fade: number;
  p: number;
  planet: Planet;
  px: number;
  py: number;
  pz: number;
  rad: number;
  col: number;
}) {
  const out = state.features.omega ? moonsOut(planet, size) : 0;
  const share = worldShare(state);
  const moonScale = (moonsIn(state) === 1 ? 1 : moonGearOf(state, k, planet, system, false)) * share; // (G3 and SECTION 24: the moons' rails and halo are drawn that many times as far out as the gear has them now: x1 as shipped)
  if (LAYERS.on && k === visiting) {
    // THE ORBIT LAYERS (DESCENT push 3): the moons' rails (the sky's, and the ringed giant's data-only ones), and with
    // MAN-MADE on the satellites' and stations', each a faint dotted ring; a satellite or a station a light on its ring.
    const unbroken = linesIn(state);
    if (moons && truly('trails') && readable) {
      // TRAILS (`trails.ts`): where each moon has just been, once its world is a disc (a ringed giant's data-only ones too).
      const now = orbitTime(state, k), opened = moonsWay(rad);
      const world = { depth: where.depth, x: px, y: py, z: pz };
      const alone = dataMoonsOf(state.systems, k, p).map((rail) => ({ rail, ink: col, disc: 0 }));
      if (opened > 0) for (const { rail, ink, disc } of [...planet.moons.map((moon) => ({ rail: moon, ink: planetColour(moon.tone * 0.3 + 0.55, k, planet.a), disc: moon.radius })), ...alone]) {
        const cells = ((rail.a + out) * moonScale * focal) / where.depth;
        const light = opened * Math.min(1, fade) * airy * Math.min(1, Math.max(0, (cells - 3) / ORBIT_FADE)) * trailLeft((disc * size * share * focal) / where.depth);
        if (rail.lost === true || light <= 0.02) continue;
        const on = { pixels, w, h, camera, black, ink: trailInk(ink), light, picked: false, bentX, bentY, farthest: Infinity, world };
        const scale = (1 + out / rail.a) * moonScale;
        if (rail.loose === undefined) railTrail(on, rail, rail.m0 + rail.n * (out > 0 ? now * slowed(rail as Planet['moons'][number], out) : now), px, py, pz, scale, 0, cells);
        else {
          const was = wasOn(state, k, p, rail);
          const place = { x: 0, y: 0, z: 0 };
          pastTrail(on, state, was.key ?? rail, rail.loose, (Math.PI * 2) / Math.abs(was.rail?.n ?? rail.n), (from) => {
            [place.x, place.y, place.z] = [from.x * scale + px, from.y * scale + py, from.z * scale + pz];
            return place;
          }, was.rail);
        }
      }
    } else if (moons) {
      for (const moon of planet.moons) {
        if (moon.lost === true) continue;
        if (readable) {
          onRing.m = moon.m0 + moon.n * (out > 0 ? orbitTime(state, k) * slowed(moon, out) : orbitTime(state, k));
          onRing.e = moon.e;
          onRing.ink = planetColour(moon.tone * 0.3 + 0.55, k, planet.a);
          onRing.light = Math.min(1, fade) * airy * Math.min(1, Math.max(0, ((moon.a + out) * moonScale * focal) / where.depth - 3) / ORBIT_FADE);
          onRing.disc = (moon.radius * size * share * focal) / where.depth;
        }
        layerRing(pixels, camera, w, h, moon, (1 + out / moon.a) * moonScale, px, py, pz, where.depth, focal, col, RING_LIGHT.moons * fade * airy, black, readable, unbroken);
      }
      onRing.light = 0; // (A ringed giant's rails with no moon drawn on them leave no wake.)
      for (const rail of dataMoonsOf(state.systems, k, p)) layerRing(pixels, camera, w, h, rail, (1 + out / rail.a) * moonScale, px, py, pz, where.depth, focal, col, RING_LIGHT.moons * fade * airy, black, readable, unbroken);
    }
    if (values.manmade === true) {
      const scale = planet.radius * size * share;
      for (const rail of railsOf(state.systems, k, p)) {
        layerRing(pixels, camera, w, h, rail, scale, px, py, pz, where.depth, focal, col, RING_LIGHT[rail.layer] * fade * airy, black, false, unbroken);
        const shown = Math.min(1, Math.max(0, ((rail.a * scale * focal) / where.depth - 3) / ORBIT_FADE));
        if (shown <= 0.02) continue;
        placeOnOrbit(rail, orbitTime(state, k), layerAt);
        project(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale, w, h, layerWhere);
        const gx = Math.floor(layerWhere.sx), gy = Math.floor(layerWhere.sy);
        if (layerWhere.depth < NEAR_PLANE || gx < 0 || gx >= w || gy < 0 || gy >= h) continue;
        // B9: behind the followed planet's sphere, not seen.
        if (hiddenByFollowed(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale)) continue;
        glintAt.push(gy * w + gx);
        glintCol.push(overPage(black, white, GLINT_LIGHT[rail.layer] * shown * fade));
        glintDepth.push(layerWhere.depth);
        glintOver.push(-1);
      }
    }
  }
  if (BEACONS.on && moons && rad < 0.6 && state.features.omega && planet.moons.length > 0) {
    // SCALE STRETCH L1, the MOON HALO (OMEGA): too small for its moons to be drawn, a world shows them as cells round it, at
    // least a cell out, coming in as their rounds open on the screen (as a system's HALO does round its sun).
    const shown = moonHaloWeight(((planet.moons[planet.moons.length - 1].a + out) * moonScale * focal) / where.depth, k * 16 + p + 1);
    if (shown > 0.02) {
      for (const moon of planet.moons) {
        if (moon.lost === true) continue;
        placeOnOrbit(moon, out > 0 ? orbitTime(state, k) * slowed(moon, out) : orbitTime(state, k), moonAt);
        if (out > 0) for (const way of ['x', 'y', 'z'] as const) moonAt[way] *= 1 + out / moon.a;
        const mh = stretched(state, system, planet, bx, by, bz, at, moonAt, drawnAt);
        project(camera, mh.x, mh.y, mh.z, w, h, haloAt);
        if (haloAt.depth < NEAR_PLANE) continue;
        if (moonPick.n < MOON_PICKS) {
          const at6 = moonPick.n * 6;
          [moonPick.at[at6], moonPick.at[at6 + 1], moonPick.at[at6 + 2], moonPick.at[at6 + 3], moonPick.at[at6 + 4], moonPick.at[at6 + 5]] = [k, p, planet.moons.indexOf(moon), haloAt.sx + bentX, haloAt.sy + bentY, Math.hypot(mh.x - px, mh.y - py, mh.z - pz)];
          moonPick.n += 1;
        }
        let dx = haloAt.sx + bentX - where.sx, dy = haloAt.sy + bentY - where.sy;
        const gap = Math.hypot(dx, dy);
        if (gap < 1e-6) continue;
        if (gap < 1) [dx, dy] = [dx / gap, dy / gap];
        const [mhx, mhy] = [Math.round(where.sx - 0.5 + dx), Math.round(where.sy - 0.5 + dy)];
        let moonCell = mix(farGround, planetColour(moon.tone * 0.3 + 0.55, k, planet.a), HALO_LIGHT * fade * shown);
        if (readable && mhx >= 0 && mhx < w && mhy >= 0 && mhy < h) {
          // (RT2 rule 3: a cell of its own over whatever brighter gas lies there, laid on as its round opens, so nothing switches.)
          const under = pixels[mhy * w + mhx];
          moonCell = mix(under === 0 ? farGround : under, moonCell, Math.min(1, shown * 1.5) * Math.min(1, fade));
          pixels[mhy * w + mhx] = 0;
          heldCells.is[mhy * w + mhx] = heldNo.is; // (its sisters' near rails go round it, not over it)
        }
        farCell(farCells, pixels, w, h, mhx, mhy, moonCell);
      }
    }
  }
  return { out };
}

/** Where a moon is, from its system's first sun. */
const MOON_FROM: Vec = { x: 0, y: 0, z: 0 };
/** One world's moons, put in the list of bodies. */
export function drawMoons({
  state, w, h, camera, black, planetColour, size, focal, drawn, blooming, k, system, bx, by, bz, bentX, bentY, sunCol, fade, pair, p, planet, px, py,
  pz, out,
}: {
  state: StarState;
  w: number;
  h: number;
  camera: Camera;
  black: number;
  planetColour: (tone: number, k?: number, a?: number) => number;
  size: number;
  focal: number;
  drawn: number;
  blooming: boolean;
  k: number;
  system: StarSystem;
  bx: number;
  by: number;
  bz: number;
  bentX: number;
  bentY: number;
  sunCol: number;
  fade: number;
  pair: readonly Companion[] | null;
  p: number;
  planet: Planet;
  px: number;
  py: number;
  pz: number;
  out: number;
}) {
  const s = scratch;
  let moonNo = -1;
  for (const moon of planet.moons) {
    moonNo += 1;
    if (moon.lost === true) continue;
    if (drawn >= MOST_DRAWN) break;
    // (Farther out it goes round slower, as far things do: at its own rail's pace it would cross the sky several times as fast.)
    placeOnOrbit(moon, out > 0 ? orbitTime(state, k) * slowed(moon, out) : orbitTime(state, k), moonAt);
    if (out > 0) for (const way of ['x', 'y', 'z'] as const) moonAt[way] *= 1 + out / moon.a;
    const mp = stretched(state, system, planet, bx, by, bz, at, moonAt, drawnAt);
    project(camera, mp.x, mp.y, mp.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    if (moonPick.n < MOON_PICKS) {
      const at6 = moonPick.n * 6;
      [moonPick.at[at6], moonPick.at[at6 + 1], moonPick.at[at6 + 2], moonPick.at[at6 + 3], moonPick.at[at6 + 4], moonPick.at[at6 + 5]] = [k, p, moonNo, where.sx + bentX, where.sy + bentY, Math.hypot(mp.x - px, mp.y - py, mp.z - pz)];
      moonPick.n += 1;
    }
    where.sx += bentX;
    where.sy += bentY;
    const mcol = planetColour(moon.tone * 0.3 + 0.55, k, planet.a);
    const mx = -(at.x + moonAt.x), my = -(at.y + moonAt.y), mz = -(at.z + moonAt.z);
    const ml = Math.hypot(mx, my, mz) || 1;
    s.kind[drawn] = 2;
    s.sx[drawn] = where.sx;
    s.sy[drawn] = where.sy;
    // B9: a moon whose middle is behind the followed planet's sphere goes down before it (the planet covers what it hides).
    s.depth[drawn] = depthBehind(camera, px + moonAt.x, py + moonAt.y, pz + moonAt.z, where.depth);
    s.rad[drawn] = (moon.radius * size * worldShare(state) * focal) / where.depth;
    s.colour[drawn] = overPage(black, blooming ? mix(mcol, sunCol, SUN_TINT) : mcol, 0.85 * fade);
    s.night[drawn] = mix(black, mcol, nightShare(0.18) * fade);
    if (BEACONS.on && state.features.omega && s.rad[drawn] < DISC_FULL * 1.5) s.night[drawn] = beaconed(s.night[drawn], s.colour[drawn], s.rad[drawn], (k * 16 + p + 1) * 64 + moonNo);
    s.lx[drawn] = (mx * camera.rx + my * camera.ry + mz * camera.rz) / ml;
    s.ly[drawn] = -(mx * camera.ux + my * camera.uy + mz * camera.uz) / ml;
    s.lz[drawn] = (mx * camera.fx + my * camera.fy + mz * camera.fz) / ml;
    // SECOND SUNS: a moon of a system with two is lit by both, as its planet is.
    if (pair !== null) {
      [MOON_FROM.x, MOON_FROM.y, MOON_FROM.z] = [-mx, -my, -mz];
      twoLight(system, pair, MOON_FROM, orbitTime(state, k), drawn, camera);
    }
    s.ring[drawn] = -1;
    s.bands[drawn] = 0;
    // (OMEGA draws its face close up: a number of its own, below any planet's, and no air.)
    s.which[drawn] = state.features.omega ? -1 - Math.floor(moon.tone * 65536) : 0;
    s.tilt[drawn] = 0;
    s.air[drawn] = 0;
    s.cap[drawn] = Math.PI / 2;
    s.system[drawn] = k;
    // (Where it stands: its shadow on a gas world's clouds, `gas/live.ts`.)
    [s.wx[drawn], s.wy[drawn], s.wz[drawn]] = [px + moonAt.x, py + moonAt.y, pz + moonAt.z];
    drawn += 1;
  }
  return { drawn };
}
