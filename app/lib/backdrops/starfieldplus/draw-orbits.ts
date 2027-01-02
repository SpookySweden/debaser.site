/* OMEGA's picture, 5b, THE DOTTED ORBITS: a world's, and the rails of its moons. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { mix, pixel } from '../engine';
import { ORBIT_FADE, orbitFade } from './stages';
import { WAKE_PEAK, arcLight, behindOf, wakeOf } from './beacons';
import { type Camera, NEAR_PLANE, type Orbit, type Planet, type StarSystem, type Vec, placeOnOrbit, pointOnEllipse, project } from './universe';
import { RATIOS } from './stretch';
import { beforeALens } from './draw-holes';
import {
  at, backAt, backCol, glintAt, glintCol, glintDepth, glintInk, glintOver, hiddenByFollowed, laterAt, laterCol, laterDepth, layerAt,
  layerWhere, lensX, ringDepth, ringX, ringY, where,
} from './draw-lists';
import { type StarState, orbitTime } from './state';
import { NEAR_LEAST, NO_MOON, orbitDot, stretched, sunIn } from './whereabouts';
import { laidOn, overPage } from './on-page';
import { type Piece, type Ring, cellsAlong, orbitPieces, ringReach } from './orbit-dots';
import { PICKER, pickerHas } from './picker';
import { worldShare } from './true-bodies';
import { truly } from './true-worlds';
import { pastTrail, pickedAt, railTrail, trailInk, trailLeft, wasOn } from './trails';
import { sunRadiusOf } from './powers';

/** The nearest and farthest of them, and how much of the near arc's difference the ring's tilt earns (none face-on, all from a quarter). */
const ringSpan = { near: 0, far: 0, tilt: 0 };
/** What is under this ring's dots, so two dots of a small ring in one cell lay the ink once (the brighter), not twice. */
let ringNo = 0;
let ringSeen = new Int32Array(0);
let ringUnder = new Uint32Array(0);
let ringLit = new Float32Array(0);
/** RT2 rule 3: the cells a small world's moon holds this frame (stamped `heldNo`); no near orbit dot is laid over them. Only with the readable sky on. */
export const moonHold = { is: false };
export const heldNo = { is: 0 };
export const heldCells = { is: new Uint32Array(0) };
/** The body on the ring: its mean anomaly, its ink, its light (0 to 1) and its disc's radius in cells. */
export const onRing = { m: 0, e: 0, ink: 0, light: 0, disc: 0 };
const NEAR_ARC_TILT = 0.25;

/** A ring's dots go over the cells afresh: `near` and `far` as it has them. */
function ringAnew(near: number, far: number, radius: number, cells: number): void {
  ringSpan.near = near;
  ringSpan.far = far;
  ringSpan.tilt = far > near ? Math.min(1, (far - near) / (2 * radius * NEAR_ARC_TILT)) : 0;
  if (ringSeen.length !== cells) [ringSeen, ringUnder, ringLit, ringNo] = [new Int32Array(cells), new Uint32Array(cells), new Float32Array(cells), 0];
  ringNo += 1;
}
function ringSpans(dots: number, radius: number, cells: number): void {
  let near = Infinity, far = 0;
  for (let d = 0; d < dots; d += 1) {
    if (ringDepth[d] <= 0) continue;
    near = Math.min(near, ringDepth[d]);
    far = Math.max(far, ringDepth[d]);
  }
  ringAnew(near, far, radius, cells);
}
/** The light of a ring's dot (of its ink) and, in `wakeShare`, how much of that ink is the body's: `own` its light with no body near. */
let wakeShare = 0;
function ringLight(own: number, dotE: number, depth: number): number {
  const base = own * (1 - (1 - arcLight(depth, ringSpan.near, ringSpan.far)) * ringSpan.tilt);
  const lit = wakeOf(behindOf(onRing.m, dotE, onRing.e), base, onRing.light, onRing.disc);
  wakeShare = lit > base ? Math.min(1, (lit - base) / Math.max(1e-6, WAKE_PEAK * onRing.light - base)) : 0;
  return lit;
}
function ringDot(pixels: Uint32Array, i: number, ink: number, lit: number, black: number): void {
  if (ringSeen[i] === ringNo) {
    if (lit <= ringLit[i]) return;
  } else {
    ringSeen[i] = ringNo;
    ringUnder[i] = pixels[i];
  }
  // (Never on a hole's dark.)
  if (ringUnder[i] === black) return;
  ringLit[i] = lit;
  pixels[i] = (ringUnder[i] === 0 ? overPage(black, ink, lit) : laidOn(ringUnder[i], mix(ringUnder[i], ink, lit)));
}

/** THE PICKER's lines (`orbit-dots.ts`): whether this sky draws them. OMEGA's; not in RUSH, whose cosmos repeats. */
export const linesIn = (state: StarState): boolean => state.features.omega === true && !state.rushing && pickerHas('lines');
/** How much of a system's orbits is the picked world's line: each world's own share, and whether any is picked, both easing over PICK_SECONDS. */
type Picks = { own: Float32Array; any: number };
const PICKS = new WeakMap<StarState, { at: number; of: Map<number, Picks> }>();
const PICK_SECONDS = 0.4;
/** The unpicked ones' light while one is picked (SCALE-STRETCH 23, rule 6). */
const BESIDE = 0.6;
/** Once a picture, before any orbit: which world is picked, and how far each line has come over. `still` (less motion asked for): at once. */
export function pickLines(state: StarState, still: boolean): void {
  let kept = PICKS.get(state);
  if (!linesIn(state)) {
    if (kept !== undefined) PICKS.delete(state);
    return;
  }
  if (kept === undefined) PICKS.set(state, (kept = { at: state.clock, of: new Map() }));
  const { visit } = state, picked = visit !== null && visit.heart === undefined && visit.planet >= 0 ? visit.system : -1;
  if (picked >= 0 && !kept.of.has(picked)) kept.of.set(picked, { own: new Float32Array(16), any: 0 });
  const by = still ? 1 : Math.max(0, state.clock - kept.at) / PICK_SECONDS;
  kept.at = state.clock;
  const to = (was: number, is: boolean) => (is ? Math.min(1, was + by) : Math.max(0, was - by));
  for (const [n, it] of kept.of) {
    it.any = to(it.any, n === picked);
    for (let q = 0; q < it.own.length; q += 1) it.own[q] = to(it.own[q], n === picked && q === visit?.planet);
    if (it.any === 0 && n !== picked) kept.of.delete(n);
  }
}
/** World `p` of system `k`: how much of an orbit's light its line has now. */
export function lineOf(state: StarState, k: number, p: number): number {
  const it = PICKS.get(state)?.of.get(k), own = it?.own[p] ?? 0;
  return (1 - (1 - BESIDE) * (it?.any ?? 0) * (1 - own)) * (1 + (PICKER.bright - 1) * own);
}

const RING: Ring = { c: { x: 0, y: 0, z: 0 }, u: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, bent: null };
const SIGHT = { camera: null as unknown as Camera, w: 0, h: 0, bentX: 0, bentY: 0 };
const REACH = { near: 0, far: 0 };
const [ONE, TWO, THREE] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
const THREE_PLACES = [ONE, TWO, THREE] as const;
/** RING from three of its places: nearest its sun, a quarter on, and farthest. */
function ringFrom(): void {
  for (const way of ['x', 'y', 'z'] as const) {
    RING.c[way] = (ONE[way] + THREE[way]) / 2;
    RING.u[way] = (ONE[way] - THREE[way]) / 2;
    RING.v[way] = TWO[way] - RING.c[way];
  }
  RING.bent = null;
}
const QUARTER = Math.PI / 2;
/** The light along the piece under way: at its one end and its other, and how much of it is the body's own. `each`: the body or its trail is on it, and every cell is asked for itself. */
const LIGHT = { from: 0, to: 0, each: false };
/** `own`: the line's light with no body near. */
function pieceLight(piece: Piece, own: number): void {
  LIGHT.from = ringLight(own, piece.a0, piece.z0);
  const trails = wakeShare > 0;
  LIGHT.to = ringLight(own, piece.a1, piece.z1);
  const on = onRing.light > 0 ? (((onRing.e - piece.a0) % TURN) + TURN) % TURN : TURN;
  LIGHT.each = trails || wakeShare > 0 || on <= piece.a1 - piece.a0;
  wakeShare = 0;
}
const TURN = Math.PI * 2;
const lightAlong = (own: number, angle: number, depth: number, along: number): number => (LIGHT.each ? ringLight(own, angle, depth) : LIGHT.from + (LIGHT.to - LIGHT.from) * along);
/** The two ends of a rail's piece, from its world. */
const [RAIL_FROM, RAIL_TO] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/**
 * The line under way: what its cells go by. (Held here, and the functions that lay them with it: made anew for every orbit of every picture they lose their fast form each time memory is cleared, and a picture is late.)
 */
const NOW = { pixels: new Uint32Array(0), camera: null as unknown as Camera, w: 0, h: 0, black: 0, ink: 0, light: 0, much: 1, farthest: Infinity, rail: null as unknown as Orbit, scale: 1, px: 0, py: 0, pz: 0, depth: 0, readable: false };
function layRail(i: number, _sx: number, _sy: number, away: number, angle: number, along: number): void {
  const { readable, depth, scale, black, pixels } = NOW;
  const lit = readable ? lightAlong(NOW.light, angle, away, along) : NOW.light;
  const wakes = readable && wakeShare > 0, ink = wakes ? mix(NOW.ink, onRing.ink, wakeShare) : NOW.ink;
  const x = RAIL_FROM.x + (RAIL_TO.x - RAIL_FROM.x) * along, y = RAIL_FROM.y + (RAIL_TO.y - RAIL_FROM.y) * along, z = RAIL_FROM.z + (RAIL_TO.z - RAIL_FROM.z) * along;
  if (away >= depth || hiddenByFollowed(NOW.camera, NOW.px + x * scale, NOW.py + y * scale, NOW.pz + z * scale)) {
    if (readable) ringDot(pixels, i, ink, lit, black);
    else {
      // (As ever: last of all, and on empty cells only.)
      backAt.push(i);
      backCol.push(overPage(black, ink, lit));
    }
    return;
  }
  // (One cell is lit once: by the first, unless a later is brighter.)
  if (ringSeen[i] === ringNo && lit <= ringLit[i]) return;
  ringSeen[i] = ringNo;
  ringUnder[i] = pixels[i];
  ringLit[i] = lit;
  glintAt.push(i);
  glintCol.push(overPage(black, ink, lit));
  glintDepth.push(readable ? depth * (1 - 1e-9) : away);
  glintOver.push(lit);
  glintInk[glintAt.length - 1] = wakes ? mix(pixel(255, 255, 255), onRing.ink, wakeShare) : 0;
}
function pieceOfRail(piece: Piece): void {
  if (NOW.readable) pieceLight(piece, NOW.light);
  pointOnEllipse(NOW.rail, piece.a0, RAIL_FROM);
  pointOnEllipse(NOW.rail, piece.a1, RAIL_TO);
  cellsAlong(piece, NOW.w, NOW.h, layRail);
}
/** A moon's rail, or a satellite's, as one unbroken line: as `layerRing` draws it otherwise. */
function layerLine(pixels: Uint32Array, camera: Camera, w: number, h: number, rail: Orbit, scale: number, px: number, py: number, pz: number, depth: number, colour: number, light: number, black: number, readable: boolean): void {
  const ends = THREE_PLACES;
  for (let n = 0; n < 3; n += 1) {
    const to = ends[n];
    pointOnEllipse(rail, n * QUARTER, to);
    to.x = px + to.x * scale;
    to.y = py + to.y * scale;
    to.z = pz + to.z * scale;
  }
  ringFrom();
  ringReach(RING, camera, REACH);
  ringAnew(REACH.near, REACH.far, rail.a * scale, w * h);
  sightOf(camera, w, h, 0, 0);
  Object.assign(NOW, { pixels, camera, w, h, black, ink: colour, light, rail, scale, px, py, pz, depth, readable });
  orbitPieces(RING, SIGHT, pieceOfRail);
}
function sightOf(camera: Camera, w: number, h: number, bentX: number, bentY: number): void {
  SIGHT.camera = camera;
  SIGHT.w = w;
  SIGHT.h = h;
  SIGHT.bentX = bentX;
  SIGHT.bentY = bentY;
}

/** The world whose orbit is under way, and its sun's place: where a place of that orbit is drawn. */
const NONE = null as unknown as StarState;
const WORLD = { state: NONE, system: null as unknown as StarSystem, planet: null as unknown as Planet, bx: 0, by: 0, bz: 0 };
function placeOfWorld(angle: number, to: Vec): void {
  pointOnEllipse(WORLD.planet, angle, at);
  stretched(WORLD.state, WORLD.system, WORLD.planet, WORLD.bx, WORLD.by, WORLD.bz, at, NO_MOON, to);
}
function layOrbit(i: number, sx: number, sy: number, away: number, angle: number, along: number): void {
  if (away > NOW.farthest) return;
  // (`much` of all of it, the world's own trail too: an unpicked world's never outshines its orbit's share.)
  const lit = Math.min(1, lightAlong(NOW.light, angle, away, along) * NOW.much);
  const ink = wakeShare > 0 ? mix(NOW.ink, onRing.ink, wakeShare) : NOW.ink;
  if (lensX.length > 0 && beforeALens(sx, sy, away)) {
    laterAt.push(i);
    laterCol.push(overPage(NOW.black, ink, lit));
    laterDepth.push(away);
  } else ringDot(NOW.pixels, i, ink, lit, NOW.black);
}
function pieceOfOrbit(piece: Piece): void {
  pieceLight(piece, NOW.light);
  cellsAlong(piece, NOW.w, NOW.h, layOrbit);
}

/**
 * One faint dotted ring round a planet at (px, py, pz), `depth` away: `rail` scaled by `scale` (1 for a moon's rail in world
 * units, the planet's drawn radius for a satellite's), `light` its share of the planet's colour, fading in from 3 cells
 * across as the planets' orbits do. Its far half on the empty sky only, as every orbit dot is (the planet then covers it);
 * its near half in among the bodies by depth, so it crosses its planet's face as a faint lighter dotted line (a moon goes
 * round just outside its world's disc, so most of a moon's ring is in front of it or behind it).
 */
export function layerRing(pixels: Uint32Array, camera: Camera, w: number, h: number, rail: Orbit, scale: number, px: number, py: number, pz: number, depth: number, focal: number, colour: number, light: number, black: number, readable = false, unbroken = false): void {
  const onScreen = (rail.a * scale * focal) / depth;
  const shown = Math.min(1, Math.max(0, (onScreen - 3) / ORBIT_FADE));
  if (shown <= 0.02 || light <= 0) return;
  if (unbroken) {
    layerLine(pixels, camera, w, h, rail, scale, px, py, pz, depth, colour, light * shown, black, readable);
    return;
  }
  const col = overPage(black, colour, light * shown);
  const dots = Math.max(10, Math.min(140, Math.round((onScreen * 6.3) / 4)));
  if (readable) {
    for (let d = 0; d < dots; d += 1) {
      pointOnEllipse(rail, (d / dots) * Math.PI * 2, layerAt);
      const [x, y, z] = [px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale];
      project(camera, x, y, z, w, h, layerWhere);
      [ringX[d], ringY[d]] = [layerWhere.sx, layerWhere.sy];
      ringDepth[d] = layerWhere.depth < NEAR_PLANE ? 0 : layerWhere.depth;
    }
    ringSpans(dots, rail.a * scale, w * h);
    for (let d = 0; d < dots; d += 1) {
      const [ox, oy] = [Math.floor(ringX[d]), Math.floor(ringY[d])];
      if (ringDepth[d] <= 0 || ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
      const E = (d / dots) * Math.PI * 2;
      const lit = ringLight(light * shown, E, ringDepth[d]);
      const ink = wakeShare > 0 ? mix(colour, onRing.ink, wakeShare) : colour;
      pointOnEllipse(rail, E, layerAt);
      if (ringDepth[d] < depth && !hiddenByFollowed(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale)) {
        // The near half goes over its world and under every moon nearer than it, so no dot lies on a moon's one cell; its wake in the moon's ink, not white.
        glintAt.push(oy * w + ox);
        glintCol.push(overPage(black, ink, lit));
        glintDepth.push(depth * (1 - 1e-9));
        glintOver.push(lit);
        glintInk[glintAt.length - 1] = wakeShare > 0 ? mix(pixel(255, 255, 255), onRing.ink, wakeShare) : 0;
      } else ringDot(pixels, oy * w + ox, ink, lit, black); // (The far half now, before any body: over the sky, under every world.)
    }
    return;
  }
  for (let d = 0; d < dots; d += 1) {
    pointOnEllipse(rail, (d / dots) * Math.PI * 2, layerAt);
    project(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale, w, h, layerWhere);
    if (layerWhere.depth < NEAR_PLANE) continue;
    const ox = Math.floor(layerWhere.sx), oy = Math.floor(layerWhere.sy);
    if (ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
    // (B9: a near dot the followed planet's sphere hides goes with the far half, under it.)
    if (layerWhere.depth < depth && !hiddenByFollowed(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale)) {
      glintAt.push(oy * w + ox);
      glintCol.push(col);
      glintDepth.push(layerWhere.depth);
      glintOver.push(light * shown);
    } else {
      backAt.push(oy * w + ox);
      backCol.push(col);
    }
  }
}

/** One world's dotted orbit. */
export function drawOrbit({
  state, pixels, w, h, gearG, camera, black, planetInk, size, readable, orbitsShown, focal, staged, farSys, airy, k, system, bx, by, bz, depth,
  bentX, bentY, gearHere, near, sunCol, fade, p, planet,
}: {
  state: StarState;
  pixels: Uint32Array<ArrayBufferLike>;
  w: number;
  h: number;
  gearG: number;
  camera: Camera;
  black: number;
  planetInk: (k: number, p: number) => number;
  size: number;
  readable: boolean;
  orbitsShown: number;
  focal: number;
  staged: boolean;
  farSys: number;
  airy: number;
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
  p: number;
  planet: Planet;
}): void {
  // The orbit, dotted, once it is a few cells across: more dots the bigger it is on the screen.
  const orbitOnScreen = depth > NEAR_PLANE ? (planet.a * gearHere * focal) / depth : 400;
  // Under the far stages it fades in from 3 cells across and dims past the old reach (`orbitFade`), never popping out.
  const shownFor = (staged ? orbitFade(orbitOnScreen, near, fade) : 1) * airy;
  if (truly('trails') && readable) {
    // TRAILS (`trails.ts`): where this world has been, in the place of its whole round.
    if (orbitsShown <= 0 || (orbitOnScreen <= 3 && planet.loose === undefined)) return;
    const now = orbitTime(state, k);
    placeOnOrbit(planet, now, at);
    const body = stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
    const off = Math.hypot(body.x - camera.x, body.y - camera.y, body.z - camera.z);
    const visiting = state.visit !== null && state.visit.system === k;
    const left = trailLeft((planet.radius * size * worldShare(state) * focal) / Math.max(NEAR_LEAST, off));
    const on = {
      pixels, w, h, camera, black, ink: trailInk(planetInk(k, p)), light: shownFor * Math.min(1, fade) * left * (0.4 + 1.5 * orbitsShown), picked: visiting && (state.visit?.planet === p || pickedAt(p)),
      bentX, bentY, farthest: farSys * gearG,
    };
    if (planet.loose === undefined) return railTrail(on, planet, planet.m0 + planet.n * now, bx, by, bz, gearHere, sunRadiusOf(state.sb, system, k) * size, orbitOnScreen);
    const was = wasOn(state, k, p);
    return pastTrail(on, state, was.key ?? planet, planet.loose, (Math.PI * 2) / Math.abs(was.rail?.n ?? planet.n), (place) => stretched(state, system, planet, bx, by, bz, place, NO_MOON, orbitDot), was.rail);
  }
  if (orbitsShown > 0 && orbitOnScreen > 3 && shownFor > 0.02) {
    const dots = Math.max(10, Math.min(140, Math.round((orbitOnScreen * 6.3) / 4)));
    const orbitCol = overPage(black, sunCol, (0.12 + orbitsShown * 0.32) * shownFor);
    if (readable) {
      placeOnOrbit(planet, orbitTime(state, k), at);
      const body = stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
      const off = Math.hypot(body.x - camera.x, body.y - camera.y, body.z - camera.z);
      onRing.m = planet.m0 + planet.n * orbitTime(state, k);
      onRing.e = planet.e;
      onRing.ink = planetInk(k, p);
      onRing.light = shownFor * Math.min(1, fade);
      onRing.disc = (planet.radius * size * worldShare(state) * focal) / Math.max(NEAR_LEAST, off);
      if (linesIn(state)) {
        Object.assign(WORLD, { state, system, planet, bx, by, bz });
        for (let n = 0; n < 3; n += 1) placeOfWorld(n * QUARTER, THREE_PLACES[n]);
        ringFrom();
        // (Stretched alike where it is nearest its sun and farthest, it is so all round, and its three places say all of it. Only one grazing its sun is not.)
        const least = Math.hypot(ONE.x - bx, ONE.y - by, ONE.z - bz) / (1 - planet.e), most = Math.hypot(THREE.x - bx, THREE.y - by, THREE.z - bz) / (1 + planet.e);
        if (Math.abs(least / most - 1) > 1e-6) RING.bent = placeOfWorld;
        ringReach(RING, camera, REACH);
        ringAnew(REACH.near, Math.min(REACH.far, farSys * gearG), planet.a * RATIOS.SUN, w * h);
        sightOf(camera, w, h, bentX, bentY);
        Object.assign(NOW, { pixels, w, h, black, ink: sunCol, light: (0.12 + orbitsShown * 0.32) * shownFor, much: lineOf(state, k, p), farthest: farSys * gearG });
        orbitPieces(RING, SIGHT, pieceOfOrbit);
        // (Nothing of a galaxy left behind is kept by this.)
        WORLD.state = NONE;
        return;
      }
      for (let d = 0; d < dots; d += 1) {
        pointOnEllipse(planet, (d / dots) * Math.PI * 2, at);
        stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
        project(camera, orbitDot.x, orbitDot.y, orbitDot.z, w, h, where);
        [ringX[d], ringY[d]] = [where.sx + bentX, where.sy + bentY];
        ringDepth[d] = where.depth < NEAR_PLANE || where.depth / gearG > farSys ? 0 : where.depth;
      }
      ringSpans(dots, planet.a * RATIOS.SUN, w * h);
      for (let d = 0; d < dots; d += 1) {
        const [ox, oy] = [Math.floor(ringX[d]), Math.floor(ringY[d])];
        if (ringDepth[d] <= 0 || ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
        const lit = ringLight((0.12 + orbitsShown * 0.32) * shownFor, (d / dots) * Math.PI * 2, ringDepth[d]);
        const ink = wakeShare > 0 ? mix(sunCol, onRing.ink, wakeShare) : sunCol;
        if (lensX.length > 0 && beforeALens(ringX[d], ringY[d], ringDepth[d])) {
          laterAt.push(oy * w + ox);
          laterCol.push(overPage(black, ink, lit));
          laterDepth.push(ringDepth[d]);
        } else ringDot(pixels, oy * w + ox, ink, lit, black);
      }
    } else for (let d = 0; d < dots; d += 1) {
      pointOnEllipse(planet, (d / dots) * Math.PI * 2, at);
      // (G2: through the same law as the world on it, so the dotted orbit passes through the world; SUN 1: the old line, exactly.)
      if (sunIn(state) === 1) project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);
      else {
        stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
        project(camera, orbitDot.x, orbitDot.y, orbitDot.z, w, h, where);
      }
      if (where.depth < NEAR_PLANE || where.depth / gearG > farSys) continue;
      where.sx += bentX;
      where.sy += bentY;
      const ox = Math.floor(where.sx), oy = Math.floor(where.sy);
      if (ox >= 0 && ox < w && oy >= 0 && oy < h && pixels[oy * w + ox] === 0) {
        // In front of a hole that bends the sky here: drawn after it has bent (below), so the hole never bends it.
        if (lensX.length > 0 && beforeALens(where.sx, where.sy, where.depth)) {
          laterAt.push(oy * w + ox);
          laterCol.push(orbitCol);
          laterDepth.push(where.depth);
        } else pixels[oy * w + ox] = orbitCol;
      }
    }
  }
}
