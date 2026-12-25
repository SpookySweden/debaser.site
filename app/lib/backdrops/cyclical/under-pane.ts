import type { EngineEnv, Palette } from '../engine';
import { SEEING } from '../seeing/layers';
import type { CyclicalState, View } from './sim';
import type { Under } from './under-door';
import type { UnderPatch } from './under-hairs';
import { widthAt } from './cosmology';
import { baseOf, heightOf, liftsOf, keepLifts, openAt } from './lift';
import { H, W } from './rails';
import { newCaster, type Caster, type Layer } from './web-cast';
import { PATCHES as DEPTHS } from './under-words';
import { wideOf } from './web-hairs';
import { aged, followed, following, layersOf, newNear, runsAt, sizeAt, taken, untilOf, type Near } from './web-near';
import type { Eye, Look } from './web-paint';
import { ease } from './web-ripples';
import { startUnderHelper, type UnderHelper } from './web-thread';
import { HOUR } from './web-words';

/**
 * INTO THE ROPE, the page's side: which patches of the web lie under the map, how much of them, and the picture. The map's own camera looks at them. NOTHING HERE MOVES A GALAXY: not the picture's, not the pointer's.
 *
 * THE MAP SPREADS: it draws its places farther apart as the hour runs (`view.k`), its sizes not. So the web is as deep as the picture is truly wide: a map over (zoom times spread).
 */
export const PANE = {
  /** The dust goes out and the web comes up between these zooms, by how wide the picture truly is (a map over so much). */
  comes: [1.5, 4] as readonly number[],
  /** How the depth is seen, in shares of the way to what one steers at: nothing nearer than, all from, then to a third in, beginning at. */
  slab: [0.2, 0.7, 0.28, 1.12] as readonly number[],
  /** At first only a layer about the map's own plane is seen, so that a thread of the web comes up where the map has one; so thick each way (maps), and so many times thicker by the end of `opens` (true zooms): then all of the depth is in. */
  layer: [0.02, 10] as readonly number[],
  opens: [2.4, 8] as readonly number[],
  /** So many times the light while it is that thin: as much of the window is lit then as before and after. */
  thin: 3.2,
  /** A finer patch is asked for so many depths before its own size. */
  ahead: 1.6,
  /** Its middle lies where the window's will be at so many times its own nearness; another is asked for when it is off by so much of its width. */
  meets: 1.4,
  off: 0.3,
  /** Still for so many steps at the map, and the first patch is made. */
  rests: 30,
  /** Nearer out than this (true width under one), what has moved is matched anew when it is off by so many cells. */
  anew: [12, 5] as readonly number[],
  /** By depth, so that each comes in as bright as the one it comes out of. */
  lights: [0, 0, 7.5, 2.3, 0.8, 0.45] as readonly number[],
  /** Light, against the web in depth. */
  light: 1,
  /** Past its own size a patch has ever fewer points in the window: its light rises by so many doublings a depth, so that the picture doesn't sag before the next one is all there. */
  rises: 0.9,
  /** About so many points a picture, and a layer of it at most: dealt by how much each layer shows, so that a third one coming in takes from the others, little by little. */
  budget: [27_000, 24_000] as readonly number[],
  /** Less of a depth than this isn't drawn. */
  least: 0.08,
  /** Steps with no use for it, and the helper is let go. */
  ends: 3600,
  /** How much of this web is left where the way to one galaxy has taken over (`toward-pane.ts`); 1 without it. */
  left: 1,
  /** For the benches: today's picture, with the web kept. */
  shut: false,
};
type V3 = readonly [number, number, number];
type Asking = { depth: number; next: boolean; minute: number; until: number; anew: boolean };
type Pane = { key: string; helper: UnderHelper | null; failed: boolean; near: Near; caster: Caster; asking: Asking | null; /** What came, till the next picture. */ came: UnderPatch[]; tick: number; minute: number; pace: number; /** Steps the helper needs for a patch. */ takes: number; asked: number; rests: number; at: string; idle: number; pin: number; depths: Float32Array | null; ours: boolean; web: Uint32Array; had: Uint32Array; cover: Float32Array; plane: number };
const fresh = (key: string): Pane => ({ key, helper: null, failed: false, near: newNear(null, DEPTHS.first), caster: newCaster(), asking: null, came: [], tick: -1, minute: NaN, pace: 0, takes: 240, asked: 0, rests: 0, at: '', idle: 0, pin: -1, depths: null, ours: false, web: new Uint32Array(0), had: new Uint32Array(0), cover: new Float32Array(0), plane: NaN });
let pane: Pane | null = null;
export function endUnder(): void {
  pane?.helper?.end();
  pane = null;
}
/** For the benches: the web of the last picture by itself. */
export const underWeb = (): Uint32Array | null => pane?.web ?? null;
export const underWaits = (): boolean => pane !== null && !pane.failed && pane.near.patches.length === 0;

/** For whoever goes on from here to one galaxy (`toward-pane.ts`): the helper, while nobody waits for it, and which galaxy its finest patch hangs on. */
export const underGoes = (): { helper: UnderHelper; pin: number; idle: boolean } | null => {
  const last = pane?.near.patches.filter((it) => !it.goes).at(-1)?.patch as UnderPatch | undefined;
  return pane === null || pane.failed || pane.helper === null || last === undefined ? null : { helper: pane.helper, pin: last.pin, idle: pane.asking === null };
};

/** Something more is being made for what is looked at now. */
export const underMakes = (): boolean => pane !== null && !pane.failed && (pane.asking !== null || pane.came.length > 0);

const shortest = (d: number, span: number): number => d - span * Math.round(d / span);
const clear = (v: number): number => Math.max(0, Math.min(1, v));
const between = (v: number, [from, to]: readonly number[]): number => ease(clear(Math.log(v / from) / Math.log(to / from)));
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
    if (far > (deep > k + 0.8 ? 0.5 : PANE.off) * wideOf(k)) return k === DEPTHS.first ? anew() : send({ depth: k, dot, at: middle, ...ends });
    // (Made for a neighbour, before the wheel took hold of this one: it hangs on this one's thread from here on. Far past a patch's own size the finer ones say where.)
    if (patch.minute !== first.minute || (held && patch.pin !== dot && deep < k + 0.8)) return k === DEPTHS.first ? anew() : send({ depth: k, dot, at: middle, ...ends });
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
function take(its: Pane, still: boolean): boolean {
  let changed = false;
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
      changed = true;
    }
  }
  if (still) for (const it of its.near.patches) it.age = 1;
  return changed;
}

const still1 = { right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, 1] } as const;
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
  let changed = take(its, still);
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
  changed = followed(near, minute) || changed;
  for (let i = 0; i < Math.max(steps, still ? 1 : 0); i += 1) changed = aged(near, still) || changed;
  if (changed) its.caster.strands(near.patches.map((it) => it.shown));
  ask(its, state, env, view, true1, minute, plane);
  its.idle = true1 > 1.05 ? 0 : its.idle + steps;
  if (its.idle > PANE.ends && its.asking === null && its.helper !== null) {
    endUnder();
    return null;
  }

  const [first] = near.patches.filter((it) => it.patch.depth === DEPTHS.first);
  const zooms = between(true1, PANE.comes);
  if (first === undefined || zooms <= 0) return null;
  // (All of it taken over: nothing is laid, and no dust comes back either.)
  if (PANE.left <= 0 && zooms >= 1) return { lay: () => undefined };
  // How much of the web there is in each part of the window: as far as its first patch reaches.
  const bases = near.patches.filter((it) => it.patch.depth === DEPTHS.first).map((it) => ({ much: it.goes ? it.left * (1 - Math.max(0, ...near.patches.filter((o) => o.patch.depth === DEPTHS.first && !o.goes).map((o) => o.age))) : it.age, patch: it.patch as UnderPatch, by: shiftOf(state, it.patch as UnderPatch, minute, plane) }));
  const per = baseOf(w, h) * true1;
  const cover = (x: number, y: number): number => {
    let sum = 0;
    for (const { much, patch, by } of bases) {
      const dx = shortest(view.cx + (x - w / 2) / per - patch.middle[0] - by[0], W) / patch.ball;
      const dy = shortest(view.cy + (y - h / 2) / per - patch.middle[1] - by[1], H) / patch.ball;
      const q = dx * dx + dy * dy;
      sum += much * (q >= 0.94 ? 0 : q <= 0.5 ? 1 : ease((0.94 - q) / 0.44));
    }
    return zooms * Math.min(1, sum);
  };
  // (The first patch is all there from the start for `web-near.ts`; how much of it is seen goes by `zooms`, as the dust does: so the one takes the other's place.)
  const size = sizeAt(Math.max(DEPTHS.first, 1 + Math.log2(true1) / 2));
  // (The stand of `web-near.ts`, in the space of the finest patch that is there: what one looks at.)
  const finest = near.patches.filter((it) => !it.goes).at(-1) ?? first;
  const own = shiftOf(state, finest.patch as UnderPatch, minute, plane);
  // (The map spreads in steps of a 512th, which a crowd of dots doesn't show and a whole web does: it goes evenly, about the galaxy steered at. Never a fifth of a cell between the two.)
  const smooth = Math.abs(widthAt(state.rails.f) / view.k - 1) < 0.002 ? widthAt(state.rails.f) : view.k;
  const held1 = placeOf(state, (finest.patch as UnderPatch).pin);
  const eyeX = view.cx + shortest(held1[0] - view.cx, W) * (1 - view.k / smooth);
  const eyeY = view.cy + shortest(held1[1] - view.cy, H) * (1 - view.k / smooth);
  const eye: Eye = { ...still1, at: [0, 0, 0], lens: w / 2 / (baseOf(w, h) * smooth) };
  const { over: every } = layersOf(near, { at: [view.cx - own[0], view.cy - own[1], (finest.patch as UnderPatch).at[2] - size], turn: 0, tip: 0, size }, w, h, minute, false);
  // (A depth of which there is next to nothing yet costs as much as a whole one: it comes in from nothing a little later.)
  const over = every.map((layer) => ({ ...layer, much: (layer.much - PANE.least) / (1 - PANE.least) })).filter((layer) => layer.much > 0);
  const way = 1 / seen;
  const opened = clear(Math.log(true1 / PANE.opens[0]) / Math.log(PANE.opens[1] / PANE.opens[0]));
  // (How thick a layer is seen about the plane one looks at, in shares of the way to it.)
  const thick = (PANE.layer[0] * Math.exp(Math.log(PANE.layer[1]) * opened)) / way;
  const slab = true1 >= PANE.opens[1] ? PANE.slab : [Math.max(PANE.slab[0], 1 - 2 * thick), Math.max(PANE.slab[1], 1 - thick), Math.min(PANE.slab[2], 0.45 * thick), Math.min(PANE.slab[3], 1 + 0.6 * thick)];
  const shows = ({ much, there }: { much: number; there: number }): number => much * (1 - 0.6 * there);
  const all = over.reduce((sum, layer) => sum + shows(layer), 1e-6);
  const layers: Layer[] = over.map((layer) => {
    const patch = near.patches.find((it) => it.shown === layer.shown)?.patch as UnderPatch;
    const by = shiftOf(state, patch, minute, plane);
    const one = 1 / (2 * patch.ball);
    const s = way * one;
    const look: Look = { about: [0, 0, 0], open: 1, near: slab[0] * s, clear: slab[1] * s, haze: slab[2] * s, from: slab[3] * s, cap: 8, cut: null, budget: Math.max(2000, Math.min(PANE.budget[1], (PANE.budget[0] * shows(layer)) / all)) };
    return { ...layer, light: PANE.lights[patch.depth] * PANE.light * PANE.thin ** (1 - opened) * 2 ** (PANE.rises * Math.max(-0.3, Math.min(1, 1 + Math.log2(true1) / 2 - patch.depth))), much: layer.much * zooms * PANE.left, look, eye: { ...eye, at: [shortest(eyeX - by[0] - patch.middle[0], W) * one, shortest(eyeY - by[1] - patch.middle[1], H) * one, (-height - by[2] - patch.middle[2]) * one] } };
  });
  if (layers.length === 0) return null;
  const ground = state.ground === 0 ? 0xff000000 : state.ground;
  if (its.web.length !== w * h) Object.assign(its, { web: new Uint32Array(w * h), had: new Uint32Array(w * h) });
  const { web, had, caster } = its;
  return {
    lay: (pixels, dust) => {
      caster.paint(web, w, h, 0, eye, layers[0].look, { light: (first.patch as UnderPatch).light }, palette, ground, minute, 0, layers, null);
      // (The corners tell whether any of the window is past the patch: then the dust is drawn too.)
      const least = Math.min(cover(0, 0), cover(w, 0), cover(0, h), cover(w, h), cover(w / 2, 0), cover(w / 2, h), cover(0, h / 2), cover(w, h / 2));
      const dusts = least < 0.995;
      if (dusts) {
        had.set(pixels);
        dust(pixels);
      }
      const on = web;
      const floor = ground >>> 0;
      if (!dusts) {
        for (let i = 0; i < on.length; i += 1) if (pixels[i] === 0 && on[i] !== floor) pixels[i] = on[i];
        return;
      }
      const [g0, g1, g2] = [floor & 255, (floor >>> 8) & 255, (floor >>> 16) & 255];
      // (How much there is of the web is read on every eighth cell and goes evenly between.)
      const [cols, rows] = [Math.ceil(w / 8) + 1, Math.ceil(h / 8) + 1];
      if (its.cover.length < cols * rows) its.cover = new Float32Array(cols * rows);
      const net = its.cover;
      for (let y = 0, i = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1, i += 1) net[i] = cover(x * 8, y * 8);
      for (let y = 0, i = 0; y < h; y += 1) {
        const v = (y & 7) / 8;
        const row = (y >> 3) * cols;
        for (let x = 0; x < w; x += 1, i += 1) {
          // (A galaxy, or what else was there before the dust: it stays.)
          if (had[i] !== 0) {
            pixels[i] = had[i];
            continue;
          }
          const d = pixels[i];
          const its1 = on[i];
          if (d === 0) {
            if (its1 !== floor) pixels[i] = its1;
            continue;
          }
          const j = row + (x >> 3);
          const u = (x & 7) / 8;
          const there = 1 - ((net[j] * (1 - u) + net[j + 1] * u) * (1 - v) + (net[j + cols] * (1 - u) + net[j + cols + 1] * u) * v);
          const a = g0 + ((d & 255) - g0) * there;
          const b = g1 + (((d >>> 8) & 255) - g1) * there;
          const c = g2 + (((d >>> 16) & 255) - g2) * there;
          const [p, q, r] = [its1 & 255, (its1 >>> 8) & 255, (its1 >>> 16) & 255];
          pixels[i] = (0xff000000 | ((r > c ? r : c) << 16) | ((q > b ? q : b) << 8) | (p > a ? p : a)) >>> 0;
        }
      }
    },
  };
}
