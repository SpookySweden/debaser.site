/* OMEGA's picture, THE NEAR DUST and its streaks. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { type Palette, type Reading, dye, mix, pixel } from '../engine';
import type { Values } from '../knobs';
import { line } from '../starfield/sim';
import { NEAR_PLANE, type Vec, project } from './universe';
import { gone } from './loose';
import { DWARF } from './powers';
import { came, cameFrom, where } from './draw-lists';
import { dot } from './draw-marks';
import { DUST_BOX, MOST_DUST, type StarState, num, wrap } from './state';
import { middleOf, rulerAt } from './whereabouts';
import { overPage } from './on-page';

/** DUST LIGHT 100: a sun lights the dust out to this many times its reach (half that at the default 50). */
const DUST_LIGHT_REACH = 3;

/** Where `streakEnd` puts a streak's far end. */
const streakTo = { x: 0, y: 0 };

/**
 * A dust speck's streak, drawn back along its last step on the screen, `trail` times that step (STARFIELDPLUS-3 step 4): its
 * far end stopped short of the middle of the screen, the point the flight heads for. Nothing coming toward the camera was ever
 * past it, but a speck near the line of flight can move so far between two drawings (more when drawing falls behind the
 * steps) that `trail` of that step ran on through the middle and out the other side. The systems' streaks never do (they are
 * far off), so they keep their own formula.
 */
function streakEnd(sx: number, sy: number, lastX: number, lastY: number, trail: number, w: number, h: number): void {
  let dx = (lastX - sx) * trail;
  let dy = (lastY - sy) * trail;
  const [rx, ry] = [sx - w / 2, sy - h / 2];
  const out = rx * rx + ry * ry;
  // How far the streak goes back toward the middle; kept to nine tenths of the way there.
  const back = dx * rx + dy * ry;
  if (back < 0 && out + back < out * 0.1) {
    const k = (-0.9 * out) / back;
    dx *= k;
    dy *= k;
  }
  streakTo.x = sx + dx;
  streakTo.y = sy + dy;
}

/** DUST LIGHT: the suns near enough the camera to light its dust this frame, at most `LIT_MOST` (which, where, how far, colour). */
const LIT_MOST = 6;
const lit = { k: new Int32Array(LIT_MOST), x: new Float64Array(LIT_MOST), y: new Float64Array(LIT_MOST), z: new Float64Array(LIT_MOST), r: new Float64Array(LIT_MOST), edge: new Float64Array(LIT_MOST), colour: new Uint32Array(LIT_MOST), count: 0 };
const litAt: Vec = { x: 0, y: 0, z: 0 };

/**
 * The near dust: specks in a box round the camera that fly past as it moves, streaking back along their way the faster it
 * goes (as long as WARP says). Only in RUSH and while drifting fast enough to show; DUST sets how many. DUST LIGHT (step 4):
 * a speck near a sun takes its colour, more the nearer; 0 leaves every speck white.
 */
export function drawDust(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, trail: number, systems: number, sunColourOf: (k: number) => number): void {
  const { w, h, camera } = state;
  const count = Math.round((num(values, 'dust') / 100) * MOST_DUST);
  const moving = Math.abs(state.velocity);
  if (count === 0 || moving < 1) {
    state.dustX.fill(Number.NaN);
    return;
  }
  const black = pixel(0, 0, 0);
  const white = dye(palette, 'white');
  const half = DUST_BOX / 2;
  // The suns whose light reaches into the dust's box: how far a sun lights is a part of its reach, more with DUST LIGHT.
  const light = num(values, 'dustlight') / 100;
  lit.count = 0;
  if (light > 0) {
    for (let k = 0; k < systems; k += 1) {
      const how = state.sb.how[k];
      if (how === DWARF || gone(state.sb, k)) continue;
      const r = state.systems[k].reach * DUST_LIGHT_REACH * light;
      middleOf(state, k, state.rushing, litAt);
      // (G1: in a system's ruler another sun is that many times as far from the followed one, where the camera's numbers are.)
      if (state.ruler.of >= 0 && k !== state.ruler.of) {
        const f = rulerAt(state, state.ruler.of);
        [litAt.x, litAt.y, litAt.z] = [f.x + (litAt.x - f.x) * state.ruler.g, f.y + (litAt.y - f.y) * state.ruler.g, f.z + (litAt.z - f.z) * state.ruler.g];
      }
      // How far the camera is from the edge of its light (less than nothing: inside it).
      const edge = Math.hypot(litAt.x - camera.x, litAt.y - camera.y, litAt.z - camera.z) - r;
      if (edge > half * 1.8) continue;
      // When the list is full, the sun whose light reaches least far in gives its place to a nearer one (review finding:
      // kept in order of number, the sun being passed was left out in about a quarter of a rush at DUST LIGHT 100).
      let n = lit.count;
      if (n === LIT_MOST) {
        n = 0;
        for (let m = 1; m < LIT_MOST; m += 1) if (lit.edge[m] > lit.edge[n]) n = m;
        if (edge >= lit.edge[n]) continue;
      } else lit.count += 1;
      [lit.k[n], lit.x[n], lit.y[n], lit.z[n], lit.r[n], lit.edge[n], lit.colour[n]] = [k, litAt.x, litAt.y, litAt.z, r, edge, sunColourOf(k)];
    }
  }
  const strength = Math.min(1, light * 1.6);
  // Specks show as the speed builds: barely while drifting, bright in a rush.
  const shown = Math.min(1, moving / 40);
  const jumped = Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) > half;
  for (let n = 0; n < count; n += 1) {
    const rx = wrap(state.dust[n * 3] - camera.x, DUST_BOX);
    const ry = wrap(state.dust[n * 3 + 1] - camera.y, DUST_BOX);
    const rz = wrap(state.dust[n * 3 + 2] - camera.z, DUST_BOX);
    // Where it was relative to the camera a step ago: if that wrapped to the other side of the box, it has just come round.
    const ox = wrap(state.dust[n * 3] - state.lastCamera.x, DUST_BOX);
    const oy = wrap(state.dust[n * 3 + 1] - state.lastCamera.y, DUST_BOX);
    const oz = wrap(state.dust[n * 3 + 2] - state.lastCamera.z, DUST_BOX);
    const cameBack = jumped || Math.abs(rx - ox) > half || Math.abs(ry - oy) > half || Math.abs(rz - oz) > half;
    project(camera, camera.x + rx, camera.y + ry, camera.z + rz, w, h, where);
    const [lastX, lastY] = [state.dustX[n], state.dustY[n]];
    if (where.depth < NEAR_PLANE * 2 || where.sx < 0 || where.sx >= w || where.sy < 0 || where.sy >= h) {
      state.dustX[n] = Number.NaN;
      continue;
    }
    state.dustX[n] = where.sx;
    state.dustY[n] = where.sy;
    // Brighter near, gone at the box's edge so none pops in.
    let bright = Math.max(0, 1 - where.depth / half) * shown;
    if (bright <= 0.03) continue;
    // Lit by the nearest sun whose light reaches it: its colour, and a little brighter, the nearer the more.
    let tint = white;
    if (lit.count > 0) {
      const [px, py, pz] = [camera.x + rx, camera.y + ry, camera.z + rz];
      let most = 0;
      for (let m = 0; m < lit.count; m += 1) {
        const near = 1 - Math.hypot(px - lit.x[m], py - lit.y[m], pz - lit.z[m]) / lit.r[m];
        if (near > most) [most, tint] = [near, lit.colour[m]];
      }
      if (most > 0) {
        tint = mix(white, tint, strength * Math.min(1, most * 1.5));
        bright = Math.min(1, bright * (1 + most * strength));
      } else tint = white;
    }
    const colour = overPage(black, tint, 0.15 + bright * 0.75);
    if (trail > 0.2 && !cameBack && !Number.isNaN(lastX) && (!state.features.omega || cameFrom(camera, state.lastCamera, camera.x + rx, camera.y + ry, camera.z + rz, w, h, 0, 0))) {
      // (OMEGA: back along the way the camera came, as it faces now, as a sun's streak: the view turning streaks no speck.)
      if (state.features.omega) streakEnd(where.sx, where.sy, came.sx, came.sy, trail, w, h);
      else streakEnd(where.sx, where.sy, lastX, lastY, trail, w, h);
      const [ex, ey] = [streakTo.x, streakTo.y];
      if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 2.5) line(pixels, w, h, where.sx, where.sy, ex, ey, 1, overPage(black, colour, 0.55));
      (globalThis as any).__streak?.('dust', Math.hypot(ex - where.sx, ey - where.sy), Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 2.5);
    }
    dot(pixels, w, h, where.sx, where.sy, where.depth < half * 0.25 ? 2 : 1, colour);
  }
}

/**
 * SKY SOUND's readings (R1205-18), in the meters the page already gets every half second: the wind and the storm where you
 * are (0 to 100, 0 out of the air), the lightning flashes lit so far (a count: the page rolls thunder for each new one) and
 * how close the last one was (100 nearest). Their ids are what `SkySound.tsx` reads.
 */
export function skySoundMeters(state: StarState): Reading[] {
  const { hear } = state;
  return [
    { id: 'sky-wind', label: 'WIND HERE', value: Math.round(hear.wind * 100), most: 100 },
    { id: 'sky-storm', label: 'STORM HERE', value: Math.round(hear.storm * 100), most: 100 },
    { id: 'sky-flashes', label: 'FLASHES', value: hear.flashes, most: Math.max(10, hear.flashes) },
    { id: 'sky-close', label: 'LAST FLASH NEAR', value: Math.round(hear.close * 100), most: 100 },
  ];
}

/** SPACE SOUND's readings (0 to 100): the three voices where the camera is. Their ids are what `SkySound.tsx` reads. */
export function spaceSoundMeters(state: StarState): Reading[] {
  const { space } = state.hear;
  return [
    { id: 'space-wash', label: 'SPACE WASH', value: Math.round(space.wash * 100), most: 100 },
    { id: 'space-hiss', label: 'SPACE HISS', value: Math.round(space.hiss * 100), most: 100 },
    { id: 'space-shimmer', label: 'SPACE SHIMMER', value: Math.round(space.shimmer * 100), most: 100 },
  ];
}
