import { nearest } from './web-cloth';
import { LEAF, type V3 } from './web-leaves';
import type { Piece, View } from './web-still';
import { floats, KEEPS, newWeaveRoom, PARTS, put, putWhole, type WeaveRoom, type Woven } from './web-weave';

/**
 * THE WOVEN WEB, a picture of it: the parts of its leaves (`web-weave.ts`) thrown onto the cells, nothing made anew.
 * `half`: how deep in full light, before and behind (picture widths); it dies away over as much again. `slices`: into so many the layer is cut, and light goes by the square of how thick matter lies in each. `shine`: how bright its galaxies are, by depth.
 * `few`: a way's leaves count by this power of how squarely they face the eye, all shares summing to one: along its own plane a leaf would be a false rope. `body`: from the one depth to the other by the softer power, for there one stands before a rope's own body, and one way's leaves alone leave black gaps between its threads (at the third depth the others would only fill the hollows with net). `least`: a smaller share isn't drawn.
 `most`: a leaf is lit as deep as the room it stands for, so one seen from much nearer than its own picture is lit deeper, up to so much: else one would look through between two of them into nothing.
 * `haze`: matter so thick on average takes half the light of what stands in it, over `about` cells to every side in a picture of 430.
 * `comes`: between which depths the many faint galaxies come up after the few bright ones.
 * `sets`: past a depth by so much the finer leaves set out from it, and by so much they have arrived: not before their ball nearly fills the picture, or it would be a window in the middle.
 */
export const THROW = { half: 0.2, /** And at the first depth: there the threads of many leaves behind one another would hide its few great ropes. */ first: 0.1, /** A leaf seen from so much nearer than its parts were cut for is drawn from its dots. */ afresh: 1.6, most: 0.5, haze: 60, /** In a heap only what stands out has its light (`veiled` in weave.c). */ veil: { heap: 25, about: 12, out: 2, least: 0.1 }, about: 4, slices: 8, shine: [0, 0, 0, 0.45, 0.45, 6, 6], comes: [3.8, 4.2], few: 10, body: { few: 4, from: 3, to: 4 }, least: 0.004, sets: [0.5, 1.05] };
/** How far the leaves of depth `k` have gone to their own places, seen from `depth`. */
export function goneAt(depth: number, k: number): number {
  const t = Math.max(0, Math.min(1, (depth - (k - 1 + THROW.sets[0])) / (THROW.sets[1] - THROW.sets[0])));
  return t * t * (3 - 2 * t);
}

type HeldLeaf = { rank: number; stands: number; step: number; way: number; number: number; middle: V3; begins: readonly [number, number]; count: number; first: number; balls: number; parts: number; stars: number; many: number; /** Its dots in the kernel, once it is drawn from them (0: not yet), and which of its squares lies where. */ dots: number; ids: number; /** It knows where it comes from. */ joined: boolean; /** Its dots, for finer ones, and which of its squares lies where. */ kept: { at: Int16Array; ids: Int32Array; begins: readonly [number, number]; nx: number; ny: number } | null };
/** A patch's leaves as the helper of the pictures holds them, in a kernel of their own. `wide`: its picture's width (map widths). */
export type Held = { room: WeaveRoom; leaves: HeldLeaf[]; wide: number; /** How far each way has come (`rankOf` in `web-leaves.ts`): -1 nothing yet. */ stage: [number, number, number] };
export const holdNone = (wide: number): Held => ({ room: newWeaveRoom(64), leaves: [], wide, stage: [-1, -1, -1] });
export function holdLeaf({ room, leaves }: Held, { rank, stands, step, way, number, middle, blocks, begins, kept, count, first, balls, parts, stars }: Woven): void {
  const p = room.take(parts.byteLength + 16);
  new Uint16Array(room.memory.buffer, p, parts.length).set(parts);
  let known: HeldLeaf['kept'] = null;
  if (kept !== null) {
    let [nx, ny] = [0, 0];
    for (let i = 0; i < blocks.length; i += 2) {
      nx = Math.max(nx, blocks[i] - begins[0] + 1);
      ny = Math.max(ny, blocks[i + 1] - begins[1] + 1);
    }
    const ids = new Int32Array(nx * ny).fill(-1);
    for (let i = 0; i < blocks.length; i += 2) ids[(blocks[i + 1] - begins[1]) * nx + blocks[i] - begins[0]] = i / 2;
    known = { at: kept, ids, begins, nx, ny };
  }
  leaves.push({ rank, stands, step, way, number, middle, begins, count, many: stars.length / 8, first: putWhole(room, first), balls: put(room, balls), parts: p, stars: put(room, stars), dots: 0, ids: 0, joined: false, kept: known });
}
/** The leaves of a patch told where they come from, as far as the coarser patch has theirs (`web-weave.ts`): so on the way from depth to depth nothing is there twice. */
export function join({ room, leaves, wide }: Held, before: Held): void {
  for (const leaf of leaves) {
    if (leaf.joined) continue;
    // (Of those there the nearest: it stands for this one's place. And not before they are all there.)
    if (before.stage[leaf.way] < 1) continue;
    const from = before.leaves.filter((it) => it.way === leaf.way).reduce<HeldLeaf | undefined>((best, it) => (best === undefined || Math.abs(4 * it.number - leaf.number + 0.5) < Math.abs(4 * best.number - leaf.number + 0.5) ? it : best), undefined);
    if (from === undefined || from.kept === null) continue;
    const { at, ids, begins, nx, ny } = from.kept;
    const start = room.mark();
    const dots = room.take(at.byteLength + 16);
    new Int16Array(room.memory.buffer, dots, at.length).set(at);
    const off = put(room, from.middle.map((v, c) => nearest(v - leaf.middle[c]) / wide));
    // (Four of its dots to one of those, if both lie as the depth has them, each in the middle of its own square.)
    const per = leaf.step / (4 * from.step);
    const [u0, v0] = [0, 1].map((c) => (leaf.begins[c] * LEAF.side + 0.5) * per - 0.5 - begins[c] * LEAF.side);
    const its = [dots, putWhole(room, ids), nx, ny, KEEPS, per, u0, v0, before.wide / wide, off] as const;
    const { boxes, reach } = PARTS;
    room.run.joined(leaf.parts, leaf.count, leaf.first, boxes * boxes * boxes, reach, leaf.balls, ...its);
    room.run.joinedstars(leaf.stars, leaf.many, ...its);
    room.back(start);
    leaf.joined = true;
  }
}
/** How much each way's leaves count for, for an eye that looks along `ahead`; only of those `there`. */
export function sharesOf(ahead: readonly number[], there: readonly boolean[] = [true, true, true], depth = 1): number[] {
  const { few, from, to } = THROW.body;
  const t = Math.max(0, Math.min(1, (depth - from) / (to - from)));
  const own = [0, 1, 2].map((c) => {
    if (!there[c]) return 0;
    const v = ahead[c] * ahead[c];
    const by = (power: number): number => {
      let p = 1;
      for (let i = 0; i < power / 2; i += 1) p *= v;
      return p;
    };
    return Math.max(1e-9, by(THROW.few) * (1 - t) + by(few) * t);
  });
  const all = own[0] + own[1] + own[2];
  return own.map((v) => (all > 0 ? v / all : 0));
}
/** How deep the leaves of a patch are lit, before and behind (picture widths). `wide`: how wide their own picture is (map widths), `zoom`: that against this one's. Where they still lie on the coarser ones they are lit as those are. */
export function halfOf(wide: number, zoom: number, gone: number): number {
  const at = (z: number, own: number): number => Math.min(THROW.most, (own > 0.5 ? THROW.first : THROW.half) * Math.max(1, z));
  return at(4 * zoom, 4 * wide) * (1 - gone) + at(zoom, wide) * gone;
}
/** Once a picture and patch: its leaves thrown, ADDED to `sliced` (`slicesOf`): so two patches of one picture lie in the same slices. `gone`: how far its parts have gone from the depth before to their own places. */
export function throwWoven({ room, leaves, wide: P, stage }: Held, into: { room: WeaveRoom; at: number }, piece: Pick<Piece, 'at' | 'ball' | 'middle'>, view: View, gone: number, shares: readonly number[], /** The slices reach so far (picture widths). */ reaches = 2 * THROW.half): void {
  const { run, take } = room;
  const { w, h, right, down, ahead, lens, size, depth } = view;
  const width = 2 * lens * size;
  const zoom = P / width;
  const again = (zoom * w) / PARTS.cells > THROW.afresh;
  if (again) for (const leaf of leaves) if (leaf.dots === 0 && leaf.kept !== null) {
    leaf.dots = take(leaf.kept.at.byteLength + 16);
    new Int16Array(room.memory.buffer, leaf.dots, leaf.kept.at.length).set(leaf.kept.at);
    leaf.ids = putWhole(room, leaf.kept.ids);
  }
  const start = room.mark();
  const off = (v: V3 | readonly number[]): number => -(v[0] * piece.at[0] + v[1] * piece.at[1] + v[2] * piece.at[2]) / width;
  const e = take(112);
  const { slices } = THROW;
  const words = (w * h + 1) * 4 * slices;
  const own = room === into.room;
  const lit = own ? into.at : take(words * 4);
  if (!own) floats(room).fill(0, lit / 4, lit / 4 + words);
  const d = Math.max(1, Math.min(THROW.shine.length - 1.001, depth));
  const k = Math.floor(d);
  const shine = THROW.shine[k] + (THROW.shine[k + 1] - THROW.shine[k]) * (d - k);
  const { boxes, reach } = PARTS;
  // (So near that its parts lie farther apart than the cells. And the brightest galaxies are seen from farthest: five doublings of them come between the two depths.)
  // (In a picture of fewer cells every part is laid softly, for in a hollow they lie farther apart still.)
  const soft = view.fine === 0 ? 1 : Math.min(3, Math.floor(((zoom * w) / PARTS.cells) * 0.62));
  // (In a picture of fewer cells each would light a whole patch: there all are fainter.)
  const thin = Math.min(1, (w / (1.12 * 384)) * (w / (1.12 * 384)));
  const [low, high] = THROW.comes;
  const upto = depth >= high ? 1e9 : Math.exp(-3.4657 * ((high - depth) / (high - low)));
  for (const leaf of leaves) {
    const share = shares[leaf.way];
    if (share < THROW.least || leaf.rank > stage[leaf.way]) continue;
    const went = leaf.joined ? gone : 1;
    // (Even matter weighs 1 in a cell: a leaf stands for a layer a quarter of its own picture thick, or for as many of those as aren't there yet, and what is lit is one and a half times twice `half` deep.)
    const more = 4 >> stage[leaf.way];
    const stands = more * leaf.stands;
    const half = halfOf(P, zoom * more, went);
    const gain = (zoom * zoom * zoom * stands) / LEAF.per / (3 * half);
    floats(room).set([...right.map((v) => v * zoom), off(right), ...down.map((v) => v * zoom), off(down), ...ahead.map((v) => v * zoom), off(ahead) - size / width, size / width, w / 2, h / 2, w, half, gain * share, piece.ball / P, slices, went, soft, ...piece.middle.map((v) => v / P), reaches], e / 4);
    // (Much nearer than it was cut for it is drawn afresh, from its dots.)
    if (again && leaf.kept !== null && leaf.dots > 0) run.afresh(leaf.dots, leaf.ids, leaf.kept.nx, leaf.kept.ny, KEEPS, (leaf.step * leaf.step * leaf.stands) / (LEAF.dots * LEAF.dots), e, w, h, lit);
    else run.glided(leaf.parts, leaf.count, leaf.first, leaf.balls, boxes * boxes * boxes, reach, e, w, h, lit);
    if (leaf.many > 0 && shine > 0) run.starred(leaf.stars, leaf.many, e, shine * share * thin, upto, w, h, lit);
  }
  if (!own) {
    const [from, to] = [floats(room), floats(into.room)];
    for (let i = 0; i < words; i += 1) if (from[lit / 4 + i] !== 0) to[into.at / 4 + i] += from[lit / 4 + i];
  }
  room.back(start);
}
/** The slices of a picture, empty; and put together at last: ADDED to `lit` and `far` (`web-still.ts`). */
export function slicesOf(room: WeaveRoom, w: number, h: number): { room: WeaveRoom; at: number; put: (lit: Float32Array, far: Float32Array) => void } {
  const { slices } = THROW;
  const cells = w * h;
  const start = room.mark();
  const at = room.take((cells + 1) * 16 * slices);
  floats(room).fill(0, at / 4, at / 4 + (cells + 1) * 4 * slices);
  return {
    room,
    at,
    put: (lit, far) => {
      const [a, b, spare] = [room.take(cells * 16), room.take(cells * 4), room.take(cells * 12 + 64)];
      const f = floats(room);
      f.set(lit, a / 4);
      f.set(far, b / 4);
      room.run.sliced(at, cells, slices, a, b);
      if (THROW.veil.heap > 0) room.run.veiled(a, b, w, h, Math.max(2, Math.round((THROW.veil.about * w) / 430)), THROW.veil.heap, THROW.veil.out, THROW.veil.least, spare);
      room.run.hazed(a, b, w, h, Math.max(1, Math.round((THROW.about * w) / 430)), THROW.haze, spare);
      room.run.evened(a, b, w, h, Math.max(2, Math.round((3 * w) / 430)), spare);
      lit.set(f.subarray(a / 4, a / 4 + cells * 4));
      far.set(f.subarray(b / 4, b / 4 + cells));
      room.back(start);
    },
  };
}
