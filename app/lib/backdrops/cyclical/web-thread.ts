import { DEPTHS, makeHairs, wideOf, type Patch, type Steered } from './web-hairs';
import { chooseCentre, nearest } from './web-cloth';
import { makeList, makeLoom, sentLists, sentOf, takeSent, type Asks, type Looked, type Sent, type Told, type Warp } from './web-loom';
import { CYCLICAL_SEED, hash } from './rails';
import { listsOf } from './web-points';
import { firstOf, makeHalf, makeMoments, makeOnce, type Half, type Made, type Moment } from './web-moment';
import type { Asked } from './web-places';
import { makeCycle } from './rails';
import { beginRipples, makeRipples, MIDDLE, within } from './web-ripples';
import { installSame } from './web-same';
import { lawOf, newRoom, type Law, type Run } from './web-zoom';
import { makeToward, towardLists, type TowardAsked, type TowardStep } from './toward-make';
import { makeUnder, type UnderAsked, type UnderPatch } from './under-hairs';
import type { Strands } from './out-seats';
import { makeStills, type Piece, type StillAsked, type Strand, type View } from './web-still';

/** THE WEB IN DEPTH, made on a thread of its own: one question, one answer. The `new Worker(new URL(...))` line is in `web-boot.ts` and registers here, so that the checks, which compile these files for Node, never meet it. */
export type ToWebThread = { id: number; u: number; n: number; spread: number; minute: number; places?: Asked | null; /** The map's galaxies, for the web to be bent to (`out-bend.ts`). */ map?: Float32Array; /** Only what is made once a cycle is wanted. */ once?: boolean; /** And of that only the first half: what the first cloth is made of. */ first?: boolean; /** That, made. */ made?: Made; /** Strands and hairs are wanted, not a moment (`web-hairs.ts`): the helper that is asked for them does nothing else. */ hairs?: Steered; /** A picture at rest is wanted, or what it needs is told (`web-still.ts`): by a helper that does nothing else either. */ still?: StillAsked; /** A leaf is wanted (`web-loom.ts`) of a patch this helper has made or was sent. */ leaf?: Asks; /** A patch another helper has made, for this one to weave at too; and once a cycle its ripples. */ sent?: Sent; ripples?: { u: number; n: number; first: Float32Array; amp: number }; /** What it makes is to be sent on so. */ share?: boolean; /** Strands for the web that lies under the map (`under-hairs.ts`). */ under?: UnderAsked; /** The same helper, on from there to one galaxy (`toward-make.ts`). */ toward?: TowardAsked; /** Of what is made once a cycle only the block's own ripples are wanted; or, `box`, only those of the whole box, on the first cloth's squares, and the shape's middle. */ block?: boolean; box?: boolean };
export type FromWebThread = { type: 'moment'; id: number; moment: Moment } | { type: 'made'; id: number; made: Made } | { type: 'patch'; id: number; patch: Patch } | { type: 'leaf'; id: number; told: Told } | { type: 'taken'; id: number } | { type: 'still'; id: number; lit: Float32Array | null; far: Float32Array | null; ms: number; deep?: number; least?: number; ink?: Uint32Array; deeps?: Uint8Array; strand?: Strand | null; strands?: Strands } | { type: 'under'; id: number; patch: UnderPatch } | { type: 'toward'; id: number; step: TowardStep } | { type: 'block'; id: number; at: Float32Array; amp: number; centre?: readonly [number, number, number] } | { type: 'failed'; id: number; message: string };

const clothLists = ({ q, dots, on }: NonNullable<Patch['cloth']>): ArrayBuffer[] => [...new Set([q.buffer, dots.buffer, on.buffer])] as ArrayBuffer[];
const leafLists = ({ first, balls, parts, stars, blocks, kept }: NonNullable<Told['woven']>): ArrayBuffer[] => [first, balls, parts, stars, blocks, ...(kept === null ? [] : [kept])].map((list) => list.buffer as ArrayBuffer);
const carried = ({ grains, places, falling, falls }: Moment): ArrayBuffer[] => [...grains.flatMap(listsOf), ...[...(falling ?? []), ...(places === null ? [] : [places.at]), ...(falls === undefined ? [] : [falls])].map((list) => list.buffer as ArrayBuffer)];
/** The helper's side. `own`: this thread is the helper's alone, so its sines may be made everybody's (`web-same.ts`). */
export function makeWebHelper(own = false): (asked: ToWebThread) => { reply: FromWebThread; transfer: ArrayBuffer[] } {
  if (own) installSame();
  const momentOf = makeMoments();
  let patchOf: ReturnType<typeof makeHairs> | null = null;
  let stillOf: ReturnType<typeof makeStills> | null = null;
  let loom: ReturnType<typeof makeLoom> | null = null;
  let name = 0;
  let law: Law | null = null;
  const runs = new Map<number, Run>();
  const nameOf = new WeakMap<Run, number>();
  let warped: Warp | null = null;
  let underOf: ReturnType<typeof makeUnder> | null = null;
  let towardOf: ReturnType<typeof makeToward> | null = null;
  let half: { key: string; its: Half } | null = null;
  /** A patch leaves can be woven of: this helper's own loom has it, and the others are sent it. */
  const told = (its: Omit<Warp, 'name'>): void => {
    warped = { ...its, name };
    loom?.warp(warped);
  };
  const handOn = (patch: Patch, share: boolean): void => {
    const its = warped as Warp | null;
    if (its === null) return;
    if (share) patch.sent = sentOf(its, nameOf.get(its.ground.far) ?? null);
    nameOf.set(its.ground.near, name);
  };
  return ({ id, once, first, hairs, still, leaf, sent, ripples, share, under, toward, block, box, ...asked }): { reply: FromWebThread; transfer: ArrayBuffer[] } => {
    try {
      if (sent !== undefined) {
        // (Another loom's side.)
        loom ??= makeLoom();
        if (ripples !== undefined) law = lawOf(ripples.first, ripples.amp, (k) => hash(CYCLICAL_SEED, 53, ripples.u, ripples.n, k), newRoom(256));
        const its = law === null ? null : takeSent(law, runs, sent);
        while (runs.size > 6) runs.delete(runs.keys().next().value as number);
        if (its !== null) loom.warp(its);
        return { reply: { type: 'taken', id }, transfer: [] };
      }
      if (leaf !== undefined) {
        const told = loom?.next(leaf) ?? { ...leaf, woven: null, many: 0, ranks: [], ms: 0 };
        return { reply: { type: 'leaf', id, told }, transfer: told.woven === null ? [] : leafLists(told.woven) };
      }
      if (box === true) {
        const { coarse, amp } = beginRipples(makeCycle(asked.u, asked.n, { detail: 'low', spread: asked.spread }), false);
        const { middle } = within(() => chooseCentre(coarse));
        return { reply: { type: 'block', id, at: coarse.at[0], amp, centre: middle }, transfer: [coarse.at[0].buffer as ArrayBuffer] };
      }
      if (block === true) {
        const { at, amp } = makeRipples(makeCycle(asked.u, asked.n, { detail: 'low', spread: asked.spread }), { alone: true });
        return { reply: { type: 'block', id, at: at[1], amp }, transfer: [at[1].buffer as ArrayBuffer] };
      }
      if (under !== undefined) {
        loom ??= makeLoom();
        underOf ??= makeUnder(told);
        name = id;
        warped = null;
        const patch = underOf.patch(under);
        handOn(patch, share === true);
        return { reply: { type: 'under', id, patch }, transfer: patch.sent === undefined ? [] : sentLists(patch.sent) };
      }
      if (toward !== undefined) {
        towardOf ??= makeToward(() => underOf?.cloth() ?? null);
        const step = towardOf(toward);
        return { reply: { type: 'toward', id, step }, transfer: towardLists(step) };
      }
      if (still !== undefined) {
        stillOf ??= makeStills();
        const made = stillOf(still);
        return { reply: { type: 'still', id, lit: made?.lit ?? null, far: made?.far ?? null, ms: made?.ms ?? 0, deep: made?.deep, least: made?.least, ink: made?.ink, deeps: made?.deeps, strand: made?.strand, strands: made?.strands }, transfer: made === null ? [] : (made.ink === undefined || made.deeps === undefined ? [made.lit, made.far] : [made.ink, made.deeps, ...(made.strands === undefined ? [] : [made.strands.at])]).map((list) => list.buffer as ArrayBuffer) };
      }
      if (hairs !== undefined) {
        loom ??= makeLoom();
        patchOf ??= makeHairs(told);
        name = id;
        warped = null;
        const patch = patchOf(hairs);
        handOn(patch, share === true);
        return { reply: { type: 'patch', id, patch }, transfer: [...listsOf(patch.grains), ...Object.values(patch.galaxies).map((list) => list.buffer as ArrayBuffer), ...(patch.net === undefined ? [] : [patch.net.at.buffer as ArrayBuffer]), ...(patch.glide === undefined ? [] : [patch.glide.buffer as ArrayBuffer]), ...(patch.cloth === undefined ? [] : clothLists(patch.cloth)), ...(patch.sent === undefined ? [] : sentLists(patch.sent))] };
      }
      if (once === true) {
        const key = `${asked.u} ${asked.n} ${asked.spread}`;
        const its = half?.key === key ? half.its : makeHalf(asked);
        if (first === true) {
          // (Copied, not handed over: the other half is made of it too.)
          half = { key, its };
          return { reply: { type: 'made', id, made: firstOf(its) }, transfer: [] };
        }
        half = null;
        const made = makeOnce(asked, its);
        return { reply: { type: 'made', id, made }, transfer: made.ripples.at.map((list) => list.buffer as ArrayBuffer) };
      }
      const moment = momentOf(asked);
      return { reply: { type: 'moment', id, moment }, transfer: carried(moment) };
    } catch (failure) {
      return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
    }
  };
}

let start: (() => Worker) | null = null;
export const registerWebThread = (make: () => Worker): void => void (start = make);

export type WebHelper = { ask: (asked: Omit<ToWebThread, 'id'>) => void; busy: () => boolean; end: () => void };
/**
 * A helper started, or null where there can be none (yet). WHAT IS MADE ONCE A CYCLE (ripples, centre) IS MADE BY ANOTHER, which is then ended: it needs many great lists for a moment, and Safari
 * lets them lie; ended, all it left behind goes with it, in every browser. The one that stays makes the moments.
 */
export function startWebHelper(heard: (reply: FromWebThread) => void, told: (made: Made) => void = () => undefined, /** A first cloth is wanted as well, as soon as there can be one: heard while the helper is still busy (`Moment.first`). It makes that while the other one goes on with the rest. */ first = false): WebHelper | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let id = 0;
  let out = false;
  let known = '';
  let maker: Worker | null = null;
  const endMaker = (): void => {
    if (maker === null) return;
    maker.onmessage = null;
    maker.onerror = null;
    maker.terminate();
    maker = null;
  };
  const send = (asked: ToWebThread): void => worker.postMessage(asked, asked.made === undefined ? [] : asked.made.ripples.at.map((list) => list.buffer as ArrayBuffer));
  worker.onmessage = (event: MessageEvent<FromWebThread>) => {
    if (event.data.id !== id) return;
    // (After a first cloth the fine one is still to come.)
    out = event.data.type === 'moment' && event.data.moment.first === true;
    if (event.data.type === 'failed') known = '';
    heard(event.data);
  };
  worker.onerror = (event: ErrorEvent) => {
    // (Heard here and not passed on: the sky goes on without it.)
    event.preventDefault?.();
    out = false;
    heard({ type: 'failed', id, message: event.message || 'its file did not load' });
  };
  return {
    ask: (asked) => {
      id += 1;
      out = true;
      const its: ToWebThread = { ...asked, id };
      const key = `${asked.u} ${asked.n} ${asked.spread}`;
      if (key === known || start === null) return send(its);
      known = key;
      endMaker();
      try {
        maker = start();
      } catch {
        // (No second one to be had: the one there is makes it itself.)
        return send(its);
      }
      maker.onmessage = (event: MessageEvent<FromWebThread>) => {
        const { data } = event;
        if (data.type === 'made' && data.made.first === true) {
          maker?.postMessage({ ...its, once: true } satisfies ToWebThread);
          send({ ...its, made: data.made });
          return;
        }
        endMaker();
        if (data.type === 'made') told(data.made);
        send(data.type === 'made' ? { ...its, made: data.made } : its);
      };
      maker.onerror = (event: ErrorEvent) => {
        event.preventDefault?.();
        endMaker();
        send(its);
      };
      maker.postMessage({ ...its, once: true, ...(first ? { first } : {}) } satisfies ToWebThread);
    },
    busy: () => out,
    end: () => {
      endMaker();
      worker.onmessage = null;
      worker.terminate();
    },
  };
}

export type HairsHelper = { ask: (asked: Steered) => void; busy: () => boolean; end: () => void };
type Heard = (made: { lit: Float32Array; far: Float32Array; woven: boolean; /** Its cells: fewer than asked for where the leaves there are can't fill as many. */ w: number; h: number; /** How deep its `far` reaches, before and behind (its widths), and how thick its thinnest tenth is (doublings). */ deep?: number; least?: number; ink?: Uint32Array; deeps?: Uint8Array; strand?: Strand | null; strands?: Strands } | null) => void;
/** Which patches a picture made of the cloth can be asked of, and of whom. */
type Rests = { ask: (pieces: readonly ClothOf[], view: View, heard: Heard) => boolean; /** So many ways of patches have been woven whole: when it goes up, a finer picture can be had. */ turn: () => number; /** Whether a patch can be seen from this way at all by now. */ seen: (patch: Patch, way: number) => boolean; /** Whether all leaves of one of a patch's ways are there: with every fourth alone a knot may be missing. */ whole: (patch: Patch) => boolean };
/** A patch's cloth in a view (`Piece`), before the helper's own names for them. */
export type ClothOf = Omit<Piece, 'id' | 'width'> & { patch: Patch };
const RESTS = new WeakMap<Patch, Rests>();
/** A picture made of patches' cloths, asked for, the finest first; false: its helper is busy, or there is none. */
export const askStill = (pieces: readonly ClothOf[], view: View, heard: Heard): boolean => RESTS.get(pieces[0].patch)?.ask(pieces, view, heard) ?? false;
export const wovenFor = (patch: Patch, way: number): boolean => RESTS.get(patch)?.seen(patch, way) ?? false;
export const wovenTurn = (patch: Patch): number => RESTS.get(patch)?.turn() ?? 0;
export const wovenWhole = (patch: Patch): boolean => RESTS.get(patch)?.whole(patch) ?? false;
/** Leaves turned farther than this from the eye can't stand for the web alone; nor can a patch so much coarser than what one looks at, nor one that ends in the picture: from what one looks at it must reach so far (of the picture's width), with so much of its ball. */
const ENOUGH = { faces: 0.5, coarser: 2.3, reach: 0.45, ball: 0.88 };
/** The helper of the pictures at rest: told of every cloth as it comes, and of the net once. Null where there can be none; one that fails is let go, and the points stand. */
function startRests(looks: (looked: Looked) => void): (Rests & { hold: (patch: Patch, name: number) => void; leaf: (told: Told, stage: number) => void; end: () => void }) | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let id = 0;
  let waits: { id: number; woven: boolean; w: number; h: number; heard: Heard } | null = null;
  let gone = false;
  const names = new WeakMap<Patch, number>();
  /** The last two of each depth: one that comes, and the one it goes over from. */
  let live: { name: number; depth: number; middle: readonly number[]; there: boolean[]; stage: number[] }[] = [];
  let turn = 0;
  const send = (still: StillAsked, lists: ArrayBuffer[] = []): void => worker.postMessage({ id, u: 0, n: 0, spread: 0, minute: 0, still } satisfies ToWebThread, lists);
  worker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
    if (waits === null || data.id !== waits.id) return;
    const { heard, woven, w, h } = waits;
    waits = null;
    heard(data.type === 'still' && data.lit !== null && data.far !== null ? { lit: data.lit, far: data.far, woven, w, h, deep: data.deep, least: data.least, ink: data.ink, deeps: data.deeps, strand: data.strand, strands: data.strands } : null);
  };
  worker.onerror = (event: ErrorEvent) => {
    event.preventDefault?.();
    gone = true;
    waits?.heard(null);
    waits = null;
  };
  return {
    turn: () => turn,
    seen: (patch, way) => live.find((it) => it.name === names.get(patch))?.there[way] === true,
    whole: (patch) => live.find((it) => it.name === names.get(patch))?.stage.some((stage) => stage >= 2) ?? false,
    leaf: ({ name, woven, way }, stage) => {
      const its = live.find((it) => it.name === name);
      if (gone || its === undefined || woven === null) return;
      id += 1;
      send({ live: live.map((it) => it.name), leaf: { name, wide: wideOf(its.depth), woven, way, stage: Math.max(stage, its.stage[way]) } }, leafLists(woven));
      if (stage <= its.stage[way]) return;
      its.stage[way] = stage;
      its.there[way] = true;
      turn += 1;
    },
    hold: (patch, name) => {
      const { net, cloth } = patch;
      delete patch.net;
      delete patch.cloth;
      if (gone) return;
      id += 1;
      names.set(patch, name);
      // (And of those before it the last that is woven: it stands until this one is.)
      const old = live.filter((it) => it.depth === patch.depth);
      const mine = [...new Set([...old.filter((it) => it.there.includes(true)).slice(-1), ...old.slice(-1)]), { name, depth: patch.depth, middle: patch.middle, there: [false, false, false], stage: [-1, -1, -1] }];
      live = [...live.filter((it) => it.depth !== patch.depth), ...mine];
      // (No thick cloth: it is seen by its leaves alone.)
      if (cloth === undefined) return;
      send({ ...(net === undefined ? {} : { net }), cloth: { id: name, its: cloth }, live: live.map((it) => it.name) }, [...clothLists(cloth), ...(net === undefined ? [] : [net.at.buffer as ArrayBuffer])]);
    },
    ask: (asked, view, heard) => {
      looks({ depth: view.depth, ahead: view.ahead, rests: view.fine === 1, square: view.square });
      if (gone || waits !== null || !names.has(asked[0].patch)) return false;
      id += 1;
      // WOVEN, as far as there are leaves: each patch's own or, till they are there, those of the one it took the place of; and till the finest has any, the coarser is all there is.
      const leaves: (Piece & { depth: number; centre: readonly number[] })[] = [];
      for (const { patch, at, runs } of asked) {
        const faces = (there: readonly boolean[]): boolean => there.some((on, c) => on && Math.abs(view.ahead[c]) >= ENOUGH.faces);
        const own = live.find((it) => it.name === names.get(patch));
        const [its] = [own, ...live.filter((it) => it !== own && it.depth === patch.depth).reverse()].filter((it) => it !== undefined && faces(it.there) && it.middle.every((v, c) => Math.abs(nearest(v - patch.middle[c])) < 0.3 * wideOf(patch.depth)));
        if (its === undefined) {
          if (leaves.length > 0) break;
          continue;
        }
        if (leaves.length === 0 && view.depth - its.depth > ENOUGH.coarser) break;
        const off = its.middle.map((v, c) => nearest(v - patch.middle[c]));
        const finer = leaves.at(-1);
        leaves.push({ id: its.name, width: wideOf(its.depth), at: at.map((v, c) => v - off[c]), runs, middle: finer === undefined ? [0, 0, 0] : finer.centre.map((v, c) => nearest(v - its.middle[c])), ball: finer === undefined ? patch.ball : -Math.abs(finer.ball), depth: its.depth, centre: its.middle });
        if (leaves.length === 2) break;
      }
      // (The coarsest must fill the picture.)
      const last = leaves.at(-1);
      if (last !== undefined && last.depth > 0) {
        const off = last.at.map((v, c) => v + view.ahead[c] * view.size);
        if (Math.sqrt(off[0] * off[0] + off[1] * off[1] + off[2] * off[2]) + ENOUGH.reach * 2 * view.lens * view.size > ENOUGH.ball * DEPTHS.ball * wideOf(last.depth)) leaves.length = 0;
      }
      // (Past the whole map: its own patch ends at the block's faces, the whole box stands beyond them, and both end where the shape does.)
      if (last?.depth === 0) for (const it of leaves) {
        const to = (place: readonly number[]): number[] => place.map((v, c) => nearest(v - it.centre[c]));
        if (view.box !== undefined && leaves.length > 1) Object.assign(it, { box: view.box, ball: it === last ? -1 : 1, middle: to(MIDDLE) });
        if (view.ends !== undefined) it.ends = { at: to(view.ends.at), far: view.ends.far };
      }
      // (No leaves, and no thick cloth either: nothing yet.)
      if (leaves.length === 0 && view.square !== undefined) return false;
      const { w, h } = view;
      waits = { id, woven: leaves.length > 0, w, h, heard };
      if (leaves.length > 0) send({ view, woven: leaves.map((it) => it.depth), pieces: leaves });
      else send({ view, pieces: asked.slice(0, view.fine < 1 ? 2 : 3).flatMap(({ patch, ...its }) => (names.has(patch) ? [{ ...its, id: names.get(patch) as number, width: wideOf(patch.depth) }] : [])) });
      return true;
    },
    end: () => {
      gone = true;
      worker.onmessage = null;
      worker.terminate();
    },
  };
}
/** So many looms beside the web's own: one, and two where there are more than four cores. (`said`: for the benches.) */
export const LOOMS: { said: number | null } = { said: null };
const loomsMore = (): number => {
  const cores = typeof navigator === 'undefined' ? 4 : (navigator.hardwareConcurrency ?? 4);
  return LOOMS.said ?? (cores > 4 ? 2 : cores > 2 ? 1 : 0);
};
/** A helper for strands and hairs alone, so that the web's own moments never wait for it; null where there can be none. One that fails is let go: the web stands without them. */
export function startHairsHelper(heard: (patch: Patch | null) => void): HairsHelper | null {
  const its = startWeaving(heard);
  return its === null ? null : { ...its, ask: (hairs) => its.ask({ hairs: { ...hairs, net: its.rests } }, hairs) };
}
type Weaving = { ask: (asked: Pick<ToWebThread, 'hairs' | 'under'>, of: { u: number; n: number; minute: number; first?: Float32Array; amp?: number }) => void; /** It has a helper for pictures. */ rests: boolean; /** One step on from the web under the map to one galaxy, by the helper that has that web. */ toward: UnderHelper['toward']; busy: () => boolean; end: () => void };
function startWeaving(heard: (patch: Patch | null) => void): Weaving | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let out = false;
  let id = 0;
  let steps: ((step: TowardStep | null) => void) | null = null;
  const stepped = (step: TowardStep | null): void => {
    const to = steps;
    steps = null;
    to?.(step);
  };
  // THE LOOMS: this helper, while nobody asks it for a patch, and others beside it that do nothing else; one list for all, by what one looks at.
  let looked: Looked | null = null;
  const list = makeList();
  type Hand = { worker: Worker; weaves: boolean; /** The ripples it was told. */ knows: string };
  const own: Hand = { worker, weaves: false, knows: '' };
  const more: Hand[] = [];
  let ripples: ToWebThread['ripples'];
  const nothing = { id: 0, u: 0, n: 0, spread: 0, minute: 0 };
  const weave = (): void => {
    for (const hand of [own, ...more]) {
      // (While one moves the web's own helper stays free for the next patch, if there is another loom.)
      if (looked === null || hand.weaves || (hand === own && (out || (!looked.rests && more.length > 0)))) continue;
      const leaf = list.next(looked);
      if (leaf === null) return;
      hand.weaves = true;
      hand.worker.postMessage({ ...nothing, leaf } satisfies ToWebThread);
    }
  };
  const woven = (hand: Hand, told: Told): void => {
    hand.weaves = false;
    const stage = list.told(told);
    if (told.woven !== null) rests?.leaf(told, stage);
    weave();
  };
  const rests = startRests((its) => {
    looked = its;
    weave();
  });
  const done = (patch: Patch | null): void => {
    out = false;
    if (patch !== null) {
      rests?.hold(patch, id);
      if (patch.depth >= DEPTHS.first || 'centre' in patch) list.patch(id, patch.depth);
      const { sent } = patch;
      delete patch.sent;
      if (sent !== undefined && ripples !== undefined) more.forEach((hand, i) => {
        const knows = `${ripples?.u} ${ripples?.n}`;
        hand.worker.postMessage({ ...nothing, sent, ...(hand.knows === knows ? {} : { ripples }) } satisfies ToWebThread, i === more.length - 1 ? sentLists(sent) : []);
        hand.knows = knows;
      });
      if (rests !== null) RESTS.set(patch, rests);
      delete patch.cloth;
    }
    heard(patch);
    weave();
  };
  worker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
    if (data.type === 'leaf') return woven(own, data.told);
    // (The steps to one galaxy have a number below nothing: the patches' go up.)
    if (data.id < 0) return stepped(data.type === 'toward' ? data.step : null);
    if (data.id === id) done(data.type === 'patch' || data.type === 'under' ? data.patch : null);
  };
  worker.onerror = (event: ErrorEvent) => {
    event.preventDefault?.();
    stepped(null);
    done(null);
  };
  for (let i = 0; rests !== null && i < loomsMore(); i += 1) {
    try {
      const hand: Hand = { worker: start(), weaves: false, knows: '' };
      hand.worker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
        if (data.type === 'leaf') woven(hand, data.told);
      };
      // (One that fails is let go: what it had in hand is lost, and with it that way of one patch, till the next.)
      hand.worker.onerror = (event: ErrorEvent) => {
        event.preventDefault?.();
        more.splice(more.indexOf(hand), 1);
        hand.worker.terminate();
      };
      more.push(hand);
    } catch {
      break;
    }
  }
  return {
    rests: rests !== null,
    ask: (asked, { u, n, minute, first, amp }) => {
      if (first !== undefined && amp !== undefined) ripples = { u, n, first, amp };
      id += 1;
      out = true;
      worker.postMessage({ id, u, n, spread: 0, minute, share: more.length > 0, ...asked } satisfies ToWebThread);
    },
    toward: (asked, told) => {
      steps = told;
      worker.postMessage({ ...nothing, id: -1, minute: asked.minute, toward: asked } satisfies ToWebThread);
    },
    busy: () => out,
    end: () => {
      rests?.end();
      for (const hand of more) hand.worker.terminate();
      worker.onmessage = null;
      worker.terminate();
    },
  };
}

export type UnderHelper = { ask: (asked: UnderAsked) => void; /** One step on from the web under the map to one galaxy; one at a time (`heard`: null, it failed). */ toward: (asked: TowardAsked, heard: (step: TowardStep | null) => void) => void; busy: () => boolean; end: () => void };
/** The same helpers for the web that lies under the map: patches bent to its galaxies, the looms and the pictures. What is made once a cycle, its ripples, another makes for them, which is then ended. `heard`: null, it failed. */
export function startUnderHelper(heard: (patch: UnderPatch | null) => void): UnderHelper | null {
  if (start === null) return null;
  const made = start;
  /** What is made once a cycle, of which cycle the helper has it: the block's ripples, and the whole box's. */
  let known = { block: '', box: '' };
  let waits = false;
  const weaving = startWeaving((patch) => {
    if (patch === null) known = { block: '', box: '' };
    heard(patch as UnderPatch | null);
  });
  if (weaving === null) return null;
  let maker: Worker | null = null;
  const endMaker = (): void => {
    maker?.terminate();
    maker = null;
    waits = false;
  };
  const failed = (): void => {
    endMaker();
    known = { block: '', box: '' };
    heard(null);
  };
  return {
    ask: (asked) => {
      const key = `${asked.u} ${asked.n}`;
      const which = asked.depth === 0 ? 'box' : 'block';
      if (key === known[which]) return weaving.ask({ under: asked }, asked);
      known[which] = key;
      endMaker();
      try {
        maker = made();
      } catch {
        return failed();
      }
      waits = true;
      maker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
        if (data.type !== 'block') return failed();
        endMaker();
        if (data.centre !== undefined) return weaving.ask({ under: { ...asked, box: { at: data.at, centre: data.centre } } }, asked);
        const first = { first: data.at, amp: data.amp };
        weaving.ask({ under: { ...asked, ...first } }, { ...asked, ...first });
      };
      maker.onerror = (event: ErrorEvent) => {
        event.preventDefault?.();
        failed();
      };
      maker.postMessage({ id: 1, u: asked.u, n: asked.n, spread: asked.spread, minute: asked.minute, [which]: true } satisfies ToWebThread);
    },
    busy: () => waits || weaving.busy(),
    toward: weaving.toward,
    end: () => {
      endMaker();
      weaving.end();
    },
  };
}
