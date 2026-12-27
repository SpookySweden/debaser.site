import { BEND, bentBy, levelOf, type Level, type Lies, type Seeker } from './under-bend';
import type { Cloth } from './web-cloth';
import { FINE } from './web-hull';
import { H, W } from './rails';
import { ease, LATTICES } from './web-ripples';

/**
 * ONE MORE ROLL OUT, the web bent to the map: in a flat web a thread needs matter to fall in one way, in space a rope needs two, so the web has gathered twice as far (`GROW`) and its ropes lie some cells beside
 * the map's. THE BEND IS INTO THE ROPE'S (`under-bend.ts`, its first level: the whole map's): a smooth field over places that brings the threads under the galaxies that stand on them; whole at the map's plane,
 * nothing from `DEEP` on. It is asked for with every moment, and laid on the cloth itself: so its points, and the galaxies the web has of its own, all go by it.
 */
/** How deep it reaches, and how far outside the block it has died away (map widths): beside the map lies another web than the map shown again. */
const DEEP = 0.12;
const BESIDE = 0.1;
/** The layer a galaxy looks for its thread in: squares each way. */
const LAYER = { dim: [512, 256, 32] as const, cell: 1 / 512, many: 4 };
/** Out here this one level is all there is, so it looks farther than theirs and may take all of what cloth may be drawn: how far off a thread may lie and how wide the ways are run together, round by round (cells at 600 to a map). One seeker in so many: they stand close. */
const ALONE = { rounds: [[16, 26], [12, 16], [9, 10], [7, 6]] as const, steep: BEND.steep, every: 5 };
/** Found anew once the hour has run on by so many minutes: threads and galaxies go their ways slowly. */
export const HOLDS = 2;
/** How crowded one must stand to be on a thread: `under-hairs.ts` has the same rule (`onThreads`). */
const CROWD = { of: 0.7, within: 6 / 600 };

/** Which of the map's galaxies (x, y; NaN: gone) stand on threads. */
function onThreads(map: Float32Array): number[] {
  const { within } = CROWD;
  const [nx, ny] = [Math.floor(W / within), Math.floor(H / within)];
  const boxes: number[][] = Array.from({ length: nx * ny }, () => []);
  const n = map.length / 2;
  const box = (i: number): [number, number] => [Math.min(nx - 1, Math.floor(map[i * 2] / within)), Math.min(ny - 1, Math.floor(map[i * 2 + 1] / within))];
  const all: number[] = [];
  for (let i = 0; i < n; i += 1) {
    if (Number.isNaN(map[i * 2])) continue;
    const [a, b] = box(i);
    boxes[b * nx + a].push(i);
    all.push(i);
  }
  const many = all.map((i) => {
    const [a, b] = box(i);
    let sum = 0;
    for (let v = -1; v <= 1; v += 1) for (let u = -1; u <= 1; u += 1) for (const j of boxes[((b + v + ny) % ny) * nx + ((a + u + nx) % nx)]) {
      const dx = map[j * 2] - map[i * 2];
      const dy = map[j * 2 + 1] - map[i * 2 + 1];
      const [x, y] = [dx - W * Math.round(dx / W), dy - H * Math.round(dy / H)];
      if (x * x + y * y < within * within) sum += 1;
    }
    return sum;
  });
  const least = CROWD.of * ([...many].sort((p, q) => p - q)[many.length >> 1] ?? 0);
  return all.filter((_, k) => many[k] >= least);
}

/** How thick the block's own cloth lies in the layer about the map's plane: single points between its dots, as many to every piece. */
function layerOf(cloth: Cloth): Lies {
  const l = LATTICES[1];
  const { off, far } = cloth.at[1];
  const [nx, ny, nz] = l.dim;
  const { dim: [mx, my, mz], cell, many } = LAYER;
  const at = new Float32Array(mx * my * mz);
  const half = (mz * cell) / 2;
  const to = 1 / FINE;
  const reach = Math.min(nz / 2, Math.ceil(half / l.cell + far) + 1);
  const by = l.cell / cell;
  let seed = 7;
  const dice = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 8) / 16777216;
  };
  const id = new Int32Array(8);
  const p = [0, 0, 0];
  const flat = mx * my;
  for (let z = nz / 2 - reach; z < nz / 2 + reach; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) {
    const first = (z * ny + y) * nx + x;
    if (Math.abs((z - nz / 2 + off[first * 3 + 2] * to) * l.cell) > half + 3 * l.cell) continue;
    for (let q = 0; q < 8; q += 1) id[q] = ((((z + (q >> 2)) % nz) * ny + ((y + ((q >> 1) & 1)) % ny)) * nx + ((x + (q & 1)) % nx)) * 3;
    for (let s = 0; s < many; s += 1) {
      const [u, v, w] = [dice(), dice(), dice()];
      for (let c = 0; c < 3; c += 1) {
        const o = (q: number): number => off[id[q] + c];
        const lo = (o(0) + (o(1) - o(0)) * u) * (1 - v) + (o(2) + (o(3) - o(2)) * u) * v;
        const hi = (o(4) + (o(5) - o(4)) * u) * (1 - v) + (o(6) + (o(7) - o(6)) * u) * v;
        p[c] = (lo + (hi - lo) * w) * to;
      }
      const X = (x + u + p[0]) * by - 0.5;
      const Y = (y + v + p[1]) * by - 0.5;
      const Z = (z - nz / 2 + w + p[2]) * by + mz / 2 - 0.5;
      const c0 = Math.floor(Z);
      if (c0 < 0 || c0 >= mz - 1) continue;
      const [a, b] = [Math.floor(X), Math.floor(Y)];
      const [fu, fv, fw] = [X - a, Y - b, Z - c0];
      for (let q = 0; q < 8; q += 1) at[(c0 + (q >> 2)) * flat + (((b + ((q >> 1) & 1)) % my) + my) % my * mx + (((a + (q & 1)) % mx) + mx) % mx] += (q & 1 ? fu : 1 - fu) * ((q >> 1) & 1 ? fv : 1 - fv) * (q >> 2 ? fw : 1 - fw);
    }
  }
  return { from: [0, 0, -half], cell, dim: LAYER.dim, at, round: true };
}

/** The field for a cloth and the map as it is at that minute. */
export function bendFor(cloth: Cloth, map: Float32Array): Level {
  const seekers: Seeker[] = onThreads(map).filter((_, k) => k % ALONE.every === 0).map((i) => ({ at: [map[i * 2], map[i * 2 + 1], NaN], much: 1 }));
  return levelOf(1, layerOf(cloth), seekers, { from: [0, 0], cell: 1 / 256, nx: 256, ny: 128, round: true, middle: [W / 2, H / 2, 0], deep: DEEP, ball: 0 }, 1, 0.45, ALONE).level;
}

/** The cloth laid by it, in place: every piece by where it has come to. */
export function layBent(cloth: Cloth, level: Level): void {
  const p = [0, 0, 0];
  const was = [0, 0, 0];
  LATTICES.forEach((l, k) => {
    const { off, far } = cloth.at[k];
    const [nx, ny] = l.dim;
    const to = l.cell / FINE;
    // (Only those that can have come near it.)
    const span = (q: 0 | 1 | 2, from: number, till: number): [number, number] => [Math.max(0, Math.floor((from - l.from[q]) / l.cell - far) - 1), Math.min(l.dim[q], Math.ceil((till - l.from[q]) / l.cell + far) + 1)];
    const [[x0, x1], [y0, y1], [z0, z1]] = [span(0, -BESIDE, W + BESIDE), span(1, -BESIDE, H + BESIDE), span(2, -DEEP, DEEP)];
    for (let z = z0; z < z1; z += 1) for (let y = y0; y < y1; y += 1) for (let x = x0, i = ((z * ny + y) * nx + x0) * 3; x < x1; x += 1, i += 3) {
      p[2] = l.from[2] + z * l.cell + off[i + 2] * to;
      if (p[2] >= DEEP || p[2] <= -DEEP) continue;
      p[0] = l.from[0] + x * l.cell + off[i] * to;
      p[1] = l.from[1] + y * l.cell + off[i + 1] * to;
      const out = Math.max(-p[0], p[0] - W, -p[1], p[1] - H, 0);
      if (out >= BESIDE) continue;
      for (let c = 0; c < 3; c += 1) was[c] = p[c];
      bentBy(level, p);
      const much = (out === 0 ? 1 : 1 - ease(out / BESIDE)) / to;
      for (let c = 0; c < 3; c += 1) off[i + c] = Math.max(-32768, Math.min(32767, Math.round(off[i + c] + (p[c] - was[c]) * much)));
    }
  });
}
