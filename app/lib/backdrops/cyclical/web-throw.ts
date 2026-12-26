import { nearest } from './web-cloth';
import { LEAF, perOf, type V3 } from './web-leaves';
import { SIDE } from './web-ripples';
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
export const THROW = {
  /** A part is laid along its thread as far as to the next one: from so many times nearer than it was cut for on, all of the gap at so many, and no longer than so many cells. */
  long: { from: 0.8, to: 1.1, most: 40 }, half: 0.2, /** And at the first depth: there the threads of many leaves behind one another would hide its few great ropes. */ first: 0.1, /** A leaf seen from so much nearer than its parts were cut for begins to be drawn from its dots, and from so much nearer all of it is: by nearness alone, and either way lays the same matter in a cell (`Temp/THE-SEAM/light.cjs`). (It takes a hundred times as long: no sooner than the parts would be grain.) */ afresh: [2.2, 3.2] as readonly [number, number], most: 0.5, haze: 60, /** In a heap only what stands out has its light (`veiled` in weave.c). */ veil: { heap: 25, about: 12, out: 2, least: 0.1 }, about: 4, slices: 8, shine: [0, 0, 0, 0.45, 0.45, 6, 6], /** And those beyond the map. */ beyond: 0.7, /** Over so much (map widths) the map's own cloth goes over into the cloth about it. */ rim: 0.14, comes: [3.8, 4.2], few: 10, body: { few: 4, from: 3, to: 4 }, least: 0.004, sets: [0.5, 1.05] };
/** How far the leaves of depth `k` have gone to their own places, seen from `depth`. */
export function goneAt(depth: number, k: number): number {
  const t = Math.max(0, Math.min(1, (depth - (k - 1 + THROW.sets[0])) / (THROW.sets[1] - THROW.sets[0])));
  return t * t * (3 - 2 * t);
}

export type HeldLeaf = { rank: number; stands: number; step: number; way: number; number: number; /** Leaves to its picture's width. */ per: number; middle: V3; begins: readonly [number, number]; count: number; /** Where it lies in the kernel, all in one piece: from where, how many bytes. */ from: number; bytes: number; first: number; balls: number; parts: number; stars: number; many: number; /** It knows where it comes from. */ joined: boolean; /** Its dots, for finer ones and to be drawn afresh, and which of its squares lies where; null: nothing sets out from it. */ kept: { at: number; dots: number; ids: number; nx: number; ny: number } | null };
/** A patch's leaves as the helper of the pictures holds them, in its kernel: ONE FOR ALL PATCHES, in which the pictures are thrown too, so that nothing is there twice. `wide`: its picture's width (map widths). */
export type Held = { room: WeaveRoom; leaves: HeldLeaf[]; wide: number; /** How far each way has come (`rankOf` in `web-leaves.ts`): -1 nothing yet. */ stage: [number, number, number] };
export const holdNone = (wide: number, room = newWeaveRoom(64)): Held => ({ room, leaves: [], wide, stage: [-1, -1, -1] });
export function holdLeaf({ room, leaves }: Held, { rank, stands, step, way, number, depth, middle, blocks, begins, kept, count, first, balls, parts, stars }: Woven): HeldLeaf {
  const from = room.mark();
  const its = { first: putWhole(room, first), balls: put(room, balls), parts: room.take(parts.byteLength + 16), stars: put(room, stars) };
  new Uint16Array(room.memory.buffer, its.parts, parts.length).set(parts);
  let known: HeldLeaf['kept'] = null;
  if (kept !== null) {
    let [nx, ny] = [0, 0];
    for (let i = 0; i < blocks.length; i += 2) {
      nx = Math.max(nx, blocks[i] - begins[0] + 1);
      ny = Math.max(ny, blocks[i + 1] - begins[1] + 1);
    }
    const ids = new Int32Array(nx * ny).fill(-1);
    for (let i = 0; i < blocks.length; i += 2) ids[(blocks[i + 1] - begins[1]) * nx + blocks[i] - begins[0]] = i / 2;
    const at = room.take(kept.byteLength + 16);
    new Int16Array(room.memory.buffer, at, kept.length).set(kept);
    known = { at, dots: kept.length / 4, ids: putWhole(room, ids), nx, ny };
  }
  const leaf: HeldLeaf = { rank, stands, step, way, number, per: perOf(depth), middle, begins, count, many: stars.length / 8, from, bytes: room.mark() - from, ...its, joined: false, kept: known };
  leaves.push(leaf);
  return leaf;
}
/** A LEAF THAT SETS OUT FROM OTHER PLACES OF ITS OWN, and not from a coarser one: `dots`, the same ones as it keeps, there (`toward-make.ts`: where they lie without the galaxy's pull). Once: every part knows it afterwards, and those dots are let go. */
export function setsOut({ room }: Held, leaf: HeldLeaf, dots: Int16Array): void {
  if (leaf.joined || leaf.kept === null || leaf.kept.dots * 4 !== dots.length) return;
  const { boxes, reach } = PARTS;
  const start = room.mark();
  const at = room.take(dots.byteLength + 16);
  new Int16Array(room.memory.buffer, at, dots.length).set(dots);
  const its = [at, leaf.kept.ids, leaf.kept.nx, leaf.kept.ny, KEEPS, 1, 0, 0, 1, put(room, [0, 0, 0])] as const;
  room.run.joined(leaf.parts, leaf.count, leaf.first, boxes * boxes * boxes, reach, leaf.balls, ...its);
  room.run.joinedstars(leaf.stars, leaf.many, ...its);
  room.back(start);
  leaf.joined = true;
}
/** A leaf's dots as they lie in the kernel (sixteen bits, four to a dot). */
export const dotsOf = ({ room }: Held, { kept }: HeldLeaf): Int16Array => (kept === null ? new Int16Array(0) : new Int16Array(room.memory.buffer, kept.at, kept.dots * 4));
/** LEAVES LET GO (`goes`), of whichever patch in one kernel: the others move together, so that their room is there again. `all`: every patch that has leaves in it; nothing else may lie there. */
export function letGo(room: WeaveRoom, all: readonly Held[], goes: (held: Held, leaf: { way: number; rank: number }) => boolean): void {
  let to = Infinity;
  for (const held of all) for (const leaf of held.leaves) to = Math.min(to, leaf.from);
  if (to === Infinity) return;
  for (const held of all) held.leaves = held.leaves.filter((leaf) => !goes(held, leaf));
  const bytes = new Uint8Array(room.memory.buffer);
  for (const leaf of all.flatMap(({ leaves }) => leaves).sort((a, b) => a.from - b.from)) {
    const by = leaf.from - to;
    if (by > 0) {
      bytes.copyWithin(to, leaf.from, leaf.from + leaf.bytes);
      for (const name of ['from', 'first', 'balls', 'parts', 'stars'] as const) leaf[name] -= by;
      if (leaf.kept !== null) leaf.kept = { ...leaf.kept, at: leaf.kept.at - by, ids: leaf.kept.ids - by };
    }
    to += leaf.bytes;
  }
  room.back(to);
}
/** The leaves of a patch told where they come from, as far as the coarser patch has theirs (`web-weave.ts`): so on the way from depth to depth nothing is there twice. */
export function join({ room, leaves, wide }: Held, before: Held): void {
  // (So many times as wide is the coarser one's picture.)
  const by = before.wide / wide;
  for (const leaf of leaves) {
    if (leaf.joined) continue;
    // (Of those there the nearest: it stands for this one's place. And not before they are all there.)
    if (before.stage[leaf.way] < 1) continue;
    const mine = (leaf.number - 0.5) / leaf.per;
    const offOf = (it: HeldLeaf): number => Math.abs((it.number / it.per) * by - mine);
    const from = before.leaves.filter((it) => it.way === leaf.way).reduce<HeldLeaf | undefined>((best, it) => (best === undefined || offOf(it) < offOf(best) ? it : best), undefined);
    if (from === undefined || from.kept === null) continue;
    const { nx, ny } = from.kept;
    const start = room.mark();
    let { at, ids } = from.kept;
    // (Each in a kernel of its own, as in some benches: laid beside it.)
    if (before.room !== room) {
      const [dots, its] = [dotsOf(before, from), new Int32Array(before.room.memory.buffer, ids, nx * ny)];
      at = room.take(dots.byteLength + 16);
      new Int16Array(room.memory.buffer, at, dots.length).set(dots);
      ids = putWhole(room, its);
    }
    const off = put(room, from.middle.map((v, c) => nearest(v - leaf.middle[c]) / wide));
    // (Four of its dots to one of those, if both lie as the depth has them, each in the middle of its own square.)
    const per = leaf.step / (by * from.step);
    const [u0, v0] = [0, 1].map((c) => (leaf.begins[c] * LEAF.side + 0.5) * per - 0.5 - from.begins[c] * LEAF.side);
    const its = [at, ids, nx, ny, KEEPS, per, u0, v0, before.wide / wide, off] as const;
    const { boxes, reach } = PARTS;
    room.run.joined(leaf.parts, leaf.count, leaf.first, boxes * boxes * boxes, reach, leaf.balls, ...its);
    room.run.joinedstars(leaf.stars, leaf.many, ...its);
    room.back(start);
    leaf.joined = true;
  }
}
/** How much of a patch's leaves is drawn from their dots, by how near they are seen. */
function dotted({ wide }: Held, { w, lens, size }: View): number {
  const near = ((wide / (2 * lens * size)) * w) / PARTS.cells;
  const t = Math.max(0, Math.min(1, (near - THROW.afresh[0]) / (THROW.afresh[1] - THROW.afresh[0])));
  return t * t * (3 - 2 * t);
}
/** THE WHOLE BOX GOES ROUND: thrown again beside itself, wherever that is in the picture and in the shape. */
export function throwRound(held: Held, into: { room: WeaveRoom; at: number }, piece: Piece, view: View, shares: readonly number[], reaches: number): void {
  // (A dot of it is no farther than this from its middle.)
  const far = 0.95 * SIDE;
  const { right, down, ahead, lens, size, w, h } = view;
  const wide = 2 * lens * size;
  // (All of them in the leaves' own kernel, and handed over once, if that is another.)
  const { room } = held;
  const start = room.mark();
  const own = room === into.room;
  const words = (w * h + 1) * 4 * THROW.slices;
  const at0 = own ? into.at : room.take(words * 4);
  if (!own) floats(room).set(floats(into.room).subarray(into.at / 4, into.at / 4 + words), at0 / 4);
  for (let i = 0; i < 27; i += 1) {
    const by = [(i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1].map((v) => v * SIDE);
    const at = piece.at.map((v, c) => v - by[c]);
    const [x, y, z] = [right, down, ahead].map((way) => -(way[0] * at[0] + way[1] * at[1] + way[2] * at[2]));
    if (z + far < 0.05 * size || Math.abs(z - size) - far > 2 * (view.half ?? THROW.most) * wide) continue;
    const near = Math.max(1, (z + far) / size);
    if (Math.abs(x) - far > (wide / 2) * near || Math.abs(y) - far > ((wide / 2) * near * h) / w) continue;
    const ends = piece.ends === undefined ? undefined : { ...piece.ends, at: piece.ends.at.map((v, c) => v - by[c]) };
    if (ends !== undefined && Math.sqrt(ends.at.reduce((sum, v) => sum + v * v, 0)) - far > ends.far) continue;
    throwWoven(held, { room, at: at0 }, { ...piece, at, middle: piece.middle.map((v, c) => v - by[c]), ends }, view, 1, shares, reaches);
  }
  if (!own) floats(into.room).set(floats(room).subarray(at0 / 4, at0 / 4 + words), into.at / 4);
  room.back(start);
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
export function halfOf(wide: number, zoom: number, gone: number, /** No deeper than so. */ most = THROW.most): number {
  const at = (z: number, own: number): number => Math.min(THROW.most, (own > 0.5 ? THROW.first : THROW.half) * Math.max(1, z));
  return Math.min(most, at(4 * zoom, 4 * wide) * (1 - gone) + at(zoom, wide) * gone);
}
/** Once a picture and patch: its leaves thrown, ADDED to `sliced` (`slicesOf`): so two patches of one picture lie in the same slices. `gone`: how far its parts have gone from the depth before to their own places. */
export function throwWoven({ room, leaves, wide: P, stage }: Held, into: { room: WeaveRoom; at: number }, piece: Pick<Piece, 'at' | 'ball' | 'middle' | 'box' | 'ends' | 'cold' | 'rim' | 'less'>, view: View, gone: number, shares: readonly number[], /** The slices reach so far (picture widths). */ reaches = 2 * THROW.half): void {
  const { run, take } = room;
  const { w, h, right, down, ahead, lens, size, depth } = view;
  const width = 2 * lens * size;
  const zoom = P / width;
  const again = dotted({ room, leaves, wide: P, stage }, view);
  const start = room.mark();
  const off = (v: V3 | readonly number[]): number => -(v[0] * piece.at[0] + v[1] * piece.at[1] + v[2] * piece.at[2]) / width;
  const e = take(160);
  const { slices } = THROW;
  const words = (w * h + 1) * 4 * slices;
  const own = room === into.room;
  const lit = own ? into.at : take(words * 4);
  // (Laid on what is there already, and all of it handed back: whole lists copied are far quicker than two of them added.)
  if (!own) floats(room).set(floats(into.room).subarray(into.at / 4, into.at / 4 + words), lit / 4);
  const d = Math.max(1, Math.min(THROW.shine.length - 1.001, depth));
  const k = Math.floor(d);
  const shine = P === SIDE ? THROW.beyond : THROW.shine[k] + (THROW.shine[k + 1] - THROW.shine[k]) * (d - k);
  const { boxes, reach } = PARTS;
  // (So near that its parts lie farther apart than the cells. And the brightest galaxies are seen from farthest: five doublings of them come between the two depths.)
  // (In a picture of fewer cells every part is laid softly, for in a hollow they lie farther apart still.)
  const soft = view.fine === 0 ? 1 : Math.min(3, Math.floor(((zoom * w) / PARTS.cells) * 0.62));
  // (Seen from nearer than it was cut for each part is laid along its thread as far as to the next, by degrees; in a picture of fewer cells always. But never the whole box, whose fine threads are a cell wide and no more: spread over two they would lose their light, and half of them be gone from the shape in the dark.)
  const long = P === SIDE ? 0 : view.fine === 0 ? 1 : Math.max(0, Math.min(1, ((zoom * w) / PARTS.cells - THROW.long.from) / (THROW.long.to - THROW.long.from)));
  // (In a picture of fewer cells each would light a whole patch: there all are fainter.)
  const thin = (view.shine ?? 1) * Math.min(1, (w / (1.12 * 384)) * (w / (1.12 * 384)));
  const [low, high] = THROW.comes;
  const upto = depth >= high || P === SIDE ? 1e9 : Math.exp(-3.4657 * ((high - depth) / (high - low)));
  // (Of the whole box half the leaves will do while one moves: each stands for two.)
  const upTo = (way: number): number => (P === SIDE && view.fine < 1 ? Math.min(1, stage[way]) : stage[way]);
  for (const leaf of leaves) {
    const share = shares[leaf.way];
    if (share < THROW.least || leaf.rank > upTo(leaf.way)) continue;
    const went = leaf.joined ? gone : 1;
    // (Even matter weighs 1 in a cell: a leaf stands for a layer a quarter of its own picture thick, or for as many of those as aren't there yet, and what is lit is one and a half times twice `half` deep.)
    const more = 4 >> upTo(leaf.way);
    const stands = more * leaf.stands;
    const half = halfOf(P, zoom * more, went, view.half);
    const gain = (zoom * zoom * zoom * stands) / leaf.per / (3 * half);
    floats(room).set([...right.map((v) => v * zoom), off(right), ...down.map((v) => v * zoom), off(down), ...ahead.map((v) => v * zoom), off(ahead) - size / width, size / width, w / 2, h / 2, w, half, gain * share * (piece.less === true ? -1 : 1), piece.ball / P, slices, went, soft, ...piece.middle.map((v) => v / P), reaches, piece.cold ?? 0, piece.rim ?? 0, ...(piece.ends === undefined ? [0, 0, 0, 0] : [...piece.ends.at.map((v) => v / P), piece.ends.far / P]), ...(piece.box === undefined ? [0, 0, 1] : [...piece.box, THROW.rim].map((v) => v / P)), long, THROW.long.most, 1 / Math.max(0.05, long), (zoom * w) / PARTS.cells], e / 4);
    // (Much nearer than it was cut for it is drawn afresh, from its dots.)
    // (For how many leaves it stands is in `gain` already: counted here as well, all of it had twice the matter, and every thread was thick and the hollows violet.)
    // (Its dots lie where it ends: on its way there it goes in parts.)
    const some = leaf.kept === null || went < 1 ? 0 : again;
    if (some > 0 && leaf.kept !== null) {
      run.afresh(leaf.kept.at, leaf.kept.ids, leaf.kept.nx, leaf.kept.ny, KEEPS, (some * leaf.step * leaf.step) / (LEAF.dots * LEAF.dots), e, w, h, lit);
    }
    if (some > 0) floats(room)[e / 4 + 17] *= 1 - some;
    if (some < 1) run.glided(leaf.parts, leaf.count, leaf.first, leaf.balls, boxes * boxes * boxes, reach, e, w, h, lit);
    if (leaf.many > 0 && shine > 0) run.starred(leaf.stars, leaf.many, e, shine * share * thin, upto, w, h, lit);
  }
  if (!own) floats(into.room).set(floats(room).subarray(lit / 4, lit / 4 + words), into.at / 4);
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
