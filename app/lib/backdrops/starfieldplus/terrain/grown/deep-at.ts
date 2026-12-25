/**
 * THE LADDER'S LAND AS THE TILES READ IT (`ground.ts` `groundAt`, which calls this through `deep-switch.ts` once COUNTRY has been read): the height and slope of the finest pieces that are kept and that the eye
 * can use, and the river that runs there. Toward a neighbour that is not in yet a finer land goes out again as COUNTRY does. Nothing is grown by asking.
 */
import { UNDER } from '../tiles';
import { ACROSS, CORE, DEEPEST, EDGE, FINEST, KEEPS, SIZE, WHO, faceIn, whereIs, whoAt } from './ball';
import { levelFor } from './ask';
import { METRES, RADIUS, STRETCH, deepSteps, riversOf, type Deep } from './deep';
import { DOOR } from './deep-switch';
import { RUNS, S, UNIT, curve, sayOf, widthOf } from './ground';
import type { Land } from './pieces';
import { facePoint } from '../tiles';

/** A river is told of so many samples to either side; from so much water on one is drawn, at each fineness as COUNTRY has it: so many of its own samples. */
const REACH = 12;
const SQUARE = 8;
const SQUARES = KEEPS / SQUARE;
const DRAWN = ACROSS.map((_, l) => 2.5 * UNIT * (SIZE[l] / SIZE[FINEST]) * (SIZE[l] / SIZE[FINEST]) * RADIUS * RADIUS);
/** How wide a river's channel is (metres) by the root of its water: PIECE.md, 5. */
const CHANNEL = 0.0021;

/** A piece's rivers as lines on the ball, and which of them come near each square of it. */
type Lines = { at: Float64Array; near: number[][] };
const EACH = 7;
const known = new WeakMap<Deep, Lines>();
const P = new Float64Array(3);
function linesOf(land: Land, p: Deep): Lines {
  const had = known.get(p);
  if (had !== undefined) return had;
  const o = whereIs(p.name);
  const r = riversOf(land, p.name);
  const at: number[] = [];
  const near: number[][] = Array.from({ length: SQUARES * SQUARES }, () => []);
  for (let k = 0; k < r.length; k += STRETCH) {
    if (r[k + 6] < DRAWN[o.l]) continue;
    const n = at.length / EACH;
    for (const [u, v] of [[r[k], r[k + 1]], [r[k + 3], r[k + 4]]]) {
      facePoint(o.f, o.a0 + ((u - EDGE) / CORE) * o.side, o.b0 + ((v - EDGE) / CORE) * o.side, P);
      at.push(P[0], P[1], P[2]);
    }
    at.push(r[k + 6]);
    const row = (v: number): number => Math.max(0, Math.min(SQUARES - 1, Math.floor(v / SQUARE)));
    for (let y = row(Math.min(r[k + 1], r[k + 4]) - REACH); y <= row(Math.max(r[k + 1], r[k + 4]) + REACH); y += 1) for (let x = row(Math.min(r[k], r[k + 3]) - REACH); x <= row(Math.max(r[k], r[k + 3]) + REACH); x += 1) near[y * SQUARES + x].push(n);
  }
  const made = { at: Float64Array.from(at), near };
  known.set(p, made);
  return made;
}

/** The river nearest a place in a piece, into `UNDER` 4 and 5. None near: what COUNTRY said of one lies aside of its bed here, and is moved out of the way. */
function riverAt(land: Land, p: Deep, l: number, u: number, v: number, x: number, y: number, z: number): void {
  const { at, near } = linesOf(land, p);
  const list = near[Math.min(SQUARES - 1, Math.floor(v / SQUARE)) * SQUARES + Math.min(SQUARES - 1, Math.floor(u / SQUARE))];
  let best = REACH * SIZE[l];
  let water = 0;
  // (By how far outside its water a place is: beside a great river a brook's line may be nearer.)
  let out = best;
  for (const n of list) {
    const o = n * EACH;
    const [ax, ay, az] = [at[o], at[o + 1], at[o + 2]];
    const [lx, ly, lz] = [at[o + 3] - ax, at[o + 4] - ay, at[o + 5] - az];
    let t = ((x - ax) * lx + (y - ay) * ly + (z - az) * lz) / (lx * lx + ly * ly + lz * lz || 1e-30);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const [ex, ey, ez] = [x - ax - lx * t, y - ay - ly * t, z - az - lz * t];
    const off = Math.sqrt(ex * ex + ey * ey + ez * ez);
    const past = off - channel(at[o + 6]);
    if (past >= out) continue;
    out = past;
    best = off;
    water = at[o + 6];
  }
  if (water > 0) {
    UNDER[4] = best;
    UNDER[5] = channel(water);
    RUNS.broad = widthOf(water / (RADIUS * RADIUS));
  } else {
    if (RUNS.broad === 0) RUNS.broad = UNDER[5];
    if (UNDER[4] < best) UNDER[4] = best;
    if (UNDER[5] > best / 4) UNDER[5] = best / 4;
  }
}
/** Half its channel (radians). */
const channel = (water: number): number => (Math.sqrt(water) * CHANNEL) / 2 / RADIUS;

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
    if (t >= 0.5) riverAt(land, p, l, WHO.x[0], WHO.y[0], x, y, z);
  }
  // (The world's own fine noise is laid on COUNTRY by this number, `tiles.ts` `fineOver`: where the ladder has the say its ground is there already.)
  if (own > 0 && UNDER[6] > 1) UNDER[6] = 1 + (UNDER[6] - 1) * (1 - own);
}

export function openDoor(): void {
  DOOR.steps = deepSteps;
  DOOR.at = deepAt;
}
