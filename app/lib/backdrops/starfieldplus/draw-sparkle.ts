/**
 * OMEGA's picture, 4b, THE SPARKLE (`cyclical/sparkle.ts` says which points, where and how bright): soft blue-white points along the arms and now
 * and then a white prick, over the galaxy's gas and under its suns, so none ever lies on a sun you can go to. Far cells: AFTERGLOW and the eye
 * leave them as they are. A sky nobody has given a sparkle (STARFIELDPLUS's own) is drawn dot for dot as it was.
 */
import { dye, mix } from '../engine';
import { looking, sunInk } from '../seeing/looking';
import { BODY_NEAR, BODY_SHARE, BODY_WHOLE } from './body';
import { farCells } from './draw-lists';
import type { DrawGas } from './draw-gas';
import { farNow } from './faraway';
import { bendPoint, grand, spot as bent } from './grand';
import { throughNebulae } from './nebula/live';
import { settled } from './portrait';
import { farCell } from './stages';
import type { StarState } from './state';
import { NEAR_PLANE, type Projected, project } from './universe';

/** The points of one moment: where (the galaxy's units), how bright (0 to 1), and whether blue (0) or a white prick (1). */
export type Points = { n: number; readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array; readonly light: Float32Array; readonly white: Float32Array };
/** Asked once a picture for the points there are now (`still`: motion off). */
export type SparkleSource = (still: boolean) => Points | null;
const SOURCES = new WeakMap<StarState, SparkleSource>();
/** Gives a sky its sparkle. */
export const sparkleIn = (state: StarState, source: SparkleSource): void => void SOURCES.set(state, source);

/** How soft a point is: how much of its light the four cells beside it have, and the four at its corners (a prick's: a little more, for a moment). */
const BESIDE = [0.62, 0.66] as const;
const CORNER = [0.26, 0.3] as const;
/** By a star, where the galaxy is a faint river, it goes quiet as the river does. */
const BY_NIGHT = 0.4;
/** From this far out (`StarState.outer.p`) to the far end it goes; and a galaxy with less than so many cells from its middle to its edge has that much fewer points, so they never cover it. */
const GONE_BY = 0.9;
const ROOMY = 80;
/** A place's own number, 0 to 1: the first to go in a small one. */
const own = (x: number, z: number): number => (Math.imul(Math.round(x * 8) ^ Math.imul(Math.round(z * 8), 0x9e3779b1), 0x85ebca6b) >>> 0) / 4294967296;
/** How far a blue point's middle is on the way from the hottest sun's own colour (its rim's) to white. */
const WHITER = 0.6;

const where: Projected = { sx: 0, sy: 0, depth: 0 };
/** What the last picture drew (read by the check and the film). */
export const sparkleSeen = { points: 0, pricks: 0 };

export function drawSparkle(f: DrawGas): void {
  const { state, pixels, palette, w, h, camera, white, rush, wave, still, farGround, starless, clouded } = f;
  sparkleSeen.points = 0;
  sparkleSeen.pricks = 0;
  const source = SOURCES.get(state);
  if (source === undefined || rush || starless || state.portrait === null) return;
  const points = source(still);
  // (On the way out to the web it goes over the last stretch, as the galaxy closes up to the web's small oval.)
  const { p } = state.outer;
  const all = Math.min(1, Math.max(0, (1 - p) / (1 - GONE_BY))) * (1 - BY_NIGHT * farNow.along);
  if (points === null || points.n === 0 || all <= 0) return;
  const layer = looking();
  // (So hot that the eye sees them nearly white.)
  const hot = layer === null ? dye(palette, 'light-blue') : sunInk(layer, palette, 1);
  const middle = mix(hot, white, WHITER);
  const put = (x: number, y: number, ink: number, light: number): void => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const under = pixels[y * w + x];
    farCell(farCells, pixels, w, h, x, y, mix(under === 0 ? farGround : under, ink, light));
  };
  // (None nearer than the galaxy's own faint suns are drawn: `drawBody`.)
  const { sun } = state.outer;
  const near = Math.max(BODY_NEAR, BODY_SHARE * Math.hypot(sun.x - camera.x, sun.y - camera.y, sun.z - camera.z));
  const whole = Math.max(BODY_WHOLE, near * 1.25);
  // How many there is room for, and how much of their rims, by how big the galaxy is on the screen.
  const long = (state.portrait.radius * camera.focal) / Math.max(1, Math.hypot(camera.x, camera.y, camera.z));
  const room = Math.min(1, long / ROOMY);
  const rims = 1 - settled(p);
  for (let i = 0; i < points.n; i += 1) {
    const x = points.x[i];
    const y = points.y[i];
    const z = points.z[i];
    project(camera, x, y, z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    const away = Math.sqrt((x - camera.x) ** 2 + (y - camera.y) ** 2 + (z - camera.z) ** 2);
    if (away <= near) continue;
    const bends = grand.on && wave < 1 && bendPoint(camera, x, y, z, w, h);
    const sx = Math.floor(bends ? bent.x : where.sx);
    const sy = Math.floor(bends ? bent.y : where.sy);
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const light = points.light[i] * all * Math.min(1, (away - near) / (whole - near)) * (points.white[i] > 0 || room >= 1 ? 1 : Math.min(1, Math.max(0, (room * 1.15 - own(x, z)) / 0.15)));
    if (light <= 0) continue;
    // (NEBULAE: a cloud before it hides it as it hides a sun.)
    const seen = clouded ? light * throughNebulae(state, w, h, where.sx, where.sy, away) : light;
    if (seen <= 0) continue;
    const kind = points.white[i] > 0 ? 1 : 0;
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) put(sx + dx, sy + dy, kind === 1 ? white : dx === 0 && dy === 0 ? middle : hot, seen * (dx === 0 && dy === 0 ? 1 : dx === 0 || dy === 0 ? BESIDE[kind] : CORNER[kind]) * (dx === 0 && dy === 0 ? 1 : rims));
    sparkleSeen.points += 1;
    if (kind === 1) sparkleSeen.pricks += 1;
  }
}
