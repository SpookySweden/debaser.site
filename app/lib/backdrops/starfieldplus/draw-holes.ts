/* OMEGA's picture, 3: which black holes are in view and bend the sky. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { bodyColours } from './body';
import { glowColours } from './galaxy';
import { LENS, lensReach, rimReach } from './lensing';
import { HEART_LEAST, HEART_MOST, HEART_REACH } from './heart';
import { grand } from './grand';
import { darkOf } from './hole-far';
import { MOST_HOLES, NEAR_PLANE, project } from './universe';
import { ARMS } from './arms';
import { HOLE } from './powers';
import { type DrawBehind, holeAway, holeLight } from './draw-behind';
import {
  LENS_SCREENS, LOOSE_FROM, MOST_HEARTS, MOST_LENSES, at, backAt, backCol, bandGlow, giantSeen, glintAt, glintCol, glintDepth, glintInk,
  glintOver, heartAt, heartBack, heartInk, heartSD, heartSR, heartSX, heartSY, holeOf, holeSD, holeSR, holeSX, holeSY, laterAt, laterCol,
  laterDepth, lensDepth, lensDisc, lensKeep, lensRing, lensX, lensY, where,
} from './draw-lists';
import { HEART_NEAREST, grandly } from './framing';
import { num } from './state';
import { seenAt, seenPlace } from './whereabouts';

/** GRAND's hole in the list (its `lensDisc` Infinity: the sky is bent as it is drawn, not after): how far out it is drawn. */
let grandLens = Infinity;

/** How far round a hole of the list the sky is touched: what it bends, and for a giant what is drawn of it. */
const lensOut = (k: number): number => (lensDisc[k] === Infinity ? grandLens : lensDisc[k] > 0 ? Math.max(rimReach(lensDisc[k]), lensDisc[k] * HEART_REACH) : lensReach(lensRing[k]));

/** Keeps the biggest rings, giants first, at most MOST_LENSES and about LENS_SCREENS screens of sky bent in all (always the biggest one). */
function capLenses(w: number, h: number): void {
  lensKeep.length = lensX.length;
  for (let k = 0; k < lensX.length; k += 1) lensKeep[k] = k;
  lensKeep.sort((a, b) => Number(lensDisc[b] > 0) - Number(lensDisc[a] > 0) || lensRing[b] - lensRing[a]);
  let area = 0;
  let kept = 0;
  for (const k of lensKeep) {
    const side = lensOut(k) * 2;
    const more = lensDisc[k] === Infinity ? 0 : Math.min(w, side) * Math.min(h, side);
    if (kept >= MOST_LENSES || (kept > 0 && area + more > LENS_SCREENS * w * h)) break;
    area += more;
    kept += 1;
  }
  if (kept === lensX.length) return;
  const keep = lensKeep.slice(0, kept);
  const [xs, ys, rs, ds, gs] = [keep.map((k) => lensX[k]), keep.map((k) => lensY[k]), keep.map((k) => lensRing[k]), keep.map((k) => lensDepth[k]), keep.map((k) => lensDisc[k])];
  lensX.length = lensY.length = lensRing.length = lensDepth.length = lensDisc.length = 0;
  lensX.push(...xs);
  lensY.push(...ys);
  lensRing.push(...rs);
  lensDepth.push(...ds);
  lensDisc.push(...gs);
}

/** Whether a dot here is in front of a hole that bends the sky under it (so it is drawn after that hole has bent). */
export function beforeALens(sx: number, sy: number, depth: number): boolean {
  for (let k = 0; k < lensX.length; k += 1) {
    if (lensDepth[k] <= depth) continue;
    const reach = lensOut(k);
    const dx = sx - lensX[k], dy = sy - lensY[k];
    if (dx * dx + dy * dy < reach * reach) return true;
  }
  return false;
}

/** The holes in view, listed; and the lists of dots emptied for this picture. */
export function listHoles(f: DrawBehind) {
  const { state, values, w, h, realCamera, gearG, camera, size, focal, rush, far, portrait, wave, heartShare, galaxy, grandHole } = f;
  // BLACK HOLES (step 2 of STARFIELDPLUS-3; `./lensing.ts`): every black hole in view, the ones out between the systems and the
  // ones added with POWERS, bends what is behind it round it. Listed here, bent in depth order as the bodies are drawn below, so
  // a hole bends the far sky and the suns and planets behind it, and not what is in front. BLACK HOLES 0 lists none, and holes
  // added look as they did.
  const holesShown = Math.round((MOST_HOLES * num(values, 'holes')) / 100);
  let holesSeen = 0;
  lensX.length = 0;
  lensY.length = 0;
  lensRing.length = 0;
  lensDepth.length = 0;
  lensDisc.length = 0;
  heartInk.clear();
  bandGlow.length = 0;
  // THE HEART (R1207-02): a giant hole is drawn from anywhere in its galaxy, whatever BLACK HOLES says (that only decides
  // whether it bends the sky). Listed with the holes that bend, first, so an orbit's dots in front of it are drawn over it.
  let heartsSeen = 0;
  heartAt.x = NaN;
  heartAt.y = NaN;
  for (const hole of state.holes) {
    if (hole.giant !== true || heartsSeen >= MOST_HEARTS || heartShare <= 0) continue;
    if (hole === grandHole) {
      // In sight at all: its middle or its disc (near by, that is everywhere you look).
      const g = giantSeen;
      // (NIGHT SKY: drawn away to nothing, it is not there to be found, drawn or bent round.)
      // (THE HOLE IS FAR: too small to see, it is still where its galaxy's bright middle stands, seen from outside.)
      if (holeLight(hole, darkOf(hole) * heartShare, camera) <= 0 && (hole.truly === undefined || wave <= 0)) continue;
      grandLens = g.reach;
      if (grandLens < Infinity && (!g.front || g.hx < -grandLens || g.hx > w + grandLens || g.hy < -grandLens || g.hy > h + grandLens)) continue;
      grand.drawn = true;
      heartAt.x = g.hx;
      heartAt.y = g.hy;
      lensX.push(g.hx);
      lensY.push(g.hy);
      lensRing.push(Infinity);
      lensDepth.push(Math.fround(g.ahead * g.distance * gearG));
      lensDisc.push(Infinity);
      heartSX[heartsSeen] = g.hx;
      heartSY[heartsSeen] = g.hy;
      heartSR[heartsSeen] = focal * Math.tan(Math.min(1.5, g.edge));
      heartSD[heartsSeen] = g.ahead * g.distance * gearG;
      heartBack[heartsSeen] = g.front ? 0 : 1;
      heartsSeen += 1;
      continue;
    }
    seenAt(state, hole.x, hole.y, hole.z, at);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    // Its true size: SIZE swells the suns and planets, so they can be seen; a heart is big enough.
    let rad = Math.min(((hole.truly === undefined ? hole.r : darkOf(hole)) * (hole.giant === true ? heartShare : 1) * focal) / where.depth, h * (state.visit?.heart === hole ? HEART_NEAREST : HEART_MOST));
    // In RUSH, where only the nearest repeat of anything is drawn, it grows out of nothing at the edge instead of popping in.
    if (rush) rad *= Math.min(1, Math.max(0, (far - where.depth) / (far * 0.4)));
    if (rad <= 0) continue;
    const out = Math.max(rad * HEART_REACH, HEART_LEAST, state.heartKnot);
    const touched = holesShown > 0 ? Math.max(out, rimReach(rad)) : out;
    if (where.sx < -touched || where.sx > w + touched || where.sy < -touched || where.sy > h + touched) continue;
    lensX.push(where.sx);
    lensY.push(where.sy);
    lensRing.push(rad * LENS.ring);
    // Rounded as the bodies' depths are, so the sky is bent before the heart is drawn, never after.
    lensDepth.push(Math.fround(where.depth * gearG));
    lensDisc.push(rad);
    heartSX[heartsSeen] = where.sx;
    heartSY[heartsSeen] = where.sy;
    heartSR[heartsSeen] = rad;
    heartSD[heartsSeen] = where.depth * gearG;
    heartBack[heartsSeen] = 0;
    heartsSeen += 1;
  }
  if (heartsSeen > 0 && portrait !== null && !rush) bodyColours(bandGlow);
  else if (heartsSeen > 0 && galaxy > 0) glowColours(bandGlow);
  if (holesShown > 0) {
    const bend = (x: number, y: number, z: number, r: number, natural: boolean, hole = -1) => {
      seenAt(state, x, y, z, at);
      project(camera, at.x, at.y, at.z, w, h, where);
      if (where.depth < NEAR_PLANE || where.depth > far) return;
      const rad = (r * size * focal) / where.depth;
      const ring = rad * LENS.ring;
      if (hole < 0 || rad < LOOSE_FROM) {
        if (where.sx < -ring * 4 || where.sx > w + ring * 4 || where.sy < -ring * 4 || where.sy > h + ring * 4) return;
        lensX.push(where.sx);
        lensY.push(where.sy);
        lensRing.push(ring);
        lensDepth.push(where.depth * gearG);
        lensDisc.push(0);
      }
      if (natural && rad >= 1.2 && holesSeen < MOST_HOLES) {
        // Big enough to show its disc: drawn with the bodies, in depth order.
        [holeSX[holesSeen], holeSY[holesSeen], holeSR[holesSeen], holeSD[holesSeen], holeOf[holesSeen]] = [where.sx, where.sy, rad, where.depth * gearG, hole];
        holesSeen += 1;
      }
    };
    let plain = 0;
    // (GALAXY ARMS: among the arms a small hole is as small as it is: it bends nothing till one comes to it, and grows as the galaxy round one goes over into its own suns.)
    const near = ARMS.on ? 1 - f.hearth : 1;
    const loose = grandly(state) && wave < 1;
    for (let k = 0; k < state.holes.length; k += 1) {
      const hole = state.holes[k];
      if (hole.giant === true || near <= 0) continue;
      if (plain >= holesShown) break;
      plain += 1;
      bend(hole.x, hole.y, hole.z, (near * hole.r) / holeAway(hole, camera), true, loose ? k : -1);
    }
    for (const b of state.sb.free) {
      if (b.kind !== HOLE || values.showing === true) continue;
      if (state.ruler.of < 0 || state.ruler.g === 1) {
        bend(b.x, b.y, b.z, b.r, false);
        continue;
      }
      // (TRUE BODIES: in a system's own ruler the sky is bent where the hole is DRAWN, by the real camera, whose depths are the frame's already.)
      seenPlace(state, b, at);
      project(realCamera, at.x, at.y, at.z, w, h, where);
      const ring = ((b.r * size * focal) / where.depth) * LENS.ring;
      if (where.depth < NEAR_PLANE || where.depth / state.ruler.g > far || where.sx < -ring * 4 || where.sx > w + ring * 4 || where.sy < -ring * 4 || where.sy > h + ring * 4) continue;
      lensX.push(where.sx);
      lensY.push(where.sy);
      lensRing.push(ring);
      lensDepth.push(Math.fround(where.depth));
      lensDisc.push(0);
    }
    if (lensX.length > 1) capLenses(w, h);
  }
  laterAt.length = 0;
  glintAt.length = 0;
  glintCol.length = 0;
  glintDepth.length = 0;
  glintOver.length = 0;
  glintInk.length = 0;
  backAt.length = 0;
  backCol.length = 0;
  laterCol.length = 0;
  laterDepth.length = 0;
  return { holesShown, holesSeen, heartsSeen };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type ListHoles = DrawBehind & ReturnType<typeof listHoles>;
