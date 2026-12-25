/**
 * THE RIM'S DOORS: where a river of the coarser land runs in over a piece's rim, its water is let in there, once, on its own bed (`beds.ts` finds the
 * crossings as it draws them), and the rim round the door is shut so that it cannot run out again. Everywhere else the rim is open.
 */
import { GROWS as N } from './ball';
import type { Coarse } from './coarse';

/** The rim is shut this far to either side of a river's door, and of a trickle's. */
const SHUT = 11;
const SHUT_SMALL = 1;
/** How far down a river another crossing may be the same water, come out and in again (the coarser land's samples). */
const SAME = 12;
/** How far a river may run along the rim before it comes in (the same). */
const ALONG = 12;

type Door = { c: number; at: number; river: boolean };
export type Rim = { /** A river's place `c` of the coarser land comes in at our sample `at`. */ in(c: number, at: number, river: boolean): void; doors: Door[]; /** Its bed runs over the rim itself at our sample `at`. */ on(c: number, at: number): void; touched: number[]; /** It leaves the piece over the rim there, having been inside. */ leaves(at: number): void; left: number[] };
export function makeRim(): Rim {
  const doors: Door[] = [];
  const touched: number[] = [];
  const left: number[] = [];
  return { doors, touched, left, leaves: (at) => void left.push(at), on: (c, at) => void touched.push(c, at), in: (c, at, river) => void doors.push({ c, at, river }) };
}

/** Water let in (`inflow`, in our samples of `cell` radians squared) and the rim made ready (`out`: 1 where water may leave: there, and in the sea). How many doors. */
export function openDoors(rim: Rim, land: Coarse, cell: number, inflow: Float64Array, out: Uint8Array, sea: Uint8Array): number {
  inflow.fill(0);
  out.fill(0);
  for (let k = 0; k < N; k += 1) out[k] = out[(N - 1) * N + k] = out[k * N] = out[k * N + N - 1] = 1;
  const shut = (at: number, r: number): void => {
    const x = at % N;
    const y = Math.floor(at / N);
    for (let b = Math.max(0, y - r); b <= Math.min(N - 1, y + r); b += 1) for (let a = Math.max(0, x - r); a <= Math.min(N - 1, x + r); a += 1) out[b * N + a] = 0;
  };
  // (A river may run along the rim before it comes in: its bed there is no way out.)
  const comes = new Set(rim.doors.map((d) => d.c));
  for (let k = 0; k < rim.touched.length; k += 2) {
    for (let m = 0, c = rim.touched[k]; m < ALONG && c >= 0; m += 1, c = land.down(c)) {
      if (!comes.has(c)) continue;
      shut(rim.touched[k + 1], SHUT);
      break;
    }
  }
  // (A river that winds in and out beside the rim brings its water once, where it comes in first: what it had there is taken off what it has at the next.)
  const list = rim.doors.sort((a, b) => land.water(a.c) - land.water(b.c) || a.c - b.c || a.at - b.at);
  const brought = new Map<number, number>();
  for (const d of list) {
    const water = land.water(d.c) - (brought.get(d.c) ?? 0);
    shut(d.at, d.river ? SHUT : SHUT_SMALL);
    if (water <= 0) continue;
    inflow[d.at] += water / cell;
    for (let m = 0, c = land.down(d.c); m < SAME && c >= 0; m += 1, c = land.down(c)) brought.set(c, (brought.get(c) ?? 0) + water);
  }
  // (Where a river runs out its way is open, though it comes in again farther on: shut there, its whole valley was filled like a bath. But not hard by where water comes in.)
  for (const at of rim.left) {
    const x = at % N;
    const y = Math.floor(at / N);
    if (rim.doors.some((d) => d.river && Math.abs((d.at % N) - x) <= SHUT + 2 && Math.abs(Math.floor(d.at / N) - y) <= SHUT + 2)) continue;
    out[at] = 1;
  }
  for (let i = 0; i < N * N; i += 1) if (sea[i] === 1) out[i] = 1;
  return list.filter((d) => d.river).length;
}
