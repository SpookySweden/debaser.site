import type { Palette } from '../engine';
import { newCaster, type Caster } from './web-cast';
import { strandsIn, type Strands } from './out-seats';
import { strandBy } from './under-strand';
import type { Look } from './web-paint';
import { laidOut, type Cloth, type Net } from './web-net';
import { goneAt, halfOf, holdLeaf, holdNone, join, letGo, sharesOf, slicesOf, THROW, throwRound, throwWoven, type Held } from './web-throw';
import { newWeaveRoom, type WeaveRoom, type Woven } from './web-weave';
import { newRoom, type Room } from './web-zoom';

/**
 * THE WEB AT REST: a picture made of the cloth itself and not of points, by a helper of its own, for exactly the view one rests at. Every piece of cloth is laid over all the cells it covers, so a hollow is a net and no grain, and
 * a rope is woven. It takes a second or two; the page then goes over into it (`web-near.ts`), and at the first move back to its points.
 * What comes back is no picture yet but four numbers a cell, the same as the points lay down when one moves: matter (even matter is 1), heat times matter, and the galaxies' light and that times their dice. The page inks both alike.
 */
export type View = { /** In map widths: the eye's three ways. */ right: readonly number[]; down: readonly number[]; ahead: readonly number[]; lens: number; /** How far off what one looks at is. */ size: number; w: number; h: number; /** How deep one looks (`depthOf`). */ depth: number; /** How finely (1: as at rest). */ fine: number; /** The map's own eye (`under-pane.ts`): it looks straight ahead and never turns. */ square?: boolean; /** No deeper than so is anything lit, before and behind (picture widths). */ half?: number; /** So much of the leaves' own galaxies: the map has its own. */ shine?: number; /** Past the whole map: the map's own patch ends at the block's faces (so far along and across from its middle), and beyond them stands the whole box. */ box?: readonly [number, number]; /** The shape's own end: a ball about this place (map widths). */ ends?: { at: readonly number[]; far: number }; /** One of the map's galaxies: how far off the nearest strand lies is wanted (`under-strand.ts`). */ dot?: { is: number; at: readonly [number, number]; /** In that picture (cells): said by the page as it asks. */ x?: number; y?: number }; /** It is to be inked as well, for that minute of the hour and in those dyes. */ ink?: { palette: Palette; ground: number; minute: number } };
/** A cloth in a view: which, how wide a picture its depth is made for, where the eye stands from its middle, how far on its way it is, and the ball it is drawn in, or beyond (`ball` less than nothing). */
export type Piece = { id: number; width: number; at: readonly number[]; runs: number; middle: readonly number[]; ball: number; /** Drawn in a box and not a ball: so far along and across, whatever its depth (map widths). */ box?: readonly [number, number]; /** The shape's own end: about which place, and how far from it (map widths). */ ends?: { at: readonly number[]; far: number }; /** Of what has so much heat half still shows as thread (`toward-haze.ts`); none: all of everything. */ cold?: number; /** What share of the ball's square its rim goes over (none: 0.36). */ rim?: number; /** What lies in it is taken out again. */ less?: boolean };
/** `half`: how deep the layer in full light is, before and behind, in widths of the picture. `gap`: a bright galaxy to a cube of even matter so wide (map widths). `shine`: how bright they are, by depth. `finest`: into how many places a width of even matter is cut. */
export const LAYER = { half: 0.1, gap: 1 / 2800, shine: [0, 0, 0, 0, 1.1, 2, 2], finest: 220, less: 0.36, top: 16, most: 28, /** So many places are cut at the most at rest: where rope fills the picture, each piece is hidden among a hundred others and may be coarser. */ places: 7e6 };
/** Between two depths. */
export const byDepth = (list: readonly number[], depth: number): number => {
  const d = Math.max(0, Math.min(list.length - 1, depth));
  const k = Math.min(list.length - 2, Math.floor(d));
  return list[k] + (list[k + 1] - list[k]) * (d - k);
};
/** A galaxy to so much even matter (map widths, one way), where the picture is so wide: from farther off than the fourth depth the few brightest stand for all. */
export const gapOf = (width: number): number => Math.max(LAYER.gap, width / 32);
/** What the kernel is told of an eye. `parent`: how wide a run's parent is (map widths). */
export function toldOf({ right, down, ahead, lens, size, w, h, depth }: View, { at, middle, ball }: Piece, parent: number): Float32Array {
  const width = 2 * lens * size;
  const focal = w / 2 / lens;
  const mass = parent * parent * parent;
  const shine = byDepth(LAYER.shine, depth);
  const gap = gapOf(width);
  // (Even matter in the layer weighs 1 in a cell: the layer's falling off to its ends leaves three quarters of it.)
  return Float32Array.from([...at, ...right, ...down, ...ahead, focal, size * 0.1, size - LAYER.half * width, 1 / (2 * LAYER.half * width), (mass * focal * focal) / (1.5 * LAYER.half * width), shine > 0 ? mass / (gap * gap * gap) : 0, shine, w / 2, h / 2, ...middle, ball]);
}
/**
 * THE DOOR: how a cloth is drawn, behind one name (`docs/lanes/web-fidelity/DOOR.md`). `lay` adds a cloth, as it is seen, to four numbers a cell (`lit`: matter, even matter in the layer being 1; heat times matter; its galaxies' light; that times their dice) and to `far` (how deep in the layer, 0 to 1, times matter).
 * `make`, if there is one, is asked once when a cloth comes, and what it hands back is given to every `lay` of that cloth: whatever is dear and the same from every side belongs there.
 */
export type Seen = { room: Room; /** The net, in the kernel. */ net: number; cloth: Cloth; made: unknown; piece: Piece; view: View; lit: number; far: number };
export type Weaver = { make?: (cloth: Cloth, room: Room, net: number) => unknown; lay: (seen: Seen) => void };
export const WEAVER: { now: Weaver } = { now: { lay: (seen) => layThick(seen) } };
export type StillAsked = { /** The net, told once; a cloth, told once each by a number of its own, and which of them are still wanted. */ net?: Net; cloth?: { id: number; its: Cloth }; live?: readonly number[]; /** Leaves let go: a way of a patch each (`web-hold.ts`). */ goes?: readonly { name: number; way: number; but?: boolean }[]; /** A leaf of a patch, woven (`web-loom.ts`); `stage`: so far that way of it has come (`web-loom.ts`). */ leaf?: { name: number; wide: number; woven: Woven; way: number; stage: number }; /** The pieces are to be drawn of their leaves; how deep each patch lies. */ woven?: readonly number[]; view?: View; /** The cloths in it, the finest first: where it ends the coarser goes on. */ pieces?: readonly Piece[] };
/** How thick matter lies in the thinnest tenth of a picture (doublings over even matter). */
export function thinnest(lit: Float32Array): number {
  const some = new Float32Array(Math.floor(lit.length / 28));
  for (let i = 0; i < some.length; i += 1) some[i] = lit[i * 28];
  some.sort();
  return Math.log2((some[Math.floor(some.length * 0.1)] ?? 0) + 0.02);
}
/** (Such a picture is made some ten times a second.) */
const INKS_EASE = 5;
/** How deep what lies about a cell lies, in shares of all the slices, from their middle: by matter. */
function behindAt(lit: Float32Array, far: Float32Array, w: number, h: number, x: number, y: number): number {
  let [sum, all] = [0, 1e-9];
  for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) {
    const [a, b] = [Math.floor(x) + i, Math.floor(y) + j];
    if (a < 0 || b < 0 || a >= w || b >= h) continue;
    const m = lit[(b * w + a) * 4] ** 2;
    sum += m * (far[b * w + a] - 0.5);
    all += m;
  }
  return sum / all;
}
/** Under the map the inks stay what they are at this depth: deeper ones are dimmed for galaxies of their own, and dimmed gold is olive. */
const INKED = 3.5;
/** (What it was inked from stays here.) */
const NONE = new Float32Array(0);
/** (There are no points in it.) */
const NO_LOOK: Look = { about: [0, 0, 0], open: 1, near: 0, clear: 1e-3, haze: 1, from: 1, cap: 8, cut: null };
export type Strand = { dot: number; off: readonly [number, number]; /** How far behind the plane one looks at it lies (picture widths). */ behind: number };
/** A kernel never gives anything back. So where what lies in it has become so much less than it is large (`spare`, bytes, and `beside`, what a picture needs above the leaves), the leaves that stay move into another, and the old one goes. */
const TIGHT = { spare: 5e7, beside: 4.5e7 };
function tight(store: WeaveRoom, all: readonly Held[]): WeaveRoom {
  const list = all.flatMap(({ leaves }) => leaves).sort((a, b) => a.from - b.from);
  const bytes = list.reduce((sum, leaf) => sum + leaf.bytes, 0);
  if (store.memory.buffer.byteLength < bytes + TIGHT.beside + TIGHT.spare) return store;
  const to = newWeaveRoom(64);
  const at = to.take(bytes + TIGHT.beside);
  to.back(at);
  const [from, into] = [new Uint8Array(store.memory.buffer), new Uint8Array(to.memory.buffer)];
  for (const leaf of list) {
    const place = to.take(leaf.bytes);
    into.set(from.subarray(leaf.from, leaf.from + leaf.bytes), place);
    const by = leaf.from - place;
    for (const name of ['from', 'first', 'balls', 'parts', 'stars'] as const) leaf[name] -= by;
    if (leaf.kept !== null) leaf.kept = { ...leaf.kept, at: leaf.kept.at - by, ids: leaf.kept.ids - by };
  }
  for (const held of all) held.room = to;
  return to;
}
export function makeStills(): (asked: StillAsked) => { lit: Float32Array; far: Float32Array; ms: number; deep?: number; least?: number; ink?: Uint32Array; deeps?: Uint8Array; strand?: Strand | null; strands?: Strands } | null {
  const leaves = new Map<number, { held: Held; there: boolean[] }>();
  /** All leaves lie in it, and above them whatever a picture needs. */
  let store: WeaveRoom | null = null;
  let room: Room | null = null;
  let net = 0;
  let inker: Caster | null = null;
  const cloths = new Map<number, { its: Cloth; made: unknown }>();
  return ({ net: told, cloth, live, goes, leaf, woven, view, pieces = [] }) => {
    // (Only where points and thick cloth are wanted: the woven web has no use for it.)
    if (told !== undefined || cloth !== undefined) room ??= newRoom(1024);
    if (told !== undefined && room !== null) {
      net = room.take(told.at.byteLength);
      new Float32Array(room.memory.buffer, net, told.at.length).set(told.at);
    }
    if (cloth !== undefined && room !== null) cloths.set(cloth.id, { its: cloth.its, made: WEAVER.now.make?.(cloth.its, room, net) });
    if (live !== undefined) for (const id of cloths.keys()) if (!live.includes(id)) cloths.delete(id);
    if (store !== null && (goes !== undefined || (live !== undefined && [...leaves.keys()].some((id) => !live.includes(id))))) {
      const dead = (id: number): boolean => live !== undefined && !live.includes(id);
      const goer = (id: number, way: number): { but?: boolean } | undefined => (goes ?? []).find((it) => it.name === id && it.way === way);
      // (But for its first quarter: every fourth leaf, a whole picture by itself.)
      const gone = (id: number, way: number, rank: number): boolean => dead(id) || (goer(id, way) !== undefined && !(goer(id, way)?.but === true && rank === 0));
      const names = new Map([...leaves].map(([id, { held }]): [Held, number] => [held, id]));
      letGo(store, [...names.keys()], (held, { way, rank }) => gone(names.get(held) as number, way, rank));
      for (const [id, its] of leaves) {
        for (let way = 0; way < 3; way += 1) if (gone(id, way, 1)) [its.there[way], its.held.stage[way]] = gone(id, way, 0) ? [false, -1] : [true, 0];
        if (live !== undefined && !live.includes(id)) leaves.delete(id);
      }
      store = tight(store, [...leaves.values()].map(({ held }) => held));
    }
    if (leaf !== undefined && (live !== undefined || cloths.has(leaf.name))) {
      const its = leaves.get(leaf.name) ?? { held: holdNone(leaf.wide, (store ??= newWeaveRoom(64))), there: [false, false, false] };
      leaves.set(leaf.name, its);
      holdLeaf(its.held, leaf.woven);
      its.held.stage[leaf.way] = leaf.stage;
      its.there[leaf.way] = leaf.stage >= 0;
    }
    if (view !== undefined && woven !== undefined) {
      const t1 = performance.now();
      store ??= newWeaveRoom(64);
      const into = slicesOf(store, view.w, view.h);
      const [bright, off] = [new Float32Array(view.w * view.h * 4), new Float32Array(view.w * view.h)];
      const width = 2 * view.lens * view.size;
      const deep = 2 * Math.max(THROW.half, ...pieces.map((piece, i) => halfOf(piece.width, (piece.width / width) * (4 >> Math.max(0, Math.min(...(leaves.get(piece.id)?.held.stage.filter((s) => s >= 0) ?? [2]), 2))), goneAt(view.depth, woven[i]), view.half)));
      pieces.forEach((piece, i) => {
        const its = leaves.get(piece.id);
        const before = leaves.get(pieces[i + 1]?.id ?? -1);
        if (its !== undefined && before !== undefined && its.held.leaves.some((it) => !it.joined)) join(its.held, before.held);
        if (its !== undefined && woven[i] === 0) throwRound(its.held, into, piece, view, sharesOf(view.ahead, its.there, view.depth), deep);
        else if (its !== undefined) throwWoven(its.held, into, piece, view, goneAt(view.depth, woven[i]), sharesOf(view.ahead, its.there, view.depth), deep);
      });
      into.put(bright, off);
      for (let i = 0; i < off.length; i += 1) off[i] = bright[i * 4] > 0 ? off[i] / bright[i * 4] : 0.5;
      const least = thinnest(bright);
      if (view.ink === undefined) return { lit: bright, far: off, ms: performance.now() - t1, deep, least };
      // (Inked here, so that the page has nothing to do but carry it along.)
      inker ??= newCaster(INKS_EASE);
      const { w, h, ink: { palette, ground, minute } } = view;
      const ink = new Uint32Array(w * h);
      const rest = { lit: bright, far: off, w, h, much: 1, by: [0, 0, 1, 1, 0, -w / 2, 0, 1, -h / 2, 0, 0, 0, 1, 1, 0], whole: true, woven: true, least };
      inker.paint(ink, w, h, 0, { at: [0, 0, 0], right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, 1], lens: view.lens }, NO_LOOK, { light: 1 }, palette, ground, minute, 0, Object.assign([], { depth: view.square === true ? Math.min(INKED, view.depth) : view.depth, rests: [rest] }), null);
      const { dot } = view;
      const found = dot?.x === undefined || dot.y === undefined ? null : strandBy(bright, w, h, dot.x, dot.y);
      return { lit: NONE, far: NONE, ms: performance.now() - t1, deep, least, strand: dot === undefined || found === null ? null : { dot: dot.is, off: found, behind: behindAt(bright, off, w, h, (dot.x as number) + found[0], (dot.y as number) + found[1]) * 2 * deep }, ink, deeps: Uint8Array.from(off, (v) => Math.max(0, Math.min(255, v * 255))), /* (Past the map, and at it by that camera: where the map's galaxies have their seats.) */ strands: view.square === false ? strandsIn(bright, w, h) : undefined };
    }
    if (view === undefined || room === null || net === 0 || !cloths.has(pieces[0]?.id ?? -1)) return null;
    const t0 = performance.now();
    const { memory } = room;
    const start = room.mark();
    const cells = view.w * view.h;
    const lit = room.take(cells * 16);
    const far = room.take(cells * 4);
    new Float32Array(memory.buffer, lit, cells * 4).fill(0);
    new Float32Array(memory.buffer, far, cells).fill(0);
    for (const piece of pieces) {
      const its = cloths.get(piece.id);
      if (its !== undefined) WEAVER.now.lay({ room, net, cloth: its.its, made: its.made, piece, view, lit, far });
    }
    const out = new Float32Array(memory.buffer, lit, cells * 4).slice();
    const deep = new Float32Array(memory.buffer, far, cells).slice();
    for (let i = 0; i < cells; i += 1) deep[i] = out[i * 4] > 0 ? deep[i] / out[i * 4] : 0.5;
    room.back(start);
    return { lit: out, far: deep, ms: performance.now() - t0 };
  };
}
/** The cloth of a run itself, every piece between eight dots: what is drawn until another weaver takes its place. */
function layThick({ room, net, cloth: its, piece, view, lit, far }: Seen): void {
  const { run, memory } = room;
  const across = 2 * view.lens * view.size;
  const mark = room.mark();
  const laid = laidOut(room, net, its, piece.width, piece.runs);
  const e = room.take(112);
  new Float32Array(memory.buffer, e, 25).set(toldOf(view, piece, its.d * its.r));
  // How thick it lies about each piece: laid into squares, a 40th of the picture wide.
  const side = 64;
  const cell = (1.6 * across) / side;
  const mesh = room.take(32);
  new Int32Array(memory.buffer, mesh, 4).set([side, side, side, 0]);
  new Float32Array(memory.buffer, mesh + 16, 4).set([...[0, 1, 2].map((c) => piece.at[c] + view.ahead[c] * view.size - (cell * side) / 2), 1 / cell]);
  const thick = room.take(side * side * side * 4);
  const cut = room.take(laid.parents);
  const dots = room.take(its.dots.byteLength);
  new Float32Array(memory.buffer, dots, its.dots.length).set(its.dots);
  const fine = (its.d * its.r * LAYER.finest * view.fine) / across;
  run.laid(mesh, dots, its.dots.length / 4, (its.d / cell) * (its.d / cell) * (its.d / cell), thick);
  const most = LAYER.places * view.fine;
  let by = fine;
  for (let i = 0; i < 4; i += 1) {
    const all = run.sought(laid.carrier, laid.q, laid.parents, e, view.w, view.h, mesh, thick, by, LAYER.less, LAYER.top, cut);
    if (all <= most) break;
    by *= 0.9 * Math.cbrt(most / all);
  }
  run.weft(laid.carrier, laid.q, cut, laid.parents, e, view.w, view.h, lit, far, LAYER.most, fine, LAYER.top);
  room.back(mark);
}
