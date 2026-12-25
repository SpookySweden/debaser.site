import { laidOut, type Cloth, type Net } from './web-net';
import { newRoom, type Room } from './web-zoom';

/**
 * THE WEB AT REST: a picture made of the cloth itself and not of points, by a helper of its own, for exactly the view one rests at. Every piece of cloth is laid over all the cells it covers, so a hollow is a net and no grain, and
 * a rope is woven. It takes a second or two; the page then goes over into it (`web-near.ts`), and at the first move back to its points.
 * What comes back is no picture yet but four numbers a cell, the same as the points lay down when one moves: matter (even matter is 1), heat times matter, and the galaxies' light and that times their dice. The page inks both alike.
 */
export type View = { /** In map widths, from the ball's own middle: where the eye stands, and its three ways. */ at: readonly number[]; right: readonly number[]; down: readonly number[]; ahead: readonly number[]; lens: number; /** How far off what one looks at is. */ size: number; w: number; h: number; /** How deep one looks (`depthOf`), and how far on its way the patch is. */ depth: number; runs: number; /** How finely (1: as at rest). */ fine: number };
/** `half`: how deep the layer in full light is, before and behind, in widths of the picture. `gap`: a bright galaxy to a cube of even matter so wide (map widths). `shine`: how bright they are, by depth. `finest`: into how many places a width of even matter is cut. */
export const LAYER = { half: 0.1, gap: 1 / 2000, shine: [0, 0, 0, 0, 0.55, 1.3, 1.3], finest: 220, less: 0.36, top: 16, most: 28 };
/** Between two depths. */
export const byDepth = (list: readonly number[], depth: number): number => {
  const d = Math.max(1, Math.min(list.length - 1, depth));
  const k = Math.min(list.length - 2, Math.floor(d));
  return list[k] + (list[k + 1] - list[k]) * (d - k);
};
/** A galaxy to so much even matter (map widths, one way), where the picture is so wide: from farther off than the fourth depth the few brightest stand for all. */
export const gapOf = (width: number): number => Math.max(LAYER.gap, width / 32);
/** What the kernel is told of an eye. `parent`: how wide a run's parent is (map widths). */
export function toldOf({ at, right, down, ahead, lens, size, w, h, depth }: View, parent: number): Float32Array {
  const width = 2 * lens * size;
  const focal = w / 2 / lens;
  const mass = parent * parent * parent;
  const shine = byDepth(LAYER.shine, depth);
  const gap = gapOf(width);
  // (Even matter in the layer weighs 1 in a cell: the layer's falling off to its ends leaves three quarters of it.)
  return Float32Array.from([...at, ...right, ...down, ...ahead, focal, size * 0.1, size - LAYER.half * width, 1 / (2 * LAYER.half * width), (mass * focal * focal) / (1.5 * LAYER.half * width), shine > 0 ? mass / (gap * gap * gap) : 0, shine, w / 2, h / 2]);
}
export type StillAsked = { /** The net, told once; a cloth, told once each by a number of its own, and which of them are still wanted. */ net?: Net; cloth?: { id: number; its: Cloth }; live?: readonly number[]; view?: View & { id: number; width: number } };
export function makeStills(): (asked: StillAsked) => { lit: Float32Array; far: Float32Array; ms: number } | null {
  let room: Room | null = null;
  let net = 0;
  const cloths = new Map<number, Cloth>();
  return ({ net: told, cloth, live, view }) => {
    room ??= newRoom(1024);
    if (told !== undefined) {
      net = room.take(told.at.byteLength);
      new Float32Array(room.memory.buffer, net, told.at.length).set(told.at);
    }
    if (cloth !== undefined) cloths.set(cloth.id, cloth.its);
    if (live !== undefined) for (const id of cloths.keys()) if (!live.includes(id)) cloths.delete(id);
    const its = view === undefined ? undefined : cloths.get(view.id);
    if (view === undefined || its === undefined || net === 0) return null;
    const t0 = performance.now();
    const { run, memory } = room;
    const mark = room.mark();
    const laid = laidOut(room, net, its, view.width, view.runs);
    const e = room.take(96);
    new Float32Array(memory.buffer, e, 21).set(toldOf(view, its.d * its.r));
    const across = 2 * view.lens * view.size;
    // How thick it lies about each piece: laid into squares, a 40th of the picture wide.
    const side = 64;
    const cell = (1.6 * across) / side;
    const mesh = room.take(32);
    new Int32Array(memory.buffer, mesh, 4).set([side, side, side, 0]);
    new Float32Array(memory.buffer, mesh + 16, 4).set([...[0, 1, 2].map((c) => view.at[c] + view.ahead[c] * view.size - (cell * side) / 2), 1 / cell]);
    const thick = room.take(side * side * side * 4);
    const cut = room.take(laid.parents);
    const lit = room.take(view.w * view.h * 16);
    const dots = room.take(its.dots.byteLength);
    new Float32Array(memory.buffer, dots, its.dots.length).set(its.dots);
    const fine = (its.d * its.r * LAYER.finest * view.fine) / across;
    run.laid(mesh, dots, its.dots.length / 4, (its.d / cell) * (its.d / cell) * (its.d / cell), thick);
    run.sought(laid.carrier, laid.q, laid.parents, e, view.w, view.h, mesh, thick, fine, LAYER.less, LAYER.top, cut);
    const cells = view.w * view.h;
    const far = room.take(cells * 4);
    new Float32Array(memory.buffer, lit, cells * 4).fill(0);
    new Float32Array(memory.buffer, far, cells).fill(0);
    run.weft(laid.carrier, laid.q, cut, laid.parents, e, view.w, view.h, lit, far, LAYER.most, fine);
    const out = new Float32Array(memory.buffer, lit, cells * 4).slice();
    const deep = new Float32Array(memory.buffer, far, cells).slice();
    for (let i = 0; i < cells; i += 1) deep[i] = out[i * 4] > 0 ? deep[i] / out[i * 4] : 0.5;
    room.back(mark);
    return { lit: out, far: deep, ms: performance.now() - t0 };
  };
}
