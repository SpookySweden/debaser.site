/**
 * WHO LIVES WHERE, its water: how high a place stands over the water near it, and how well that water feeds it. The river net (`rivers.ts`) says, once
 * for each of its cells (`waterNet`, at the end of its bake), how high the cell stands over the water it drains to, how many cells away the nearest
 * water is, and how much rain fed it. Its cells are 0.02 radians wide, so a ribbon of green is never read off them: how far a stream is comes from its
 * own bent line, as `riverAt` draws it (`waterAt`). A stream waters its banks from half of RIVER_SHOW's flow, wholly from it.
 * (`rivers.ts`, `tiles.ts` and this file import each other: nothing of theirs may be read while the files load, only inside a function.)
 */
import type { World } from '../planet';
import { DISP, RIVER_SHOW, RIVER_WIDTH, cellAt, meander, nbrOf, type RiverNet } from '../rivers';
import { FA } from '../tiles';
import { smooth, type Water } from './life';

/** How much rain a piece of its land must have had (cells of full rain, the mean of all it drains) for its water to feed anything, and to feed all it can: a river from wet hills is a river still in the desert. */
export const FED_NONE = 0.02;
export const FED_FULL = 0.2;
/**
 * How far a stream waters (radians from its middle): so much and so many of its widths, less the worse it is fed, and never farther than the nine cells
 * asked can tell: a ribbon along a brook, a broad wood along a great river (the coordinator, 2026-12-23). Ground that rises from it is as good as farther off.
 */
export const REACH = 0.0008;
export const REACH_WIDTHS = 4;
export const REACH_MOST = 0.0115;
export const RISE = 0.1;
/** Of that way, trees' roots find water on the near part, and only grass on the rest: a real step of it between the wood and the bare ground. */
const WOOD_TO = 0.65;
const GRASS = 0.28;
export const across = (far: number): number => (1 - GRASS) * (1 - smooth(WOOD_TO - 0.2, WOOD_TO, far)) + GRASS * (1 - smooth(0.85, 1, far));
/** A place this high over its water has nothing of it. */
const UP_MOST = 0.1;
/** The bends are read at one fineness however near one looks (as the biome's slope is), so the ribbon stays where it is. */
const BENDS = 0.002;
/** The bends move a stream less than this many cells, and it waters one more. */
const LOOK = 3;

/** The net's three numbers a cell, worked out once its flow is known. */
export function waterNet(net: RiverNet): void {
  const { cells, down, flow, height, filled, lake, order, over, away, fed } = net;
  const land = new Float64Array(net.area);
  for (let n = net.orderN - 1; n >= 0; n -= 1) if (down[order[n]] >= 0) land[down[order[n]]] += land[order[n]];
  // The level of the water each cell drains to, from the lowest up.
  const level = new Float64Array(cells);
  let edge: number[] = [];
  for (let n = 0; n < net.orderN; n += 1) {
    const c = order[n];
    const water = height[c] < 0 || lake[c] === 1 || flow[c] >= RIVER_SHOW / 2;
    level[c] = height[c] < 0 ? 0 : water || down[c] < 0 ? filled[c] : level[down[c]];
    over[c] = Math.max(0, height[c]) - level[c];
    fed[c] = height[c] < 0 ? 0 : water ? smooth(FED_NONE, FED_FULL, flow[c] / land[c]) : down[c] < 0 ? 0 : fed[down[c]];
    away[c] = water ? 0 : 255;
    if (water) edge.push(c);
  }
  for (let far = 1; far <= LOOK && edge.length > 0; far += 1) {
    const next: number[] = [];
    for (const c of edge) for (let d = 0; d < 8; d += 1) {
      const to = net.nbr[c * 8 + d];
      if (to < 0 || away[to] <= far) continue;
      away[to] = far;
      next.push(to);
    }
    edge = next;
  }
}

const HERE: Water = { stream: 0, lake: 0, sea: 0, up: 1, run: () => runHere(), fp: 1 };
const corner = [0, 0, 0, 0];
const share = [0, 0, 0, 0];

/** The water of a place of height `h`, looked at `fp` radians fine; null on a world not grown, or while its rivers are not made. */
export function waterAt(w: World, net: RiverNet | null, x: number, y: number, z: number, h: number, fp: number): Water | null {
  if (!w.grown || net === null || !net.active || !net.baked || h < 0) return null;
  HERE.stream = 0;
  HERE.lake = 0;
  HERE.sea = 0;
  HERE.up = 1;
  HERE.fp = fp;
  AT.net = net;
  AT.x = x;
  AT.y = y;
  AT.z = z;
  const c0 = cellAt(net, x, y, z);
  if (net.away[c0] > LOOK) return HERE;
  // The level of its water and the still water about it, smoothly between the four cells nearest.
  const step = 2 / net.n;
  const u = (FA[1] + 1) / step - ((c0 % net.n) + 0.5);
  const v = (FA[2] + 1) / step - ((((c0 / net.n) | 0) % net.n) + 0.5);
  const sx = u < 0 ? -1 : 1;
  const sy = v < 0 ? -1 : 1;
  const au = Math.min(1, u * sx);
  const av = Math.min(1, v * sy);
  corner[0] = c0;
  corner[1] = nbrOf(net, c0, sx, 0);
  corner[2] = nbrOf(net, c0, 0, sy);
  corner[3] = nbrOf(net, c0, sx, sy);
  share[0] = (1 - au) * (1 - av);
  share[1] = au * (1 - av);
  share[2] = (1 - au) * av;
  share[3] = au * av;
  let level = 0;
  for (let k = 0; k < 4; k += 1) {
    const c = corner[k] < 0 ? c0 : corner[k];
    level += share[k] * (Math.max(0, net.height[c]) - net.over[c]);
    if (net.height[c] < 0) HERE.sea += share[k];
    else if (net.lake[c] === 1) HERE.lake += share[k] * net.fed[c];
  }
  HERE.up = Math.max(0, h - level);
  if (HERE.up >= UP_MOST) return HERE;
  HERE.sea = smooth(0.05, 0.5, HERE.sea);
  HERE.lake = smooth(0.05, 0.5, HERE.lake);
  // The streams: how far the nearest runs, by its own bends.
  meander(net, x, y, z, BENDS);
  const qx = x + DISP[0];
  const qy = y + DISP[1];
  const qz = z + DISP[2];
  const c = cellAt(net, qx, qy, qz);
  for (let k = 0; k < 9; k += 1) {
    const s = k === 0 ? c : net.nbr[c * 8 + k - 1];
    if (s < 0) continue;
    const d = net.down[s];
    if (d < 0 || net.height[s] < 0 || net.fed[s] <= HERE.stream || net.flow[d] < RIVER_SHOW / 2) continue;
    const ax = net.P[s * 3];
    const ay = net.P[s * 3 + 1];
    const az = net.P[s * 3 + 2];
    const ex = net.P[d * 3] - ax;
    const ey = net.P[d * 3 + 1] - ay;
    const ez = net.P[d * 3 + 2] - az;
    let t = ((qx - ax) * ex + (qy - ay) * ey + (qz - az) * ez) / (ex * ex + ey * ey + ez * ez);
    t = t < 0 ? 0 : t > net.tEnd[s] ? net.tEnd[s] : t;
    const f = net.flow[s] + (net.flow[d] - net.flow[s]) * t * t;
    if (f < RIVER_SHOW / 2) continue;
    const rx = qx - ax - t * ex;
    const ry = qy - ay - t * ey;
    const rz = qz - az - t * ez;
    const reach = Math.min(REACH_MOST, REACH + REACH_WIDTHS * RIVER_WIDTH * Math.sqrt(f)) * (0.4 + 0.6 * net.fed[s]);
    const dist = Math.sqrt(rx * rx + ry * ry + rz * rz) + RISE * HERE.up;
    if (dist >= reach) continue;
    // (A ribbon narrower than two samples would be a line of dots: it is left out from so far.)
    const near = net.fed[s] * smooth(RIVER_SHOW / 2, RIVER_SHOW, f) * across(dist / reach) * (1 - smooth(reach * 0.65, reach * 1.3, fp));
    if (near > HERE.stream) HERE.stream = near;
  }
  return HERE;
}

/** The place `waterAt` was last asked about. */
const AT = { net: null as RiverNet | null, x: 0, y: 0, z: 0 };
/**
 * THIRST: how far that place is from the edge of the nearest river, well fed or not (radians; 1: none by it). Not of the thin brooks drawn from low down only: they lie so close that
 * with their banks kept clear too nothing but scraps of the bands was left. From every height the same. (Asked only where a band might stand, so no other ground pays for it.)
 */
function runHere(): number {
  const { net, x, y, z } = AT;
  if (net === null) return 1;
  meander(net, x, y, z, BENDS);
  const qx = x + DISP[0];
  const qy = y + DISP[1];
  const qz = z + DISP[2];
  const c = cellAt(net, qx, qy, qz);
  let run = 1;
  for (let k = 0; k < 9; k += 1) {
    const s = k === 0 ? c : net.nbr[c * 8 + k - 1];
    if (s < 0) continue;
    const d = net.down[s];
    if (d < 0 || net.height[s] < 0 || net.flow[d] < RIVER_SHOW / 2) continue;
    const ax = net.P[s * 3];
    const ay = net.P[s * 3 + 1];
    const az = net.P[s * 3 + 2];
    const ex = net.P[d * 3] - ax;
    const ey = net.P[d * 3 + 1] - ay;
    const ez = net.P[d * 3 + 2] - az;
    let t = ((qx - ax) * ex + (qy - ay) * ey + (qz - az) * ez) / (ex * ex + ey * ey + ez * ez);
    t = t < 0 ? 0 : t > net.tEnd[s] ? net.tEnd[s] : t;
    const f = net.flow[s] + (net.flow[d] - net.flow[s]) * t * t;
    if (f < RIVER_SHOW / 2) continue;
    const rx = qx - ax - t * ex;
    const ry = qy - ay - t * ey;
    const rz = qz - az - t * ez;
    run = Math.min(run, Math.sqrt(rx * rx + ry * ry + rz * rz) - (RIVER_WIDTH / 2) * Math.sqrt(f));
  }
  return run;
}
