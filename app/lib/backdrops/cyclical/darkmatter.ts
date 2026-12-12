import { dye, mix, pixel, type Palette } from '../engine';
import { ease, scaleAt, SPREAD_TO, STILL_FROM } from './cycle';
import { advance, H, newState, oldHolesOf, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * CYCLICAL OMEGA's dark matter, UNSEEN (Luke, 2026-12-11: "you cannot see dark matter in real life only its affect"; "it
 * shouldnt be visible on its own glowing in a void, its supposed to be visible as a result of bending everything around it";
 * of the test pictures: "Stronger (Recommended)", "Yes, build it (Recommended)"). The grey goo is not drawn. What shows is
 * what it does:
 *
 * 1. THE FAR LIGHT: a sparse field of faint specks far behind the web, in two sheets that slide slower than it. Each is moved
 *    and drawn out by the slope of the goo's own density in front of it (as a lens does): gathered to the threads' ridges,
 *    drawn into short arcs along them and round the knots, a little brighter there. In the voids it is a few plain specks.
 * 2. SPARKS: a trickle of ordinary matter running along the hidden threads into the galaxies, taking its galaxy's colour.
 * 3. VAULTS: where each black hole of the cycle before was (`oldHolesOf`), until a hole of this cycle wakes there, a black disc
 *    with a hair-thin ring of bent far light. Sealed: nothing comes out of one and it is never pressed (Luke's rundown, 2026-12-11).
 *    The far specks round one are noise, but from one line of sight they fall into place as a tiny galaxy.
 * 4. THE ENDING and THE OPENING, at the turn of the cycle: everything left falls into one point, the point goes out, black;
 *    then every vault, a black disc picked out by the light bent round it, opens at once, in colours of its own, the disc still
 *    black at its heart (Luke, 2026-12-11, of the first clip: "i cant see any bloack holes in the gif but i love it"); and the
 *    colour runs back round the discs, and they seal.
 *
 * The far light is never brighter than half a young galaxy, a vault's ring never brighter than one, and neither comes within
 * two cells of one (one cell at the widest view). Dots only (the art rule).
 * Pure but for the buffer given and what is kept for a cycle; seeded, and by the cycle's clock alone, so one moment is the
 * same for everyone and a page opened part way through the opening joins it there.
 */

/** 'goo': the grey, as it was before, the way back (`sim.ts` still has its drawing). */
export const DARK: { look: 'unseen' | 'goo' } = { look: 'unseen' };

/** The size the universe is shown at: as the cycle has it (`cycle.ts`), but that unseen the new one opens at its full size. */
export function shownScale(f: number): number {
  return DARK.look === 'unseen' && f < SPREAD_TO ? 1 : scaleAt(f);
}

/** Specks on a screen of `area` cells, light against a young galaxy's, shift (cells a slope) and its most, the longest arc, sparks, the share of the voids' specks shown. */
export const HOW = { area: 640 * 360, count: 4600, light: 0.5, shift: 22, most: 8, arc: 11, sparks: 70, bare: 0.36 };
/** The light laid along the threads at the widest view, against the rest: how many times the specks, how many times as long, how much lighter, the share of the shift (so that it lies close along each thread); the share of the voids' specks left there. */
export const WIDE = { more: 4, arc: 3, tone: 0.75, shift: 0.6, bare: 0.12 };
/** How thick the goo must be against about it to start to bend what is behind it, and to bend it all it can. */
export const BENDS = { from: -0.15, full: 0.75 };
/** Where, as you come in, the far light thins out and is gone (the same as the grey's, `sim.ts` hazeAt), and the vaults: at the web's deepest zoom a galaxy's own sky takes over, and has neither. */
const THINS = { from: 12, to: 36 };
const SHUTS = { from: 14, to: 30 };
/**
 * Under this much light the far light thins by count as well, a speck at a time, to none at all where it is no longer drawn
 * (`LEAST`), rather than all at once: deep in, where the galaxies are few, it must not be most of what is lit (each speck is one
 * cell, so the least move changes all of them, and the dive's meter takes that for a cut).
 */
const FADES = 0.6;
const LEAST = 0.02;
const thinned = (z: number, over: { from: number; to: number }): number => (z <= over.from ? 1 : 1 - ease(Math.log(z / over.from) / Math.log(over.to / over.from)));

/** The far sheets: how fast each slides against the web at home (and how little of the zoom each takes). */
const SHEETS: readonly { pace: number; power: number }[] = [
  { pace: 0.7, power: 0.45 },
  { pace: 0.5, power: 0.3 },
];
/** The far light's dyes, by their share: cool, with a few reddened by distance. */
const FAR_DYES: readonly Parameters<typeof dye>[1][] = ['royal-blue', 'light-blue', 'royal-blue', 'orchid', 'light-blue', 'royal-blue', 'mint', 'orchid', 'light-blue', 'coral'];

/* ---------------------------------------------------------------- the goo's own density, as a field */

const FW = 256;
const FH = 128;
/**
 * `ridge`: how much thicker the goo is here than about (its logarithm against its own wide average): over 0 on the threads and
 * knots, under it in the voids. `gx`, `gy`: its slope. `c2`, `s2`: the way ACROSS the thread, as twice its angle, as long as
 * the thread is sure (0: no way, 1: a straight thread). `was`: the field before it, while it is still whole (its `bucket` under
 * this one's), and `since`: the moment this one took its place (-1: at once).
 */
type Field = { bucket: number; ridge: Float32Array; gx: Float32Array; gy: Float32Array; c2: Float32Array; s2: Float32Array; outside: number; was: Field | null; since: number };
/** A cycle's field, the next one being made (a stage a frame), the moment it was last moved on (one moment drawn twice is the same twice), and what it is made in. */
type Fields = { at: number; shown: Field; next: Field; making: Generator<void, void> | null; work: Float32Array[] };
const FIELDS = new WeakMap<object, Fields>();
const SIZE = FW * FH;
/** A field softened 1-2-1 each way `passes` times, `far` squares apart (it goes round, both ways). */
function soften(a: Float32Array, tmp: Float32Array, passes: number, far = 1): void {
  for (let pass = 0; pass < passes; pass += 1) {
    for (let y = 0; y < FH; y += 1) {
      const r = y * FW;
      for (let x = 0; x < FW; x += 1) tmp[r + x] = (a[r + ((x - far) & (FW - 1))] + 2 * a[r + x] + a[r + ((x + far) & (FW - 1))]) / 4;
    }
    for (let y = 0; y < FH; y += 1) {
      const u = ((y - far) & (FH - 1)) * FW;
      const r = y * FW;
      const d = ((y + far) & (FH - 1)) * FW;
      for (let x = 0; x < FW; x += 1) a[r + x] = (tmp[u + x] + 2 * tmp[r + x] + tmp[d + x]) / 4;
    }
  }
}

const newField = (): Field => {
  const make = (): Float32Array => new Float32Array(SIZE);
  return { bucket: -1, ridge: make(), gx: make(), gy: make(), c2: make(), s2: make(), outside: 0, was: null, since: -1 };
};

/** The goo's field, worked out once each four-hundredth of the cycle: at once the first time, then a stage a frame. */
export function fieldOf(cycle: Cycle, rails: RailState): Field {
  const bucket = Math.floor(Math.min(rails.f, STILL_FROM) * 400);
  let kept = FIELDS.get(cycle);
  if (kept === undefined) FIELDS.set(cycle, (kept = { at: NaN, shown: newField(), next: newField(), making: null, work: [0, 1, 2, 3].map(() => new Float32Array(SIZE)) }));
  if (kept.at === rails.f) return kept.shown;
  kept.at = rails.f;
  if (kept.making === null && kept.shown.bucket !== bucket) kept.making = makeField(kept.next, bucket, cycle, rails, kept.work);
  // A first look, or a jump along the cycle (SANDBOX's strip): all of it now.
  const now = kept.shown.bucket < 0 || Math.abs(bucket - kept.shown.bucket) > 4;
  while (kept.making !== null) {
    if (kept.making.next().done === true) {
      const was = kept.shown;
      kept.shown = kept.next;
      kept.next = was;
      kept.making = null;
      Object.assign(kept.shown, { was, since: now ? -1 : rails.f });
    }
    if (!now) break;
  }
  return kept.shown;
}

function* makeField(field: Field, bucket: number, cycle: Cycle, rails: RailState, work: Float32Array[]): Generator<void, void> {
  const [one1, one2, one3, tmp] = work;
  const n = cycle.goo.n;
  const { ridge, gx, gy, c2, s2 } = field;
  field.bucket = bucket;
  ridge.fill(0);
  let out = 0;
  for (let i = 0; i < n; i += 1) {
    if (rails.gooIn[i] === 1) continue;
    out += 1;
    ridge[Math.min(FH - 1, (rails.gooY[i] * FH) / H | 0) * FW + Math.min(FW - 1, (rails.gooX[i] * FW) / W | 0)] += 1;
  }
  yield;
  soften(ridge, tmp, 2);
  const even = n / SIZE;
  for (let i = 0; i < SIZE; i += 1) ridge[i] = Math.log(0.25 + ridge[i] / even);
  yield;
  one1.set(ridge);
  soften(one1, tmp, 2, 2);
  yield;
  soften(one1, tmp, 2, 5);
  for (let i = 0; i < SIZE; i += 1) ridge[i] -= 0.75 * one1[i];
  yield;
  for (let y = 0; y < FH; y += 1) {
    const u = ((y - 1) & (FH - 1)) * FW;
    const r = y * FW;
    const d = ((y + 1) & (FH - 1)) * FW;
    for (let x = 0; x < FW; x += 1) {
      const sx = (ridge[r + ((x + 1) & (FW - 1))] - ridge[r + ((x - 1) & (FW - 1))]) / 2;
      const sy = (ridge[d + x] - ridge[u + x]) / 2;
      gx[r + x] = sx;
      gy[r + x] = sy;
      one1[r + x] = sx * sx - sy * sy;
      one2[r + x] = 2 * sx * sy;
      one3[r + x] = sx * sx + sy * sy;
    }
  }
  yield;
  soften(one1, tmp, 3);
  yield;
  soften(one2, tmp, 3);
  yield;
  soften(one3, tmp, 3);
  for (let i = 0; i < SIZE; i += 1) {
    c2[i] = one1[i] / (one3[i] + 1e-4);
    s2[i] = one2[i] / (one3[i] + 1e-4);
  }
  field.outside = n > 0 ? out / n : 0;
}

/** The field at a place in the universe, between its squares: its slope, how thick (`here`), and the way along the thread (`alongX`, `alongY`, sure by `sure`). */
let slopeX = 0;
let slopeY = 0;
let here = 0;
let alongX = 0;
let alongY = 0;
let sure = 0;
function slopeAt(f: Field, x: number, y: number): void {
  const px = (x / W) * FW - 0.5;
  const py = (y / H) * FH - 0.5;
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const tx = px - ix;
  const ty = py - iy;
  const xa = ix & (FW - 1);
  const xb = (ix + 1) & (FW - 1);
  const ya = (iy & (FH - 1)) * FW;
  const yb = ((iy + 1) & (FH - 1)) * FW;
  const a = ya + xa;
  const b = ya + xb;
  const c = yb + xa;
  const d = yb + xb;
  const wa = (1 - tx) * (1 - ty);
  const wb = tx * (1 - ty);
  const wc = (1 - tx) * ty;
  const wd = tx * ty;
  slopeX = f.gx[a] * wa + f.gx[b] * wb + f.gx[c] * wc + f.gx[d] * wd;
  slopeY = f.gy[a] * wa + f.gy[b] * wb + f.gy[c] * wc + f.gy[d] * wd;
  here = f.ridge[a] * wa + f.ridge[b] * wb + f.ridge[c] * wc + f.ridge[d] * wd;
  const co = f.c2[a] * wa + f.c2[b] * wb + f.c2[c] * wc + f.c2[d] * wd;
  const si = f.s2[a] * wa + f.s2[b] * wb + f.s2[c] * wc + f.s2[d] * wd;
  sure = Math.sqrt(co * co + si * si);
  // Half the angle of (co, si), a quarter turn on.
  const cosine = sure > 1e-6 ? co / sure : 1;
  alongY = Math.sqrt(Math.max(0, (1 + cosine) / 2));
  alongX = si < 0 ? Math.sqrt(Math.max(0, (1 - cosine) / 2)) : -Math.sqrt(Math.max(0, (1 - cosine) / 2));
}

/* ---------------------------------------------------------------- small numbers */

const fold = (v: number, span: number): number => v - span * Math.floor(v / span);
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const luma = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const BLACK = pixel(0, 0, 0);
function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x2f8a5c31, 0x9e3779b1) ^ Math.imul(b + 0x3c6ef372, 0x85ebca6b) ^ Math.imul(c + 0x1b873593, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return (v ^ (v >>> 15)) >>> 0;
}

/* ---------------------------------------------------------------- the inks: every one held under the light allowed */

const TONES = 6;
/** Each far dye in `TONES` steps from the ground up to `light` of a young galaxy's light above it; `ring`: the same up to `RING` of it. */
type Inks = { palette: Palette | null; ground: number; light: number; far: Uint32Array; ring: Uint32Array; cap: number };
const INKS: Inks = { palette: null, ground: -1, light: -1, far: new Uint32Array(FAR_DYES.length * TONES), ring: new Uint32Array(FAR_DYES.length * TONES), cap: 0 };
const RING = 1;
/** `colour` mixed up from `ground` until it is `lift` brighter than it (all of it, if it never is). */
function lifted(ground: number, colour: number, lift: number): number {
  const room = luma(colour) - luma(ground);
  return mix(ground, colour, room <= 0 ? 0.35 : Math.min(0.75, lift / room));
}
function inksOf(palette: Palette, ground: number, light: number): Inks {
  if (INKS.palette === palette && INKS.ground === ground && INKS.light === light) return INKS;
  INKS.palette = palette;
  INKS.ground = ground;
  INKS.light = light;
  // A young galaxy not yet burning: what the faintest fresh dot of the web is drawn as (`sim.ts`, `DIM`).
  INKS.cap = Math.max(12, luma(mix(BLACK, dye(palette, 'light-blue'), 0.62)) - luma(ground));
  for (let k = 0; k < FAR_DYES.length; k += 1) {
    const c = dye(palette, FAR_DYES[k]);
    for (let t = 0; t < TONES; t += 1) {
      INKS.far[k * TONES + t] = lifted(ground, c, (INKS.cap * light * (t + 1)) / TONES);
      INKS.ring[k * TONES + t] = lifted(ground, mix(c, dye(palette, 'light-blue'), 0.6), (INKS.cap * RING * (t + 1)) / TONES);
    }
  }
  return INKS;
}

/* ---------------------------------------------------------------- the vaults */

/** `wakes`: the hole of this cycle that will wake there (-1: none, it stays sealed all the cycle). */
export type Vault = { qx: number; qy: number; dot: number; seed: number; wakes: number };
const VAULTS = new WeakMap<object, Vault[]>();
/** Where every black hole of the cycle before was (in `oldHolesOf`'s own order): each rides the web on the goo dot nearest it. */
export function vaultsOf(cycle: Cycle): Vault[] {
  const kept = VAULTS.get(cycle);
  if (kept !== undefined) return kept;
  const out: Vault[] = [];
  for (const hole of oldHolesOf(cycle.n, cycle.spread, cycle.holes)) {
    const c = Math.min(cycle.goo.cols - 1, Math.floor((hole.qx / W) * cycle.goo.cols));
    const r = Math.min(cycle.goo.rows - 1, Math.floor((hole.qy / H) * cycle.goo.rows));
    const wakes = cycle.holes.findIndex((h) => h.qx === hole.qx && h.qy === hole.qy);
    out.push({ qx: hole.qx, qy: hole.qy, dot: r * cycle.goo.cols + c, seed: dealt(c, r, cycle.n), wakes });
  }
  VAULTS.set(cycle, out);
  return out;
}
/** Where a vault is now, in the universe. */
export function vaultAt(v: Vault, cycle: Cycle, rails: RailState): { x: number; y: number } {
  return { x: fold(rails.gooX[v.dot] + v.qx - cycle.goo.qx[v.dot], W), y: fold(rails.gooY[v.dot] + v.qy - cycle.goo.qy[v.dot], H) };
}
/** A vault's ring, in cells, at this zoom; its black disc is `DISC` of it. */
export const vaultRing = (z: number): number => Math.min(11, 3.6 * z ** 0.34);
const DISC = 0.66;
/** The screen, in cells, a vault's ring is measured on for `matterInVault`: the widest view of the usual one (`HOW.area`). */
const VAULT_SCREEN = { w: 640, h: 360 };
/**
 * COLOURS MIX (Luke, 2026-12-11: "much more common inside black hole vaults"): whether matter dot `dot` lies inside a sealed
 * vault now, within its ring as the widest view draws it. Only yes or no leaves this file (`dive.ts`'s `dotInVault`). None
 * while the vaults are not drawn (the old grey look, or before they seal) nor where a vault's hole has woken.
 */
export function matterInVault(cycle: Cycle, rails: RailState, dot: number): boolean {
  if (DARK.look !== 'unseen' || rails.f < OPENING.sealed || dot < 0 || dot >= cycle.matter.n) return false;
  const reach = vaultRing(1) / Math.max(VAULT_SCREEN.w / W, VAULT_SCREEN.h / H);
  const [x, y] = [rails.matterX[dot], rails.matterY[dot]];
  for (const v of vaultsOf(cycle)) {
    if (v.wakes >= 0 && rails.holeMass[v.wakes] > 0) continue;
    const at = vaultAt(v, cycle, rails);
    const dx = x - at.x - W * Math.round((x - at.x) / W);
    const dy = y - at.y - H * Math.round((y - at.y) / H);
    if (dx * dx + dy * dy < reach * reach) return true;
  }
  return false;
}

/* ---------------------------------------------------------------- the glimpse: a figure that is only there from one line */

const GLIMPSE = { from: 3, dots: 620, held: 3, slip: 0.028, reach: 110, pale: 46, size: 4.2 };
/** The figure: a small tilted spiral's dots, a unit across its half, each with how far it slips and which way. */
type Figure = { x: Float32Array; y: Float32Array; dx: Float32Array; dy: Float32Array; tone: Uint8Array };
const FIGURES = new Map<number, Figure>();
function figureOf(seed: number): Figure {
  const kept = FIGURES.get(seed);
  if (kept !== undefined) return kept;
  const n = GLIMPSE.dots;
  const f: Figure = { x: new Float32Array(n), y: new Float32Array(n), dx: new Float32Array(n), dy: new Float32Array(n), tone: new Uint8Array(n) };
  const turn = ((seed & 1023) / 1024) * Math.PI;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (let i = 0; i < n; i += 1) {
    const a = dealt(seed, i, 1);
    const b = dealt(seed, i, 2);
    const u = (i + 0.5) / n;
    // Two arms, wound a little over half a turn, thick at the heart and thin at the tips; seen tilted.
    const r = 0.28 + 0.72 * u ** 0.95;
    const loose = ((((a & 255) + ((a >>> 18) & 255)) / 510 - 0.5) * 1.5 * (1.1 - 0.6 * r));
    const th = (i & 1 ? Math.PI : 0) + Math.log(r / 0.28) * 2.9 + loose + (i % 9 === 8 ? ((a >>> 4) & 1023) / 160 : 0);
    const px = Math.cos(th) * r;
    const py = Math.sin(th) * r * 0.62;
    f.x[i] = px * c - py * s;
    f.y[i] = px * s + py * c;
    const slip = 0.25 + (0.75 * ((b >>> 10) & 1023)) / 1023;
    const way = ((b & 1023) / 1024) * Math.PI * 2;
    f.dx[i] = Math.cos(way) * slip;
    f.dy[i] = Math.sin(way) * slip;
    f.tone[i] = i % 9 === 8 ? 1 : Math.abs(loose) < 0.22 ? 4 : Math.abs(loose) < 0.45 ? 3 : 2;
  }
  FIGURES.set(seed, f);
  return f;
}
/** How far off the line a vault at (x, y) on a screen of w by h is, in cells: 0 is the place its figure is seen from. */
export function offLine(v: Vault, x: number, y: number, w: number, h: number): number {
  const way = (((v.seed >>> 12) & 1023) / 1024) * Math.PI;
  // The line passes near the middle of the screen, where a hand brings what it looks at.
  return (x - w / 2) * Math.cos(way) + (y - h / 2) * Math.sin(way) - (((v.seed >>> 22) & 63) - 32);
}

/* ---------------------------------------------------------------- the picture */

/** The view, as `sim.ts`'s `View` has it: of what lies lowest, the web and its black holes (`lift.ts`). `seen`: the zoom the galaxies over it are seen at (unset: the same). */
export type DarkView = { readonly seen?: number; readonly tick?: number; readonly s: number; readonly ox: number; readonly oy: number; readonly ws: number; readonly hs: number; readonly z: number; readonly cx: number; readonly cy: number };

/** Which cells of the frame this file lit (a cell lit and not marked is a galaxy's or a hole's). */
let mark = new Uint8Array(0);
/** What the last frame drew, for the pictures and the checks. */
export const DREW = { specks: 0, sparks: 0, vaults: 0 };

/** The vaults in view this frame: the screen place of each, its ring, its number. */
const seen: { x: number; y: number; e: number; v: Vault; line: number }[] = [];
/** What is kept for a universe between frames: its far light's cells and inks, while nothing that moves them has moved, and its sparks. */
type Lot = { n: number; cells: Int32Array; ink: Uint32Array };
/** `key`: what it is seen through and made from. */
type Far = { key: string; palette: Palette | null; now: Lot };
const newLot = (): Lot => ({ n: 0, cells: new Int32Array(4096), ink: new Uint32Array(4096) });
/**
 * The web moves on a notch at a time (`Field`'s `bucket`), and the far light and the threads' light with it: not all in one
 * frame, which would be a tick, but a speck at a time over this much of the cycle (by the cycle's own moment, so paused it
 * stands). How many of 256 have gone over.
 */
const TURN = 1 / 500;
const turned = (from: number, f: number): number => (f < from ? 256 : Math.min(256, Math.floor(((f - from) / TURN) * 256)));
/** `light`, `ringed`, `near`: as last drawn (`light` -1: not yet). */
const OWNS = new WeakMap<object, { far: Far; threads: Threads; sparks: Spark[]; light: number; ringed: number; near: number; at: string; was: [number, number, number] }>();
/**
 * A roll comes in steps, and where the far light thins (`THINS`) one step can change much of it in a frame while the galaxies
 * hardly change: so its light follows the step over a few frames. A new view (more than this far in or out at once) is at once.
 */
const SETTLES = { by: 0.25, jump: 0.5 };
const settle = (was: number, aim: number): number => (Math.abs(aim - was) < 0.002 ? aim : was + (aim - was) * SETTLES.by);
/** How lined up a vault's glimpse is, 0 to 1. */
function linedUp(off: number): number {
  return 1 - ease((Math.abs(off) - GLIMPSE.held) / GLIMPSE.pale);
}

/**
 * The dark matter's effects, over the galaxies' picture and under the black holes' (which bend it too): the far light, the
 * vaults, the sparks. `clock`: ms, for the sparks (it stands while SANDBOX is paused). `still`: reduced motion, or time running too fast to follow (no sparks, no opening).
 */
export function drawUnseen(pixels: Uint32Array, w: number, h: number, view: DarkView, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, groundGiven: number, clock: number, still: boolean, sparkInk: (dot: number) => number): void {
  DREW.specks = DREW.sparks = DREW.vaults = 0;
  if (DARK.look === 'goo') return;
  const ground = groundGiven === 0 ? BLACK : groundGiven;
  if (!still) {
    if (rails.f < OPENING.sealed) drawOpening(pixels, w, h, view, cycle, rails, palette, ground);
    else POURS.delete(cycle);
  }
  if (rails.f < OPENING.dust) return;
  const field = fieldOf(cycle, rails);
  // The holes take the dust with the matter, so its effects go with it: none is left at POINT B.
  const there = Math.sqrt(field.outside);
  const come = ease((rails.f - OPENING.dust) / 0.014);
  const near = view.seen ?? view.z;
  let own = OWNS.get(cycle);
  if (own === undefined) OWNS.set(cycle, (own = { far: { key: '', palette: null, now: newLot() }, threads: newThreads(), sparks: [], light: -1, ringed: 0, near: 1, at: '', was: [-1, 0, 1] }));
  // (A step a frame: the same moment drawn again, at the same depth, is the same picture.)
  const at = `${view.tick ?? clock} ${near} ${view.cx} ${view.cy}`;
  if (at !== own.at) Object.assign(own, { at, was: [own.light, own.ringed, own.near], near });
  const [wasLight, wasRinged, wasNear] = own.was;
  const follow = !still && wasLight >= 0 && Math.abs(Math.log(near / wasNear)) < SETTLES.jump;
  const light = follow ? settle(wasLight, there * come * thinned(near, THINS)) : there * come * thinned(near, THINS);
  const ringed = follow ? settle(wasRinged, there * thinned(near, SHUTS)) : there * thinned(near, SHUTS);
  Object.assign(own, { light, ringed });
  if (Math.max(light, ringed) <= LEAST) return;
  const inks = inksOf(palette, ground, HOW.light);
  if (mark.length !== w * h) mark = new Uint8Array(w * h);
  else mark.fill(0);

  clearOf = near < 2.5 ? 1 : 2;
  seen.length = 0;
  // (Its pull is whole while its ring shuts: what it bends does not move as it goes.)
  const e = vaultRing(view.z);
  for (const v of vaultsOf(cycle)) {
    if (v.wakes >= 0 && rails.holeMass[v.wakes] > 0) continue;
    const at = vaultAt(v, cycle, rails);
    const x = fold(at.x * view.s - view.ox + view.ws / 2 - w / 2, view.ws) - view.ws / 2 + w / 2;
    const y = fold(at.y * view.s - view.oy + view.hs / 2 - h / 2, view.hs) - view.hs / 2 + h / 2;
    if (x > -80 && x < w + 80 && y > -80 && y < h + 80) seen.push({ x, y, e, v, line: view.z >= GLIMPSE.from ? linedUp(offLine(v, x, y, w, h)) : 0 });
  }
  DREW.vaults = seen.length;
  if (light > LEAST) {
    drawFar(own.far, pixels, w, h, view, field, rails.f, inks, light);
    drawThreads(own.threads, pixels, w, h, view, field, rails.f, inks, light);
  }
  if (still || rails.f >= OPENING.sealed) for (const one of seen) vault(pixels, w, h, one, view, inks, ringed * come, ringed, ground);
  if (!still && light > 0.02) sparks(own.sparks, pixels, w, h, view, cycle, rails, field, inks, ground, clock, sparkInk);
}

/** How near a galaxy the far light may come: two cells, or at the widest view never right beside one, where the galaxies are a cell each and everywhere. */
let clearOf = 2;
const NEAR: readonly (readonly [number, number])[][] = [1, 2].map((of) => {
  const out: [number, number][] = [];
  for (let dy = -of; dy <= of; dy += 1) for (let dx = -of; dx <= of; dx += 1) if (Math.abs(dx) + Math.abs(dy) <= of * 2 - 1) out.push([dx, dy]);
  return out.sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) - Math.abs(b[0]) - Math.abs(b[1]));
});
let nearFor = -1;
let near = new Int32Array(0);
function crowded(pixels: Uint32Array, w: number, h: number, x: number, y: number): boolean {
  if (x >= 2 && x < w - 2 && y >= 2 && y < h - 2) {
    if (nearFor !== w * 4 + clearOf) {
      nearFor = w * 4 + clearOf;
      near = Int32Array.from(NEAR[clearOf - 1], ([dx, dy]) => dy * w + dx);
    }
    const i = y * w + x;
    for (let k = 0; k < near.length; k += 1) if (pixels[i + near[k]] !== 0 && mark[i + near[k]] === 0) return true;
    return false;
  }
  for (let dy = -clearOf; dy <= clearOf; dy += 1) {
    const yy = y + dy;
    if (yy < 0 || yy >= h) continue;
    const row = yy * w;
    const half = Math.min(clearOf, clearOf * 2 - 1 - Math.abs(dy));
    for (let dx = -half; dx <= half; dx += 1) {
      const xx = x + dx;
      if (xx < 0 || xx >= w) continue;
      const i = row + xx;
      if (pixels[i] !== 0 && mark[i] === 0) return true;
    }
  }
  return false;
}

function lightCell(pixels: Uint32Array, w: number, i: number, ink: number): void {
  // Two specks on one cell: the brighter shows.
  if (pixels[i] === 0 || luma(ink) > luma(pixels[i])) pixels[i] = ink;
  mark[i] = 1;
}

/**
 * Moves a point of the far light by what is in front of it: into `bentX`, `bentY`, how hard it is bent (`pull`, 0 to 1), and
 * the way it is drawn out (`wayX`, `wayY`, as long as `wayLong`, 0 to 1).
 */
let bentX = 0;
let bentY = 0;
let pull = 0;
let wayX = 0;
let wayY = 0;
let wayLong = 0;
/** How much of its light a speck keeps (it stands aside for a glimpse). */
let keeps = 1;
/** By the threads alone, at (`ux`, `uy`) of the universe. */
function gather(x: number, y: number, ux: number, uy: number, field: Field, most: number): void {
  slopeAt(field, ux, uy);
  const steep = Math.sqrt(slopeX * slopeX + slopeY * slopeY);
  bentX = x;
  bentY = y;
  pull = ease((here - BENDS.from) / (BENDS.full - BENDS.from));
  wayX = alongX;
  wayY = alongY;
  wayLong = sure * pull;
  if (steep > 1e-4) {
    // Gathered to the ridge, as a lens gathers: it crowds along the threads, and the voids empty.
    const size = (most * (1 - Math.exp((-steep * HOW.shift) / HOW.most))) / steep;
    bentX += slopeX * size;
    bentY += slopeY * size;
  }
}
function bend(x: number, y: number, w: number, h: number, view: DarkView, field: Field, most: number): void {
  gather(x, y, view.cx + (x - w / 2) / view.s, view.cy + (y - h / 2) / view.s, field, most);
  keeps = 1;
  for (let k = 0; k < seen.length; k += 1) {
    const one = seen[k];
    const dx = bentX - one.x;
    const dy = bentY - one.y;
    const b = Math.sqrt(dx * dx + dy * dy);
    if (b > one.e * 9 || b < 1e-3) continue;
    // A point's lens: what lies at b is seen at the greater root of t - e^2 / t = b.
    const t = (b + Math.sqrt(b * b + 4 * one.e * one.e)) / 2;
    bentX = one.x + (dx / b) * t;
    bentY = one.y + (dy / b) * t;
    if (one.line > 0) keeps *= 1 - 0.9 * one.line * (1 - ease((t / one.e - GLIMPSE.size) / 2));
    const p = Math.min(1, (2 * one.e) / t);
    if (p > 0.35) {
      pull = Math.max(pull, p);
      wayX = -dy / b;
      wayY = dx / b;
      wayLong = p;
    }
  }
}

const ARC_X = new Int32Array(64);
const ARC_Y = new Int32Array(64);

/** How much longer arcs and shifts are at this zoom. */
const grownBy = (z: number): number => Math.min(3, Math.max(1.5, z ** 0.35));

function keep(far: Lot, cell: number, ink: number): void {
  if (far.n === far.cells.length) {
    const [cells, inks] = [far.cells, far.ink];
    far.cells = new Int32Array(far.n * 2);
    far.ink = new Uint32Array(far.n * 2);
    far.cells.set(cells);
    far.ink.set(inks);
  }
  far.cells[far.n] = cell;
  far.ink[far.n] = ink;
  far.n += 1;
}
function drawFar(far: Far, pixels: Uint32Array, w: number, h: number, view: DarkView, field: Field, f: number, inks: Inks, light: number): void {
  // The specks gone over to the web's newest notch (`TURN`), the rest still by the one before.
  const over = field.was !== null && field.was.bucket < field.bucket ? turned(field.since, f) : 256;
  let key = `${view.cx} ${view.cy} ${view.s} ${w} ${h} ${inks.ground} ${field.bucket} ${over >> 3} ${light.toFixed(2)}`;
  for (const one of seen) key += ` ${Math.round(one.x)},${Math.round(one.y)}`;
  if (key !== far.key || inks.palette !== far.palette) {
    Object.assign(far, { key, palette: inks.palette });
    far.now.n = 0;
    farLight(far.now, w, h, view, field, over, inks, light);
  }
  // The galaxies move under it, so which of it they hide is asked each frame.
  const { now } = far;
  const last = w * (h - 1) - 1;
  for (let k = 0; k < now.n; k += 1) {
    const i = now.cells[k];
    if (clearOf === 1 && i >= w && i < last) {
      // (The same, quicker. A cell at the screen's side asks one at its other side too: no harm.)
      if (mark[i] === 0 && (pixels[i] !== 0 || (pixels[i - 1] !== 0 && mark[i - 1] === 0) || (pixels[i + 1] !== 0 && mark[i + 1] === 0) || (pixels[i - w] !== 0 && mark[i - w] === 0) || (pixels[i + w] !== 0 && mark[i + w] === 0))) continue;
    } else {
      const x = i % w;
      if (crowded(pixels, w, h, x, (i - x) / w)) continue;
    }
    lightCell(pixels, w, i, now.ink[k]);
    DREW.specks += 1;
  }
}

/** `over`: how many of 256 of the specks go by `field`, the rest by the one before it (see `TURN`). */
function farLight(far: Lot, w: number, h: number, view: DarkView, now: Field, over: number, inks: Inks, light: number): void {
  const home = view.s / view.z;
  const longer = grownBy(view.z);
  const most = HOW.most * longer;
  const bare = HOW.bare + (WIDE.bare - HOW.bare) * wideAt(view.z);
  const columns = Math.sqrt(((HOW.count * w * h) / HOW.area / SHEETS.length) * 2 * ((W * home) / w) * ((H * home) / h));
  const margin = most + 2;
  for (let sheet = 0; sheet < SHEETS.length; sheet += 1) {
    const grown = view.z ** SHEETS[sheet].power;
    const s = home * SHEETS[sheet].pace * grown;
    const first = columns * SHEETS[sheet].pace;
    const left = view.cx - w / 2 / s;
    const top = view.cy - h / 2 / s;
    // As the view nears, finer lots fade in as the coarse ones spread, so there are always as many.
    const wanted = grown * grown;
    for (let lot = 0, sum = 1; lot === 0 || sum / 4 < wanted; lot += 1, sum *= 4) {
      const under = sum / 4;
      const share = lot === 0 ? 1 : clamp01((wanted - under) / (sum - under));
      const cols = Math.max(2, Math.round(lot === 0 ? first : first * Math.sqrt(sum - under)));
      const rows = Math.max(1, Math.round(cols / 2));
      const px = W / cols;
      const py = H / rows;
      const c0 = Math.floor((left - margin / s) / px) - 1;
      const c1 = Math.ceil((left + (w + margin) / s) / px);
      const r0 = Math.floor((top - margin / s) / py) - 1;
      const r1 = Math.ceil((top + (h + margin) / s) / py);
      for (let r = r0; r <= r1; r += 1) {
        const rr = fold(r, rows);
        for (let c = c0; c <= c1; c += 1) {
          const seed = dealt(fold(c, cols), rr, lot * 2 + sheet);
          const luck = ((seed >>> 20) & 1023) / 1024;
          if (share * 1.1 - luck <= 0) continue;
          const x = ((c + (seed & 1023) / 1024) * px - left) * s;
          const y = ((r + ((seed >>> 10) & 1023) / 1024) * py - top) * s;
          if (light < FADES && (dealt(seed, lot, 13) & 255) / 256 >= (light - LEAST) / (FADES - LEAST)) continue;
          const field = over < 256 && now.was !== null && (dealt(seed, lot, 11) & 255) >= over ? now.was : now;
          bend(x, y, w, h, view, field, most);
          const cx = Math.floor(bentX);
          const cy = Math.floor(bentY);
          if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
          const more = dealt(seed, lot, 7);
          const u = (more & 1023) / 1024;
          // In the voids only some are seen; in front of the dark matter all are, brightened by it, as a lens does.
          const shown = Math.min(1, (share * 1.1 - luck) * 10) * Math.min(1, (bare + (1 - bare) * pull * 1.4 - ((more >>> 16) & 255) / 256) * 8);
          if (shown * keeps <= 0.12) continue;
          const tone = Math.min(1, (0.2 + 0.3 * u * u + 0.55 * pull * (0.5 + 0.5 * u)) * shown * keeps * light);
          const step = Math.min(TONES - 1, Math.floor(tone * TONES));
          const base = ((more >>> 10) % FAR_DYES.length) * TONES;
          const ink = inks.far[base + step];
          const arc = Math.min(40, Math.floor(1 + HOW.arc * longer * wayLong * wayLong * (0.35 + ((more >>> 20) & 255) / 300)));
          if (arc <= 1) {
            keep(far, cy * w + cx, ink);
          } else {
            // Drawn out along the thread (or round the knot): each half steps on along the field, so it curves as it does.
            let n = 0;
            ARC_X[n] = cx;
            ARC_Y[n] = cy;
            n += 1;
            const [sx, sy, dx, dy] = [bentX, bentY, wayX, wayY];
            for (let side = -1; side <= 1; side += 2) {
              let ax = sx;
              let ay = sy;
              let ux = dx * side;
              let uy = dy * side;
              const steps = side < 0 ? (arc - 1) >> 1 : arc >> 1;
              for (let q = 0; q < steps; q += 1) {
                ax += ux;
                ay += uy;
                ARC_X[n] = Math.floor(ax);
                ARC_Y[n] = Math.floor(ay);
                n += 1;
                let vx = 0;
                let vy = 0;
                for (let k = 0; k < seen.length; k += 1) {
                  const ddx = ax - seen[k].x;
                  const ddy = ay - seen[k].y;
                  const b = Math.sqrt(ddx * ddx + ddy * ddy);
                  if (b < seen[k].e * 4 && b > 0.5) {
                    vx = -ddy / b;
                    vy = ddx / b;
                  }
                }
                if (vx === 0 && vy === 0) {
                  slopeAt(field, view.cx + (ax - w / 2) / view.s, view.cy + (ay - h / 2) / view.s);
                  vx = alongX;
                  vy = alongY;
                }
                if (vx * ux + vy * uy < 0) {
                  vx = -vx;
                  vy = -vy;
                }
                ux = vx;
                uy = vy;
              }
            }
            // The cells of it that come too near a galaxy are left out.
            const dim = inks.far[base + Math.max(0, step - 2)];
            const mid = inks.far[base + Math.max(0, step - 1)];
            const back = (arc - 1) >> 1;
            for (let k = 0; k < n; k += 1) {
              const X = ARC_X[k];
              const Y = ARC_Y[k];
              // From its middle out: bright, less, least.
              const out = k === 0 ? 0 : k <= back ? k / (back + 1) : (k - back) / ((arc >> 1) + 1);
              if (X >= 0 && X < w && Y >= 0 && Y < h) keep(far, Y * w + X, out < 0.34 ? ink : out < 0.67 ? mid : dim);
            }
          }
        }
      }
    }
  }
}

/* ---------------------------------------------------------------- the widest view: the light laid along the threads */

/**
 * At the widest view the galaxies, a cell each, hide most of the far light, so there the threads have more of their own: the
 * light bent right along them, close and drawn out. It lies on the thread that bends it, so it goes with the web: it is made
 * once each of the field's moments (a twelfth of it a frame), over the whole universe at its widest size, and drawn by looking up.
 * `x`, `y`: its cells; `ink`: which of the inks; `luck`: its place in the fading as you come in; `on`: which one is on each cell; `cell`: which of the screen's cells each is on, seen as `seenAs` (-1: none).
 */
type Laid = { bucket: number; n: number; x: Int16Array; y: Int16Array; ink: Uint8Array; luck: Uint8Array; on: Int32Array; seenAs: string; cell: Int32Array };
/** `next`: the one being made, or the one before, which `shown` takes the place of from the moment `from`. */
type Threads = { at: number; from: number; wide: number; tall: number; shown: Laid; next: Laid; making: Generator<void, void> | null };
/** Which of the far dyes it takes, by turns: fewer of the strongest blue, which so much of it would turn it all to. */
const LAID_DYES = [1, 3, 0, 4, 3, 6, 8, 2];
const newLaid = (): Laid => ({ bucket: -1, n: 0, x: new Int16Array(0), y: new Int16Array(0), ink: new Uint8Array(0), luck: new Uint8Array(0), on: new Int32Array(0), seenAs: '', cell: new Int32Array(0) });
const newThreads = (): Threads => ({ at: NaN, from: -1, wide: 0, tall: 0, shown: newLaid(), next: newLaid(), making: null });
/** How much of it there is at this zoom: all at the widest, none from 4. */
const wideAt = (z: number): number => 1 - ease(Math.log2(z) / 2);

function* layThreads(out: Laid, field: Field, wide: number, tall: number): Generator<void, void> {
  const most = wide * tall;
  if (out.on.length !== most) Object.assign(out, { x: new Int16Array(most), y: new Int16Array(most), ink: new Uint8Array(most), luck: new Uint8Array(most), on: new Int32Array(most), cell: new Int32Array(most) });
  out.on.fill(0);
  out.n = 0;
  out.seenAs = '';
  out.bucket = field.bucket;
  const { on } = out;
  const longer = grownBy(1);
  const shift = HOW.most * longer * WIDE.shift;
  const cols = Math.max(2, Math.round(Math.sqrt(((WIDE.more * HOW.count * most) / HOW.area) * 2)));
  const rows = cols >> 1;
  const [px, py] = [wide / cols, tall / rows];
  const lay = (x: number, y: number, ink: number, luck: number): void => {
    const cx = fold(Math.floor(x), wide);
    const cy = fold(Math.floor(y), tall);
    const cell = cy * wide + cx;
    let k = on[cell] - 1;
    if (k < 0) {
      k = out.n;
      out.n += 1;
      on[cell] = out.n;
      out.x[k] = cx;
      out.y[k] = cy;
    } else if (out.ink[k] % TONES >= ink % TONES) return;
    out.ink[k] = ink;
    out.luck[k] = luck;
  };
  for (let r = 0; r < rows; r += 1) {
    if (r > 0 && r % Math.ceil(rows / 12) === 0) yield;
    for (let c = 0; c < cols; c += 1) {
      const seed = dealt(c, r, 11);
      const luck = dealt(seed, 11, 7);
      const x = (c + (seed & 1023) / 1024) * px;
      const y = (r + ((seed >>> 10) & 1023) / 1024) * py;
      gather(x, y, (x / wide) * W, (y / tall) * H, field, shift);
      const shown = Math.min(1, (-0.25 + 1.75 * pull - ((luck >>> 16) & 255) / 256) * 8);
      if (shown <= 0.12) continue;
      const u = (luck & 1023) / 1024;
      const step = Math.min(TONES - 1, Math.floor((0.2 + 0.3 * u * u + pull * (0.275 + 0.275 * u + WIDE.tone)) * shown * TONES));
      const base = LAID_DYES[(luck >>> 10) & 7] * TONES;
      const arc = Math.min(40, Math.floor(1 + HOW.arc * longer * WIDE.arc * wayLong * wayLong * (0.35 + ((luck >>> 20) & 255) / 300)));
      const [sx, sy, dx, dy] = [bentX, bentY, wayX, wayY];
      lay(sx, sy, base + step, seed >>> 24);
      for (let side = -1; side <= 1; side += 2) {
        let [ax, ay, ux, uy] = [sx, sy, dx * side, dy * side];
        const steps = side < 0 ? (arc - 1) >> 1 : arc >> 1;
        for (let q = 1; q <= steps; q += 1) {
          ax += ux;
          ay += uy;
          // From its middle out: bright, then less.
          const far = q / (steps + 1);
          lay(ax, ay, base + Math.max(0, step - (far < 0.6 ? 0 : 1)), seed >>> 24);
          // (The field's squares are three cells here: the way along it is asked every third one.)
          if (q % 3 !== 0) continue;
          slopeAt(field, (ax / wide) * W, (ay / tall) * H);
          const turn = alongX * ux + alongY * uy < 0 ? -1 : 1;
          ux = alongX * turn;
          uy = alongY * turn;
        }
      }
    }
  }
  yield;
  // Put in the screen's own order, row by row: quicker drawn.
  const [inks, lucks] = [out.ink.slice(0, out.n), out.luck.slice(0, out.n)];
  for (let cell = 0, k = 0; cell < most; cell += 1) {
    if (on[cell] === 0) continue;
    const was = on[cell] - 1;
    out.x[k] = cell % wide;
    out.y[k] = (cell / wide) | 0;
    out.ink[k] = inks[was];
    out.luck[k] = lucks[was];
    k += 1;
  }
}

function drawThreads(own: Threads, pixels: Uint32Array, w: number, h: number, view: DarkView, field: Field, f: number, inks: Inks, light: number): void {
  const share = Math.ceil(wideAt(view.z) * 256);
  if (share <= 0) return;
  const wide = Math.round((W * view.s) / view.z);
  const tall = Math.round((H * view.s) / view.z);
  const fresh = own.wide !== wide || own.tall !== tall;
  if (fresh) Object.assign(own, { wide, tall, from: -1, making: null, shown: newLaid(), next: newLaid() });
  if (own.at !== f || fresh) {
    own.at = f;
    if (own.making === null && own.shown.bucket !== field.bucket && turned(own.from, f) === 256) own.making = layThreads(own.next, field, wide, tall);
    // At once the first time; then a twelfth a frame.
    while (own.making !== null) {
      if (own.making.next().done === true) [own.shown, own.next, own.making, own.from] = [own.next, own.shown, null, own.shown.bucket < 0 ? -1 : f];
      if (own.shown.bucket >= 0) break;
    }
  }
  const part = turned(own.from, f);
  if (own.making === null && part < 256) drawLaid(own.next, part, share, wide, pixels, w, h, view, inks, light);
  drawLaid(own.shown, 0, Math.min(share, part), wide, pixels, w, h, view, inks, light);
}

function drawLaid(laid: Laid, least: number, share: number, wide: number, pixels: Uint32Array, w: number, h: number, view: DarkView, inks: Inks, light: number): void {
  const { n, x, y, ink, luck, cell } = laid;
  const as = `${view.ox} ${view.oy} ${view.s} ${w} ${h}`;
  if (as !== laid.seenAs) {
    laid.seenAs = as;
    const by = view.s / view.z === wide ? view.z : view.ws / wide;
    const [ws, hs] = [Math.round(view.ws), Math.round(view.hs)];
    const ox = Math.floor(fold(view.ox, view.ws));
    const oy = Math.floor(fold(view.oy, view.hs));
    for (let k = 0; k < n; k += 1) {
      let cx = Math.floor((x[k] + 0.5) * by) - ox;
      if (cx < 0) cx += ws;
      let cy = Math.floor((y[k] + 0.5) * by) - oy;
      if (cy < 0) cy += hs;
      cell[k] = cx < 1 || cx >= w - 1 || cy < 1 || cy >= h - 1 ? -1 : cy * w + cx;
    }
  }
  const kept = light < FADES ? Math.floor(((light - LEAST) / (FADES - LEAST)) * 256) : 256;
  for (let k = 0; k < n; k += 1) {
    const i = cell[k];
    // (On a speck of the rest, that one stays.)
    if (i < 0 || luck[k] < least || luck[k] >= share || pixels[i] !== 0) continue;
    if (kept < 256 && Math.imul(k + 1, 0x85ebca6b) >>> 24 >= kept) continue;
    if ((pixels[i - 1] !== 0 && mark[i - 1] === 0) || (pixels[i + 1] !== 0 && mark[i + 1] === 0) || (pixels[i - w] !== 0 && mark[i - w] === 0) || (pixels[i + w] !== 0 && mark[i + w] === 0)) continue;
    if (clearOf > 1 && crowded(pixels, w, h, i % w, Math.floor(i / w))) continue;
    const tone = ink[k] % TONES;
    pixels[i] = inks.far[ink[k] - tone + Math.floor(tone * light)];
    mark[i] = 1;
    DREW.specks += 1;
  }
}

function blackDisc(pixels: Uint32Array, w: number, h: number, x: number, y: number, r: number): void {
  for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(h - 1, Math.ceil(y + r)); cy += 1) {
    for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(w - 1, Math.ceil(x + r)); cx += 1) {
      const dx = cx + 0.5 - x;
      const dy = cy + 0.5 - y;
      if (dx * dx + dy * dy > r * r) continue;
      pixels[cy * w + cx] = BLACK;
      if (mark.length === w * h) mark[cy * w + cx] = 0;
    }
  }
}

/** One vault: the black disc, its hair-thin ring (two brighter arcs that go round as the view slides past), and its glimpse. */
function vault(pixels: Uint32Array, w: number, h: number, one: { x: number; y: number; e: number; v: Vault; line: number }, view: DarkView, inks: Inks, light: number, ring: number, ground: number): void {
  const { x, y, v } = one;
  const e = one.e * Math.min(1, ring * 4);
  // Inside its ring there is nothing at all.
  const inner = e - 0.6;
  for (let cy = Math.max(0, Math.floor(y - e)); cy <= Math.min(h - 1, Math.ceil(y + e)); cy += 1) {
    for (let cx = Math.max(0, Math.floor(x - e)); cx <= Math.min(w - 1, Math.ceil(x + e)); cx += 1) {
      const dx = cx + 0.5 - x;
      const dy = cy + 0.5 - y;
      if (dx * dx + dy * dy < inner * inner && (pixels[cy * w + cx] === 0 || mark[cy * w + cx] === 1)) {
        pixels[cy * w + cx] = ground;
        mark[cy * w + cx] = 1;
      }
    }
  }
  const steps = Math.max(16, Math.ceil(e * 9));
  const way = Math.atan2((y - h / 2) * 0.9 + 20, x - w / 2) * 2 + (v.seed & 7);
  const dyeAt = ((v.seed >>> 6) % FAR_DYES.length) * TONES;
  let last = -1;
  for (let k = 0; k < steps; k += 1) {
    const a = (k / steps) * Math.PI * 2;
    const cx = Math.floor(x + Math.cos(a) * e);
    const cy = Math.floor(y + Math.sin(a) * e);
    if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
    const i = cy * w + cx;
    if (i === last || (pixels[i] !== 0 && mark[i] === 0)) continue;
    last = i;
    // Shutting, it thins a cell at a time (a ring one cell thick moves all of it at the least step in or out).
    if (ring < 0.7 && Math.imul(k + 1, 0x9e3779b1 ^ v.seed) >>> 24 >= (ring / 0.7) * 256) continue;
    const near = Math.cos(a - way);
    const tone = 0.75 + 0.25 * near * near;
    lightCell(pixels, w, i, inks.ring[dyeAt + Math.min(TONES - 1, Math.floor(tone * ring * TONES))]);
  }
  blackDisc(pixels, w, h, x, y, e * DISC);
  if (view.z < GLIMPSE.from) return;
  const off = offLine(v, x, y, w, h);
  const slipped = Math.max(0, Math.abs(off) - GLIMPSE.held) * GLIMPSE.slip * (off < 0 ? -1 : 1);
  if (Math.abs(off) > GLIMPSE.reach) return;
  const size = one.e * GLIMPSE.size;
  const figure = figureOf(v.seed);
  const fade = 1 - ease(Math.abs(off) / GLIMPSE.reach);
  const there = 0.3 + 0.7 * one.line;
  for (let i = 0; i < figure.x.length; i += 1) {
    const fx = figure.x[i] * size;
    const fy = figure.y[i] * size;
    const cx = Math.floor(x + fx + figure.dx[i] * slipped * size);
    const cy = Math.floor(y + fy + figure.dy[i] * slipped * size);
    if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
    const dx = cx + 0.5 - x;
    const dy = cy + 0.5 - y;
    if (dx * dx + dy * dy < (e + 1.5) * (e + 1.5) || crowded(pixels, w, h, cx, cy)) continue;
    if (ring < 0.7 && Math.imul(i + 1, 0x85ebca6b ^ v.seed) >>> 24 >= (ring / 0.7) * 256) continue;
    const at = (i < figure.x.length * 0.3 ? 1 : i % 4 === 0 ? 3 : 0) * TONES;
    lightCell(pixels, w, cy * w + cx, inks.far[at + Math.min(TONES - 1, Math.floor(((figure.tone[i] + 2) / 6) * there * fade * light * TONES))]);
  }
}

/* ---------------------------------------------------------------- the sparks */

const SPARK = { steps: 26, step: 0.0022, life: 11_000, tail: 3 };
/** A spark's road: from out along a thread, in to its galaxy (universe units), made when it sets out. */
type Spark = { key: number; n: number; x: Float32Array; y: Float32Array; dot: number };

function makeSpark(key: number, cycle: Cycle, rails: RailState, field: Field, view: DarkView, w: number, h: number): Spark {
  const m = cycle.matter.n;
  const out: Spark = { key, n: 0, x: new Float32Array(SPARK.steps + 1), y: new Float32Array(SPARK.steps + 1), dot: -1 };
  for (let tries = 0; tries < 40 && out.n === 0; tries += 1) {
    const i = dealt(key, tries, 3) % m;
    if (rails.matterIn[i] === 1) continue;
    let x = rails.matterX[i];
    let y = rails.matterY[i];
    const sx = fold(x * view.s - view.ox, view.ws);
    const sy = fold(y * view.s - view.oy, view.hs);
    if (sx > w || sy > h) continue;
    slopeAt(field, x, y);
    if (here < 0.2) continue;
    out.dot = i;
    const step = SPARK.step / view.z ** 0.6;
    let st = Math.sqrt(slopeX * slopeX + slopeY * slopeY) || 1;
    const side = dealt(key, tries, 4) & 1 ? 1 : -1;
    let ux = (-slopeY / st) * side;
    let uy = (slopeX / st) * side;
    for (let k = 0; k <= SPARK.steps; k += 1) {
      out.x[k] = x;
      out.y[k] = y;
      slopeAt(field, x, y);
      st = Math.sqrt(slopeX * slopeX + slopeY * slopeY) || 1;
      let vx = -slopeY / st;
      let vy = slopeX / st;
      if (vx * ux + vy * uy < 0) {
        vx = -vx;
        vy = -vy;
      }
      // Along the thread, and a little up onto its ridge; turning slowly.
      ux = ux * 0.75 + vx * 0.25 + (slopeX / st) * Math.min(0.12, st * 0.4);
      uy = uy * 0.75 + vy * 0.25 + (slopeY / st) * Math.min(0.12, st * 0.4);
      const len = Math.sqrt(ux * ux + uy * uy) || 1;
      ux /= len;
      uy /= len;
      x += ux * step;
      y += uy * step;
    }
    out.n = SPARK.steps + 1;
  }
  return out;
}

function sparks(own: Spark[], pixels: Uint32Array, w: number, h: number, view: DarkView, cycle: Cycle, rails: RailState, field: Field, inks: Inks, ground: number, clock: number, sparkInk: (dot: number) => number): void {
  const count = Math.round((HOW.sparks * w * h) / HOW.area);
  for (let j = 0; j < count; j += 1) {
    const t = clock / SPARK.life + j * 0.6180339;
    const key = dealt(j, Math.floor(t), cycle.n) >>> 1;
    let spark = own[j];
    if (spark === undefined || spark.key !== key) own[j] = spark = makeSpark(key, cycle, rails, field, view, w, h);
    if (spark.n === 0) continue;
    const u = t - Math.floor(t);
    const go = u * u * (3 - 2 * u);
    for (let tail = 0; tail < SPARK.tail; tail += 1) {
      // Its road runs from its last point in to its first, the galaxy.
      const at = (1 - go) * (spark.n - 1) + tail * 0.35;
      if (at >= spark.n - 1 || at < 0) continue;
      const k = Math.floor(at);
      const ux = spark.x[k] + (spark.x[k + 1] - spark.x[k]) * (at - k);
      const uy = spark.y[k] + (spark.y[k + 1] - spark.y[k]) * (at - k);
      const x = Math.floor(fold(ux * view.s - view.ox, view.ws));
      const y = Math.floor(fold(uy * view.s - view.oy, view.hs));
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const i = y * w + x;
      if (pixels[i] !== 0 && mark[i] === 0) continue;
      const near = clamp01((go - 0.45) / 0.5);
      const ink = mix(inks.far[TONES - 1], sparkInk(spark.dot), near);
      const bright = Math.min(1, u * 6) * (1 - 0.3 * tail);
      pixels[i] = lifted(ground, ink, inks.cap * 0.36 * bright);
      mark[i] = 1;
      DREW.sparks += 1;
    }
  }
}

/* ---------------------------------------------------------------- the ending: everything drawn into one point, then black */

/** Shares of the cycle: where the last lights start to draw in, where they are one point, where the point goes out (about 69, 5 and 5 seconds of an hour's cycle). */
export const ENDING = { from: 0.978, point: 0.9972, out: 0.9986 };
let lastCells = new Int32Array(0);
let lastInks = new Uint32Array(0);
/** For a screen's cells: how the oblong is drawn round, when each sets out, its own luck in the turning. */
let falling: { w: number; h: number; round: Float32Array; start: Float32Array; luck: Float32Array } = { w: 0, h: 0, round: new Float32Array(0), start: new Float32Array(0), luck: new Float32Array(0) };
function fallingOn(w: number, h: number): void {
  if (falling.w === w && falling.h === h) return;
  falling = { w, h, round: new Float32Array(w * h), start: new Float32Array(w * h), luck: new Float32Array(w * h) };
  const [mx, my] = [w / 2, h / 2];
  for (let i = 0; i < w * h; i += 1) {
    const wide = (i % w) + 0.5 - mx;
    const tall = Math.floor(i / w) + 0.5 - my;
    const r = Math.sqrt(wide * wide + tall * tall) || 1;
    // Every point of one oblong ring goes onto one circle.
    falling.round[i] = (Math.max(Math.abs(wide) / mx, Math.abs(tall) / my) * my) / r - 1;
    falling.start[i] = 0.55 * (dealt(i, 5, 5) / 4294967296) + 0.06 * (r / mx);
    falling.luck[i] = dealt(i, 6, 6) / 4294967296 - 0.5;
  }
}
/** The fall, by how far along it a light is, in `STEPS`. */
const STEPS = 255;
const FALL = Float32Array.from({ length: STEPS + 1 }, (_, k) => (1 - (k / STEPS) ** 2) ** 1.6);
/** A turn's sine, in 1024ths of a whole one. */
const SINE = Float32Array.from({ length: 1024 }, (_, k) => Math.sin((k / 1024) * Math.PI * 2));
/** `a` taken `t` (0 to 256) of the way to `b`, quicker than `mix`. */
function toward(a: number, b: number, t: number): number {
  const rb = ((a & 0xff00ff) * (256 - t) + (b & 0xff00ff) * t) / 256;
  const g = ((a & 0xff00) * (256 - t) + (b & 0xff00) * t) / 256;
  return (0xff000000 | (rb & 0xff00ff) | (g & 0xff00)) >>> 0;
}
/** The end of the cycle, over the zoom's last picture: what is lit falls into the middle, turning, becomes one point, goes out. */
export function drawEnding(pixels: Uint32Array, w: number, h: number, f: number, palette: Palette, groundGiven: number, next: (Cycle & HolePlaces) | null, still: boolean): void {
  // Reduced motion, or SANDBOX's time so fast that it would flash: no fall and no black, the zoom's picture until the new universe.
  if (still) return;
  // The opening's picture is made through the last minutes of the zoom, a little a frame, so the turn costs nothing.
  if (next !== null) pourOf(next, OPENING.spare);
  if (f < ENDING.from) return;
  if (f >= ENDING.out) {
    pixels.fill(BLACK);
    return;
  }
  const ground = groundGiven === 0 ? BLACK : groundGiven;
  const p = clamp01((f - ENDING.from) / (ENDING.point - ENDING.from));
  const floor = mix(ground, BLACK, ease(p * 1.15));
  const white = dye(palette, 'white');
  const blue = dye(palette, 'light-blue');
  const [mx, my] = [w / 2, h / 2];
  if (p < 1) {
    fallingOn(w, h);
    if (lastCells.length !== w * h) {
      lastCells = new Int32Array(w * h);
      lastInks = new Uint32Array(w * h);
    }
    let n = 0;
    const dim = luma(ground) + 10;
    for (let i = 0; i < pixels.length; i += 1) {
      const had = pixels[i];
      if (had === 0 || luma(had) < dim) continue;
      lastCells[n] = i;
      lastInks[n] = had;
      n += 1;
    }
    pixels.fill(floor);
    const into = ease(p * 1.5);
    // How much a light turns, by how far out it is.
    const wound = Float32Array.from({ length: Math.ceil(mx + my) + 1 }, (_, r) => (1.5 * Math.log(1 + mx / (r + 24)) * 1024) / (Math.PI * 2));
    const tints = new Uint32Array(STEPS + 1);
    const much = new Int32Array(STEPS + 1);
    for (let k = 0; k <= STEPS; k += 1) {
      const q = k / STEPS;
      tints[k] = q > 0.6 ? mix(blue, white, (q - 0.6) / 0.4) : blue;
      much[k] = Math.round(256 * Math.min(0.85, q * 1.3));
    }
    for (let k = 0; k < n; k += 1) {
      const i = lastCells[k];
      const x0 = i % w;
      const wide = x0 + 0.5 - mx;
      const tall = (i - x0) / w + 0.5 - my;
      const round = 1 + into * falling.round[i];
      const dx = wide * round;
      const dy = tall * round;
      const r = Math.sqrt(wide * wide + tall * tall);
      // Each sets out at its own moment and falls faster as it nears; the nearer, the more it turns.
      const start = falling.start[i];
      const gone = (p - start) / (0.985 - start);
      const luck = (3 * 1024 * falling.luck[i]) / (Math.PI * 2);
      for (let tail = gone <= 0 ? 0 : n > 30_000 ? 2 : 3; tail >= 0; tail -= 1) {
        const at = gone - tail * 0.014;
        const q = at < 0 ? 0 : at > 1 ? 1 : at;
        const step = (q * STEPS) | 0;
        const fall = FALL[step];
        const turn = (q * (wound[(r * fall) | 0] + luck * q)) | 0;
        const c = SINE[(turn + 256) & 1023];
        const s = SINE[turn & 1023];
        const x = Math.floor(mx + (dx * c - dy * s) * fall);
        const y = Math.floor(my + (dx * s + dy * c) * fall);
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const ink = toward(lastInks[k], tints[step], much[step]);
        pixels[y * w + x] = tail === 0 ? ink : toward(floor, ink, 141 - 38 * tail);
      }
    }
  } else pixels.fill(BLACK);
  // The middle, brighter as more of it is in; at the last, one point.
  const size = p < 1 ? 0.6 + 2.6 * ease((p - 0.5) / 0.4) * (1 - ease((p - 0.9) / 0.1)) : 0.8;
  const out = p < 1 ? 1 : 1 - ease(((f - ENDING.point) / (ENDING.out - ENDING.point)) * 1.6 - 0.6);
  if (p > 0.3) {
    for (let y = Math.floor(my - 6); y <= my + 6; y += 1) {
      for (let x = Math.floor(mx - 6); x <= mx + 6; x += 1) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const d = Math.sqrt((x + 0.5 - mx) ** 2 + (y + 0.5 - my) ** 2);
        if (d <= size) pixels[y * w + x] = mix(BLACK, white, out);
        else if (p < 1 && d <= size * 2 && (x + y) % 2 === 0) pixels[y * w + x] = mix(pixels[y * w + x], blue, 0.5);
      }
    }
  }
}

/* ---------------------------------------------------------------- the opening: every vault and all the dust, at once */

/**
 * Shares of the cycle: the beat before it bursts (three seconds of an hour's cycle), the pour (a minute of an hour's cycle), where the far light and the vaults start to show, where the last
 * of the opening has sealed back to dark; when the web it shows is. Then the ms a frame its making may take: ahead of time, and
 * for a page opened part way through it.
 */
export const OPENING = { beat: 0.0008, pour: 0.0167, dust: 0.034, sealed: 0.042, web: 0.5, spare: 1.5, late: 10 };
const PW = 768;
const PH = 384;
/** Where the light comes from, whose colours each has, which place each square's light is from, how far along it comes (in squares), how bright the web is there. */
type Pour = { places: { x: number; y: number }[]; inks: number[]; owner: Uint8Array; other: Uint8Array; blend: Uint8Array; far: Float32Array; level: Float32Array };
const POURS = new WeakMap<object, { pour: Pour | null; making: Generator<void, Pour> }>();
type DyeName = Parameters<typeof dye>[1];
/** Each vault's own colours, full, bright, palest: no two alike near each other. Their dark is all one deep blue, so together they are one sky. */
const INTENTS: readonly (readonly [DyeName, DyeName, DyeName])[] = [
  ['royal-blue', 'light-blue', 'white'],
  ['brilliant-pink', 'candy', 'white'],
  ['emerald', 'mint', 'vellum'],
  ['tangerine', 'daffodil', 'vellum'],
  ['rose', 'salmon', 'sepia-paper'],
  ['orchid', 'carnation', 'white'],
  ['mint', 'moon-ink', 'white'],
  ['lime', 'flavine', 'vellum'],
  ['light-red', 'coral', 'sepia-paper'],
  ['light-blue', 'moon-ink', 'white'],
  ['coral', 'candy', 'white'],
];

/** One 1-2-1 blur each way over the grid, round both ways, `b` to work in. */
function blurOnce(a: Float32Array, b: Float32Array): void {
  for (let y = 0; y < PH; y += 1) {
    const r = y * PW;
    for (let x = 1; x < PW - 1; x += 1) b[r + x] = (a[r + x - 1] + 2 * a[r + x] + a[r + x + 1]) / 4;
    b[r] = (a[r + PW - 1] + 2 * a[r] + a[r + 1]) / 4;
    b[r + PW - 1] = (a[r + PW - 2] + 2 * a[r + PW - 1] + a[r]) / 4;
  }
  for (let y = 0; y < PH; y += 1) {
    const u = ((y + PH - 1) % PH) * PW;
    const r = y * PW;
    const d = ((y + 1) % PH) * PW;
    for (let x = 0; x < PW; x += 1) a[r + x] = (b[u + x] + 2 * b[r + x] + b[d + x]) / 4;
  }
}

/** Smooth noise round a circle from a table of its values, 0 to 1; `turn` 0 to 1. */
function roundNoise(table: Float32Array, turn: number): number {
  const bins = table.length;
  const at = (turn >= 1 ? turn - 1 : turn) * bins;
  const k = Math.floor(at);
  const t = ease(at - k);
  const a = table[k % bins];
  return a + (table[(k + 1) % bins] - a) * t;
}
const ringOfLuck = (seed: number, bins: number): Float32Array => Float32Array.from({ length: bins }, (_, k) => (dealt(seed, k, bins) & 4095) / 4095);

/** Smooth noise over the grid in patches, 0 to 1 (it goes round, both ways). */
type Patches = { cols: number; rows: number; at: Float32Array };
function patchesOf(size: number, seed: number): Patches {
  const cols = Math.round(PW / size);
  const rows = Math.round(PH / size);
  return { cols, rows, at: Float32Array.from({ length: cols * rows }, (_, i) => (dealt(i % cols, Math.floor(i / cols), seed) & 4095) / 4095) };
}
function patch(p: Patches, x: number, y: number): number {
  const gx = (x / PW) * p.cols;
  const gy = (y / PH) * p.rows;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const tx = ease(gx - ix);
  const ty = ease(gy - iy);
  const c = (ix + 1) % p.cols;
  const up = (iy % p.rows) * p.cols;
  const down = ((iy + 1) % p.rows) * p.cols;
  const a = p.at[up + (ix % p.cols)] + (p.at[up + c] - p.at[up + (ix % p.cols)]) * tx;
  const b = p.at[down + (ix % p.cols)] + (p.at[down + c] - p.at[down + (ix % p.cols)]) * tx;
  return a + (b - a) * ty;
}

/** A cycle's opening, its making moved on by at most `ms`: null until it is made. */
export function pourOf(cycle: Cycle & HolePlaces, ms: number): Pour | null {
  let kept = POURS.get(cycle);
  if (kept === undefined) POURS.set(cycle, (kept = { pour: null, making: pouring(cycle) }));
  const until = performance.now() + ms;
  while (kept.pour === null) {
    const made = kept.making.next();
    if (made.done === true) kept.pour = made.value;
    else if (performance.now() >= until) break;
  }
  return kept.pour;
}

function* pouring(cycle: Cycle & HolePlaces): Generator<void, Pour> {
  const places = oldHolesOf(cycle.n, cycle.spread, cycle.holes).map((hole) => ({ x: hole.qx, y: hole.qy }));
  const near = (a: { x: number; y: number }, b: { x: number; y: number }): number => {
    const dx = Math.abs(a.x - b.x);
    const dy = Math.abs(a.y - b.y);
    return Math.min(dx, W - dx) ** 2 + Math.min(dy, H - dy) ** 2;
  };
  // The colours: each takes the ones whose like is farthest off.
  const inks: number[] = [];
  for (let k = 0; k < places.length; k += 1) {
    let best = 0;
    let bestAt = -1;
    for (let c = 0; c < INTENTS.length; c += 1) {
      let off = 9 + (dealt(k, c, cycle.n) & 255) / 256;
      for (let j = 0; j < k; j += 1) if (inks[j] === c) off = Math.min(off, near(places[k], places[j]));
      if (off > bestAt) {
        best = c;
        bestAt = off;
      }
    }
    inks.push(best);
  }
  yield;
  // The web this universe will grow into, drawn in the light of its own opening: the dust where it will lie at `OPENING.web`,
  // a slice of it at a time (a moment it is not at yet, so that each slice is placed).
  const later = newState(cycle);
  const SLICES = 24;
  for (let part = 0; part < SLICES; part += 1) {
    later.f = 0;
    later.t = -1;
    advance(cycle, later, OPENING.web, { part, parts: SLICES });
    yield;
  }
  const raw = new Float32Array(PW * PH);
  for (let i = 0; i < cycle.goo.n; i += 1) raw[Math.min(PH - 1, ((later.gooY[i] * PH) / H) | 0) * PW + Math.min(PW - 1, ((later.gooX[i] * PW) / W) | 0)] += 1;
  const work = new Float32Array(PW * PH);
  yield;
  for (let pass = 0; pass < 4; pass += 1) {
    blurOnce(raw, work);
    yield;
  }
  const wide = raw.slice();
  for (let pass = 0; pass < 24; pass += 1) {
    blurOnce(wide, work);
    yield;
  }
  const even = cycle.goo.n / (PW * PH);
  const pour: Pour = { places, inks, owner: new Uint8Array(PW * PH), other: new Uint8Array(PW * PH), blend: new Uint8Array(PW * PH), far: new Float32Array(PW * PH), level: new Float32Array(PW * PH) };
  const n = places.length;
  if (n === 0) return pour;
  const atX = Float64Array.from(places, (p) => p.x * PW);
  const atY = Float64Array.from(places, (p) => (p.y / H) * PH);
  const size = Float64Array.from(places, (_, k) => 0.85 + (dealt(k, 9, cycle.n) & 255) / 850);
  const few = places.map((_, k) => ringOfLuck(k + 1, 19));
  const many = places.map((_, k) => ringOfLuck(k + 101, 47));
  const [bigX, smallX, bigY, smallY] = [patchesOf(64, 1), patchesOf(24, 2), patchesOf(64, 3), patchesOf(24, 4)];
  for (let y = 0; y < PH; y += 1) {
    for (let x = 0; x < PW; x += 1) {
      const i = y * PW + x;
      const level = (1 - Math.exp((-0.62 * (0.68 * raw[i] + 0.32 * wide[i])) / even)) ** 1.6;
      // Seen a little off where it is, so that no border between two lights is a straight line.
      let close = Infinity;
      for (let k = 0; k < n; k += 1) {
        let dx = Math.abs(x + 0.5 - atX[k]);
        let dy = Math.abs(y + 0.5 - atY[k]);
        if (dx > PW / 2) dx = PW - dx;
        if (dy > PH / 2) dy = PH - dy;
        const d2 = dx * dx + dy * dy;
        if (d2 < close) close = d2;
      }
      const off = ease((Math.sqrt(close) - 8) / 44);
      const wx = x + 0.5 + off * (34 * (patch(bigX, x, y) - 0.5) + 18 * (patch(smallX, x, y) - 0.5));
      const wy = y + 0.5 + off * (34 * (patch(bigY, x, y) - 0.5) + 18 * (patch(smallY, x, y) - 0.5));
      let best = Infinity;
      let second = Infinity;
      let who = 0;
      let also = 0;
      for (let k = 0; k < n; k += 1) {
        let dx = Math.abs(wx - atX[k]);
        let dy = Math.abs(wy - atY[k]);
        if (dx > PW / 2) dx = Math.abs(PW - dx);
        if (dy > PH / 2) dy = Math.abs(PH - dy);
        const d = Math.sqrt(dx * dx + dy * dy) * size[k];
        if (d < best) {
          second = best;
          also = who;
          best = d;
          who = k;
        } else if (d < second) {
          second = d;
          also = k;
        }
      }
      const bx = fold(x + 0.5 - atX[who] + PW / 2, PW) - PW / 2;
      const by = fold(y + 0.5 - atY[who] + PH / 2, PH) - PH / 2;
      const d = Math.sqrt(bx * bx + by * by);
      const turn = Math.atan2(by, bx) / (Math.PI * 2) + 0.5;
      const ray = 0.6 * roundNoise(few[who], turn) + 0.4 * roundNoise(many[who], turn);
      pour.owner[i] = who;
      pour.other[i] = also;
      pour.blend[i] = Math.round(127 * (1 - ease((second - best) / 46)));
      // It runs out along the threads faster than into the voids, and in rays.
      pour.far[i] = d * (1.3 - 0.6 * level) * (1 + (0.4 - 0.8 * ray) * ease(d / 60));
      pour.level[i] = Math.min(1, level * (0.78 + 0.5 * ray * Math.exp(-d / 70)));
    }
    if (y % 2 === 1) yield;
  }
  return pour;
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let acrossAt = new Int32Array(0);
/** Each cell of the screen's own: its luck, and what its place in the dither and its luck add to its step. */
let luckOf = new Uint32Array(0);
let ditherOf = new Float32Array(0);

/** Where on the screen a vault is as it opens: from its place, to where the web has carried it by the time it is sealed (`shut` 1). */
function openAt(v: Vault, cycle: Cycle, rails: RailState, view: DarkView, w: number, h: number, shut: number): [number, number] {
  const at = vaultAt(v, cycle, rails);
  const x = v.qx + (fold(at.x - v.qx + W / 2, W) - W / 2) * shut;
  const y = v.qy + (fold(at.y - v.qy + H / 2, H) - H / 2) * shut;
  return [fold(x * view.s - view.ox + view.ws / 2 - w / 2, view.ws) - view.ws / 2 + w / 2, fold(y * view.s - view.oy + view.hs / 2 - h / 2, view.hs) - view.hs / 2 + h / 2];
}

/** The opening, over the new universe's first faint matter. Nothing once it has sealed. */
function drawOpening(pixels: Uint32Array, w: number, h: number, view: DarkView, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, ground: number): void {
  const f = rails.f;
  const pour = pourOf(cycle, OPENING.late);
  // First the beat: only the vaults, by the first light bent round each. Then the pour.
  const t = Math.max(0, (f - OPENING.beat) / (OPENING.pour - OPENING.beat));
  const floor = mix(BLACK, ground, ease((t - 0.1) / 0.5));
  if (pour === null || pour.places.length === 0) {
    // Not made yet (a page opened in the middle of it): the dark it opens out of.
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0 || t < 0.05) pixels[i] = floor;
    return;
  }
  const sealing = clamp01((f - OPENING.pour) / (OPENING.sealed - OPENING.pour));
  const front = 210 * (1 - (1 - clamp01(t / 0.62)) ** 2.4) * clamp01(t * 60);
  const power = ease(t / 0.3) * (1 - 0.25 * sealing);
  // Its last light is round the vaults themselves.
  const heat = 1.05 * (1 - ease(t / 0.55)) + 0.3 * (1 - sealing) + 0.45 * ease(sealing * 2) * (1 - ease((sealing - 0.6) / 0.4));
  const white = dye(palette, 'white');
  const deep = dye(palette, 'royal-blue');
  // Each place's inks: the ground, then its four.
  const ramp = new Uint32Array(pour.places.length * 5);
  for (let k = 0; k < pour.places.length; k += 1) {
    const [full, bright, pale] = INTENTS[pour.inks[k]];
    const own = dye(palette, full);
    ramp[k * 5] = 0;
    ramp[k * 5 + 1] = mix(ground, mix(deep, own, 0.3), 0.5);
    ramp[k * 5 + 2] = mix(deep, own, 0.62);
    ramp[k * 5 + 3] = mix(own, dye(palette, bright), 0.45);
    ramp[k * 5 + 4] = mix(dye(palette, bright), dye(palette, pale), 0.6);
  }
  if (acrossAt.length !== w) acrossAt = new Int32Array(w);
  for (let x = 0; x < w; x += 1) acrossAt[x] = Math.floor(fold((view.cx + (x + 0.5 - w / 2) / view.s) / W, 1) * PW) % PW;
  // What each distance gives, looked up: the light near its place, the light running out, the front's edge.
  const reach = 512;
  if (luckOf.length !== w * h) {
    luckOf = new Uint32Array(w * h);
    ditherOf = new Float32Array(w * h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const luck = dealt(x, y, 11);
        luckOf[y * w + x] = luck;
        ditherOf[y * w + x] = 0.62 * ((BAYER4[((y & 3) << 2) | (x & 3)] + 0.5) / 16) + 0.38 * (((luck >>> 12) & 4095) / 4096) - 0.12;
      }
    }
  }
  const flow = 26 * (t <= 1 ? t : 2 - t);
  const lit = new Float32Array(reach);
  const lift = new Float32Array(reach);
  const rims = new Float32Array(reach);
  for (let d = 0; d < reach; d += 1) {
    // It streams out of each heart, and as it seals it runs back in.
    lit[d] = heat * Math.exp(-d / 13) * (1 + 0.35 * Math.sin(d * 0.6 - flow * 5) * Math.exp(-d / 30));
    const wave = Math.sin(d * 0.085 - flow);
    lift[d] = power * (1.02 + 0.16 * (wave > 0.4 ? wave - 0.4 : 0) * (1 - sealing));
    rims[d] = Math.exp(-d / 12) * (1 - ease(t / 0.9));
  }
  const over = new Uint32Array(ramp.length);
  for (let k = 0; k < ramp.length; k += 1) over[k] = k % 5 === 0 ? 0 : k % 5 < 3 ? mix(ramp[k], white, 0.35 * (1 - sealing)) : ramp[k];
  for (let y = 0; y < h; y += 1) {
    const row = (Math.floor(fold((view.cy + (y + 0.5 - h / 2) / view.s) / H, 1) * PH) % PH) * PW;
    for (let x = 0; x < w; x += 1) {
      const c = y * w + x;
      const g = row + acrossAt[x];
      const far = pour.far[g];
      const age = t <= 0 ? -1 : front - far;
      const had = pixels[c];
      if (age < 0) {
        pixels[c] = t < 0.6 || had === 0 ? floor : had;
        continue;
      }
      const luck = luckOf[c];
      const level = pour.level[g];
      // Sealing: the far ends and the voids first, then in along the threads, and round the vaults the last, each point in its own time.
      if (sealing > 0 && 0.28 * ((luck & 4095) / 4096) + 0.24 * level + (far < 120 ? 0.48 * (1 - far / 120) : 0) < sealing * 1.02) {
        if (had === 0) pixels[c] = floor;
        continue;
      }
      const d = far < reach ? far | 0 : reach - 1;
      const rim = age < reach ? rims[age | 0] : 0;
      const edge = age < 16 ? age / 16 : 1;
      const v = edge * (level * lift[d] + rim * (0.16 + 0.5 * level) + lit[d]);
      const n = v * 4 + ditherOf[c];
      const step = n < 0 ? 0 : n > 4 ? 4 : n | 0;
      const whose = ((luck >>> 24) & 255) < pour.blend[g] ? pour.other[g] : pour.owner[g];
      const ink = had !== 0 ? over[whose * 5 + step] : ramp[whose * 5 + step];
      if (ink !== 0) pixels[c] = ink;
      else if (had === 0) pixels[c] = floor;
    }
  }
  // The vaults themselves: black, at the heart of each, with the light bent round it in a ring: a first arc of it that closes
  // right round in the beat before it bursts, wide and bright through the pour, tightening and going dark as it seals.
  const beat = clamp01(f / OPENING.beat);
  const shut = ease(sealing);
  const e = vaultRing(view.z);
  const wide = e * (1.2 + 0.5 * (1 - ease(beat * 1.1)) + 0.9 * ease(t * 12) * (1 - ease(t / 0.4)) + 0.5 * ease(sealing * 4) * (1 - ease((sealing - 0.3) / 0.7)) - 0.2 * shut);
  const sealed = inksOf(palette, ground, HOW.light);
  const all = vaultsOf(cycle);
  // As it seals, its last colour winds back in round it (first, so that none of it lies over another's disc).
  const strength = ease((sealing - 0.2) / 0.4) * (1 - ease((sealing - 0.85) / 0.15));
  const out = wide + 2 + 17 * (1 - ease((sealing - 0.35) / 0.65));
  for (let k = strength > 0 ? 0 : all.length; k < all.length; k += 1) {
    const [x, y] = openAt(all[k], cycle, rails, view, w, h, shut);
    const arms = 2 + (all[k].seed & 1);
    for (let cy = Math.max(0, Math.floor(y - out)); cy <= Math.min(h - 1, Math.ceil(y + out)); cy += 1) {
      for (let cx = Math.max(0, Math.floor(x - out)); cx <= Math.min(w - 1, Math.ceil(x + out)); cx += 1) {
        const dx = cx + 0.5 - x;
        const dy = cy + 0.5 - y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= out) continue;
        const v = strength * 0.85 * (1 - d / out) * (0.75 + 0.55 * Math.sin(Math.atan2(dy, dx) * arms + d * 0.42 - flow * 3 + (all[k].seed & 7)));
        const step = Math.min(4, Math.floor(v * 4 + ditherOf[cy * w + cx]));
        const i = cy * w + cx;
        if (step > 0 && (pixels[i] === floor || pixels[i] === 0 || step > 1)) pixels[i] = ramp[k * 5 + step];
      }
    }
  }
  for (let k = 0; k < all.length; k += 1) {
    const [x, y] = openAt(all[k], cycle, rails, view, w, h, shut);
    if (x < -40 || x > w + 40 || y < -40 || y > h + 40) continue;
    blackDisc(pixels, w, h, x, y, wide - 0.9 + shut * (e * DISC - wide + 0.9));
    const steps = Math.ceil(wide * 9);
    const from = ((all[k].seed & 1023) / 1024) * Math.PI * 2;
    const dyeAt = ((all[k].seed >>> 6) % FAR_DYES.length) * TONES;
    const bright = mix(BLACK, ramp[k * 5 + 4], ease(beat));
    for (let q = 0; q < steps; q += 1) {
      const turn = q / steps - 0.5;
      if (Math.abs(turn) * 2 > ease(beat * 1.25)) continue;
      const a = from + turn * Math.PI * 2;
      const cx = Math.floor(x + Math.cos(a) * wide);
      const cy = Math.floor(y + Math.sin(a) * wide);
      if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
      pixels[cy * w + cx] = mix(bright, sealed.ring[dyeAt + TONES - 1], shut);
    }
  }
}
