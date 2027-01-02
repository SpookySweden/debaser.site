/* OMEGA's picture, 5a, THE WORLDS of one open system, put in the list of bodies. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { mix } from '../engine';
import type { Values } from '../knobs';
import { planetFrame, rollOf as poleRoll } from './turns';
import { isBanded, skyAir } from './edits';
import { nearly } from './near-ways';
import { LAND } from '../fly-the-land';
import { ownPart } from './own-ink';
import { farCell } from './stages';
import { farCells } from './draw-lists';
import { BEACONS, DISC_FULL, lightOfSun } from './beacons';
import { kelvinOf } from '../cyclical/variety';
import { UNITS } from '../cyclical/edit-model';
import type { Companion } from '../cyclical/variety';
import { nightShare } from '../seeing/looking';
import { type Camera, NEAR_PLANE, type StarSystem, placeOnOrbit, project } from './universe';
import { GIANT_MOONS_ROLLS, MOONS_ROLLS, gearOf } from './stretch';
import { GIANT_RADIUS, moonsOf } from './spheres';
import { SUN_TINT, at, depthBehind, scratch, twoLight, where } from './draw-lists';
import { beaconed } from './draw-marks';
import { drawMoons, drawRails } from './draw-moons';
import { drawOrbit } from './draw-orbits';
import { LIMB_FROM } from './framing';
import { MOST_DRAWN, MOST_PICKED, PLANET_SPIN, type StarState, type TerrainView, dayTime, orbitTime } from './state';
import { drawnAt } from './step-visit';
import { LOG_ROLL, NEAR_LEAST, NO_MOON, face, facingFrame, moonsIn, moonsOut, projectNear, stretched, sunIn } from './whereabouts';
import { blastOn, scorched, skinOut, swallowsTo } from './draw-ends';
import { deepOf } from './bloom';
import { heatSeen, sunHere } from './sun-now';
import { overPage } from './on-page';
import { lightOff, lightOfWorld, raysLeft, worldRays, worldShare } from './true-bodies';
import { trailInk } from './trails';

/** One open system's worlds. */
export function drawWorlds({
  state, values, pixels, w, h, gearG, camera, black, planetColour, planetInk, white, size, readable, orbitsShown, focal, staged, farSys,
  farGround, most, moons, drawn, bodiesInView, visiting, followedPlanet, terrainNow, airy, gearFrameMoons, followedAway, blooming, k, system,
  bx, by, bz, depth, bentX, bentY, gearHere, near, sunCol, fade, pair,
}: {
  state: StarState;
  values: Values;
  pixels: Uint32Array<ArrayBufferLike>;
  w: number;
  h: number;
  gearG: number;
  camera: Camera;
  black: number;
  planetColour: (tone: number, k?: number, a?: number) => number;
  planetInk: (k: number, p: number) => number;
  white: number;
  size: number;
  readable: boolean;
  orbitsShown: number;
  focal: number;
  staged: boolean;
  farSys: number;
  farGround: number;
  most: number;
  moons: boolean;
  drawn: number;
  bodiesInView: number;
  visiting: number;
  followedPlanet: number;
  terrainNow: TerrainView | null;
  airy: number;
  gearFrameMoons: number;
  followedAway: number;
  blooming: boolean;
  k: number;
  system: StarSystem;
  bx: number;
  by: number;
  bz: number;
  depth: number;
  bentX: number;
  bentY: number;
  gearHere: number;
  near: boolean;
  sunCol: number;
  fade: number;
  pair: readonly Companion[] | null;
}) {
  const s = scratch;
  const share = worldShare(state);
  const planets = Math.min(most, system.planets.length);
  // SUNS LIVE AND DIE: its sun as it is now: how far out its skin is, how far that has been; and what light a blast near by throws on its worlds.
  const itsSun = sunHere(state, k);
  const swallows = itsSun === null ? 0 : swallowsTo(system, itsSun, sunIn(state));
  const skin = itsSun === null || itsSun.size <= 1.5 ? 0 : skinOut(system, itsSun, sunIn(state));
  const glowing = deepOf(sunCol);
  const flashed = itsSun === null ? 0 : blastOn(state, k);
  // (TRUE WORLDS: its sun's light, in Suns, as `one-light.ts` has it: what a small world is seen by.)
  const shines = share === 1 || k !== visiting ? 0 : lightOfSun(system.radius * (itsSun?.size ?? 1), kelvinOf(heatSeen(state, k, system.heat))) * (itsSun?.light ?? 1);
  for (let p = 0; p < planets; p += 1) {
    const planet = system.planets[p];
    // FATED CRASHES (CYCLICAL OMEGA's F4): a world fallen into its sun is not drawn (nor picked: picks are what is drawn).
    if (planet.gone === true || planet.lost === true) continue;
    // (What its skin has reached is swallowed.)
    if (swallows > 0 && planet.a < swallows) continue;
    // The orbit, dotted, once it is a few cells across: more dots the bigger it is on the screen.
    drawOrbit({
      state, pixels, w, h, gearG, camera, black, planetInk, size, readable, orbitsShown, focal, staged, farSys, airy, k, system, bx, by, bz,
      depth, bentX, bentY, gearHere, near, sunCol, fade, p, planet,
    });
    placeOnOrbit(planet, orbitTime(state, k), at);
    const pp = stretched(state, system, planet, bx, by, bz, at, NO_MOON, drawnAt);
    const px = pp.x, py = pp.y, pz = pp.z;
    // The planet followed is placed however near it is (SKYLINE brings a small one nearer than NEAR_PLANE).
    const followed = k === visiting && p === followedPlanet;
    // TERRAIN H2: through the terrain camera the planet followed fills the screen whatever its middle does (below the
    // horizon, behind the camera): drawn at the screen's middle, half its height across, as far as its middle is.
    const terra = followed && terrainNow !== null;
    if (followed) projectNear(camera, px, py, pz, w, h, where);
    else project(camera, px, py, pz, w, h, where);
    // SECTION 24: this world's moon gear, from how near its moons' true width is to filling the view ("a world with its moons": 0.8 of the half view), a giant's in 6 rolls, the rest's in 9.
    if (moonsIn(state) !== 1 && planet.moons.length > 0) {
      const trueMoons = moonsOf(planet.radius, moonsIn(state));
      const outer = planet.moons[planet.moons.length - 1];
      // (The same sum `zoomMoons` frames by, the outermost moon's FAR end: so the gear is exactly full where the wheel stops.)
      const reachMoons = where.depth > NEAR_PLANE ? (((outer.a * (1 + outer.e) + (state.features.omega ? moonsOut(planet, size) : 0)) * trueMoons * share) * focal) / where.depth : Infinity;
      state.moonGear[k * 16 + p] = reachMoons === Infinity ? trueMoons : gearOf(Math.log(gearFrameMoons / reachMoons) / LOG_ROLL, trueMoons, planet.radius > GIANT_RADIUS ? GIANT_MOONS_ROLLS : MOONS_ROLLS);
    }
    if (terra) [where.sx, where.sy, where.depth] = [w / 2, h / 2, Math.hypot(px - camera.x, py - camera.y, pz - camera.z)];
    else if ((followed ? where.depth <= NEAR_LEAST : where.depth < NEAR_PLANE) || where.depth / gearG > farSys || drawn >= MOST_DRAWN) continue;
    if (terra && drawn >= MOST_DRAWN) continue;
    where.sx += bentX;
    where.sy += bentY;
    let rad = terra ? h / 2 : (planet.radius * size * share * focal) / where.depth;
    // SKYLINE: close up, the true size of a ball seen this near (bigger than its depth says), blended in from LIMB_FROM
    // radii away, so farther out it is drawn as it always was.
    const away = followed ? Math.hypot(px - camera.x, py - camera.y, pz - camera.z) / (planet.radius * size * share) : Infinity;
    if (away < LIMB_FROM && !terra) rad += (focal / Math.sqrt(Math.max(1e-4, away * away - 1)) - rad) * Math.min(1, LIMB_FROM - away);
    if (followed) followedAway = away;
    if (where.sx < -rad * 3 || where.sx > w + rad * 3 || where.sy < -rad * 3 || where.sy > h + rad * 3) continue;
    if (near && where.sx >= 0 && where.sx < w && where.sy >= 0 && where.sy < h) bodiesInView += 1;
    if (k === visiting && p < MOST_PICKED) {
      state.pickX[p] = where.sx;
      state.pickY[p] = where.sy;
      state.pickR[p] = rad;
    }
    // Toward its sun, in the camera's frame.
    const tx = -at.x, ty = -at.y, tz = -at.z;
    const length = Math.hypot(tx, ty, tz) || 1;
    // THE BLOOM: what its sun shines on takes a little of the sun's own colour (never its night).
    const hue = planetInk(k, p);
    const plain = blooming ? mix(hue, sunCol, (SUN_TINT + (itsSun === null ? 0 : 0.35 * itsSun.red)) * (nearly('colour') || LAND.hand !== null ? 1 - ownPart(state, k, p) : 1)) : hue; // (a red sun lights nothing blue)
    const hot = skin > 0 ? scorched(skin, planet.a) : 0;
    const col = hot > 0 ? mix(plain, glowing, 0.8 * hot) : plain;
    s.kind[drawn] = 1;
    s.sx[drawn] = where.sx;
    s.sy[drawn] = where.sy;
    // B9: so does another planet whose middle is behind it.
    s.depth[drawn] = followed ? where.depth : depthBehind(camera, px, py, pz, where.depth);
    s.rad[drawn] = rad;
    s.colour[drawn] = fade < 1 ? overPage(black, col, fade) : col;
    s.night[drawn] = mix(black, hue, nightShare(0.22) * fade);
    if (hot > 0) s.night[drawn] = mix(s.night[drawn], glowing, 0.6 * hot);
    // (A blast in the next system makes a day of its night.)
    if (flashed > 0) s.night[drawn] = mix(s.night[drawn], mix(hue, white, 0.7), 0.65 * flashed);
    // SCALE STRETCH L1, the BEACON (OMEGA): a world too small to draw is one cell in its own ink, never its dim night side and
    // never under BEACON_FLOOR, so it never vanishes when small; it hands over to its disc as it grows (`beacons.ts`).
    if (BEACONS.on && state.features.omega && rad < DISC_FULL * 1.5) s.night[drawn] = beaconed(s.night[drawn], s.colour[drawn], rad, k * 16 + p + 1);
    // (NEAR WAYS: in the system one is in, a world too small for a disc is a point of its own colour with a little cross: one finds it, and knows it again.)
    // (TRUE WORLDS: in place of that cross the sunlight it throws at the eye: longer the nearer one is, shorter the farther its sun is, none from its night side.)
    if (share !== 1 && k === visiting && near && !terra) {
      const [ex, ey, ez] = [camera.x - px, camera.y - py, camera.z - pz], off = Math.hypot(ex, ey, ez) || 1, left = raysLeft(rad) * Math.min(1, fade) * airy;
      const toward = (tx * ex + ty * ey + tz * ez) / (length * off), light = lightOff(rad / focal, length * UNITS.auPerUnit, shines, toward);
      const long = worldRays(light, shines, toward, w) * left, ray = mix(trailInk(col), white, 0.4);
      const gx = Math.floor(where.sx), gy = Math.floor(where.sy);
      if (long > 0.3) lightOfWorld(long, (dx, dy, part, hot) => farCell(farCells, pixels, w, h, gx + dx, gy + dy, mix(black, hot > 0 ? mix(ray, white, hot) : ray, part * left)));
    }
    if (share === 1 && k === visiting && near && rad < 1.6 && !terra && state.features.omega && nearly('dust')) {
      const gx = Math.floor(where.sx), gy = Math.floor(where.sy), small = (1.6 - rad) / 1.6;
      const side = mix(black, col, Math.min(1, 0.35 + small)), edge = mix(black, col, 0.55 * small), arm = mix(black, col, 0.4 * small);
      for (const [dx, dy, ink] of [[-1, 0, side], [1, 0, side], [0, -1, side], [0, 1, side], [-1, -1, edge], [1, -1, edge], [-1, 1, edge], [1, 1, edge], [-2, 0, arm], [2, 0, arm], [0, -2, arm], [0, 2, arm]] as const) farCell(farCells, pixels, w, h, gx + dx, gy + dy, ink);
    }
    if (away < LIMB_FROM) {
      // Close up its disc is drawn as if looked at straight on, so its sun is too: in the frame facing the planet, not the
      // camera's (which SKYLINE tips up). A sun just over its edge then lights the air along it.
      // (Through the terrain camera: the frame facing the planet at the hand-over, the one its land is drawn in.)
      if (terra && terrainNow !== null) Object.assign(face, terrainNow.face);
      else facingFrame(camera, px, py, pz);
      s.lx[drawn] = (tx * face.rx + ty * face.ry + tz * face.rz) / length;
      s.ly[drawn] = -(tx * face.ux + ty * face.uy + tz * face.uz) / length;
      s.lz[drawn] = (tx * face.fx + ty * face.fy + tz * face.fz) / length;
      // And only the cap of it nearer than its horizon can be seen (from `away` radii, an angle of acos(1 / away) from the
      // middle of the cap to its edge), blended in like its size.
      s.cap[drawn] = Math.PI / 2 + (Math.acos(1 / Math.max(1, away)) - Math.PI / 2) * Math.min(1, LIMB_FROM - away);
    } else {
      s.lx[drawn] = (tx * camera.rx + ty * camera.ry + tz * camera.rz) / length;
      s.ly[drawn] = -(tx * camera.ux + ty * camera.uy + tz * camera.uz) / length;
      s.lz[drawn] = (tx * camera.fx + ty * camera.fy + tz * camera.fz) / length;
      s.cap[drawn] = Math.PI / 2;
    }
    // TWO SUNS: a world of a pair is lit by its brightest other sun too (two lit sides, two shadows; `two-suns.ts`).
    if (pair !== null) twoLight(system, pair, at, orbitTime(state, k), drawn, away < LIMB_FROM ? face : camera);
    s.ring[drawn] = planet.ring && rad > 1.2 ? p : -1;
    s.which[drawn] = k * 16 + p + 1;
    s.bands[drawn] = isBanded(planet) ? 3 + Math.floor(((planet.tone * 91.7) % 1) * 5) : 0;
    // TURNS (T1): its own axis and turning (turns.ts), in the frame its light is in; the lean across the screen from it.
    s.spun[drawn] = planetFrame(s.frame, drawn * 9, state.systems, k, p, dayTime(state, k), orbitTime(state, k), away < LIMB_FROM ? face : camera, PLANET_SPIN);
    s.tilt[drawn] = poleRoll(s.frame, drawn * 9);
    s.air[drawn] = skyAir(planet);
    s.system[drawn] = k;
    s.wx[drawn] = px;
    s.wy[drawn] = py;
    s.wz[drawn] = pz;
    drawn += 1;
    const { out } = drawRails({
      state, values, pixels, w, h, camera, black, planetColour, white, size, readable, focal, farGround, moons, visiting, airy, k, system,
      bx, by, bz, bentX, bentY, fade, p, planet, px, py, pz, rad, col,
    });
    if (!moons || rad < 0.6) continue;
    ({ drawn } = drawMoons({
      state, w, h, camera, black, planetColour, size, focal, drawn, blooming, k, system, bx, by, bz, bentX, bentY, sunCol, fade, pair, p, planet,
      px, py, pz, out,
    }));
  }
  return { drawn, bodiesInView, followedAway };
}
