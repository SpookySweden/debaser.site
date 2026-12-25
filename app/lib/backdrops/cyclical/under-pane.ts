import type { EngineEnv, Palette } from '../engine';
import { SEEING } from '../seeing/layers';
import type { CyclicalState, View } from './sim';
import type { Under } from './under-door';
import type { UnderPatch } from './under-hairs';
import { widthAt } from './cosmology';
import { baseOf, heightOf, liftsOf, keepLifts, openAt } from './lift';
import { H, W } from './rails';
import { newCaster, type Caster } from './web-cast';
import { PATCHES as DEPTHS } from './under-words';
import { wideOf, type Patch } from './web-hairs';
import { goneAt } from './web-throw';
import { aged, followed, following, layersOf, newNear, runsAt, taken, untilOf, type Near } from './web-near';
import type { Look } from './web-paint';
import { eyeOf, type Stand } from './web-eye';
import { startUnderHelper, type UnderHelper } from './web-thread';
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
  /** A finer patch is asked for so many depths before its own size. */
  ahead: 1.6,
  /** Its middle lies where the window's will be at so many times its own nearness; another is asked for when it is off by so much of its width. */
  meets: 1.4,
  off: 0.3,
  /** Still for so many steps at the map, and the first patch is made. */
  rests: 30,
  /** Nearer out than this (true width under one), what has moved is matched anew when it is off by so many cells. */
  anew: [12, 5] as readonly number[],
  /** Steps with no use for it, and the helper is let go. */
  ends: 3600,
  /** For the benches: today's picture, with the web kept. */
  shut: false,
};
type V3 = readonly [number, number, number];
type Asking = { depth: number; next: boolean; minute: number; until: number; anew: boolean };
type Pane = { key: string; helper: UnderHelper | null; failed: boolean; near: Near; caster: Caster; asking: Asking | null; /** What came, till the next picture. */ came: UnderPatch[]; tick: number; minute: number; pace: number; /** Steps the helper needs for a patch. */ takes: number; asked: number; rests: number; at: string; idle: number; pin: number; depths: Float32Array | null; ours: boolean; web: Uint32Array; had: Uint32Array; plane: number };
const fresh = (key: string): Pane => ({ key, helper: null, failed: false, near: newNear(null, DEPTHS.first), caster: newCaster(), asking: null, came: [], tick: -1, minute: NaN, pace: 0, takes: 240, asked: 0, rests: 0, at: '', idle: 0, pin: -1, depths: null, ours: false, web: new Uint32Array(0), had: new Uint32Array(0), plane: NaN });
let pane: Pane | null = null;
export function endUnder(): void {
  pane?.helper?.end();
  pane = null;
}
/** For the benches: the web of the last picture by itself. */
export const underWeb = (): Uint32Array | null => pane?.web ?? null;
export const underWaits = (): boolean => pane !== null && !pane.failed && pane.near.patches.length === 0;

/** Something more is being made for what is looked at now. */
export const underMakes = (): boolean => pane !== null && !pane.failed && (pane.asking !== null || pane.came.length > 0);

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
/** Where a patch's middle should lie: where the window's will be when one is as near as the patch is for. */
function middleFor(k: number, at: readonly [number, number], view: View, true1: number): [number, number] {
  const share = Math.min(1, (true1 * wideOf(k)) / PANE.meets);
  const way = [shortest(view.cx - at[0], W) * share, shortest(view.cy - at[1], H) * share];
  const most = 0.3 * wideOf(k);
  return [at[0] + Math.max(-most, Math.min(most, way[0])), at[1] + Math.max(-most, Math.min(most, way[1]))];
}
/** How far a patch has to be moved for its pinned galaxy to stand on its own piece of cloth. `plane`: how deep that lies: in the plane one looks at, whichever galaxy the map reads its zoom from, or none. */
function shiftOf(state: CyclicalState, patch: UnderPatch, minute: number, plane: number): V3 {
  const there = placeOf(state, patch.pin);
  const runs = runsAt(patch, minute);
  return [shortest(there[0] - patch.at[0] - runs * patch.goes[0], W), shortest(there[1] - patch.at[1] - runs * patch.goes[1], H), plane - patch.at[2] - runs * patch.goes[2]];
}

/** What is made next, if anything is wanted and the helper is free. */
function ask(its: Pane, state: CyclicalState, env: EngineEnv, view: View, true1: number, minute: number, plane: number): void {
  const { near } = its;
  if (its.failed || its.asking !== null || its.came.length > 0) return;
  const deep = 1 + Math.log2(true1) / 2;
  const looks = true1 > 1.05 || its.rests >= PANE.rests;
  const { dot, at } = looks ? steeredAt(state, env, view, true1) : { dot: -1, at: [0, 0] as const };
  const held = state.root.aim !== null && state.root.aim.dot === dot;
  if (dot < 0) return;
  const there = near.patches.filter((it) => !it.goes).map((it) => it.patch as UnderPatch);
  const takes = Math.max(0.05, its.takes * its.pace);
  const send = (patch: { depth: number; dot: number; at: readonly [number, number]; follows?: boolean; anew?: boolean; minute: number; until: number }): void => {
    const map = patch.anew === true ? mapOf(state, its) : undefined;
    const [x, y] = [state.rails.matterX[patch.dot], state.rails.matterY[patch.dot]];
    if (its.helper === null) {
      its.helper = startUnderHelper((came) => {
        const asked = its.asking;
        its.asking = null;
        if (came === null || asked === null) its.failed = came === null;
        else its.came.push(came);
      });
      // (Where its thread is made may still be on its way.)
      if (its.helper === null) return;
    }
    its.asking = { depth: patch.depth, next: patch.follows === true, minute: patch.minute, until: patch.until, anew: patch.anew === true };
    its.asked = 0;
    its.helper.ask({ u: state.u, n: state.n, spread: state.spread, minute: patch.minute, until: patch.until, depth: patch.depth, pin: patch.dot, by: [shortest(patch.at[0] - x, W), shortest(patch.at[1] - y, H)], follows: patch.follows, anew: patch.anew, map });
  };
  const anew = (): void => send({ depth: DEPTHS.first, dot, at: middleFor(DEPTHS.first, at, view, true1), anew: true, minute, until: untilOf(minute, takes * 5, HOUR.to) });
  // (Nothing there, or all that is there has run out long ago while nobody looked.)
  if (there.length === 0) return anew();
  const [first] = there;
  if (minute > first.until + 0.25 * (first.until - first.minute) || minute < first.minute - 0.01) return anew();
  const off = shiftOf(state, first, minute, plane);
  if (true1 < PANE.anew[0] && Math.max(Math.abs(off[0]), Math.abs(off[1])) * true1 * baseOf(env.w, env.h) > PANE.anew[1] && its.rests < 600) return anew();
  // (Asked for as finer as one is near; the coarser one first.)
  if (near.next.length === 0) for (let k = DEPTHS.first; k <= DEPTHS.last && deep >= k - PANE.ahead; k += 1) {
    const patch = there.find((one) => one.depth === k);
    const middle = middleFor(k, at, view, true1);
    const ends = { minute: first.minute, until: first.until };
    if (patch === undefined) return send({ depth: k, dot, at: middle, ...ends });
    const by = shiftOf(state, patch, minute, plane);
    const far = Math.max(Math.abs(shortest(middle[0] - patch.middle[0] - by[0], W)), Math.abs(shortest(middle[1] - patch.middle[1] - by[1], H)));
    if (far > (deep > k + 0.8 ? 0.5 : PANE.off) * wideOf(k)) return send({ depth: k, dot, at: middle, ...ends });
    // (Made for a neighbour, before the wheel took hold of this one: it hangs on this one's thread from here on. Far past a patch's own size the finer ones say where.)
    if (patch.minute !== first.minute || (k > DEPTHS.first && held && patch.pin !== dot && deep < k + 0.8)) return send({ depth: k, dot, at: middle, ...ends });
  }
  if (true1 < 1.05) return;
  const next = following(near, minute, takes, HOUR.to) as UnderPatch | null;
  if (next === null) return;
  const until = near.next[0]?.until ?? untilOf(first.until, takes * (there.length + 1), HOUR.to);
  if (until <= first.until) return;
  const by = shiftOf(state, next, minute, plane);
  send({ depth: next.depth, dot: next.pin, at: [next.middle[0] + by[0], next.middle[1] + by[1]], follows: true, minute: first.until, until });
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

/** What the helper has made goes to its place. */
function take(its: Pane, still: boolean): void {
  for (const patch of its.came.splice(0)) {
    its.takes += (Math.min(1800, its.asked) - its.takes) * 0.4;
    if (patch.depths !== null) its.depths = patch.depths;
    const { near } = its;
    const last = near.patches.find((it) => !it.goes)?.patch;
    if (last !== undefined && patch.minute === last.until && patch.minute > last.minute) near.next.push(patch);
    else {
      // (Begun anew: what hung on the old one goes with it.)
      if (last !== undefined && patch.minute !== last.minute) for (const it of near.patches) if (!it.goes && it.patch.depth > patch.depth) Object.assign(it, { goes: true, left: it.age });
      if (last !== undefined && patch.minute !== last.minute) near.next = [];
      taken(near, patch);
    }
  }
  if (still) for (const it of its.near.patches) it.age = 1;
}

/** (There are no points: only the pictures of the leaves.) */
const NO_LOOK: Look = { about: [0, 0, 0], open: 1, near: 0, clear: 1e-3, haze: 1, from: 1, cap: 8, cut: null };
/**
 * THE LAST FEW CELLS. A galaxy's thread is found in the coarse run; a leaf's own pull then draws its threads together a few cells beside that. So once a patch's leaves are seen, what is left between the galaxy steered at and the nearest
 * strand of the picture is made up by the whole patch, little by little; on the way in it comes as the leaves go to their own places (`goneAt`), for till then they lie on the coarser ones.
 */
export const LAST = { /** Looked for so far off (cells at 600 across); and a strand twice as thick may lie so many cells farther: it is the rope one saw from outside, not the nearest hair. */ far: 40, bold: 7, /** So thick against what lies about it is a strand: the thickest so many in 100 of the cells about. */ of: 0.85, /** Its share of what is left, a step. */ eases: 0.03 };
type Slide = { now: V3; to: V3; /** For which galaxy it was last looked for, and with so many ways of leaves there. */ of: string };
const SLIDES = new WeakMap<Patch, Slide>();
function settle(near: Near, steps: number, { rails, root: { aim } }: CyclicalState): void {
  const made = near.rest.made.at(-1);
  if (made !== undefined && made.woven && made.looked !== true) {
    made.looked = true;
    const its = SLIDES.get(made.patch);
    const pin = made.patch as UnderPatch;
    const dot = aim !== null && aim.dot >= 0 && rails.matterIn[aim.dot] !== 1 ? aim.dot : pin.pin;
    const of = `${dot} ${made.turn}`;
    if (its?.of !== of && goneAt(1 - Math.log2(2 * made.lens * made.stand.size) / 2, pin.depth) > (pin.depth === DEPTHS.first ? -1 : 0.5)) {
      const cell = (2 * made.lens * made.stand.size) / made.w;
      // (The picture was made of the patch as it lay then: how far it had slid by then.)
      const was = made.slid;
      const x = made.w / 2 + shortest(rails.matterX[dot] - made.stand.at[0], W) / cell;
      const y = made.h / 2 + shortest(rails.matterY[dot] - made.stand.at[1], H) / cell;
      const off = strandBy(made.lit, made.w, made.h, x, y);
      if (off !== null) SLIDES.set(pin, { now: its?.now ?? was, to: [was[0] - off[0] * cell, was[1] - off[1] * cell, 0], of });
    }
  }
  const by = 1 - (1 - LAST.eases) ** steps;
  for (const { patch } of near.patches) {
    const its = SLIDES.get(patch);
    if (its !== undefined) its.now = its.now.map((v, c) => v + (its.to[c] - v) * by) as unknown as V3;
  }
}
/** How far off a place in a picture of matter the nearest strand lies (cells); null: the place isn't in it, or nothing stands out there. */
function strandBy(lit: Float32Array, w: number, h: number, x: number, y: number): readonly [number, number] | null {
  const far = Math.round((LAST.far * w) / 600);
  const edge = far + Math.round(w / 40);
  const [x0, y0, side] = [Math.floor(x) - edge, Math.floor(y) - edge, 2 * edge + 1];
  if (x0 < 1 || y0 < 1 || x0 + side >= w - 1 || y0 + side >= h - 1) return null;
  // (By the logarithm, a little soft, and against what lies about it.)
  const soft = new Float32Array(side * side);
  for (let b = 0; b < side; b += 1) for (let a = 0; a < side; a += 1) {
    let sum = 0;
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) sum += Math.log2(lit[((y0 + b + j) * w + x0 + a + i) * 4] + 0.05) * (2 - Math.abs(i)) * (2 - Math.abs(j));
    soft[b * side + a] = sum / 16;
  }
  const r = Math.max(3, Math.round((9 * w) / 600));
  const sums = new Float64Array((side + 1) * (side + 1));
  for (let b = 0; b < side; b += 1) for (let a = 0; a < side; a += 1) sums[(b + 1) * (side + 1) + a + 1] = soft[b * side + a] + sums[b * (side + 1) + a + 1] + sums[(b + 1) * (side + 1) + a] - sums[b * (side + 1) + a];
  const out = soft.map((v, i) => {
    const [a, b] = [i % side, Math.floor(i / side)];
    const [a0, a1, b0, b1] = [Math.max(0, a - r), Math.min(side, a + r + 1), Math.max(0, b - r), Math.min(side, b + r + 1)];
    return v + 0.5 * (v - (sums[b1 * (side + 1) + a1] - sums[b0 * (side + 1) + a1] - sums[b1 * (side + 1) + a0] + sums[b0 * (side + 1) + a0]) / ((a1 - a0) * (b1 - b0)));
  });
  const least = out.slice().sort()[Math.floor(out.length * LAST.of)];
  let [best, X, Y] = [Infinity, 0, 0];
  for (let b = 1; b < side - 1; b += 1) for (let a = 1; a < side - 1; a += 1) {
    const v = out[b * side + a];
    if (v < least) continue;
    const [i, j] = [x0 + a + 0.5 - x, y0 + b + 0.5 - y];
    const d = Math.sqrt(i * i + j * j);
    if (d > far) continue;
    const score = d - LAST.bold * (v - least);
    if (score < best) [best, X, Y] = [score, i, j];
  }
  return best === Infinity ? null : [X, Y];
}

/** The picture: what is under the map, and how much of the dust is left beside it. */
export function underPane(state: CyclicalState, env: EngineEnv, palette: Palette, view: View, seen: number): Under | null {
  if (PANE.shut) return null;
  const { w, h } = env;
  const minute = state.rails.f * 60;
  // (Another way of seeing, another part of the hour, a meeting's lens: the map alone.)
  if (minute < HOUR.from || minute >= HOUR.to || (SEEING.layer !== 'off' && SEEING.layer !== 'natural') || SEEING.lens !== null || (state.root.round ?? undefined) !== undefined) return null;
  const key = `${state.u} ${state.n} ${state.spread} ${state.cycle.matter.n}`;
  if (pane === null || pane.key !== key) {
    endUnder();
    pane = fresh(key);
  }
  const its = pane;
  const { near } = its;
  const true1 = view.z * view.k;
  const height = heightOf(view.z, view.lift);
  const open = openAt(height);
  const steps = its.tick < 0 || state.tick < its.tick ? 0 : Math.min(30, state.tick - its.tick);
  its.tick = state.tick;
  const ran = minute - its.minute;
  if (steps > 0 && ran >= 0 && ran < 1) its.pace = its.pace === 0 ? ran / steps : its.pace + (ran / steps - its.pace) * 0.1;
  its.minute = minute;
  its.asked += steps;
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
  followed(near, minute);
  for (let i = 0; i < Math.max(steps, still ? 1 : 0); i += 1) aged(near, still);
  ask(its, state, env, view, true1, minute, plane);
  its.idle = true1 > 1.05 ? 0 : its.idle + steps;
  if (its.idle > PANE.ends && its.asking === null && its.helper !== null) {
    endUnder();
    return null;
  }

  const [first] = near.patches.filter((it) => it.patch.depth === DEPTHS.first);
  if (first === undefined) return null;
  // (Each patch goes with the galaxy it hangs on.)
  const deep = 1 + Math.log2(true1) / 2;
  settle(near, still ? 60 : steps, state);
  let last: V3 = [0, 0, 0];
  for (const { patch, goes } of near.patches) {
    const own = SLIDES.get(patch)?.now ?? [0, 0, 0];
    const gone = goneAt(deep, patch.depth);
    const slid = patch.depth === DEPTHS.first ? own : (own.map((v, c) => last[c] + (v - last[c]) * gone) as unknown as V3);
    if (!goes) last = slid;
    patch.by = shiftOf(state, patch as UnderPatch, minute, plane).map((v, c) => v + slid[c]) as unknown as V3;
    patch.slid = slid;
  }
  // (The map spreads in steps of a 512th, which a crowd of dots doesn't show and a whole web does: it goes evenly, about the galaxy steered at. Never a fifth of a cell between the two.)
  const smooth = Math.abs(widthAt(state.rails.f) / view.k - 1) < 0.002 ? widthAt(state.rails.f) : view.k;
  const finest = near.patches.filter((it) => !it.goes).at(-1) ?? first;
  const held1 = placeOf(state, (finest.patch as UnderPatch).pin);
  const eyeX = view.cx + shortest(held1[0] - view.cx, W) * (1 - view.k / smooth);
  const eyeY = view.cy + shortest(held1[1] - view.cy, H) * (1 - view.k / smooth);
  const stand: Stand = { at: [eyeX, eyeY, -height], turn: 0, tip: 0, size: plane + height, lens: w / 2 / (baseOf(w, h) * smooth) };
  const { over } = layersOf(near, stand, w, h, minute, { square: true, half: PANE.layer * true1, shine: PANE.shine });
  const rests = over.rests ?? [];
  // (As much of the dust goes out as there is of the cloth.)
  const come = clear(near.rest.come);
  if (rests.length === 0 || come <= 0) return null;
  const ground = state.ground === 0 ? 0xff000000 : state.ground;
  if (its.web.length !== w * h) Object.assign(its, { web: new Uint32Array(w * h), had: new Uint32Array(w * h) });
  const { web, had, caster } = its;
  return {
    lay: (pixels, dust) => {
      caster.paint(web, w, h, 0, eyeOf(stand, w, h), NO_LOOK, { light: 1 }, palette, ground, minute, 0, over, null);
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
        const one = (((d & 0xff00ff) * (256 - there) + (its1 & 0xff00ff) * there) >>> 8) & 0xff00ff;
        pixels[i] = (0xff000000 | one | ((((d >>> 8) & 255) * (256 - there) + ((its1 >>> 8) & 255) * there) & 0xff00)) >>> 0;
      }
    },
  };
}
/** For the benches: all that is wanted of the cloth for this view is there and seen. */
export const underRests = (): boolean => pane !== null && pane.near.rest.made.length === 1 && !pane.near.rest.waits && !pane.near.rest.goes && pane.near.rest.made[0].fine === 1;
