import { D } from './block-fields';
import { HALF_CUT, placesAt, SOFT, type BlockLife } from './block-life';
import { dustAt, type BlockDust } from './block-dust';
import { universeTime } from './cycle';
import { carriedAt, H, LAG, movesAt, W, type Cycle, type HolePlaces } from './rails';

/**
 * CYCLICAL OMEGA's block (`block.ts`), one cut of it taken out: what lies on a plane turned by `a` through (y, z), with everything the map's
 * own drawing asks of a galaxy, a grain of dust or a black hole (`block-cut.ts` makes a map of it). Worked out on the helper thread.
 *
 * A place on a cut: `x` across, `v` along it (down the screen, 0 in the middle), `w` off it, more behind it.
 */
export type Turn = { a: number; y: number; z: number };

const near = (d: number, span: number): number => d - span * Math.round(d / span);

/** Where a place of the block is on a cut: into `VW`, v from -H/2 to H/2 and the nearest w there is of the copies round it. */
export const VW = new Float64Array(2);
export function seatOn(c: number, s: number, turn: Turn, y: number, z: number): void {
  const dy = near(y - turn.y, H);
  const dz = near(z - turn.z, D);
  let [best, off] = [0, Infinity];
  for (let k = 0; k < 4; k += 1) {
    const py = k & 1 ? (dy >= 0 ? dy - H : dy + H) : dy;
    const pz = k & 2 ? (dz >= 0 ? dz - D : dz + D) : dz;
    const v = py * c + pz * s;
    if (v < -H / 2 || v >= H / 2) continue;
    const w = pz * c - py * s;
    if (Math.abs(w) < Math.abs(off)) [best, off] = [v, w];
  }
  VW[0] = best;
  VW[1] = off;
}

/** Whether a galaxy `w` off a cut is on it: within half way over its fading edge. */
export const EDGE_MID = 1 - 0.35 / 2;
export const onIt = (w: number, reach: number): boolean => Math.abs(w) < reach * EDGE_MID;

/** The galaxies on a cut that are not the map's, by box (`cell`): where each is and its life. */
/** (`goX`, `goV`: how fast each goes along the cut, by the growth its rails run on.) */
export type SliceGalaxies = { goX: Float32Array; goV: Float32Array; count: number; x: Float32Array; v: Float32Array; w: Float32Array; cell: Int32Array; kind: Uint8Array; ignite: Float32Array; tau: Float32Array; swallow: Float32Array; owner: Int16Array; by: Uint8Array };
export type SliceDust = { goX: Float32Array; goV: Float32Array; count: number; x: Float32Array; v: Float32Array; owner: Int16Array; swallow: Float32Array; by: Uint8Array };
/** Each hole off the map (in `BlockLife.holes`' order after the map's): x, v, w, its mass now, its birth, its fall, when the edge is at it, and how fast it goes, across and along. */
export const SLICE_HOLE = 9;
export type SliceHoles = { count: number; at: Float32Array; /** What falls into each that is on the cut, sorted: one after another, each from `from[k]` to `from[k + 1]`. */ from: Int32Array; takes: Float32Array };
export type Slice = { /** When it was so. */ f: number; turn: Turn; galaxies: SliceGalaxies; dust: SliceDust; holes: SliceHoles };

type Spots = { count: number; x: Float32Array; y: Float32Array; z: Float32Array };
/** How fast each of those on a cut goes, across and along it, over so much growth; one that is there no more later stands. */
function speeds(on: number[], now: Spots, who: Int32Array, later: Spots | null, whoLater: Int32Array | null, growth: number, c: number, s: number): { goX: Float32Array; goV: Float32Array } {
  const [goX, goV] = [new Float32Array(on.length), new Float32Array(on.length)];
  if (later === null || whoLater === null || !(growth > 1e-9)) return { goX, goV };
  for (let k = 0, j = 0; k < on.length; k += 1) {
    const i = on[k];
    while (j < later.count && whoLater[j] < who[i]) j += 1;
    if (j >= later.count || whoLater[j] !== who[i]) continue;
    goX[k] = near(later.x[j] - now.x[i], W) / growth;
    goV[k] = (near(later.y[j] - now.y[i], H) * c + near(later.z[j] - now.z[i], D) * s) / growth;
  }
  return { goX, goV };
}

export function sliceAt(cycle: Cycle & HolePlaces, life: BlockLife, dust: BlockDust, f: number, turn: Turn, share: number, to = f): Slice {
  const [c, s] = [Math.cos(turn.a), Math.sin(turn.a)];
  // (Where each falls from: the map's own rails take it on from there.)
  const places = placesAt(life, f, share, false);
  const on: number[] = [];
  const [vs, ws]: [number[], number[]] = [[], []];
  for (let i = 0; i < places.count; i += 1) {
    seatOn(c, s, turn, places.y[i], places.z[i]);
    if (!onIt(VW[1], places.reach[i])) continue;
    on.push(i);
    vs.push(VW[0]);
    ws.push(VW[1]);
  }
  const who = Int32Array.from(on, (i) => places.who[i]);
  const [t0, t1] = [universeTime(f), universeTime(to)];
  const later = to > f ? placesAt(life, to, share, false) : null;
  const go = speeds(on, places, places.who, later, later?.who ?? null, carriedAt(life.n, Math.max(0, t1 - LAG)) - carriedAt(life.n, Math.max(0, t0 - LAG)), c, s);
  const galaxies: SliceGalaxies = {
    ...go,
    count: on.length,
    x: Float32Array.from(on, (i) => places.x[i]),
    v: Float32Array.from(vs),
    w: Float32Array.from(ws),
    cell: Int32Array.from(on, (i) => places.cell[i]),
    kind: Uint8Array.from(on, (i) => places.kind[i]),
    ignite: Float32Array.from(who, (i) => life.ignite[i]),
    tau: Float32Array.from(who, (i) => life.tau[i]),
    swallow: Float32Array.from(who, (i) => life.swallow[i]),
    owner: Int16Array.from(who, (i) => life.owner[i]),
    by: Uint8Array.from(who, (i) => life.by[i]),
  };

  const grains = dustAt(cycle, life, dust, f, false);
  const lie: number[] = [];
  const gv: number[] = [];
  for (let i = 0; i < grains.count; i += 1) {
    seatOn(c, s, turn, grains.y[i], grains.z[i]);
    if (Math.abs(VW[1]) >= HALF_CUT) continue;
    lie.push(i);
    gv.push(VW[0]);
  }
  const { x, owner, swallow, by } = grains;
  const laterGrains = to > f ? dustAt(cycle, life, dust, to, false) : null;
  const goDust = speeds(lie, grains, grains.id, laterGrains, laterGrains?.id ?? null, carriedAt(life.n, t1) - carriedAt(life.n, t0), c, s);

  const t = universeTime(f);
  const g = movesAt(life.n, t);
  const at: number[] = [];
  const from = [0];
  const lists: Float32Array[] = [];
  life.holes.forEach((hole, k) => {
    if (hole.known) return;
    const px = hole.x + g * hole.px;
    seatOn(c, s, turn, hole.y + g * hole.py, hole.z + g * hole.pz);
    const list = life.takes[k];
    let taken = 0;
    while (taken < list.length && list[taken] <= t) taken += 1;
    at.push(px - W * Math.floor(px / W), VW[0], VW[1], hole.mass0, hole.born, hole.fall, hole.joins, hole.px, hole.py * c + hole.pz * s);
    const here = Math.abs(VW[1]) < HALF_CUT * (1 + SOFT);
    if (here) lists.push(list);
    from.push(from[from.length - 1] + (here ? list.length : 0));
  });
  const takes = new Float32Array(from[from.length - 1]);
  let end = 0;
  for (const list of lists) {
    takes.set(list, end);
    end += list.length;
  }
  return {
    f,
    turn,
    galaxies,
    dust: { ...goDust, count: lie.length, x: Float32Array.from(lie, (i) => x[i]), v: Float32Array.from(gv), owner: Int16Array.from(lie, (i) => owner[i]), swallow: Float32Array.from(lie, (i) => swallow[i]), by: Uint8Array.from(lie, (i) => by[i]) },
    holes: { count: at.length / SLICE_HOLE, at: Float32Array.from(at), from: Int32Array.from(from), takes },
  };
}
