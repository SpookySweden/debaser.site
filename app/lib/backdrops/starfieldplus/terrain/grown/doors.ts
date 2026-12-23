/**
 * THE RIM'S DOORS: where a river of the coarser land runs in over a piece's rim, its water is let in there, once, at the lowest sample of its crossing, and
 * the rim round the door is shut so that it cannot run out again. Everywhere else the rim is open.
 */
import { facePoint } from '../tiles';
import { DX, DY } from './grid';
import { CORE, EDGE, GROWS as N, KEEPS, ON, PAD, WHO, cellAt, onFace, whereIs, whoAt, type Where } from './ball';
import type { Piece, WorldLand } from './pieces';

/** A crossing counts from this much water (our samples of full rain). */
const LEAST = 40;
/** Two crossings this near each other are one door; the rim is shut this far to either side of it. */
const APART = 7;
const SHUT = 3;
/** How far down its river a crossing looks, to see which way it runs (the parent's samples); and to see whether another crossing is the same river. */
const LOOK = [0, 2, 4, 4];
const SAME = 12;

const Q = new Float64Array(3);
const inner = (x: number, y: number): number => Math.min(x, y, N - 1 - x, N - 1 - y);

type Door = { c: number; water: number; from: number; name: number };

/** Water let in (`inflow`, in our samples) and the rim made ready (`out`: 1 where water may leave); how many doors. `at`: our samples on the ball, `g` their height, `cell` a sample's ground (radians squared). */
export function doorsOf(p: Where, world: WorldLand, parents: ReadonlyMap<number, Piece>, at: Float64Array, g: Float32Array, cell: number, inflow: Float64Array, out: Uint8Array): number {
  inflow.fill(0);
  out.fill(0);
  for (let k = 0; k < N; k += 1) out[k] = out[(N - 1) * N + k] = out[k * N] = out[k * N + N - 1] = 1;
  const { l } = p;
  /** The next place down a river of the coarser land: a cell of the net, or a sample of a parent (its name and place in one number); -1 where it ends. */
  const down = (c: number): number => {
    if (l === 1) return world.rec[c];
    const piece = parents.get(Math.floor(c / (KEEPS * KEEPS))) as Piece;
    const v = c % (KEEPS * KEEPS);
    const d = piece.rec[v];
    if (d === 8) return -1;
    const x = (v % KEEPS) + DX[d];
    const y = Math.floor(v / KEEPS) + DY[d];
    return x < 0 || y < 0 || x >= KEEPS || y >= KEEPS ? -1 : c + DX[d] + DY[d] * KEEPS;
  };
  const doors = new Map<number, Door>();
  for (let k = 1; k < N - 1; k += 1) {
    for (let side = 0; side < 4; side += 1) {
      const x = side < 2 ? k : side === 2 ? 1 : N - 2;
      const y = side === 0 ? 1 : side === 1 ? N - 2 : k;
      const c = y * N + x;
      const [qx, qy, qz] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
      let from: number;
      let water: number;
      if (l === 1) {
        from = cellAt(qx, qy, qz);
        water = world.area[from];
        if (world.h[from] <= 0) continue;
      } else {
        whoAt(l - 1, qx, qy, qz);
        const v = Math.round(WHO.y[0]) * KEEPS + Math.round(WHO.x[0]);
        const o = parents.get(WHO.name[0]) as Piece;
        from = WHO.name[0] * KEEPS * KEEPS + v;
        water = o.area[v];
        if (o.h[v] <= 0) continue;
      }
      if (water < LEAST * cell) continue;
      let to = from;
      for (let m = 0; m < LOOK[l]; m += 1) {
        const n = down(to);
        if (n < 0) break;
        to = n;
      }
      if (l === 1) Q.set(world.at.subarray(to * 3, to * 3 + 3));
      else {
        const o = whereIs(Math.floor(to / (KEEPS * KEEPS)));
        const v = to % (KEEPS * KEEPS);
        facePoint(o.f, o.a0 + (((v % KEEPS) - EDGE) / CORE) * o.side, o.b0 + ((Math.floor(v / KEEPS) - EDGE) / CORE) * o.side, Q);
      }
      onFace(p.f, Q[0], Q[1], Q[2]);
      if (inner(((ON[0] - p.a0) / p.side) * CORE + PAD, ((ON[1] - p.b0) / p.side) * CORE + PAD) <= inner(x, y) + 0.5) continue;
      const door = doors.get(from);
      if (door === undefined || g[c] < g[door.c]) doors.set(from, { c, water, from, name: from });
    }
  }
  // (Two samples of one river side by side at the rim are one door, the greater's water; two rivers so near share a door, and both their waters come in.)
  const list = [...doors.values()].sort((a, b) => b.water - a.water || a.c - b.c);
  const open: Door[][] = [];
  const reaches = (a: number, b: number): boolean => {
    for (let m = 0, c = a; m < SAME && c >= 0; m += 1, c = down(c)) if (c === b) return true;
    return false;
  };
  for (const d of list) {
    const x = d.c % N;
    const y = Math.floor(d.c / N);
    const near = open.find(([o]) => Math.max(Math.abs((o.c % N) - x), Math.abs(Math.floor(o.c / N) - y)) < APART);
    if (near === undefined) open.push([d]);
    else if (!near.some((o) => reaches(d.from, o.from) || reaches(o.from, d.from))) near.push(d);
  }
  for (const [d, ...more] of open) {
    inflow[d.c] = d.water / cell;
    for (const m of more) inflow[d.c] += m.water / cell;
    const x = d.c % N;
    const y = Math.floor(d.c / N);
    for (let b = Math.max(0, y - SHUT); b <= Math.min(N - 1, y + SHUT); b += 1) for (let a = Math.max(0, x - SHUT); a <= Math.min(N - 1, x + SHUT); a += 1) out[b * N + a] = 0;
  }
  return open.length;
}
