import { LEAF, type V3 } from './web-leaves';
import type { Piece, View } from './web-still';
import { floats, newWeaveRoom, PARTS, put, putWhole, type WeaveRoom, type Woven } from './web-weave';

/** THE WOVEN WEB, a picture of it: the parts of its leaves (`web-weave.ts`) thrown onto the cells, nothing made anew. `half`: how deep in full light, before and behind (picture widths); it dies away over as much again. `slices`: into so many the layer is cut, and light goes by the square of how thick matter lies in each. `shine`: how bright its galaxies are, by depth. */
export const THROW = { half: 0.2, slices: 8, shine: [0, 0, 0, 0, 0.55, 1.3, 1.3] };

/** A patch's leaves as the helper of the pictures holds them, in a kernel of their own. */
export type Held = { room: WeaveRoom; leaves: { way: number; number: number; count: number; first: number; parts: number; stars: number; many: number }[]; wide: number };
export const holdNone = (wide: number): Held => ({ room: newWeaveRoom(64), leaves: [], wide });
export function holdLeaf({ room, leaves }: Held, { way, number, count, first, parts, stars, many }: Woven): void {
  const p = room.take(parts.byteLength + 16);
  new Uint16Array(room.memory.buffer, p, parts.length).set(parts);
  leaves.push({ way, number, count, many, first: putWhole(room, first), parts: p, stars: put(room, stars) });
}
/** Once a picture and patch: its leaves thrown, ADDED to `lit` and `far` (`web-still.ts`). `shares`: how much each way's leaves count for. */
export function layWoven({ room, leaves, wide: P }: Held, piece: Piece, view: View, lit: Float32Array, far: Float32Array, shares: readonly number[] = [1, 1, 1]): void {
  const { run, take } = room;
  const start = room.mark();
  const { w, h, right, down, ahead, lens, size, depth } = view;
  const width = 2 * lens * size;
  const cells = w * h;
  const L = take((cells + 1) * 16 * THROW.slices);
  const D = take((cells + 1) * 4);
  const F = (): Float32Array => floats(room);
  F().fill(0, L / 4, L / 4 + (cells + 1) * 4 * THROW.slices);
  F().fill(0, D / 4, D / 4 + cells + 1);
  const zoom = P / width;
  const off = (v: V3 | readonly number[]): number => -(v[0] * piece.at[0] + v[1] * piece.at[1] + v[2] * piece.at[2]) / width;
  const e = take(80);
  const { half, slices } = THROW;
  // (Even matter weighs 1 in a cell: a leaf stands for a layer a quarter of its own picture thick, and what is lit is one and a half times twice `half` deep.)
  const gain = (zoom * zoom * zoom) / LEAF.per / (3 * half);
  const shine = THROW.shine[Math.max(0, Math.min(6, Math.round(depth)))];
  for (const leaf of leaves) {
    const share = shares[leaf.way];
    if (share < 0.004) continue;
    F().set([...right.map((v) => v * zoom), off(right), ...down.map((v) => v * zoom), off(down), ...ahead.map((v) => v * zoom), off(ahead) - size / width, size / width, w / 2, h / 2, w, half, gain * share, piece.ball / P, slices], e / 4);
    run.thrown(leaf.parts, leaf.count, leaf.first, PARTS.boxes, PARTS.reach, e, w, h, L, D);
    if (leaf.many > 0 && shine > 0) run.shining(leaf.stars, leaf.many, e, shine * share, w, h, L);
  }
  const [A, B] = [take(cells * 16), take(cells * 4)];
  F().fill(0, A / 4, A / 4 + cells * 4);
  F().fill(0, B / 4, B / 4 + cells);
  run.sliced(L, cells, slices, A, B);
  const f = F();
  for (let i = 0; i < cells * 4; i += 1) lit[i] += f[A / 4 + i] + ((i & 3) > 1 ? f[L / 4 + i] : 0);
  for (let i = 0; i < cells; i += 1) far[i] += f[B / 4 + i];
  room.back(start);
}
