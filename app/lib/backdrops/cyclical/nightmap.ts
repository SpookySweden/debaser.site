import { patchRailsOf, type Cycle, type Ripples } from './rails';
import { mix, pixel, type Palette } from '../engine';
import { stretchedInk, SEEING } from '../seeing/looking';
import { WIDTH } from './cosmology';
import { BEHIND, behindOf, redOf, thenOf, type Behind } from './looking-back';
import { SMALL } from '../starfieldplus/nightsky';
import type { Camera } from '../starfieldplus/universe';
import { WEBSKY, type SkyGalaxy } from './websky';

/**
 * CYCLICAL OMEGA, THE SKY FOLLOWS THE MAP: what the night sky close to a star (`starfieldplus/nightsky.ts`) is told of the web's galaxies at this moment, read
 * off the rails: which of the neighbours it was entered among are alight, and how many of all there are. So a galaxy seen in that sky is one that is on the map,
 * in its own direction and ink; none is seen before the first is lit, and none once its hole has taken it, or once the cycle has turned.
 *
 * All the way out: close to a star by `nightOf`, from there to the galaxy's far end by `skyLit`.
 *
 * PURE: the cycle's own lists and a share of it; nothing is kept but the last answer.
 */
export const NIGHTMAP = {
  /** How long one takes to come alight, and to go out before its hole has it (shares of a cycle). */
  comes: 0.012,
  goes: 0.012,
  /** How many have a shape in that sky: the nearest to the one you are in, and no other when one of them is gone. */
  shapes: 4,
  /** The answers are worked out again this many times a cycle. */
  steps: 1200,
};
const ease = (u: number): number => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
/** How much dot `i`'s galaxy is alight at share `f` of its cycle, 0 to 1. */
export const alight = (cycle: Pick<Cycle, 'ignite' | 'swallow'>, i: number, f: number): number =>
  !(f < 1) ? 0 : ease((f - cycle.ignite[i]) / NIGHTMAP.comes) * (1 - ease((f - cycle.swallow[i]) / NIGHTMAP.goes + 1));

let shared: { of: object | null; step: number; share: number } = { of: null, step: -1, share: 0 };
/** How many of the galaxies that are ever alight are so at `f`, 0 to 1. */
export function shareAlight(cycle: Pick<Cycle, 'ignite' | 'swallow'>, f: number): number {
  if (!(f >= 0 && f < 1)) return 0;
  const step = Math.floor(f * NIGHTMAP.steps);
  if (shared.of === cycle && shared.step === step) return shared.share;
  let [now, ever] = [0, 0];
  for (let i = 0; i < cycle.ignite.length; i += 1) {
    if (!(cycle.ignite[i] < 1)) continue;
    ever += 1;
    if (cycle.ignite[i] <= f && f < cycle.swallow[i]) now += 1;
  }
  shared = { of: cycle, step, share: ever === 0 ? 0 : now / ever };
  return shared.share;
}

/** One of the map's galaxies as the night sky is given it: its direction, how big it is if it has a shape (over 0, to 1; 0: one cell), its flatness and lean, its ink, and how much it is alight. */
export type NightGalaxy = { x: number; y: number; z: number; shape: number; flat: number; lean: number; ink: number; lit: number };
let kept: { of: readonly SkyGalaxy[] | null; cycle: object | null; step: number; palette: unknown; ground: number; list: NightGalaxy[] } = { of: null, cycle: null, step: -1, palette: null, ground: 0, list: [] };
const NONE: NightGalaxy[] = [];
let litKept: { of: readonly SkyGalaxy[] | null; cycle: object | null; step: number; palette: unknown; ground: number; list: SkyGalaxy[] } = { of: null, cycle: null, step: -1, palette: null, ground: 0, list: [] };
/**
 * The same out in the gulf and on to the galaxy's far end, where the sky is the web's own ovals (`websky.ts`, listed as you went in): those of them alight at `f`,
 * as strong as they are alight, in the ink the web gives them now. (All 160 stood there before the first was lit, till LOOSE ENDS, 2026-12-23.)
 */
export function skyLit(cycle: Pick<Cycle, 'ignite' | 'swallow'>, sky: readonly SkyGalaxy[], f: number, inks: () => (dot: number) => number, palette: unknown = null, ground = 0): SkyGalaxy[] {
  const step = f >= 0 && f < 1 ? Math.floor(f * NIGHTMAP.steps) : -1;
  if (litKept.of === sky && litKept.cycle === cycle && litKept.step === step && litKept.palette === palette && litKept.ground === ground) return litKept.list;
  const list: SkyGalaxy[] = [];
  const black = pixel(0, 0, 0);
  const lit = step < 0 ? [] : sky.filter((g) => alight(cycle, g.dot, f) > 0);
  if (lit.length > 0) {
    const inkOf = inks();
    for (const g of lit) list.push({ ...g, ink: mix(black, inkOf(g.dot), WEBSKY.light * alight(cycle, g.dot, f)) });
  }
  litKept = { of: sky, cycle, step, palette, ground, list };
  return list;
}
/** The neighbours in `sky` (`websky.ts`, made as you went in) that are alight at `f`; `inks`: the web's inks as they are now, in the way of seeing looked through, asked for only when they are worked out again (`palette`, `ground`: another theme's are). */
export function nightOf(cycle: Pick<Cycle, 'ignite' | 'swallow'>, sky: readonly SkyGalaxy[] | null, f: number, inks: () => (dot: number) => number, palette: unknown = null, ground = 0): NightGalaxy[] {
  if (sky === null || !(f >= 0 && f < 1)) return NONE;
  const step = Math.floor(f * NIGHTMAP.steps);
  if (kept.of === sky && kept.cycle === cycle && kept.step === step && kept.palette === palette && kept.ground === ground) return kept.list;
  // (`sky` is nearest first.)
  const biggest = sky.slice(0, NIGHTMAP.shapes).reduce((most, g) => Math.max(most, g.size), 1e-9);
  const inkOf = inks();
  const list: NightGalaxy[] = [];
  for (let n = 0; n < sky.length; n += 1) {
    const g = sky[n];
    const lit = alight(cycle, g.dot, f);
    if (lit > 0) list.push({ x: g.x, y: g.y, z: g.z, shape: n < NIGHTMAP.shapes ? Math.max(0.01, Math.min(1, g.size / biggest)) : 0, flat: g.flat, lean: g.lean, ink: inkOf(g.dot), lit });
  }
  kept = { of: sky, cycle, step, palette, ground, list };
  return list;
}

/** One speck behind the map as it is handed to the night sky: and which it is, when its light set off, and whether its galaxy was alight then. */
type BehindNow = NightGalaxy & { of: Behind; then: number; shone: boolean };
type BehindKept = { near: readonly NightGalaxy[] | null; deal: readonly Behind[] | null; palette: unknown; ground: number; layer: string; steps: number[]; parts: BehindNow[][]; list: readonly NightGalaxy[] };
let behindKept: BehindKept = { near: null, deal: null, palette: null, ground: 0, layer: '', steps: [], parts: [], list: [] };
/**
 * LOOK BACK (`looking-back.ts`): `near`, and behind the map every far speck of the night sky dealt from `seed`, each as it was when its light set off: alight if its galaxy was, in the ink that one had, redder by the way it has come.
 * One cell each, no brighter than they always were. From THE TURN on how many there are is the night sky's own rule again (what the law says of the ending is a question still open); how they look stays the law's.
 * A part of them at a time (`BEHIND.parts`), each at its own moment of the step, so that no picture has all the work; and each for the moment its step begins, so that one minute is one sky however it was come to.
 */
export function withBehind(near: readonly NightGalaxy[], cycle: Ripples & Pick<Cycle, 'ignite' | 'swallow'>, seed: number, f: number, lives: () => (ignite: number, tau: number, f: number) => { ink: number; left: number }, palette: Palette, ground = 0): readonly NightGalaxy[] {
  if (!(f >= 0 && f < 1)) return near;
  const deal = behindOf(cycle, seed);
  if (behindKept.deal !== deal || behindKept.palette !== palette || behindKept.ground !== ground || behindKept.layer !== SEEING.layer) behindKept = { near: null, deal, palette, ground, layer: SEEING.layer, steps: [], parts: [], list: [] };
  const kept = behindKept;
  let inkOf: ReturnType<typeof lives> | null = null;
  let changed = kept.near !== near;
  for (let part = 0; part < BEHIND.parts; part += 1) {
    const step = Math.floor(f * NIGHTMAP.steps + part / BEHIND.parts);
    if (kept.steps[part] === step) continue;
    kept.steps[part] = step;
    kept.parts[part] = behindAt(deal, part, cycle, Math.max(0, (step - part / BEHIND.parts) / NIGHTMAP.steps), (inkOf ??= lives()), palette);
    changed = true;
  }
  if (changed) Object.assign(kept, { near, list: near.concat(...kept.parts) });
  return kept.list;
}
/** Every `BEHIND.parts`th of the specks, from `part` on, as they are seen at `f`. */
function behindAt(deal: readonly Behind[], part: number, cycle: Ripples & Pick<Cycle, 'ignite' | 'swallow'>, f: number, inkOf: (ignite: number, tau: number, f: number) => { ink: number; left: number }, palette: Palette): BehindNow[] {
  const lives = patchRailsOf(cycle);
  // (Asked of the galaxies, not of the map's dots, which go by DETAIL; and by all parts for one moment of the step, as `shareAlight` keeps one answer a step.)
  const [over, there] = [ease((f - WIDTH.turn) / BEHIND.over), BEHIND.own * shareAlight(lives, (Math.floor(f * NIGHTMAP.steps + 1e-6) + 0.5) / NIGHTMAP.steps)];
  const list: BehindNow[] = [];
  for (let n = part; n < deal.length; n += BEHIND.parts) {
    const b = deal[n];
    const then = thenOf(f, b.off);
    if (then === null) continue;
    const law = alight(lives, b.patch, then);
    const lit = law + over * (ease((there - b.rank) / 0.05) - law);
    if (lit <= 0) continue;
    const { ink, left } = inkOf(lives.ignite[b.patch], lives.tau[b.patch], then);
    const red = redOf(f, then);
    list.push({ x: b.x, y: b.y, z: b.z, shape: 0, flat: 1, lean: 0, ink: stretchedInk(palette, ink, left, red), lit: lit * b.bright * Math.min(1, red ** -BEHIND.fades), of: b, then, shone: law > 0.05 });
  }
  return list;
}

/** How far from a far galaxy the pointer may be, in cells, to be pointing at it. */
const POINTED = 2.5;
/**
 * LOOK BACK, THE WORDS: which of the specks behind the map the pointer (`x`, `y`) is at in the picture just drawn, seen by `camera`, as `withBehind` last had them; the nearest of them that is truly to be SEEN there: its own faint light
 * is in its cell, not a sun's, a cloud's, a world's or the day's (`page`: the empty sky's own ink). Null: none, or none whose galaxy shone when that light set off.
 */
export function behindUnder(picture: Uint32Array, w: number, h: number, camera: Camera, x: number, y: number, page = 0): { then: number; off: number } | null {
  let best: BehindNow | null = null;
  let nearest = POINTED;
  for (const list of behindKept.parts) for (const g of list) {
    const depth = g.x * camera.fx + g.y * camera.fy + g.z * camera.fz;
    if (!g.shone || depth < 0.2) continue;
    const sx = w / 2 + ((g.x * camera.rx + g.y * camera.ry + g.z * camera.rz) / depth) * camera.focal;
    const sy = h / 2 - ((g.x * camera.ux + g.y * camera.uy + g.z * camera.uz) / depth) * camera.focal;
    const gap = Math.hypot(sx - x, sy - y);
    if (gap >= nearest || sx < 0 || sy < 0 || sx >= w || sy >= h || !isItsLight(picture[Math.floor(sy) * w + Math.floor(sx)], g.ink, page) || !standsAlone(picture, w, h, Math.floor(sx), Math.floor(sy))) continue;
    [best, nearest] = [g, gap];
  }
  return best === null ? null : { then: best.then, off: best.of.off };
}
/** Whether a cell holds the light of a speck of this ink: that ink, only fainter (`nightsky.ts` `SMALL.dot` at most), and not the empty sky's. */
function isItsLight(cell: number, ink: number, page: number): boolean {
  const of = (c: number, n: number): number => (c >>> (n * 8)) & 255;
  const top = of(ink, 0) >= of(ink, 1) && of(ink, 0) >= of(ink, 2) ? 0 : of(ink, 1) >= of(ink, 2) ? 1 : 2;
  const part = of(cell, top) / Math.max(1, of(ink, top));
  if (of(cell, top) < of(page, top) + 6 || part > SMALL.dot + 0.03) return false;
  for (let n = 0; n < 3; n += 1) if (Math.abs(of(cell, n) - Math.max(of(page, n), part * of(ink, n))) > 4) return false;
  return true;
}
/** Whether a cell is a point of light in the dark: three in four of the cells about it have less than half of its light. (The day's air and a world's ground are not like that, whatever their colour.) */
function standsAlone(picture: Uint32Array, w: number, h: number, x: number, y: number): boolean {
  const lightOf = (c: number): number => Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255);
  const own = lightOf(picture[y * w + x]);
  let [dark, all] = [0, 0];
  for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v += 1) for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u += 1) {
    if (u === x && v === y) continue;
    all += 1;
    if (lightOf(picture[v * w + u]) * 2 < own) dark += 1;
  }
  return dark >= all * 0.75;
}
/** When the oldest light of them all set off, of those alight as `withBehind` last had them (a share of the cycle; null: none is). */
export function oldestLight(): number | null {
  let then: number | null = null;
  for (const list of behindKept.parts) for (const g of list) if (g.shone && g.lit > 0.02 && (then === null || g.then < then)) then = g.then;
  return then;
}
