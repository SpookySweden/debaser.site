import type { EngineEnv, Palette } from '../engine';
import { SEEING } from '../seeing/layers';
import type { CyclicalState, View } from './sim';
import type { Under } from './under-door';
import type { UnderPatch } from './under-hairs';
import { widthAt } from './cosmology';
import { baseOf, heightOf, liftsOf, keepLifts, openAt } from './lift';
import { H, W } from './rails';
import { newCaster, type Caster, type Rest } from './web-cast';
import { PATCHES as DEPTHS } from './under-words';
import { ease } from './web-ripples';
import { wideOf, type Patch } from './web-hairs';
import { goneAt } from './web-throw';
import { aged, followed, following, layersOf, newNear, openedTo, runsAt, taken, untilOf, type Near } from './web-near';
import type { Stand } from './web-eye';
import { seenAt } from './web-loom';
import { PAGE, WAITS, WANTS } from './web-hold';
import { startUnderHelper, wovenFor, wovenTurn, type UnderHelper } from './web-thread';
import { HOUR } from './web-words';

/**
 * INTO THE ROPE, the page's side: which patches of the web lie under the map, how much of them, and the picture. The map's own camera looks at them. NOTHING HERE MOVES A GALAXY: not the picture's, not the pointer's.
 *
 * THE MAP SPREADS: it draws its places farther apart as the hour runs (`view.k`), its sizes not. So the web is as deep as the picture is truly wide: a map over (zoom times spread).
 */
export const PANE = {
  /** At the whole map only a layer about its own plane is seen, so that a thread of the web lies where the map has one: so thick each way (maps); farther in it is as deep as the leaves are lit (`THROW.half`), which is thinner. */
  layer: 0.06,
  /** So much of the leaves' own galaxies: the map has its own. */
  shine: 0.5,
  /** A finer patch is asked for so many depths before its own size; once the wheel has taken hold of a galaxy, all of them, one after the other. */
  ahead: 1.6,
  /** Its middle lies where the window's will be at so many times its own nearness; another is asked for when it is off by so much of its width. */
  meets: 1.4,
  off: 0.3,
  /** The threads open into their finer strands so much before their own depth, and at the map's last rolls, by those depths, so much more: the wheel ends there at depth 4.6, and the finest would never be seen. */
  early: [0.15, 0.3] as readonly number[],
  last: [3.6, 4.5] as readonly number[],
  /** The pointer has lain on one galaxy for so many steps while all else is made: then the patches as deep as this are made for it, before the wheel is touched. */
  lies: 40,
  before: 3,
  /** Still for so many steps at the map, and the first patch is made. */
  rests: 30,
  /** Nearer out than this (true width under one), what has moved is matched anew when it is off by so many cells. */
  anew: [12, 5] as readonly number[],
  /** Where the map alone has taken this long for a picture (ms, with its step), the web takes as little as it can. */
  dear: 9,
  /** How much of this web is left where the way to one galaxy has taken over (`toward-pane.ts`); 1 without it. */
  left: 1,
  /** While that way has all of the picture, this web's is made for one who stands so near (times the map's width), whatever is seen: so that whoever rolls out finds it there. That way says where (`toward-pane.ts`): made for one much farther out it would come back in coarse blocks. */
  back: 180,
  /** No patch slides by more than so many cells a step: slower than one can see, and a picture that is on its way meanwhile lands where the others are. */
  slides: 0.08,
  /** THE WAY OUT IS THE WAY IN, BACKWARDS: of the pictures seen on the way in one is kept for every so many times nearer, and no more than so many. */
  keeps: { every: 1.8, most: 10 },
  /** A picture shown so many times larger than it was made for goes out by its light, evenly, and at the second number it is gone: farther drawn out a web is nothing but blocks. */
  blocks: [2.4, 4] as readonly number[],
  /** How much of the light of those there are stays by that now; and how much larger than made for the most drawn out of those one sees is. */
  stays: 1,
  out: 1,
  /** What the way to one galaxy keeps (bytes), told by it. */
  theirs: 0,
  /** For the benches: today's picture, with the web kept. */
  shut: false,
};
type V3 = readonly [number, number, number];
type Asking = { depth: number; next: boolean; minute: number; until: number; anew: boolean };
type Pane = { key: string; helper: UnderHelper | null; failed: boolean; /** So many patches have failed one after the other; the next is begun anew. */ fails: number; /** Steps since the helper was last asked whether it has anything to weave. */ pulse: number; near: Near; caster: Caster; asking: Asking | null; /** What came, till the next picture. */ came: UnderPatch[]; tick: number; minute: number; pace: number; /** Steps the helper needs for a patch. */ takes: number; asked: number; /** Steps since it was last looked what is wanted. */ looked: number; rests: number; at: string; pin: number; depths: Float32Array | null; /** The patches there have been whose leaves may still lie there. */ stood: UnderPatch[]; /** Nothing is wanted before the row for a galaxy; and for how many steps that has waited for the depth one comes to. */ free: boolean; ahead: number; /** Steps for which the depths in the picture have lacked their patch or their leaves with nothing new come, and by what that is told (`lacking`). */ waits: number; seen: string; ours: boolean; web: Uint32Array; had: Uint32Array; plane: number; /** `true1` of the last step, and how fast that went of late (its logarithm, a step). */ width: number; drawn: number; /** For a fourth picture: its own painter, and what it laid. */ second: Caster | null; over: Uint32Array };
const fresh = (key: string): Pane => ({ key, helper: null, failed: false, fails: 0, pulse: 0, near: newNear(null, 0), caster: newCaster(), asking: null, came: [], tick: -1, minute: NaN, pace: 0, takes: 240, asked: 0, looked: 0, rests: 0, at: '', pin: -1, depths: null, stood: [], free: false, ahead: 0, waits: 0, seen: '', ours: false, web: new Uint32Array(0), had: new Uint32Array(0), plane: NaN, width: 0, drawn: 0, second: null, over: new Uint32Array(0) });
let pane: Pane | null = null;
export function endUnder(): void {
  WANTS.depths = [];
  KEPT.all.clear();
  WIDE.centre = null;
  pane?.helper?.end();
  pane = null;
}
/** For the benches: the web of the last picture by itself. */
export const underWeb = (): Uint32Array | null => pane?.web ?? null;
export const underWaits = (): boolean => pane !== null && !pane.failed && (pane.near.patches.length === 0 || LACKS.now || LACKS.bare);
/** What belongs in the picture isn't laid across the window: the depth of this width, made for no more than `PANE.blocks[0]` times this one. */
const LACKS = { now: false, /** One of the two depths in the picture has no patch or no leaves of its own yet; and none of an older patch either, that stand for them meanwhile. */ leaves: false, bare: false };
/**
 * ONE HELPER MAKES ALL OF IT, SO THERE IS ONE ORDER: first the leaves of the two depths in the picture; then the patches they need; then the depth one comes to with the next roll; then the row for one galaxy, where that is seen within two rolls (`toward-pane.ts` says so in `wanted`);
 * and the hour's next moment last of all. Each is asked for piece by piece, so what comes later in this list gives way at the next piece.
 */
export const ROW = { wanted: false };
/** So much deeper one is a roll on (`true1` goes by a quarter); and so long (steps) the row waits for what lies there. */
const ROLL = { deep: 0.17, waits: 1200 };

/** For whoever goes on from here to one galaxy (`toward-pane.ts`): the helper, while nobody waits for it, and which galaxy its finest patch hangs on. */
export const underGoes = (): { helper: UnderHelper; pin: number; idle: boolean } | null => {
  const last = pane?.near.patches.filter((it) => !it.goes).at(-1)?.patch as UnderPatch | undefined;
  return pane === null || pane.failed || pane.helper === null || last === undefined ? null : { helper: pane.helper, pin: last.pin, idle: pane.asking === null && pane.free && !LACKS.now && !LACKS.leaves };
};

/** How far the galaxy's own piece of cloth lies beside it now (map widths, right, down and behind): the finest patch is slid so that the nearest strand runs through it. */
export const underSlid = (): V3 => {
  const last = pane?.near.patches.filter((it) => !it.goes && it.patch.depth > 0).at(-1)?.patch as UnderPatch | undefined;
  return last?.slid === undefined ? [0, 0, 0] : [last.slid[0] - last.asked[0], last.slid[1] - last.asked[1], last.slid[2] - last.asked[2]];
};
/** Something more is being made for what is looked at now. */
export const underMakes = (): boolean => pane !== null && !pane.failed && (pane.asking !== null || pane.came.length > 0 || pane.near.rest.waits);

const shortest = (d: number, span: number): number => d - span * Math.round(d / span);
const clear = (v: number): number => Math.max(0, Math.min(1, v));
/** The map's galaxy as a place of the web's: how high it stands is how near. */
const placeOf = ({ cycle, rails }: CyclicalState, i: number): V3 => [rails.matterX[i], rails.matterY[i], -liftsOf(cycle).lift[i]];

/** Which galaxy is steered at: the one the wheel holds; else the nearest to the pointer; else to the window's middle. */
function steeredAt(state: CyclicalState, env: EngineEnv, view: View, true1: number): { dot: number; at: readonly [number, number] } {
  const { rails, root, cycle } = state;
  const { aim } = root;
  const per = baseOf(env.w, env.h) * true1;
  const p = env.pointer;
  const at = [view.cx + (p === null ? 0 : (p.x - env.w / 2) / per), view.cy + (p === null ? 0 : (p.y - env.h / 2) / per)] as const;
  if (aim !== null && aim.dot >= 0 && rails.matterIn[aim.dot] !== 1) return { dot: aim.dot, at: [rails.matterX[aim.dot], rails.matterY[aim.dot]] };
  let [best, least] = [-1, Infinity];
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    const [x, y] = [shortest(rails.matterX[i] - at[0], W), shortest(rails.matterY[i] - at[1], H)];
    if (x * x + y * y < least) [best, least] = [i, x * x + y * y];
  }
  return { dot: best, at };
}
/** How much earlier than their own depth the leaves go to their finer places. */
const openedAt = (deep: number): number => deep + earlyAt(deep);
const earlyAt = (deep: number): number => PANE.early[0] * clear(deep - 1) + PANE.early[1] * clear((deep - PANE.last[0]) / (PANE.last[1] - PANE.last[0]));
/** Where a patch's middle should lie: where the window's will be when one is as near as the patch is for. */
function middleFor(k: number, at: readonly [number, number], view: View, true1: number): [number, number] {
  const share = Math.min(1, (true1 * wideOf(k)) / PANE.meets);
  const way = [shortest(view.cx - at[0], W) * share, shortest(view.cy - at[1], H) * share];
  const most = 0.3 * wideOf(k);
  return [at[0] + Math.max(-most, Math.min(most, way[0])), at[1] + Math.max(-most, Math.min(most, way[1]))];
}
/** How far a patch has to be moved for its pinned galaxy to stand on its own piece of cloth. `plane`: how deep that lies: in the plane one looks at, whichever galaxy the map reads its zoom from, or none. */
function shiftOf(state: CyclicalState, patch: UnderPatch, minute: number, plane: number): V3 {
  // (The whole box hangs on nobody.)
  if (patch.depth === 0) return [0, 0, plane];
  const there = placeOf(state, patch.pin);
  const runs = runsAt(patch, minute);
  return [shortest(there[0] - patch.at[0] - runs * patch.goes[0], W), shortest(there[1] - patch.at[1] - runs * patch.goes[1], H), plane - patch.at[2] - runs * patch.goes[2]];
}

/** The finest depth that belongs in a picture so deep (`comes` in `web-near.ts`: half of it has come in there). */
const belongs = (deep: number): number => Math.max(DEPTHS.first, Math.min(DEPTHS.last, Math.floor(openedAt(deep) + 0.5)));
/** The finer of the two depths in the picture, by the same word the helpers go by (`seenAt`): of the last picture there is, for that says what is woven. (By two words each would wait for what the other doesn't ask for.) */
const seesNow = (near: Near, deep: number): number => Math.max(belongs(deep), Math.min(DEPTHS.last, seenAt(near.rest.made.at(-1)?.depth ?? 0)));
/** Whether there are leaves of a depth: a patch's own, or those of the one before it, which stand for it till its own are there. */
function wovenAt(its: Pane, k: number): boolean {
  its.stood = its.stood.filter((it) => near(it) || wovenFor(it, 2));
  return its.stood.some((it) => it.depth === k && wovenFor(it, 2));
  function near(it: UnderPatch): boolean {
    return its.near.patches.some(({ patch, goes }) => patch === it && !goes);
  }
}
/** Whether one of the two depths in the picture has no patch, or no leaves of its own yet. */
const lacking = (near: Near, deep: number): boolean => {
  const sees = seesNow(near, deep);
  return [sees - 1, sees].some((k) => k >= DEPTHS.first && !near.patches.some(({ patch, goes }) => !goes && patch.depth === k && wovenFor(patch, 2)));
};
/** NOBODY WAITS WITHOUT AN END: after so many steps (20 s) without anything new for the picture its leaves may come whatever the limit says, and all else is asked for again; after three times as many all of it is begun anew. What there is stands meanwhile. */
const WAITS_MOST = [1200, 3600] as const;
function watched(its: Pane, deep: number, steps: number): void {
  const { near } = its;
  const lacks = lacking(near, deep);
  LACKS.leaves = lacks && deep > 1.04 && PANE.left > 0;
  const sees = seesNow(near, deep);
  WANTS.depths = [sees - 1, sees].filter((k) => k >= DEPTHS.first);
  LACKS.bare = LACKS.leaves && [sees - 1, sees].some((k) => k >= DEPTHS.first && !wovenAt(its, k));
  its.ahead = lacks || !lacking(near, deep + ROLL.deep) ? 0 : its.ahead + steps;
  const seen = `${near.patches.length} ${near.patches.at(-1)?.patch.minute ?? 0} ${near.patches.reduce((sum, { patch }) => sum + wovenTurn(patch), 0)} ${its.asking?.depth ?? '-'}`;
  its.waits = lacks && seen === its.seen ? its.waits + steps : 0;
  its.seen = seen;
  WAITS.long = its.waits >= WAITS_MOST[0];
  // (With empty hands the helper asks again by itself, about once a second: else what had no room when it was last asked is never woven.)
  its.pulse += steps;
  if (its.pulse >= 60) {
    its.pulse = 0;
    its.helper?.pulse();
  }
  // (At rest no picture is asked for any more, and only with a picture the helper is told what may be woven: so it is asked for again, once a second, while something lacks.)
  const last = near.rest.made.at(-1);
  if (lacks && last !== undefined && !near.rest.waits && Math.floor(its.waits / 60) !== Math.floor((its.waits - steps) / 60)) last.turn = -1;
}
/** What is made next, if anything is wanted and the helper is free. */
function ask(its: Pane, state: CyclicalState, env: EngineEnv, view: View, true1: number, minute: number, plane: number, /** One stands past the map. */ far: boolean): void {
  const { near } = its;
  if (its.failed || its.asking !== null || its.came.length > 0) return;
  const deep = 1 + Math.log2(true1) / 2;
  // (Looked at a few times a second: nothing here is in such haste.)
  if (its.near.patches.length > 0 && its.looked < 6 && env.still !== true) return;
  its.looked = 0;
  its.free = false;
  const looks = true1 > 1.05 || its.rests >= PANE.rests;
  const { dot, at } = looks ? steeredAt(state, env, view, true1) : { dot: -1, at: [0, 0] as const };
  const held = state.root.aim !== null && state.root.aim.dot === dot;
  if (dot < 0) return;
  const there = near.patches.filter((it) => !it.goes).map((it) => it.patch as UnderPatch);
  const takes = Math.max(0.05, its.takes * its.pace);
  const send = (patch: { slid?: V3; depth: number; dot: number; at: readonly [number, number]; follows?: boolean; anew?: boolean; minute: number; until: number }): void => {
    const map = patch.anew === true ? mapOf(state, its) : undefined;
    const [x, y] = [state.rails.matterX[patch.dot], state.rails.matterY[patch.dot]];
    if (its.helper === null) {
      its.helper = startUnderHelper((came) => {
        const asked = its.asking;
        its.asking = null;
        // (One that failed doesn't end the web: all of it is begun anew. Only after some in a row it is given up.)
        its.fails = came === null ? its.fails + 1 : 0;
        its.failed = its.fails >= FAILS;
        if (came !== null && asked !== null) its.came.push(came);
      });
      // (Where its thread is made may still be on its way.)
      if (its.helper === null) return;
    }
    its.asking = { depth: patch.depth, next: patch.follows === true, minute: patch.minute, until: patch.until, anew: patch.anew === true };
    its.asked = 0;
    its.helper.ask({ u: state.u, n: state.n, spread: state.spread, minute: patch.minute, until: patch.until, depth: patch.depth, pin: patch.dot, by: [shortest(patch.at[0] - x, W), shortest(patch.at[1] - y, H)], follows: patch.follows, anew: patch.anew, map, slid: patch.slid });
  };
  const anew = (): void => send({ depth: DEPTHS.first, dot, at: middleFor(DEPTHS.first, at, view, true1), anew: true, minute, until: untilOf(minute, takes * 5, HOUR.to) });
  // (Nothing there, or all that is there has run out long ago while nobody looked. Or it was waited for too long.)
  const first = there.find((it) => it.depth === DEPTHS.first);
  if (first === undefined || its.fails > 0) {
    near.next = [];
    return anew();
  }
  if (its.waits >= WAITS_MOST[1]) {
    its.waits = 0;
    return anew();
  }
  // (One that has run out is begun anew at once only when it is quite out of date, or of a later hour; else after what one looks at.)
  const [runs, late] = [first.until - first.minute, minute - first.until];
  if ((late > 1.5 * runs && near.next.length === 0) || minute < first.minute - Math.max(0.01, runs)) return anew();
  // WHAT ONE LOOKS AT COMES FIRST: the patches of the two depths in the picture, and then their leaves. Nothing that lies farther ahead before those are there: a helper makes one thing after the other, and four patches for later were four patches' time without a leaf.
  const sees = seesNow(near, deep);
  // (A new chain is on its way: of that too the depths in the picture first; as soon as they have their first leaves all of it takes over (`turnsOver`).)
  if (near.next.length > 0 && near.next[0].minute !== first.until) for (const k of pairOf(sees)) {
    if (near.next.some(({ depth }) => depth === k)) continue;
    const { minute: begins, until: ends } = near.next[0];
    return send({ depth: k, dot, at: middleFor(k, at, view, true1), minute: begins, until: ends, slid: slidOf(near.next as UnderPatch[], k - 1) });
  }
  if (near.next.length === 0) for (const k of [sees - 1, sees]) {
    if (k <= DEPTHS.first) continue;
    const patch = there.find((one) => one.depth === k);
    const ends = { minute: first.minute, until: first.until, slid: slidOf(there, k - 1) };
    if (patch === undefined || patch.minute !== first.minute) return send({ depth: k, dot, at: middleFor(k, at, view, true1), ...ends });
  }
  if ((lacking(near, deep) || (near.next.length > 0 && near.next[0].minute !== first.until)) && its.waits < WAITS_MOST[0]) return;
  if (late > 0.25 * runs) return anew();
  // (What lies outside the map, before anybody rolls out to it, and before anything finer.)
  if (WIDE.wanted && near.next.length === 0 && deep < 1.6) {
    const box = there.find((it) => it.depth === 0);
    if (box === undefined || box.minute !== first.minute) return send({ depth: 0, dot: first.pin, at: [first.middle[0], first.middle[1]], minute: first.minute, until: first.until });
  }
  // (Asked for as finer as one is near; the coarser one first.)
  if (near.next.length === 0) for (let k = DEPTHS.first; k <= DEPTHS.last && (k === DEPTHS.first || deep > 1.15) && (deep >= k - PANE.ahead || held); k += 1) {
    const patch = there.find((one) => one.depth === k);
    const middle = middleFor(k, at, view, true1);
    // (Made of the cloth that lies under it now, where the coarser one has been moved to.)
    const ends = { minute: first.minute, until: first.until, slid: slidOf(there, k - 1) };
    if (patch === undefined) return send({ depth: k, dot, at: middle, ...ends });
    const by = shiftOf(state, patch, minute, plane);
    const off1 = Math.max(Math.abs(shortest(middle[0] - patch.middle[0] - by[0], W)), Math.abs(shortest(middle[1] - patch.middle[1] - by[1], H)));
    if (off1 > (deep > k + 0.8 ? 0.5 : PANE.off) * wideOf(k)) return send({ depth: k, dot, at: middle, ...ends });
    // (Made for a neighbour, before the wheel took hold of this one: it will do, for what is left to a strand the patch goes by itself (`settle`). Only the finest hangs on this very one: the way to it goes on from there.)
    if (patch.minute !== first.minute || (k === DEPTHS.last && held && patch.pin !== dot)) return send({ depth: k, dot, at: middle, ...ends });
  }
  // (And whoever only stands there with the pointer on a galaxy will go in there: its own patches are begun.)
  if (!far && deep < 1.6 && env.pointer !== null && its.rests >= PANE.lies && near.next.length === 0) for (let k = DEPTHS.first + 1; k <= PANE.before; k += 1) {
    const patch = there.find((one) => one.depth === k);
    const middle = middleFor(k, at, view, true1);
    const by = patch === undefined ? null : shiftOf(state, patch, minute, plane);
    if (patch === undefined || by === null || patch.minute !== first.minute || Math.max(Math.abs(shortest(middle[0] - patch.middle[0] - by[0], W)), Math.abs(shortest(middle[1] - patch.middle[1] - by[1], H))) > PANE.off * wideOf(k)) return send({ depth: k, dot, at: middle, minute: first.minute, until: first.until, slid: slidOf(there, k - 1) });
  }
  if (its.ahead > 0 && its.ahead < ROLL.waits) return;
  its.free = true;
  // (But not so long that the hour runs out of its patches: then all of them would be begun anew.)
  if (ROW.wanted && minute < first.until - takes * (there.length - near.next.length)) return;
  // (The map has run off its web by some cells: matched anew. It is no haste: asked for before what one looks at, it was all the helper did, a chain every ten seconds, and none of them ever whole.)
  const off = shiftOf(state, first, minute, plane);
  if (near.next.length === 0 && true1 < PANE.anew[0] && Math.max(Math.abs(off[0]), Math.abs(off[1])) * true1 * baseOf(env.w, env.h) > PANE.anew[1] && its.rests < 600) return anew();
  const next = following(near, minute, takes, HOUR.to) as UnderPatch | null;
  if (next === null) return;
  const until = near.next[0]?.until ?? untilOf(first.until, takes * (there.length + 1), HOUR.to);
  if (until <= first.until) return;
  const by = shiftOf(state, next, minute, plane);
  send({ depth: next.depth, dot: next.pin, at: [next.middle[0] + by[0], next.middle[1] + by[1]], follows: true, minute: first.until, until, slid: next.asked });
}
/** The map as it is now, for a chain begun anew. */
function mapOf(state: CyclicalState, its: Pane): Float32Array {
  const { rails, cycle } = state;
  const out = new Float32Array(cycle.matter.n * 3);
  for (let i = 0; i < cycle.matter.n; i += 1) {
    out[i * 3] = rails.matterIn[i] === 1 ? NaN : rails.matterX[i];
    out[i * 3 + 1] = rails.matterY[i];
    out[i * 3 + 2] = its.depths === null ? NaN : its.depths[i];
  }
  return out;
}

/** So many patches may fail in a row. */
const FAILS = 5;
/** The depths in a picture whose finer one is this. */
const pairOf = (sees: number): number[] => [sees - 1, sees].filter((k) => k >= DEPTHS.first);
/** THE NEW CHAIN TAKES OVER, all of it at once: as soon as every depth in the picture has its first leaves of it (by the same word the older leaves go, `web-hold.ts`). */
function turnsOver(near: Near, deep: number, minute: number): void {
  if (near.next.length > 0 && pairOf(seesNow(near, deep)).every((k) => near.next.some((patch) => patch.depth === k && wovenFor(patch, 2)))) followed(near, minute, true);
}
/** When this picture's step began (`web-door.ts`). */
const BEGUN = { at: 0 };
export const underBegins = (): void => void (BEGUN.at = performance.now());
/** THE WHOLE BOX THE MAP LIES IN (depth 0): whether it is wanted (`web-door.ts`: the way out is on), and the shape's middle, once it is known. */
const WIDE: { wanted: boolean; centre: V3 | null } = { wanted: false, centre: null };
export const wantWide = (yes: boolean): void => void (WIDE.wanted = yes);
/** What the helper has made goes to its place. */
function take(its: Pane, still: boolean): void {
  for (const patch of its.came.splice(0)) {
    its.takes += (Math.min(1800, its.asked) - its.takes) * 0.4;
    if (patch.depths !== null) its.depths = patch.depths;
    const { near } = its;
    const last = near.patches.find((it) => !it.goes && it.patch.depth === DEPTHS.first)?.patch;
    if (patch.centre !== undefined) WIDE.centre = patch.centre;
    // (Of another chain, the hour's next or one begun anew: it waits beside the old one, which stays whole till this one can take its place, all of it at once.)
    if (last !== undefined && patch.minute !== last.minute) {
      if (near.next.length > 0 && near.next[0].minute !== patch.minute) near.next = [];
      near.next.push(patch);
    } else taken(near, patch);
  }
  if (still) for (const it of its.near.patches) it.age = 1;
}

/**
 * THE LAST FEW CELLS. A galaxy's thread is found in the coarse run; a leaf's own pull then draws its threads together a few cells beside that. So once a patch's leaves are seen, what is left between the galaxy steered at and the nearest
 * strand of the picture is made up by the whole patch, little by little; on the way in it comes as the leaves go to their own places (`goneAt`), for till then they lie on the coarser ones.
 */
/** Its share of what is left, a step. */
const EASES = 0.07;
/** No patch is moved farther than this for its galaxy, across and in depth (its own widths). */
const MOVES = [0.035, 0.05] as const;
type Slide = { now: V3; to: V3; /** For which galaxy it was last looked for, with so many ways of leaves there, and how deep. */ of: string };
const SLIDES = new WeakMap<Patch, Slide>();
/** Whose strand is looked for: the one the wheel holds, or the one a patch hangs on. */
const heldBy = ({ rails, root: { aim } }: CyclicalState, { pin }: UnderPatch): number => (aim !== null && aim.dot >= 0 && rails.matterIn[aim.dot] !== 1 ? aim.dot : pin);
/** How far what is there of a depth, or of a coarser one, has been moved for the galaxy it hangs on. */
const slidOf = (there: readonly UnderPatch[], k: number): V3 => {
  const its = there.filter(({ depth }) => depth >= DEPTHS.first && depth <= k).at(-1);
  return its === undefined ? [0, 0, 0] : (SLIDES.get(its)?.to ?? its.asked);
};
/** Where every patch lay when the picture that is awaited was asked for (`underPane`). */
const ASKED: { at: Map<Patch, { by: V3; slid: V3 }> } = { at: new Map() };
const PLACED = new WeakSet<object>();
/** The one that has come lies where its patch lay then, not where that has slid to since: else it would stand beside the others by as much. */
function asAsked(near: Near): void {
  for (const it of near.rest.made) {
    if (PLACED.has(it)) continue;
    PLACED.add(it);
    const its = ASKED.at.get(it.patch);
    if (its !== undefined) Object.assign(it, its);
  }
}
function settle(near: Near, steps: number, state: CyclicalState): void {
  const made = near.rest.made.at(-1);
  if (made !== undefined && made.woven && made.looked !== true) {
    made.looked = true;
    const { strand } = made;
    const its = SLIDES.get(made.patch);
    const pin = made.patch as UnderPatch;
    const dot = heldBy(state, pin);
    // (And looked for again a quarter of a depth on: between two patches it is a little of each.)
    const of = `${dot} ${made.turn} ${Math.round(-2 * Math.log2(2 * made.lens * made.stand.size))}`;
    if (its?.of !== of && goneAt(made.depth, pin.depth) > (pin.depth === DEPTHS.first ? -1 : 0.5)) {
      const cell = (2 * made.lens * made.stand.size) / made.w;
      // (The picture was made of the patch as it lay then: how far it had slid by then. In depth too: only a thin layer is lit, and a strand that lies behind it goes out as one comes nearer.)
      const was = made.slid;
      // (The whole map's lies as the bend laid it, under all its galaxies: it moves for one alone only while the wheel holds that one, and never in depth.)
      const wide = pin.depth === DEPTHS.first;
      const holds = state.root.aim !== null && state.root.aim.dot === dot;
      if (strand !== null && strand !== undefined && strand.dot === dot && (!wide || holds)) {
        const size = wideOf(pin.depth);
        const to: V3 = [was[0] - strand.off[0] * cell, was[1] - strand.off[1] * cell, wide ? was[2] : was[2] - strand.behind * cell * made.w];
        // (A strand farther off than that isn't its own: the finer patch, made about the galaxy, has that, and would be moved out of the window.)
        const most = MOVES[0] * size;
        const near1 = Math.hypot(to[0] - pin.asked[0], to[1] - pin.asked[1]) <= most;
        const deep = Math.max(-MOVES[1] * size, Math.min(MOVES[1] * size, to[2] - pin.asked[2]));
        if (near1) SLIDES.set(pin, { now: its?.now ?? was, to: [to[0], to[1], pin.asked[2] + deep], of });
      }
    }
  }
  const by = 1 - (1 - EASES) ** steps;
  for (const { patch } of near.patches) {
    const its = SLIDES.get(patch);
    if (its !== undefined) its.now = its.now.map((v, c) => v + (its.to[c] - v) * by) as unknown as V3;
  }
}
/** All that goes on whether or not a picture is made: what has come is taken in, what is wanted next is asked for, and every patch goes with the galaxy it hangs on. Null: there is no web for this view. */
function tended(state: CyclicalState, env: EngineEnv, view: View, far = false): { its: Pane; first: UnderPatch; plane: number; height: number; true1: number; minute: number; steps: number } | null {
  if (PANE.shut) return null;
  const minute = state.rails.f * 60;
  // (Another way of seeing, another part of the hour, a meeting's lens: the map alone.)
  const key = `${state.u} ${state.n} ${state.spread} ${state.cycle.matter.n}`;
  // (With its cycle all of it is let go.)
  if (pane !== null && (pane.key !== key || minute < HOUR.from)) endUnder();
  // THE LAST CLOTH IS HELD: past its part of the hour no patch is made any more, and those of the last chain stay as they are till the cycle ends, for the ending is drawn with them. (Whoever comes only then has none.)
  const last1 = minute >= HOUR.to;
  if (last1 && !(pane?.near.patches.some(({ patch, goes }) => patch.depth === DEPTHS.first && !goes) ?? false)) {
    endUnder();
    return null;
  }
  if (minute < HOUR.from || (SEEING.layer !== 'off' && SEEING.layer !== 'natural') || SEEING.lens !== null) return null;
  pane ??= fresh(key);
  const its = pane;
  const { near } = its;
  // (What was on its way for the hour's next moment comes for nobody.)
  if (last1) {
    const of = near.patches.find((it) => !it.goes && it.patch.depth === DEPTHS.first)?.patch.minute;
    its.came = its.came.filter((patch) => patch.minute === of);
    near.next = [];
  }
  const true1 = view.z * view.k;
  const height = heightOf(view.z, view.lift);
  const open = openAt(height);
  const steps = its.tick < 0 || state.tick < its.tick ? 0 : Math.min(30, state.tick - its.tick);
  its.tick = state.tick;
  const ran = minute - its.minute;
  if (steps > 0 && ran >= 0 && ran < 1) its.pace = its.pace === 0 ? ran / steps : its.pace + (ran / steps - its.pace) * 0.1;
  its.minute = minute;
  its.asked += steps;
  its.looked += steps;
  const at = `${view.cx.toFixed(4)} ${view.cy.toFixed(4)} ${view.z.toFixed(3)} ${env.pointer === null ? '' : `${Math.round(env.pointer.x / 8)} ${Math.round(env.pointer.y / 8)}`}`;
  its.rests = at === its.at ? its.rests + steps : 0;
  its.at = at;
  const still = env.still === true;
  if (still) its.rests = PANE.rests;
  // (The map may read its zoom from a galaxy of another height from one picture to the next: not a cell of its own changes, and the web glides there.)
  const goal = -open * view.lift;
  its.plane = still || Number.isNaN(its.plane) || near.patches.length === 0 ? goal : its.plane + (goal - its.plane) * (1 - 0.94 ** steps);
  const { plane } = its;
  take(its, still);
  // (How deep the threads lie goes to the map's own depth while that doesn't show.)
  if (its.depths !== null && !its.ours && open === 0 && openAt(heightOf(state.root.camTo.z, state.root.camTo.lift ?? 0)) === 0) {
    const { holes } = liftsOf(state.cycle);
    const lift = Float32Array.from(its.depths, (v) => (Number.isNaN(v) ? 0 : -v));
    keepLifts(state.cycle, { web: lift, lift, holes });
    its.ours = true;
    // (The zoom is read from the same galaxy as before: it has another height now, and out here that is no other picture.)
    const { root } = state;
    const its1 = root.aim === null || root.aim.dot < 0 ? 0 : lift[root.aim.dot];
    root.cam = { ...root.cam, lift: its1 };
    root.camTo = { ...root.camTo, lift: its1 };
  }
  if (!last1) turnsOver(near, 1 + Math.log2(true1) / 2, minute);
  for (const { patch, goes } of near.patches) if (!goes && !its.stood.includes(patch as UnderPatch)) its.stood.push(patch as UnderPatch);
  for (let i = 0; i < Math.max(steps, still ? 1 : 0); i += 1) aged(near, still);
  watched(its, 1 + Math.log2(true1) / 2, steps);
  if (!last1) ask(its, state, env, view, true1, minute, plane, far);

  const first = near.patches.find((it) => it.patch.depth === DEPTHS.first && !it.goes);
  if (first === undefined) return null;
  // (Each patch goes with the galaxy it hangs on.)
  const deep = 1 + Math.log2(true1) / 2;
  asAsked(near);
  settle(near, still ? Infinity : steps, state);
  let last: V3 = [0, 0, 0];
  let lies: V3 = [0, 0, 0];
  // (While the picture itself is drawn out nobody sees a slide: it may go as fast as what lies a quarter of the window off goes by then, but never by more than a cell a step; and that dies away within a second after the wheel. At rest `slides` alone.)
  const drawn = its.width > 0 && steps > 0 ? Math.abs(Math.log(true1 / its.width)) / steps : 0;
  its.width = true1;
  its.drawn = Math.max(drawn, its.drawn * 0.96 ** steps);
  const creep = ((PANE.slides + Math.min(1, (its.drawn * env.w) / 4)) * Math.max(1, steps)) / (baseOf(env.w, env.h) * true1);
  for (const { patch, goes } of near.patches) {
    // (One whose own is not known yet lies as it was asked for: by the coarser one's slide then.)
    const { asked, pin } = patch as UnderPatch;
    // (One that goes on where another ends goes on from how far that had been moved.)
    const before = SLIDES.has(patch) ? undefined : near.patches.find((it) => it.goes && it.patch.depth === patch.depth && it.patch.until === patch.minute && (it.patch as UnderPatch).pin === pin && SLIDES.has(it.patch))?.patch;
    if (before !== undefined) SLIDES.set(patch, { ...(SLIDES.get(before) as Slide) });
    const own = SLIDES.get(patch)?.now ?? asked;
    const gone = goneAt(openedTo(near, openedAt(deep)), patch.depth);
    const slid = patch.depth <= DEPTHS.first ? own : (own.map((v, c) => last[c] + (v - last[c]) * gone) as unknown as V3);
    if (!goes && patch.depth > 0) last = slid;
    // (Never faster than one can't see: from where it lies, or, just come, from where the coarser one does.)
    const had = patch.slid ?? (before ?? patch).slid ?? lies;
    const far1 = Math.hypot(slid[0] - had[0], slid[1] - had[1]);
    const share = still || had === slid || far1 <= creep ? 1 : creep / far1;
    // (Depth by itself, else a long way in depth would hold it back across: three times as fast, for of that one sees a sixth.)
    const deep1 = Math.abs(slid[2] - had[2]);
    const share2 = still || had === slid || deep1 <= 3 * creep ? 1 : (3 * creep) / deep1;
    const now = had.map((v, c) => v + (slid[c] - v) * (c === 2 ? share2 : share)) as unknown as V3;
    if (!goes && patch.depth > 0) lies = now;
    patch.by = shiftOf(state, patch as UnderPatch, minute, plane).map((v, c) => v - asked[c] + now[c]) as unknown as V3;
    patch.slid = now;
  }
  return { its, first: first.patch as UnderPatch, plane, height, true1, minute, steps };
}
/**
 * NO MORE THAN FOUR PICTURES ARE LAID, nearly always three or fewer (each costs the page some milliseconds), and those one sees the most of: how much of each comes through those over it. (By their order alone, the lowest and the last two, the very one that all but fills the eye was left out as soon as two more came: a flash.)
 */
function seenMost(rests: readonly Rest[], w: number): readonly Rest[] {
  const all = rests.slice();
  while (all.length > 4) {
    const reach = all.map((it) => reachOf(it, w));
    const seen = all.map(() => 0);
    // (Ring by ring from the middle outward: one that is smaller than the window hides nothing beyond its own edge.)
    for (let r = 0.05; r < 1; r += 0.1) {
      let over = r;
      for (let i = all.length - 1; i >= 0; i -= 1) {
        if (reach[i] < r) continue;
        seen[i] += all[i].much * over;
        over *= 1 - all[i].much;
      }
    }
    // (The lowest goes only where the next one fills the window too: there is never a hole.)
    const from = all[1].whole === true ? 0 : 1;
    let least = from;
    for (let i = from; i < all.length; i += 1) if (seen[i] < seen[least]) least = i;
    all.splice(least, 1);
    if (least === 0) all[0] = { ...all[0], much: 1 };
  }
  return all;
}
/** How far from the middle a picture reaches, but for its soft edge: 1, to the window's sides (`carriedTo` in `web-near.ts`). */
function reachOf({ by, w: w0, whole }: Rest, w: number): number {
  if (whole === true) return 1;
  return Math.min(1, (0.9 * w0 * by[13]) / Math.max(1e-9, (by[13] - by[11]) * Math.abs(by[3]) * w * by[12]));
}
type Made = Near['rest']['made'][number];
/**
 * PICTURES OF THE WAY IN, KEPT FOR THE WAY OUT. A coarser patch's leaves are let go while one is deep in a finer one (`web-hold.ts`), and rolling out they aren't woven again in time: an oblong of web would hang in the black. So of what one saw a few whole pictures stay, a megabyte each;
 * whichever is a little wider than the window lies under all others (`rest.base`), and shows only where they don't reach. By how near they were made.
 */
const KEPT = { of: '', all: new Map<number, Made>() };
export const keptBytes = (): number => [...KEPT.all.values()].reduce((sum, { ink, deeps }) => sum + (ink?.byteLength ?? 0) + (deeps?.byteLength ?? 0), 0);
function keepSome(near: Near, stand: Stand, of: string, minute: number): void {
  const { all } = KEPT;
  if (KEPT.of !== of) all.clear();
  KEPT.of = of;
  const rung = (size: number): number => Math.round(Math.log(size) / Math.log(PANE.keeps.every));
  for (const it of near.rest.made) {
    if (it.much < 1 || it.ink === undefined || it.patch.depth < DEPTHS.first) continue;
    const k = rung(it.stand.size);
    const had = all.get(k);
    // (The widest of its rung: rolling in the later ones are narrower.)
    if (had !== undefined && had.patch === it.patch && (had.stand.size > it.stand.size * 1.001 || (had.whole && !it.whole))) continue;
    all.set(k, it);
    // (The farthest from where one is goes first.)
    if (all.size > PANE.keeps.most) all.delete([...all.keys()].sort((a, b) => Math.abs(b - k) - Math.abs(a - k))[0]);
  }
  // (Its patch has another one in its place, of the hour's next minutes: it goes on with that from where it lies now.)
  for (const [k, it] of all) {
    if (near.patches.some(({ patch, goes }) => patch === it.patch && !goes)) continue;
    const next = near.patches.find(({ patch, goes }) => !goes && patch.depth === it.patch.depth)?.patch;
    if (next === undefined || next.by === undefined || it.patch.by === undefined) all.delete(k);
    else {
      const [now, was] = [next.by, it.patch.by];
      all.set(k, { ...it, patch: next, runs: runsAt(next, minute), by: now.map((v, c) => v - was[c] + it.by[c]) as unknown as V3 });
    }
  }
  const { base } = near.rest;
  if (base !== null && base.kept !== true) return;
  const list = [...all.values()].filter((it) => it.stand.size > stand.size * 0.5 && it.stand.size < stand.size * PANE.blocks[1]).sort((a, b) => a.stand.size - b.stand.size);
  // (None is wider: then the widest there is, for some web is better than none.)
  const wider = list.find((it) => it.stand.size > stand.size * 1.02) ?? list.at(-1);
  if (wider === undefined) near.rest.base = null;
  else if (base === null || base.ink !== wider.ink || base.patch !== wider.patch) {
    // (The one that lay there doesn't go at once: it stands over the wider one, beneath all others, and gives way as they do.)
    if (base !== null && base.ink !== wider.ink && base.stand.size < wider.stand.size && near.rest.made.length > 0) {
      const old = { ...base, much: 1, kept: false };
      PLACED.add(old);
      near.rest.made.unshift(old);
    }
    near.rest.base = { ...wider, much: 1, kept: true };
  }
}
/** The picture: what is under the map, and how much of the dust is left beside it. */
export function underPane(state: CyclicalState, env: EngineEnv, palette: Palette, view: View): Under | null {
  if (OUTSIDE.on) return NOTHING_THERE;
  const there = tended(state, env, view);
  if (there === null) return null;
  const { its, first, plane, height, true1, minute, steps } = there;
  const { near } = its;
  const { w, h } = env;
  // (The map spreads in steps of a 512th, which a crowd of dots doesn't show and a whole web does: it goes evenly, about the galaxy steered at. Never a fifth of a cell between the two.)
  const smooth = Math.abs(widthAt(state.rails.f) / view.k - 1) < 0.002 ? widthAt(state.rails.f) : view.k;
  const finest = (near.patches.filter((it) => !it.goes && it.patch.depth > 0).at(-1)?.patch ?? first) as UnderPatch;
  const held1 = placeOf(state, finest.pin);
  const eyeX = view.cx + shortest(held1[0] - view.cx, W) * (1 - view.k / smooth);
  const eyeY = view.cy + shortest(held1[1] - view.cy, H) * (1 - view.k / smooth);
  // (All of it taken over by the way to one galaxy: then the picture is made for one who comes back out, about the galaxy steered at.)
  const out = PANE.left <= 0 ? Math.max(1, true1 / PANE.back) : 1;
  const size = (plane + height) * out;
  const stand: Stand = { at: [held1[0] + shortest(eyeX - held1[0], W) * out, held1[1] + shortest(eyeY - held1[1], H) * out, plane - size], turn: 0, tip: 0, size, lens: w / 2 / (baseOf(w, h) * smooth) };
  const true2 = true1 / out;
  const ground = (state.ground === 0 ? 0xff000000 : state.ground) >>> 0;
  const steered = heldBy(state, finest);
  keepSome(near, stand, `${w} ${h} ${ground} ${palette.orchid} ${palette.tangerine}`, minute);
  PAGE.bytes = PANE.theirs + keptBytes();
  // (While two are still coming in over one that fills the window no other is asked for: more than three can't be laid, and whichever is left out is missed.)
  const { rest } = near;
  const full = COVERS.now && rest.made.filter(({ much }) => much < 1).length >= 2;
  const waited = rest.waits;
  if (full) rest.waits = true;
  const wants = rest.waits;
  const { over } = layersOf(near, stand, w, h, minute, { square: true, half: PANE.layer * true2, shine: PANE.shine, ink: { palette, ground, minute }, atOnce: env.still === true, steps, early: earlyAt(1 + Math.log2(true2) / 2), dot: steered < 0 ? undefined : { is: steered, at: [state.rails.matterX[steered], state.rails.matterY[steered]] } });
  if (full) rest.waits = waited;
  // (A picture shows its patch where it lay when it was ASKED for; it is noted where it lies as the picture comes, and while it slides those are two places.)
  if (!wants && rest.waits) ASKED.at = new Map(near.patches.map(({ patch }) => [patch, { by: patch.by ?? [0, 0, 0], slid: patch.slid ?? [0, 0, 0] }]));
  const rests = seenMost(over.rests ?? [], w);
  COVERS.now = rests.some(({ whole, much }) => whole && much >= 1);
  // (Each by its own size, and all of them by how much of each one sees.)
  let [over1x, lights, all, most] = [1, 0, 0, 1];
  for (const { much, stand: its1 } of [...(near.rest.base === null ? [] : [near.rest.base]), ...near.rest.made].reverse()) {
    const by = its1.size / stand.size;
    const seen = ease(much) * over1x;
    const stays = 1 - clear(Math.log(by / PANE.blocks[0]) / Math.log(PANE.blocks[1] / PANE.blocks[0]));
    over1x *= 1 - ease(much);
    lights += seen * stays;
    all += seen;
    if (seen * stays > 0.03) most = Math.max(most, by);
  }
  // (Blown up farther a picture is no answer; and not where the other web has the window.)
  const wanted = belongs(1 + Math.log2(true2) / 2);
  LACKS.now = PANE.left > 0 && true2 > 1.05 && (!wovenAt(its, wanted) || !near.rest.made.some((it) => it.much >= 1 && it.patch.depth >= wanted && it.stand.size < stand.size * PANE.blocks[0] && it.stand.size > stand.size * 0.85));
  Object.assign(PANE, { stays: all > 0 ? lights / all : 1, out: most });
  // (Nothing is laid then, and no dust comes back either.)
  if (PANE.left <= 0) return NOTHING_THERE;
  // (As much of the dust goes out as there is of the cloth.)
  const come = clear(near.rest.come);
  if (rests.length === 0 || come <= 0) return null;
  if (its.web.length !== w * h) Object.assign(its, { web: new Uint32Array(w * h), had: new Uint32Array(w * h) });
  const { web, had, caster } = its;
  return {
    lay: (pixels, dust) => {
      // (Never in a hurry where a picture of another light is coming: half there it would be shown whole, or not at all, and all of it would flash.)
      const lights = near.rest.made.map(({ light }) => light ?? 0);
      // (Nor where a kept one lies beneath: that alone would be shown.)
      const kept = near.rest.base !== null && rests[0]?.ink === near.rest.base.ink;
      const even = !kept && Math.max(...lights) < 1.06 * Math.min(...lights) + 0.5;
      caster.glide(web, w, h, rests.slice(0, 3), ground, env.still !== true && even && performance.now() - BEGUN.at > PANE.dear);
      // (A fourth, as when one rolls out quickly: the painter lays three, so it is laid by itself and over them.)
      if (rests.length > 3) {
        const [last, second] = [rests[3], (its.second ??= newCaster())];
        if (its.over.length !== web.length) its.over = new Uint32Array(web.length);
        second.glide(its.over, w, h, [{ ...last, much: 1 }], 0, false);
        const share = Math.round(last.much * 256);
        for (let i = 0; i < web.length; i += 1) if (its.over[i] !== 0) web[i] = over1(web[i], its.over[i], share);
      }
      INKS.read(web, ground);
      const much = PANE.left * PANE.stays;
      if (much < 1) for (let i = 0; i < web.length; i += 1) web[i] = INKS.dimmed(web[i], much);
      if (come >= 1) {
        for (let i = 0; i < web.length; i += 1) if (pixels[i] === 0) pixels[i] = web[i];
        return;
      }
      had.set(pixels);
      dust(pixels);
      const there = Math.round(come * 256);
      for (let i = 0; i < web.length; i += 1) {
        // (A galaxy, or what else was there before the dust: it stays.)
        if (had[i] !== 0) {
          pixels[i] = had[i];
          continue;
        }
        const d = pixels[i] === 0 ? ground : pixels[i];
        const its1 = web[i];
        pixels[i] = over1(d, its1, there);
      }
    },
  };
}
/** Whether a picture of this web fills the window, as one stands now (or, while the way to one galaxy has all of it, as one would come back). */
const COVERS = { now: false };
export const underCovers = (): boolean => COVERS.now;
/**
 * A WEB THAT GIVES WAY GOES DOWN ITS OWN INKS: gold through rose to violet to the ground, as where there is less matter. (Its gold laid thinner on the ground is olive, which no matter has.) Which ink a light has is read off the picture itself. `light`: the mean of all its cells, over the ground.
 */
const lightAt = (v: number): number => (77 * (v & 255) + 151 * ((v >>> 8) & 255) + 28 * ((v >>> 16) & 255)) >> 8;
export const INKS = {
  light: 0,
  ground: 0xff000000,
  /** Red, green, blue for each light. */
  ramp: new Float32Array(256 * 3),
  /** Read off a picture; every so many cells will do, and what no cell has lies between those that have. */
  read(web: Uint32Array, ground: number): void {
    const sum = new Float64Array(256 * 4);
    const g = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
    const dark = lightAt(ground);
    let [all, n] = [0, 0];
    for (let i = 0; i < web.length; i += 5, n += 1) {
      const v = web[i] === 0 ? ground : web[i];
      const l = lightAt(v);
      all += Math.max(0, l - dark);
      sum[l * 4] += v & 255;
      sum[l * 4 + 1] += (v >>> 8) & 255;
      sum[l * 4 + 2] += (v >>> 16) & 255;
      sum[l * 4 + 3] += 1;
    }
    INKS.light = all / Math.max(1, n);
    INKS.ground = ground;
    let last = Math.min(255, dark);
    let had = g;
    for (let l = 0; l <= last; l += 1) INKS.ramp.set(g, l * 3);
    for (let l = last + 1; l < 256; l += 1) {
      if (sum[l * 4 + 3] < 3 && l < 255) continue;
      const own = sum[l * 4 + 3] < 3 ? had.map((v) => Math.min(255, v + l - last)) : [0, 1, 2].map((c) => sum[l * 4 + c] / sum[l * 4 + 3]);
      for (let k = last + 1; k <= l; k += 1) for (let c = 0; c < 3; c += 1) INKS.ramp[k * 3 + c] = had[c] + ((own[c] - had[c]) * (k - last)) / (l - last);
      [last, had] = [l, own];
    }
  },
  /** An ink with so much of its light. One that isn't the web's (a galaxy's) keeps its own hue. */
  dimmed(v: number, much: number): number {
    const { ramp, ground } = INKS;
    const its = v === 0 ? ground : v;
    if (much >= 1 || its === ground) return its;
    const dark = lightAt(ground);
    const l = lightAt(its);
    const to = l <= dark ? l : Math.round(dark + (l - dark) * much);
    let out = 0xff000000;
    for (let c = 0; c < 3; c += 1) {
      const g = (ground >>> (c * 8)) & 255;
      const own = g + (((its >>> (c * 8)) & 255) - g) * much + ramp[to * 3 + c] - (g + (ramp[l * 3 + c] - g) * much);
      out |= (own < 0 ? 0 : own > 255 ? 255 : (own + 0.5) | 0) << (c * 8);
    }
    return out >>> 0;
  },
};
/** One ink over another, so many 256ths of it. */
const over1 = (a: number, b: number, much: number): number => (0xff000000 | ((((a & 0xff00ff) * (256 - much) + (b & 0xff00ff) * much) >>> 8) & 0xff00ff) | ((((a >>> 8) & 255) * (256 - much) + ((b >>> 8) & 255) * much) & 0xff00)) >>> 0;
/** Past the whole map the chart is still drawn now and then, for what is the map's own hand (`out-map.ts`): then neither its dust nor the cloth is in it. */
const OUTSIDE = { on: false };
const NOTHING_THERE: Under = { lay: () => undefined };
export function withoutWeb(draw: () => void): void {
  OUTSIDE.on = true;
  try {
    draw();
  } finally {
    OUTSIDE.on = false;
  }
}
/** THE SAME CLOTH FROM PAST THE MAP (`out-journey.ts`), by that camera; null: not all of it is there yet. `view`: the map as it stands beneath. */
export type Wide = { near: Near; caster: Caster; centre: V3 };
export function wideCloth(state: CyclicalState, env: EngineEnv, view: View): Wide | null {
  return tended(state, env, view, true) === null ? null : wideThere();
}
/** What there is of it now, with nothing done for it: at the map itself, where the map's own picture tends it. */
export function wideThere(): Wide | null {
  if (pane === null || WIDE.centre === null) return null;
  const { near, caster } = pane;
  const box = near.patches.find((it) => it.patch.depth === 0 && !it.goes);
  // (A new box takes the old one's place at once: till it has leaves the old one's stand for it, or the shape would go black at every turn of the hour's chain.)
  return box === undefined || !wovenAt(pane, 0) ? null : { near, caster, centre: WIDE.centre };
}
/** For the benches: all that is wanted of the cloth for this view is there and seen. */
export const underRests = (): boolean => pane !== null && pane.near.rest.made.length === 1 && !pane.near.rest.waits && !pane.near.rest.goes && pane.near.rest.made[0].fine === 1;
