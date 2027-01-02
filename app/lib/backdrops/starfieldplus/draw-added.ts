/* OMEGA's picture, 6: what was added to the sky (loose bodies, holes, the crowd's dots), and its sparks and flashes. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { dye, mix, pixel } from '../engine';
import { sweptUp } from './draw-ends';
import { SUNS_LIVE } from './sun-now';
import { hotInk, looking } from '../seeing/looking';
import { type Camera, NEAR_PLANE, type Vec, project } from './universe';
import { drawnByItsSystem, looseBody } from './loose';
import { type Free, HOLE, MOST_SPARKS, PLANET, SUN } from './powers';
import {
  DOT_TONES, MOST_DOTS, at, depthBehind, dotAt, dotCol, dotCount, dotDepth, dotKey, dotOrder, dotSeen, dotSpare, dotTones, heartBack, heartSD,
  heartSR, heartSX, heartSY, hiddenByFollowed, holeOf, holeSD, holeSR, holeSX, holeSY, layerWhere, moonPick, scratch, where,
} from './draw-lists';
import { dottedRing } from './draw-marks';
import type { DrawSystems } from './draw-systems';
import { MOST_DRAWN, type StarDots, type StarState } from './state';
import { IN_FRAME, LOOSE_OUT, freeInFrame, gearOfSystem, inFrameDrawn, moonDrawn, rulerAt, seenAt, seenPlace, sunIn } from './whereabouts';
import { overPage } from './on-page';
import { worldShare } from './true-bodies';
import { truly } from './true-worlds';
import { pastTrail, trailInk, trailLeft } from './trails';

/**
 * C6: the handed dots that can be seen, farthest last, into `dotAt` and the rest; returns how many. (Sorted as plain
 * numbers, a radix sort of their depths in 64ths: several times quicker than sorting with a function.)
 */
/** `dotOrder` = the first n dots, nearest first (a stable radix sort of `dotKey`: four passes of eight bits). */
function sortDots(n: number): void {
  for (let k = 0; k < n; k += 1) dotOrder[k] = k;
  let from = dotOrder, to = dotSpare;
  for (let shift = 0; shift < 32; shift += 8) {
    dotCount.fill(0);
    for (let k = 0; k < n; k += 1) dotCount[(dotKey[from[k]] >>> shift) & 255] += 1;
    let at = 0;
    for (let b = 0; b < 256; b += 1) {
      const c = dotCount[b];
      dotCount[b] = at;
      at += c;
    }
    for (let k = 0; k < n; k += 1) to[dotCount[(dotKey[from[k]] >>> shift) & 255]++] = from[k];
    [from, to] = [to, from];
  }
  // (An even number of passes: the sorted order is back in dotOrder.)
}

export function listDots(state: StarState, dots: StarDots, w: number, h: number, colourOf: (tone: number) => number, black: number, rf: Vec | null = null, gearG = 1): number {
  const { camera, sb } = state;
  const rulerSun = state.ruler.of;
  for (let k = 0; k < DOT_TONES; k += 1) dotTones[k] = colourOf((k + 0.5) / DOT_TONES);
  const { x, y, z, tone, light } = dots;
  const most = Math.min(dots.count, x.length);
  let n = 0;
  for (let k = 0; k < most && n < MOST_DOTS; k += 1) {
    const lit = light[k];
    if (!(lit > 0)) continue;
    seenAt(state, x[k], y[k], z[k], dotSeen);
    // (SUNS LIVE AND DIE: the dust its sun's skin has reached is swept up with the worlds there.)
    if (SUNS_LIVE.on && dots.system !== undefined && dots.system[k] >= 0 && sweptUp(state, dots.system[k], dotSeen)) continue;
    if (rf !== null) {
      // (G1: into the frame, with its system's sun, or as a point of the galaxy.)
      const j = dots.system === undefined ? -1 : dots.system[k];
      if (j >= 0 && j < state.systems.length) {
        if (j !== rulerSun) {
          const s = state.systems[j];
          dotSeen.x += (gearG - 1) * (s.x + sb.off[j * 3] - rf.x);
          dotSeen.y += (gearG - 1) * (s.y + sb.off[j * 3 + 1] - rf.y);
          dotSeen.z += (gearG - 1) * (s.z + sb.off[j * 3 + 2] - rf.z);
        }
      } else {
        dotSeen.x = rf.x + (dotSeen.x - rf.x) * gearG;
        dotSeen.y = rf.y + (dotSeen.y - rf.y) * gearG;
        dotSeen.z = rf.z + (dotSeen.z - rf.z) * gearG;
      }
    }
    project(camera, dotSeen.x, dotSeen.y, dotSeen.z, w, h, layerWhere);
    const gx = Math.floor(layerWhere.sx), gy = Math.floor(layerWhere.sy);
    if (!(layerWhere.depth >= NEAR_PLANE && gx >= 0 && gx < w && gy >= 0 && gy < h)) continue;
    if (hiddenByFollowed(camera, dotSeen.x, dotSeen.y, dotSeen.z)) continue;
    const colour = dotTones[Math.max(0, Math.min(DOT_TONES - 1, Math.floor(tone[k] * DOT_TONES)))];
    dotAt[n] = gy * w + gx;
    dotCol[n] = lit < 1 ? overPage(black, colour, lit) : colour;
    dotDepth[n] = layerWhere.depth;
    dotKey[n] = Math.min(0xffffffff, Math.floor(layerWhere.depth * 64));
    n += 1;
  }
  sortDots(n);
  return n;
}

/** The sparks of what blew apart or was swallowed: dots flying out, fading as they go. */
export function drawSparks(state: StarState, pixels: Uint32Array, gcam: Camera, colourOf: (tone: number) => number): void {
  const { w, h, camera, ruler } = state;
  // (TRUE BODIES: in a system's own ruler, one near its sun among its worlds as they are drawn; the rest by the galaxy's camera, as the galaxy is.)
  const sun = ruler.of >= 0 && ruler.g !== 1 ? { ...rulerAt(state, ruler.of) } : null;
  const near = sun === null ? 0 : state.systems[ruler.of].reach * LOOSE_OUT + 2;
  const black = pixel(0, 0, 0);
  const s = state.sb.sparks;
  for (let n = 0; n < MOST_SPARKS; n += 1) {
    const i = n * 8;
    const life = s[i + 6];
    if (life <= 0) continue;
    const own = sun !== null && Math.hypot(s[i] - sun.x, s[i + 1] - sun.y, s[i + 2] - sun.z) < near;
    if (own) inFrameDrawn(state, s[i], s[i + 1], s[i + 2], ruler.of, at);
    else seenAt(state, s[i], s[i + 1], s[i + 2], at);
    project(own ? camera : gcam, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE || where.sx < 0 || where.sx >= w || where.sy < 0 || where.sy >= h) continue;
    pixels[Math.floor(where.sy) * w + Math.floor(where.sx)] = overPage(black, colourOf(s[i + 7]), Math.min(1, life / 1.5) * 0.95);
  }
}

/** How much wider a flash is drawn in a system's own ruler: its gear for one on that sun and as wide as its system (a nova), 1 for any other. */
function flashWide(state: StarState, f: Vec & { size: number }): number {
  const k = state.ruler.of;
  const [system, off] = [state.systems[k], state.sb.off];
  if (f.size < system.reach || Math.hypot(f.x - system.x - off[k * 3], f.y - system.y - off[k * 3 + 1], f.z - system.z - off[k * 3 + 2]) > system.radius * 2) return 1;
  return sunIn(state) === 1 ? 1 : gearOfSystem(state, k, sunIn(state));
}

/** Flashes (a ring growing and fading, white at its heart for a moment) and the gravity well (rings drawn in toward the hand). */
export function drawFlashes(state: StarState, pixels: Uint32Array, colourOf: (heat: number) => number, white: number): void {
  const { w, h, camera, sb } = state;
  const black = pixel(0, 0, 0);
  const own = state.ruler.of >= 0 && state.ruler.g !== 1;
  for (const f of sb.flashes) {
    // (TRUE BODIES: where the bodies that met are drawn.)
    if (own) seenPlace(state, f, at);
    else seenAt(state, f.x, f.y, f.z, at);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    const k = f.age / 1.6;
    // (A sun's own flash, as wide as its system, goes as wide as its orbits are drawn.)
    const wide = own ? flashWide(state, f) : 1;
    const r = (f.size * wide * (0.1 + 0.9 * Math.sqrt(k)) * camera.focal) / where.depth;
    if (r > w + h) continue;
    if (f.age < 0.15) {
      const core = Math.min(120, r * 0.6);
      const glow = overPage(black, white, 1 - f.age / 0.15);
      for (let y = Math.max(0, Math.floor(where.sy - core)); y <= Math.min(h - 1, Math.ceil(where.sy + core)); y += 1) {
        for (let x = Math.max(0, Math.floor(where.sx - core)); x <= Math.min(w - 1, Math.ceil(where.sx + core)); x += 1) {
          if ((x - where.sx) ** 2 + (y - where.sy) ** 2 <= core * core) pixels[y * w + x] = glow;
        }
      }
    }
    dottedRing(pixels, w, h, where.sx, where.sy, r, overPage(black, colourOf(f.heat), (1 - k) * 0.9));
  }
  drawWell(state, pixels, white);
}
/** The hand's own pull on things (POWERS): its rings, drawing in. */
export function drawWell(state: StarState, pixels: Uint32Array, white: number): void {
  const { w, h, camera, sb } = state;
  const black = pixel(0, 0, 0);
  const own = state.ruler.of >= 0 && state.ruler.g !== 1;
  if (sb.well !== null) {
    if (own) seenPlace(state, sb.well, at);
    else seenAt(state, sb.well.x, sb.well.y, sb.well.z, at);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE) return;
    for (let ring = 0; ring < 3; ring += 1) {
      const phase = (state.clock * 0.7 + ring / 3) % 1;
      dottedRing(pixels, w, h, where.sx, where.sy, (9 * (1 - phase) * camera.focal) / where.depth, overPage(black, white, 0.15 + 0.5 * phase));
    }
  }
}

/** Where the picture has put body `part` of a system it drew itself, among the first `drawn` of the list, on `b` (nowhere: not on the screen). */
function whereDrawn(b: Free, part: { k: number; p: number; m: number }, drawn: number): void {
  const s = scratch;
  if (part.m >= 0) {
    for (let n = 0; n < moonPick.n; n += 1) {
      const i = n * 6;
      if (moonPick.at[i] === part.k && moonPick.at[i + 1] === part.p && moonPick.at[i + 2] === part.m) [b.sx, b.sy, b.sr] = [moonPick.at[i + 3], moonPick.at[i + 4], 1];
    }
    return;
  }
  const [kind, which] = part.p < 0 ? [0, part.k] : [1, part.k * 16 + part.p + 1];
  for (let n = 0; n < drawn; n += 1) if (s.kind[n] === kind && s.which[n] === which && s.system[n] === part.k) [b.sx, b.sy, b.sr] = [s.sx[n], s.sy[n], s.rad[n]];
}

/** TRAILS: how long (seconds of its time) the trail of a thing on no rail is, and the most of them that have one. */
const FREE_ROUND = 24;
const MOST_TRAILS = 12;
/** Where a thrown world or a comet has been, by the same law as a world on its rail (`trails.ts`). `disc`: how big it is drawn, `off` its depth. */
function freeTrail(f: DrawSystems, camera: Camera, b: Free, ink: number, disc: number): void {
  const { state, pixels, w, h, black, rf, gearG, rulerSun, far } = f;
  const k = b.of !== undefined ? b.of >> 4 : rulerSun;
  const [sun, off] = [state.systems[k], state.sb.off];
  const [sx, sy, sz] = sun === undefined ? [0, 0, 0] : [sun.x + off[k * 3], sun.y + off[k * 3 + 1], sun.z + off[k * 3 + 2]];
  const place = { x: 0, y: 0, z: 0 };
  const on = { pixels, w, h, camera, black, ink: trailInk(ink), light: trailLeft(disc), picked: false, bentX: 0, bentY: 0, farthest: far * gearG };
  pastTrail(on, state, b, { x: b.x - sx, y: b.y - sy, z: b.z - sz }, FREE_ROUND, (from) => {
    seenAt(state, from.x + sx, from.y + sy, from.z + sz, place);
    return rf === null ? place : (freeInFrame(state, b, place, rf, gearG, rulerSun), place);
  });
}

/** What was added, and the holes, put in the list of bodies. */
export function addBodies(f: DrawSystems) {
  const {
    state, palette, w, h, realCamera, gcam, gearG, black, chosen, fromSet, sunColour, planetColour, planetInk, white, size, focal, far,
    holesSeen, heartsSeen, terrainNow, sb, rulerSun, rf, values,
  } = f;
  let { camera, drawn } = f;
  const s = scratch;
  // What was added (POWERS): suns, planets and black holes, in among the rest. G1, in the frame (as the dots): a body
  // with its system (a planet let loose from one, or one within the followed system's reach) at its place there, moved
  // with that system's sun; the rest points of the galaxy. (Gear off: the galaxy's camera, which is the camera.)
  IN_FRAME.on = false;
  camera = rf === null ? gcam : realCamera;
  const holeColour = looking() !== null ? hotInk(looking()!, palette) : chosen === 'sky' ? dye(palette, 'tangerine') : fromSet(0.08);
  let trails = 0;
  for (const b of sb.free) {
    b.sx = Number.NaN;
    if (drawn >= MOST_DRAWN) continue;
    if (b.kind === HOLE && values.showing === true) continue; // (SHOW VIEW: the holes you dropped are not drawn.)
    // BODY EDITOR B6: a body of a system off its rails that its own system has drawn already (`loose.ts`): only where that is, for the hand.
    if (b.part !== undefined && drawnByItsSystem(sb, b)) {
      whereDrawn(b, b.part, f.drawn);
      continue;
    }
    const world = b.part !== undefined && b.part.p >= 0 && b.part.m >= 0 ? looseBody(sb, b.part.k, b.part.p) : undefined;
    if (world !== undefined && b.part !== undefined && world.kind === PLANET) moonDrawn(state, world, b, b.part.k, b.part.p, at);
    else {
      seenAt(state, b.x, b.y, b.z, at);
      if (rf !== null) freeInFrame(state, b, at, rf, gearG, rulerSun);
    }
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE || (rf === null ? where.depth : where.depth / gearG) > far) continue;
    const rad = (b.r * size * (b.kind === PLANET ? worldShare(state) : 1) * focal) / where.depth;
    if (where.sx < -rad * 3 || where.sx > w + rad * 3 || where.sy < -rad * 3 || where.sy > h + rad * 3) continue;
    [b.sx, b.sy, b.sr] = [where.sx, where.sy, rad];
    s.sx[drawn] = where.sx;
    s.sy[drawn] = where.sy;
    // (Into the drawing order in the camera's own numbers: `at` is in the frame already.)
    s.depth[drawn] = terrainNow === null ? where.depth : depthBehind(realCamera, at.x, at.y, at.z, where.depth);
    s.rad[drawn] = rad;
    s.ring[drawn] = -1;
    s.bands[drawn] = 0;
    s.which[drawn] = 0;
    s.system[drawn] = -1;
    if (b.kind === SUN) {
      s.kind[drawn] = 0;
      s.colour[drawn] = sunColour(b.heat, b.tone);
      s.night[drawn] = mix(s.colour[drawn], white, 0.6);
    } else if (b.kind === PLANET) {
      const from = b.of === undefined ? undefined : state.systems[b.of >> 4]?.planets[b.of & 15];
      const col = from === undefined || b.of === undefined ? planetColour(b.tone) : planetInk(b.of >> 4, b.of & 15);
      if (truly('trails') && f.readable && f.orbitsShown > 0 && (trails += 1) <= MOST_TRAILS) freeTrail(f, camera, b, col, rad);
      s.kind[drawn] = 1;
      s.colour[drawn] = col;
      s.night[drawn] = mix(black, col, 0.22);
      s.lx[drawn] = b.lx * camera.rx + b.ly * camera.ry + b.lz * camera.rz;
      s.ly[drawn] = -(b.lx * camera.ux + b.ly * camera.uy + b.lz * camera.uz);
      s.lz[drawn] = b.lx * camera.fx + b.ly * camera.fy + b.lz * camera.fz;
    } else {
      s.kind[drawn] = 3;
      s.colour[drawn] = holeColour;
    }
    drawn += 1;
  }

  for (let k = 0; k < holesSeen && drawn < MOST_DRAWN; k += 1) {
    s.sx[drawn] = holeSX[k];
    s.sy[drawn] = holeSY[k];
    s.depth[drawn] = holeSD[k];
    s.rad[drawn] = holeSR[k];
    s.ring[drawn] = -1;
    s.bands[drawn] = 0;
    s.which[drawn] = holeOf[k] + 1;
    s.system[drawn] = -1;
    s.kind[drawn] = 3;
    s.colour[drawn] = holeColour;
    drawn += 1;
  }
  for (let k = 0; k < heartsSeen && drawn < MOST_DRAWN; k += 1) {
    s.sx[drawn] = heartSX[k];
    s.sy[drawn] = heartSY[k];
    s.depth[drawn] = heartSD[k];
    s.rad[drawn] = heartSR[k];
    s.ring[drawn] = -1;
    s.bands[drawn] = 0;
    s.which[drawn] = heartBack[k] === 1 ? -1 : 0;
    s.system[drawn] = -1;
    s.kind[drawn] = 4;
    s.colour[drawn] = holeColour;
    drawn += 1;
  }
  return { camera, drawn };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type AddBodies = DrawSystems & ReturnType<typeof addBodies>;
