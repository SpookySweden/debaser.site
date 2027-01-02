/**
 * INTO A GAS WORLD, on the page: which bodies are drawn by it, what it is told of them, and how it comes in. `draw-bodies.ts` calls `drawGasWorld` in place of the striped disc, its
 * night, its weather, its cloud tops and its air: one drawer from ball to deep. Off, or till a world's air is grown (`helper.ts`), it says no and today's are drawn.
 */
import { EVEN_WHEEL, glideAt, glideGoal } from '../../even-wheel';
import type { StarState } from '../state';
import type { StarSystem } from '../universe';
import { looking } from '../../seeing/looking';
import { GAS_DECK, deckOf } from '../giants';
import { scratch } from '../draw-lists';
import { PRACTICE, ballLeft, dropSpare, giveOnce, isReady, makeReady, nearestLeft, practise, wakePractice } from './ahead';
import { drawGas, drawGasRing, type GasView, viewed } from './draw';
import { type GasLook, dyedBy, gasOf } from './looks';
import { canGrow, growing, hereOf, holdGas, letGo, orderGas, orderPractice, skinOf } from './helper';
import { zoomIn } from '../zoomfx';
import { LEAN, tellRings } from './rings';
import type { Skin } from './skin';
import { DEEP, GAS_NEAR, GAS_WAY, PAGE_LEAST, SHARE_LEAST, heightAt, ringPart, shareAt } from './way';

type Known = { radius: number; look: GasLook; seed: number; turn: number; key: string };
const known = new WeakMap<readonly StarSystem[], Map<number, Known | null>>();
/** What the book says of system `k`'s planet `p`: its look and what its air is grown from; null where it is no gas world. */
export function gasKnown(systems: readonly StarSystem[], k: number, p: number): Known | null {
  let list = known.get(systems);
  if (list === undefined) known.set(systems, (list = new Map()));
  let one = list.get(k * 16 + p);
  const radius = systems[k]?.planets[p]?.radius ?? 0;
  // (Made another size on the EDIT card, it is asked again.)
  if (one === undefined || (one !== null && one.radius !== radius)) {
    one = null;
    if (k >= 0 && deckOf(systems, k, p) === GAS_DECK) { const made = gasOf(systems, k, p); one = { ...made, radius, key: `${made.seed}:${made.turn.toFixed(4)}` }; }
    list.set(k * 16 + p, one);
  }
  return one;
}
/** Whether the way goes down into this world (for the camera and the wheel: it doesn't wait for the air to be grown). */
export const goesIn = (state: StarState, k: number, p: number): boolean => GAS_WAY.on && state.features.omega && gasKnown(state.systems, k, p) !== null;

/** Whose way the air was ordered for: another sky's picture (one made ahead, that nobody is in) says nothing of it. */
let orders: object | null = null;
/** (A mark for each sky, so that none is held on to for it.) */
const marks = new WeakMap<StarState, object>();
/** The first part of a flight has work enough of its own (a new system's ground and weather are made): nothing is practised in it. */
const BUSY = 0.25;
/** Till here in it all but the nearest waits for the air to be grown; on a slower machine it goes on beside it from here. */
const WAITS_TILL = 0.72;
/** (It is practised in a dyed look, as every world's is that is seen: in its undyed numbers, whole ones, the drawer was made ready for another kind of list.) */
const INK = 0xffa0b060;
/** The first gas world of system `k` (null: it has none). */
function firstOf(systems: readonly StarSystem[], k: number): Known | null {
  for (let p = 0; p < (systems[k]?.planets.length ?? 0) && p < 16; p += 1) { const one = gasKnown(systems, k, p); if (one !== null) return one; }
  return null;
}
/**
 * From how many cells across its radius on the ball as it always was is large in the picture, and when it last was: then nothing is practised, for what the eye sees comes first. (Rolled to from its own sun
 * it stands large till the air is there: so all of it is practised before, on the way to that sun or resting there.)
 */
/** (`doneBy`: from there in the flight to a gas world whatever isn't practised yet gives way to the world's own air.) */
export const PRACTISES = { waits: true, large: 60, doneBy: 0.88 };
let largeAt = -Infinity;
/**
 * And while one ROLLS over that ball where it is dearest to draw (from `DEAR` cells across its radius to SKYLINE) the growing rests, for so many steps in all at one world: beside it the very same ball took the page a
 * third longer. A late air is allowed, a jerking roll isn't; and who hangs still has it grown on.
 */
const DEAR = 170;
export const RESTS = { most: 150, on: true };
const REST = { of: null as Known | null, dearAt: -Infinity, rolledAt: -Infinity, steps: 0, at: 0 };
function restNow(state: StarState, one: Known | null): boolean {
  const { visit, clock } = state, r = REST;
  if (one !== r.of) Object.assign(r, { of: one, steps: 0, rolledAt: -Infinity });
  if (visit !== null && Math.abs(visit.zoom - visit.shown) > 0.01 * visit.shown) r.rolledAt = clock;
  const rests = RESTS.on && one !== null && growing() && Math.abs(clock - r.dearAt) < 0.1 && Math.abs(clock - r.rolledAt) < 0.4 && r.steps < RESTS.most;
  if (rests) r.steps += Math.min(6, Math.max(0, (clock - r.at) * 60));
  r.at = clock;
  return rests;
}
/**
 * Once a picture, before it is drawn (`sim.ts`): the world one has set off for, by a click, a key or the wheel, has its air ordered at once; gone elsewhere, it is let go. Then one piece, and never more,
 * of what is made ready out of sight (`ahead.ts`).
 */
export function gasAhead(state: StarState): void {
  if (!GAS_WAY.on || !state.features.omega) return;
  giveOnce();
  const { visit } = state, one = visit === null || visit.planet < 0 ? null : gasKnown(state.systems, visit.system, visit.planet);
  if (one !== null) { orderGas(one); orders = marks.get(state) ?? {}; marks.set(state, orders); } else if (orders !== null && orders === marks.get(state)) { letGo(); orders = null; }
  // (Another sky's picture, that nobody is in, has nothing to say here.)
  const near = visit === null ? null : one ?? firstOf(state.systems, visit.system);
  if (visit !== null && near === null) dropSpare();
  if (near !== null && PRACTICE.left > 0) orderPractice();
  const arrive = visit?.arrive ?? 1, ball = Math.abs(state.clock - largeAt) < 0.1 && PRACTISES.waits;
  const may = near !== null && PRACTICE.left > 0 && arrive > BUSY && !ball;
  // One thing at a time beside the page: while the air grows nothing but the first near clouds is practised, for that keeps two threads more at work, and with three beside it the page's own was held up (a millisecond and more in every
  // picture of the flight, forty in some). Is it here while one still flies, the practising comes first: what is met unpractised among the clouds is dearer than a few pictures more of the ball as it was, small yet.
  if (may && wakePractice()) return;
  const here = one === null ? null : hereOf(one.key);
  LEAN.one = growing();
  holdGas(restNow(state, one));
  if (may && (arrive < PRACTISES.doneBy || one === null) && (here !== null || !growing() || nearestLeft() || ballLeft() || (one !== null && arrive > WAITS_TILL)) && practise(ownLook(near.look, INK), state.clock, state.w, state.h, here === null)) return;
  makeReady(here, one !== null, state.w, state.h);
}

/** The camera's distance from its middle on the way in, for `plain` (where the zoom alone would put it): the page's, and the true height over its clouds. */
export function gasDistance(plain: number, radius: number): { distance: number; height: number } {
  const skyline = 1.1 * radius;
  if (plain >= skyline) return { distance: plain, height: plain / radius - 1 };
  const height = heightAt(plain / skyline);
  return { distance: radius * Math.max(PAGE_LEAST, 1 + height), height };
}
export { SHARE_LEAST };

/**
 * What the corner says of the way in (`cyclical/readout.ts` gasLine): which deck one is in, how far over the clouds (0 under their tops), how much air lies over one and how warm it is.
 * Null farther out than SKYLINE, off, and anywhere else. (Jupiter's own ladder: 0.7 bar at the tops, 2 at the second deck, 6 at the water, 12 where the light ends.)
 */
export function gasSaid(state: StarState): { deck: number; km: number; bar: number; celsius: number } | null {
  const visit = state.visit, low = visit?.under;
  if (visit === null || low === undefined || low >= 0.1 || visit.planet < 0) return null;
  const one = goesIn(state, visit.system, visit.planet) ? gasKnown(state.systems, visit.system, visit.planet) : null;
  if (one === null) return null;
  const dep = Math.max(0, -low / DEEP), over = low / DEEP - 0.35;
  const bar = 0.7 * 17 ** dep;
  // (Air pressed together warms as its pressure to the 0.29.)
  return { deck: over > 0 ? 0 : dep < 0.3 ? 1 : dep < 0.62 ? 2 : dep < 0.82 ? 3 : dep < 0.96 ? 4 : 5, km: over > 0 ? low * 71000 * (one.radius / 0.7) : 0, bar, celsius: one.look.warm * 17 ** (0.29 * dep) - 273 };
}

const rgb = (c: number): [number, number, number] => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
/** A world's look in its own colour, kept while it has that colour. */
const dyed = new WeakMap<GasLook, { ink: number; look: GasLook }>();
function ownLook(look: GasLook, ink: number): GasLook {
  let has = dyed.get(look);
  if (has === undefined || has.ink !== ink) dyed.set(look, (has = { ink, look: dyedBy(look, rgb(ink)) }));
  return has.look;
}

/** When each world's air came, so that it comes in over a moment and not at a blow: where the ball as it always was has just been seen (`wasOld`: the clock when it was last drawn so). */
const came = new WeakMap<Skin, number>(), wasOld = new WeakMap<Known, number>();
const COMES = 0.9;
/** And its near clouds only when the two balls have gone over into each other (`from`: so long after that, seconds), rising out of their decks for so long (`in`): the first of a page's life in the middle of it were its dearest pictures. */
export const RISES = { from: 0.03, in: 0.7 };
/**
 * The two balls while one goes over into the other. Both drawn in every picture were twice a picture's work for a second on end: so, from `BOTH` cells across the radius up, they are drawn by turns, one a
 * picture, and the other's cells are those of a picture or two before. (`has`: the new one has been drawn.)
 */
const BOTH = 30;
const OVER = { of: null as Skin | null, turn: 0, has: false, old: new Uint32Array(0), own: new Uint32Array(0) };
/** Which cells are the new ball's already. */
const isOwn = (x: number, y: number, part: number): boolean => ((x * 7 + y * 11 + ((x * y) & 5)) & 15) / 16 < part;
function goOver(pixels: Uint32Array, w: number, h: number, skin: Skin, large: boolean, part: number, old: () => void, own: () => void): void {
  if (OVER.of !== skin || OVER.old.length !== pixels.length) Object.assign(OVER, { of: skin, turn: 0, has: false, old: new Uint32Array(pixels.length), own: new Uint32Array(pixels.length) });
  // (The one most of the cells show is drawn two pictures of three, so that a roll stays even.)
  const olds = !large || (part < 0.35 ? OVER.turn % 3 !== 2 : part > 0.65 ? OVER.turn % 3 === 2 : OVER.turn % 2 === 0);
  if (olds) { old(); OVER.old.set(pixels); }
  if (!large || !olds) { own(); OVER.own.set(pixels); OVER.has = true; }
  OVER.turn += 1;
  if (!OVER.has && large) return;
  const other = olds && large ? OVER.own : OVER.old, takes = olds && large;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (isOwn(x, y, part) === takes) pixels[y * w + x] = other[y * w + x];
}

/**
 * NOTHING GOES OVER IN SIGHT. By the wheel one is at a gas world in some two seconds, and its air takes five to grow: today's ball stood there large, and then the other came over it. So while the air isn't here the ball grows ever more
 * slowly the larger it stands (its radius from a sixteenth of `full` to `full`, a share of the picture's width; `quick` to `creep`: by how much of itself a second, as a logarithm), and never stops: the one goes over into the other while it is a small thing far off. Then it
 * comes on, by `goes` at the most, reached in `on` seconds. The ball's growing is what is held and not the flight's share: nearly all of it lies in the last hundredths of the way. An air that doesn't come in `most` seconds isn't waited for,
 * nor one that can't. An air that is here as the ball gets so large changes nothing.
 */
export const HOLDS = { full: 0.025, quick: 4, creep: 0.05, goes: 3, on: 0.9, most: 9, /** The most the pace changes by from one picture to the next. */ step: 0.3 };
const SLOWED = new WeakMap<object, { pace: number; grow: number; waited: number; r: number; arrive: number }>();
/** How large the world one goes to was drawn in the last picture, and when that was. */
export const STOOD = { of: null as Known | null, r: 0, at: -Infinity };
/** While a flight is held so, or was: by how much of itself the ball may grow in this picture, as a logarithm, however the flight brings it nearer (null: it was not held). `waits`: the air isn't here yet. */
export function gasGrows(state: StarState): { most: number; waits: boolean } | null {
  const has = state.visit === null ? undefined : SLOWED.get(state.visit);
  return has === undefined || has.waited === 0 ? null : { most: has.grow / 60, waits: has.grow < HOLDS.goes };
}
/** The share of its pace the flight goes on by in this step. `r`: how many cells the world is across its radius from where one is, drawn as a ball yet or not: held only once it is one, it had grown too far by then. */
export function gasPace(state: StarState, r: number): number {
  const { visit, clock } = state;
  if (visit === null || visit.arrive >= 1 || visit.planet < 0 || !goesIn(state, visit.system, visit.planet)) return 1;
  const one = gasKnown(state.systems, visit.system, visit.planet), skin = one === null ? null : hereOf(one.key);
  let has = SLOWED.get(visit);
  if (has === undefined) SLOWED.set(visit, (has = { pace: 1, grow: HOLDS.quick, waited: 0, r: 0, arrive: visit.arrive }));
  // (Its air is here and laid out. Where today's ball stood already it has gone over by then; where the world was still a point of light there is nothing to go over.)
  const here = skin !== null && isReady(skin) && (came.has(skin) ? clock - (came.get(skin) as number) >= COMES : clock - STOOD.at > 0.1);
  const done = here || has.waited >= HOLDS.most || !canGrow();
  const near = Math.min(1, Math.max(0, 1 + Math.log(Math.max(1e-9, r / (HOLDS.full * state.w))) / Math.log(16)));
  const way = visit.arrive - has.arrive, steep = r > 0 && has.r > 0 && way > 0 ? Math.max(0, Math.log(r / has.r)) / way : 0;
  Object.assign(has, { r, arrive: visit.arrive });
  if (done && has.waited === 0) return 1;
  if (near > 0 && !done) has.waited += 1 / 60;
  const aim = done ? HOLDS.goes : HOLDS.quick * (HOLDS.creep / HOLDS.quick) ** (near * near * (3 - 2 * near));
  has.grow = Math.min(aim, has.grow * (HOLDS.goes / HOLDS.creep) ** (1 / 60 / HOLDS.on));
  // (How much the ball would grow in this picture at the flight's own pace, as it grew in the last.)
  const would = steep / 60 / visit.seconds, pace = would > 1e-9 ? Math.min(1, has.grow / 60 / would) : 1;
  return (has.pace = Math.max(has.pace - HOLDS.step, Math.min(has.pace + HOLDS.step, pace)));
}

export type GasHere = { n: number; mine: boolean; focal: number; frame: ArrayLike<number>; facing: { rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; fx: number; fy: number; fz: number }; black: number; ground: number; pale: number; sun: number; clock: number; still: boolean; second?: { x: number; y: number; z: number; lit2: number; ink: number }; size: number };
/** Body `n` of the picture, if it is a gas world whose air is grown; `old` draws it as it always was, under one that is just coming. Says whether it did. */
export function drawGasWorld(pixels: Uint32Array, w: number, h: number, state: StarState, here: GasHere, old: () => void): boolean {
  if (!GAS_WAY.on || !state.features.omega) return false;
  const s = scratch, { n } = here;
  const k = s.system[n], p = (s.which[n] - 1) % 16;
  const one = gasKnown(state.systems, k, p);
  if (one === null) return false;
  const skin = skinOf(one), { clock } = state;
  if (here.mine) Object.assign(STOOD, { of: one, r: s.rad[n], at: clock });
  if (skin === null || (!here.still && !isReady(skin))) { wasOld.set(one, clock); if (s.rad[n] >= PRACTISES.large) largeAt = clock; if (here.mine && s.rad[n] >= DEAR && (state.visit?.under ?? 1) >= 0.1) REST.dearAt = clock; return false; }
  const v = viewOf(w, h, state, here);
  // (Seen whole already: the threads that make its windows, and near by the near clouds, are to know this world before they are asked.)
  if (here.mine && !here.still && v.height < WAKES) tellRings(skin);
  const look = ownLook(one.look, s.colour[n]);
  let since = came.get(skin);
  if (since === undefined) came.set(skin, (since = here.still || !(Math.abs(clock - (wasOld.get(one) ?? -Infinity)) < 0.25) ? -Infinity : clock));
  const part = Math.min(1, Math.max(0, (clock - since) / COMES));
  if (here.mine) GAS_NEAR.part = Math.min(1, Math.max(0, (v.r - 20) / 30));
  // (Slowly at first: the nearest heads, the largest in the picture, are the first to rise.)
  const t = (clock - since - COMES - RISES.from) / RISES.in, risen = t >= 1 ? 1 : t <= 0 ? 0 : t;
  v.comes = risen ** 1.5; v.comesIn = risen < 1 ? (1.5 * Math.sqrt(risen)) / 60 / RISES.in : 0;
  const own = (): void => {
    const ringed = v.ring === undefined || v.height < 0 ? 0 : ringPart(v.r); // (Under the tops the air hides it.)
    if (ringed > 0) drawGasRing(pixels, w, h, v, look, s.which[n], ringed);
    drawGas(pixels, w, h, v, look, skin, here.mine ? (v.height > 0.05 ? 80 : 32) : 16);
    if (ringed > 0 && v.height > 0.4) drawGasRing(pixels, w, h, v, look, s.which[n], ringed, true);
  };
  if (part < 1) goOver(pixels, w, h, skin, v.r >= BOTH, part, old, own); else { if (OVER.of === skin) Object.assign(OVER, { of: null, old: new Uint32Array(0), own: new Uint32Array(0) }); own(); }
  if (here.mine) Object.assign(COVERS, { state, system: k, planet: p, at: state.clock, whole: v.height < 0 && part >= 1 });
  return true;
}
/** The world one hung in in the last picture, and whether it covered all of it. */
const COVERS = { state: null as StarState | null, system: -1, planet: -1, at: 0, whole: false };
/** Whether a gas world covers this picture to the last cell, as it did the last: under its tops there is air on every side, so what lies behind isn't drawn (`draw-behind.ts`; what goes on by itself does). */
export function gasCovers(state: StarState): boolean {
  const { visit } = state, c = COVERS;
  return GAS_WAY.on && c.whole && c.state === state && visit !== null && visit.system === c.system && visit.planet === c.planet && (visit.under ?? 1) < 0 && Math.abs(state.clock - c.at) < 0.5;
}
/** How high over the tops the threads are woken (radii; the first window is wanted from some 1.2, the first ring of near clouds from under 3.6 of the decks' depth). */
const WAKES = 6;
/** EVEN WHEEL: the zoom in so many steps by the one law, what the wheel said in the last `HEARD` steps still to come; null: it doesn't glide. */
export function zoomLater(visit: { zoom: number; heard?: readonly number[] }, steps: number): number | null {
  const { zoom, heard = [] } = visit, sent = glideGoal(visit);
  if (!EVEN_WHEEL.on || sent === null) return null;
  const n = [...heard, zoom].findIndex((z) => Math.abs(-Math.log(z) - sent) > 1e-9);
  const at = glideAt(visit, steps / 60, n < 0 ? null : { goal: -Math.log(heard[n] ?? zoom), in: n / 60 });
  return at === null ? null : Math.exp(-at);
}
/** A ring's edges, in its world's radii. */
const RINGED = [1.45, 2.3] as const;
function viewOf(w: number, h: number, state: StarState, here: GasHere): GasView {
  const s = scratch, { n, mine, focal } = here;
  let [cx, cy, r] = [s.sx[n], s.sy[n], s.rad[n]];
  let height = Math.sqrt(1 + (focal / r) ** 2) - 1, goes: number | undefined, later: GasView['later'];
  const low = mine ? state.visit?.under : undefined;
  if (low !== undefined && low < 0.1) {
    // Nearer than SKYLINE: the height is the way's own, and the disc's top edge stays where the page has it.
    height = low;
    // (`heightAt` turned round, the wheel's share of the way taken, and back.)
    const visit = state.visit;
    if (visit !== null) {
      const share = shareAt(low) / Math.max(1e-9, visit.shown), { zoom, shown, swing, heard } = visit;
      goes = heightAt(share * zoom);
      later = (steps) => heightAt(share * (zoomLater(visit, steps) ?? zoomIn(zoom, shown, swing / 60, steps, heard)));
    }
    const true_ = focal / Math.sqrt(Math.max(4e-5, (1 + low) ** 2 - 1));
    let [ex, ey] = [w / 2 - cx, h / 2 - cy];
    const el = Math.hypot(ex, ey) || 1;
    [ex, ey] = [ex / el, ey / el];
    [cx, cy, r] = [cx + ex * (r - true_), cy + ey * (r - true_), true_];
  }
  const planet = state.systems[s.system[n]].planets[(s.which[n] - 1) % 16];
  const layer = looking();
  // (Through GASES, HEAT and the free colours: its own ink from dark to pale, as every world there.)
  let dye: GasView['dye'];
  if (layer !== 'natural') {
    const [a, b, c] = rgb(s.colour[n]), [x, y, z] = rgb(here.pale), at = (m: number, t: number): [number, number, number] => [(a + (x - a) * t) * m, (b + (y - b) * t) * m, (c + (z - c) * t) * m];
    dye = [at(0, 0), at(0.2, 0), at(0.4, 0), at(0.58, 0), at(0.76, 0), at(0.92, 0), at(1, 0.15), at(1, 0.38), at(1, 0.6)];
  }
  const [sr, sg, sb] = rgb(here.sun), most = Math.max(1, sr, sg, sb), tint = 0.22;
  // Its moons that stand in the picture, as it has them: their shadows fall on the clouds.
  const moons: { x: number; y: number; z: number; r: number }[] = [];
  if (planet.moons.length > 0 && r > 24) {
    const f = here.facing, m = here.frame, unit = 1 / (planet.radius * here.size);
    for (let q = 0; q < s.order.length && moons.length < 4; q += 1) {
      const i = s.order[q];
      if (s.kind[i] !== 2 || s.system[i] !== s.system[n] || Math.floor(s.which[i]) < 0) continue;
      const dx = (s.wx[i] - s.wx[n]) * unit, dy = (s.wy[i] - s.wy[n]) * unit, dz = (s.wz[i] - s.wz[n]) * unit;
      const far = Math.hypot(dx, dy, dz);
      if (far < 1.05 || far > 60) continue;
      const a = dx * f.rx + dy * f.ry + dz * f.rz, b = -(dx * f.ux + dy * f.uy + dz * f.uz), c = dx * f.fx + dy * f.fy + dz * f.fz;
      const size = (s.rad[i] * s.depth[i]) / (focal * planet.radius * here.size);
      if (size > 0.01 && size < 0.5) moons.push({ x: m[0] * a + m[1] * b + m[2] * c, y: m[3] * a + m[4] * b + m[5] * c, z: m[6] * a + m[7] * b + m[8] * c, r: size });
    }
  }
  const two = here.second;
  return viewed({
    cx, cy, r, height, focal, goes, later, now: later === undefined ? undefined : Math.round(state.clock * 60), lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], frame: here.frame, black: here.black, ground: here.ground, clock: here.clock, still: here.still,
    sun: [1 - tint + (tint * sr) / most, 1 - tint + (tint * sg) / most, 1 - tint + (tint * sb) / most],
    two: two === undefined ? undefined : { x: two.x, y: two.y, z: two.z, lit: two.lit2, sun: rgb(two.ink).map((c) => 0.5 + (0.5 * c) / 255) as [number, number, number] },
    ring: planet.ring ? RINGED : undefined, ringOf: planet.ring ? s.which[n] : undefined, sunWide: planet.ring ? Math.min(0.05, Math.max(0.01, state.systems[s.system[n]].radius / planet.a)) : undefined, moons: moons.length > 0 ? moons : undefined, dye,
  });
}
