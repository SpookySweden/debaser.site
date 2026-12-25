/**
 * LAKES BY THE SEAS' BOOK (docs/lanes/seas-that-shrink/): a lake is a small sea whose surface isn't at 0. The grown land has hollows, and rain cut every one of them open: here a few large
 * ones that are paid for stand full to their lip. Paid: the rain on all that drains to it is as much as the sun takes off it, by the strength the sun has on this world's seas (`seas-book.ts`).
 * To the rain such a lake is what the sea is: nothing cuts under its surface, and what is too much runs over its lip and is the river below it.
 *
 * Found once, on the whole world's net (`pieces.ts` `worldSteps`), and kept with it: every piece and every tile asks `lakeAt` for the same shore and the same level, so it has no joints and no height
 * from which it is another. A hollow that isn't paid is cut open, as before. Only with THE SEAS THAT SHRINK on.
 */
import { snoise } from '../noise';
import type { World } from '../planet';
import { faceOf, facePoint, FA } from '../tiles';
import { NET, SIZE, cellAt } from './ball';
import { takesOf } from './seas';
import { wayRound, type Way } from './way';

/** Its surface's side (radians), the least and the most: smaller ones would fill the land with ponds, greater ones are mostly dry basins. How deep it is at the least (heights), how low its lip may lie, and how many a world has. */
const LEAST = 0.05;
const MOST = 0.36;
const DEEP = 0.012;
const LOW = 0.02;
const MANY = 10;
/** Paid for this much of its surface it stands full. */
const STANDS = 0.93;
/** Beside a lake the land keeps the world's own height so many cells far. */
const KEEPS_TO = 4;

/** The whole net with a rim of its neighbours' cells, face by face. */
const RIM = 2;
const WIDE = NET + 2 * RIM;
/** `on`: 1 in a lake; `level` its surface, carried two cells past its shore (0: no lake near). `each`: a lake's cells, its level, what it is paid for each of what it loses, its way out. */
export type Lakes = { on: Float32Array; level: Float32Array; each: { cells: number; level: number; paid: number; out: number; side: number }[] };

/** Straight after `lakesIn`: per cell of the net its lake's level (0: none), and how much a place beside one keeps of the world's own height, 1 in it and by its shore, fading out (a lake lies in the world's own hollow, and hill country is worn lower all round). */
export type Held = { level: Float32Array; keeps: Float32Array };
/** The lakes of a world's own land `h`, before any rain. `way` lent for the work. */
export function lakesIn(w: World, h: Float32Array, heat: Float32Array, wet: Float32Array, size: Float32Array, next: Int32Array, far: Float32Array, rain: Float32Array, way: Way): { lakes: Lakes; held: Held } | null {
  if (w.seas === undefined) return null;
  const cells = h.length;
  wayRound(way, h, next, far, rain);
  const { filled, rec, order } = way;
  const s2 = SIZE[0] * SIZE[0];
  const gets = new Float64Array(cells);
  for (let c = 0; c < cells; c += 1) gets[c] = size[c] * s2 * wet[c] * wet[c];
  for (let k = way.count - 1; k >= 0; k -= 1) if (rec[order[k]] >= 0) gets[rec[order[k]]] += gets[order[k]];
  const of = new Int32Array(cells).fill(-1);
  const found: { at: number[]; level: number; area: number; paid: number; out: number }[] = [];
  for (let c = 0; c < cells; c += 1) {
    if (of[c] >= 0 || h[c] <= 0 || filled[c] - h[c] < 1e-4) continue;
    const at = [c];
    of[c] = found.length;
    let area = 0;
    let takes = 0;
    let deep = 0;
    let level = filled[c];
    let gain = 0;
    let out = -1;
    for (let k = 0; k < at.length; k += 1) {
      const e = at[k];
      area += size[e] * s2;
      takes += size[e] * s2 * takesOf(heat[e]);
      deep = Math.max(deep, filled[e] - h[e]);
      level = Math.min(level, filled[e]);
      if (gets[e] > gain) {
        gain = gets[e];
        out = rec[e];
      }
      for (let d = 0; d < 8; d += 1) {
        const j = next[e * 8 + d];
        if (j < 0 || of[j] >= 0 || h[j] <= 0 || filled[j] - h[j] < 1e-4) continue;
        of[j] = found.length;
        at.push(j);
      }
    }
    const paid = gain / Math.max(1e-9, w.seas.sun * takes);
    const side = Math.sqrt(area);
    found.push({ at, level, area, paid: side >= LEAST && side <= MOST && deep >= DEEP && level >= LOW ? paid : 0, out });
  }
  const kept = found.filter((l) => l.paid >= STANDS).sort((a, b) => b.area - a.area || a.at[0] - b.at[0]).slice(0, MANY);
  if (kept.length === 0) return null;
  const on = new Float32Array(cells);
  const level = new Float32Array(cells);
  for (const l of kept) for (const c of l.at) {
    on[c] = 1;
    level[c] = l.level;
  }
  const held: Held = { level: level.slice(), keeps: on.slice() };
  for (let r = 0; r < KEEPS_TO; r += 1) {
    const was = held.keeps.slice();
    for (let c = 0; c < cells; c += 1) for (let d = 0; d < 8; d += 1) {
      const j = next[c * 8 + d];
      if (j >= 0 && was[j] > 0) held.keeps[c] = Math.max(held.keeps[c], r === 0 ? was[j] : was[j] - 1 / KEEPS_TO);
    }
  }
  for (let r = 0; r < 2; r += 1) {
    const was = level.slice();
    for (let c = 0; c < cells; c += 1) if (was[c] === 0) for (let d = 0; d < 8; d += 1) {
      const j = next[c * 8 + d];
      if (j >= 0 && was[j] > level[c]) level[c] = was[j];
    }
  }
  const out: Lakes = { on: new Float32Array(6 * WIDE * WIDE), level: new Float32Array(6 * WIDE * WIDE), each: kept.map((l) => ({ cells: l.at.length, level: l.level, paid: l.paid, out: l.out, side: Math.sqrt(l.area) })) };
  const P = new Float64Array(3);
  for (let f = 0; f < 6; f += 1) for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    facePoint(f, ((x - RIM + 0.5) / NET) * 2 - 1, ((y - RIM + 0.5) / NET) * 2 - 1, P);
    const c = cellAt(P[0], P[1], P[2]);
    out.on[(f * WIDE + y) * WIDE + x] = on[c];
    out.level[(f * WIDE + y) * WIDE + x] = level[c];
  }
  return { lakes: out, held };
}

/** How ragged a shore is (of a cell's share), and its longest wave (radians). */
const RAGGED = 0.1;
const WAVE = 0.035;
/** Of the last `lakeAt`: how far in from the shore a place is (0 on it, 0.5 and more well inside, under 0 outside), and the lake's level. */
export const LAKE = new Float64Array(2);
/** Whether a lake is in or beside a place; then `LAKE` says. */
export function lakeAt(w: World, lakes: Lakes, x: number, y: number, z: number, fine: number): boolean {
  faceOf(x, y, z);
  const u = ((FA[1] + 1) / 2) * NET - 0.5 + RIM;
  const v = ((FA[2] + 1) / 2) * NET - 0.5 + RIM;
  const i = Math.floor(u + 0.5);
  const j = Math.floor(v + 0.5);
  const o = (FA[0] * WIDE + j) * WIDE + i;
  if (lakes.level[o] === 0) return false;
  LAKE[1] = lakes.level[o];
  const s = u - i;
  const t = v - j;
  const a = [0.5 * (0.5 - s) * (0.5 - s), 0.75 - s * s, 0.5 * (0.5 + s) * (0.5 + s)];
  const b = [0.5 * (0.5 - t) * (0.5 - t), 0.75 - t * t, 0.5 * (0.5 + t) * (0.5 + t)];
  const { on } = lakes;
  let m = 0;
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) m += on[o + (r - 1) * WIDE + c - 1] * a[c] * b[r];
  if (m > 0.02 && m < 0.98) {
    let wave = WAVE;
    let much = RAGGED;
    for (let k = 0; k < 5 && wave > 4 * fine; k += 1) {
      const f = 1 / wave;
      m += much * 4 * m * (1 - m) * snoise(w.hillNoise, x * f + 3.1 * k, y * f - 8.3, z * f + 5.9);
      wave /= 2.3;
      much *= 0.45;
    }
  }
  LAKE[0] = m - 0.5;
  return true;
}
