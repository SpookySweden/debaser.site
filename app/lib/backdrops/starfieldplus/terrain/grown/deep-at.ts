/**
 * THE LADDER'S LAND AS THE TILES READ IT (`ground.ts` `groundAt`, which calls this through `deep-switch.ts` once COUNTRY has been read): the height and slope of the finest pieces that are kept and that the eye
 * can use, and the river that runs there. Toward a neighbour that is not in yet a finer land goes out again as COUNTRY does. Nothing is grown by asking.
 */
import { UNDER } from '../tiles';
import { ACROSS, CORE, DEEPEST, EDGE, FINEST, KEEPS, SIZE, WHO, faceIn, whereIs, whoAt } from './ball';
import { levelFor } from './ask';
import { METRES, RADIUS, STRETCH, channelOf, deepSteps, riversOf, type Deep } from './deep';
import { DOOR } from './deep-switch';
import { RUNS, S, UNIT, curve, sayOf, widthOf } from './ground';
import type { Land } from './pieces';
import { facePoint } from '../tiles';

/** A river is told of so many samples to either side; from so much water on one is drawn: three times as many samples as COUNTRY asks for, or low down the land were all water. */
const REACH = 9;
/** Half a river's width at the least, in the picture's samples: one with just enough water to be drawn, and one with nine times that. */
const THIN = 0.75;
const THREAD = 1.05;
const SQUARE = 4;
const SQUARES = KEEPS / SQUARE;
const MORE = 3;
const DRAWN = ACROSS.map((_, l) => MORE * 2.5 * UNIT * (SIZE[l] / SIZE[FINEST]) * (SIZE[l] / SIZE[FINEST]) * RADIUS * RADIUS);

/** A piece's rivers as lines, five numbers each: from and to (samples), half the channel (samples); their water; and which of them come near each square of it (from `first[square]` to the next one's in `list`). */
type Lines = { at: Float64Array; water: Float64Array; first: Int32Array; list: Int32Array };
const EACH = 5;
const known = new WeakMap<Deep, Lines>();
const P = new Float64Array(3);
function linesOf(land: Land, p: Deep): Lines {
  const had = known.get(p);
  if (had !== undefined) return had;
  const o = whereIs(p.name);
  // (With five hundred samples of land there may be the five hundred and sixty of full rain that are asked for: fewer are never drawn.)
  const r = riversOf(land, p.name, 500);
  const at: number[] = [];
  const water: number[] = [];
  const near: number[][] = Array.from({ length: SQUARES * SQUARES }, () => []);
  const row = (v: number): number => Math.max(0, Math.min(SQUARES - 1, Math.floor(v / SQUARE)));
  for (let k = 0; k < r.length; k += STRETCH) {
    if (r[k + 6] < DRAWN[o.l]) continue;
    const n = water.length;
    facePoint(o.f, o.a0 + ((r[k] - EDGE) / CORE) * o.side, o.b0 + ((r[k + 1] - EDGE) / CORE) * o.side, P);
    const half = channelOf(land, r[k + 6], P[0], P[1], P[2]) / 2 / RADIUS / SIZE[o.l];
    at.push(r[k], r[k + 1], r[k + 3], r[k + 4], half);
    water.push(r[k + 6]);
    const far = REACH + half;
    for (let y = row(Math.min(r[k + 1], r[k + 4]) - far); y <= row(Math.max(r[k + 1], r[k + 4]) + far); y += 1) for (let x = row(Math.min(r[k], r[k + 3]) - far); x <= row(Math.max(r[k], r[k + 3]) + far); x += 1) near[y * SQUARES + x].push(n);
  }
  const first = new Int32Array(SQUARES * SQUARES + 1);
  near.forEach((l, k) => {
    first[k + 1] = first[k] + l.length;
  });
  const made = { at: Float64Array.from(at), water: Float64Array.from(water), first, list: Int32Array.from(near.flat()) };
  known.set(p, made);
  return made;
}

/** The river nearest a place in a piece, into `UNDER` 4 and 5. None near: what COUNTRY said of one lies aside of its bed here, and is moved out of the way. */
function riverAt(land: Land, p: Deep, l: number, u: number, v: number, x: number, y: number, z: number, wide: number): void {
  const { at, water, first, list } = linesOf(land, p);
  const s = Math.min(SQUARES - 1, Math.floor(v / SQUARE)) * SQUARES + Math.min(SQUARES - 1, Math.floor(u / SQUARE));
  // (By how far outside its water a place is: beside a great river a brook's line may be nearer. In samples: which it is hangs on no more.)
  let out = REACH;
  let its = -1;
  let [cu, cv] = [0, 0];
  for (let k = first[s]; k < first[s + 1]; k += 1) {
    const o = list[k] * EACH;
    const ax = at[o];
    const ay = at[o + 1];
    const lx = at[o + 2] - ax;
    const ly = at[o + 3] - ay;
    let t = ((u - ax) * lx + (v - ay) * ly) / (lx * lx + ly * ly || 1e-12);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = u - ax - lx * t;
    const ey = v - ay - ly * t;
    const far = out + at[o + 4];
    const d2 = ex * ex + ey * ey;
    if (d2 >= far * far) continue;
    out = Math.sqrt(d2) - at[o + 4];
    its = list[k];
    cu = ax + lx * t;
    cv = ay + ly * t;
  }
  if (its >= 0) {
    // (How far, by the ball: over a cube's face samples lie askew.)
    const w = whereIs(p.name);
    facePoint(w.f, w.a0 + ((cu - EDGE) / CORE) * w.side, w.b0 + ((cv - EDGE) / CORE) * w.side, P);
    const [ex, ey, ez] = [x - P[0], y - P[1], z - P[2]];
    UNDER[4] = Math.sqrt(ex * ex + ey * ey + ez * ez);
    // (Seen from so high that its water is under a sample wide it is drawn broader, the more the more water it has: a thread that the samples hit and miss is a row of dots.)
    const much = Math.sqrt(water[its] / DRAWN[l]);
    UNDER[5] = Math.max(at[its * EACH + 4] * SIZE[l], wide * (much >= 3 ? THREAD : THIN + ((THREAD - THIN) * Math.max(0, much - 1)) / 2));
    RUNS.broad = widthOf(water[its] / (RADIUS * RADIUS));
    return;
  }
  const best = REACH * SIZE[l];
  if (RUNS.broad === 0) RUNS.broad = UNDER[5];
  if (UNDER[4] < best) UNDER[4] = best;
  if (UNDER[5] > best / 4) UNDER[5] = best / 4;
}

export function deepAt(land: Land, x: number, y: number, z: number, wide: number): void {
  const kept = land.deep;
  if (kept === undefined || kept.size === 0) return;
  const want = levelFor(wide, DEEPEST);
  let own = 0;
  for (let l = FINEST + 1; l <= DEEPEST && want > l - 1; l += 1) {
    const n = whoAt(l, x, y, z);
    const p = kept.get(WHO.name[0]);
    if (p === undefined) break;
    let t = sayOf(kept, p.name, WHO.x[0] - EDGE, WHO.y[0] - EDGE);
    if (want < l) t *= want - l + 1;
    if (t <= 0) break;
    S[0] = S[1] = S[2] = S[3] = 0;
    let all = 0;
    for (let k = 0; k < n; k += 1) if (kept.has(WHO.name[k])) all += WHO.k[k];
    for (let k = 0; k < n; k += 1) {
      const o = kept.get(WHO.name[k]);
      if (o !== undefined) curve(o.h, 0, KEEPS, WHO.x[k], WHO.y[k], (CORE * ACROSS[l]) / 2, faceIn(o.name), x, y, z, WHO.k[k] / all);
    }
    for (let k = 0; k < 4; k += 1) UNDER[k] += (S[k] / METRES - UNDER[k]) * t;
    if (t > own) own = t;
    if (t >= 0.5) riverAt(land, p, l, WHO.x[0], WHO.y[0], x, y, z, wide);
  }
  // (The world's own fine noise is laid on COUNTRY by this number, `tiles.ts` `fineOver`: where the ladder has the say its ground is there already.)
  if (own > 0 && UNDER[6] > 1) UNDER[6] = 1 + (UNDER[6] - 1) * (1 - own);
}

export function openDoor(): void {
  DOOR.steps = deepSteps;
  DOOR.at = deepAt;
}
