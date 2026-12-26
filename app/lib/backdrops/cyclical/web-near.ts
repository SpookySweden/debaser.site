import { movesAt, nearest } from './web-cloth';
import { STRAND, type Layer, type Layers, type Rest, type Stars } from './web-cast';
import { agedAt, litAt, type Lives } from './web-births';
import { drawnOf, GALAXY, handed, type Drawn, type Seats } from './web-galaxies';
import { eyeOf, LENS, lensFor, pointed, SIZES, type Stand, type V3 } from './web-eye';
import { DEPTHS, wideOf, type Patch } from './web-hairs';
import type { Grains } from './web-points';
import type { Look, Shown } from './web-paint';
import { GLIDE, glideNow, glidesAt, type Glides } from './web-glide';
import { ease, MIDDLE, SIDE } from './web-ripples';
import type { Strands } from './out-seats';
import { byDepth, LAYER, type Strand, type View } from './web-still';
import { askStill, wovenFor, wovenTurn, wovenWhole, type ClothOf } from './web-thread';

/**
 * THE WEB'S STRANDS AND HAIRS on the page: which patches (`web-hairs.ts`) are there, how much of each is seen at the size one looks at, which is wanted next, and how far one may go in meanwhile. A finer patch
 * comes in by its points joining, inside its own ball, while the coarser one's thin there; nothing is put in another's place at once.
 */
export const NEAR = { /** Of a depth, before its own size: from where on a patch comes in, and how long that takes. The first takes over from the web itself. */ from: 0.8, over: 0.6, first: 0.5, /** Beyond its own size it thins again, where the next has taken over. */ gone: 1.05, /** Asked for so long before its own size (depths). */ ahead: 1.9, /** The first: it is dear, and which rope is meant shows only near it. */ soon: 1.25, /** How far past the finest patch that is there one may go in. */ past: 0.4, /** Nearing that, one rolls slower and slower, from so many depths before it on. */ slows: 0.35, /** From how far off its middle (its widths) another is asked for. */ off: 0.24, /** Pictures it takes to come, once it is there. */ come: 110, /** And its galaxies: each goes over to its new place and light by itself, slowly. */ shine: 240, /** IT GATHERS UNDER ONE'S EYES: a patch runs on by so much growth and is then followed by the next, which goes on from there; no longer than so many minutes. */ grows: 0.006, longest: 8, /** So much past its end a patch runs on while the next is awaited (a share of its way). */ late: 0.25, /** THE CLOTH IN THE PICTURE: a view that changes by less than so much from one picture to the next (shares of its width) is at rest; steps it takes to go over into a picture made of the cloth, at rest and while one moves; how much wider than the window such a picture is made; how finely while one moves; and from how large a change of view on one is of no more use; and at rest, after how many pictures another is made. */ stands: 1.2e-3, ripens: 50, follows: 16, wider: 1.12, moving: 0.4, lost: 0.55, anew: 20, /** The same for a woven one, which is there at once: steps to go over, and how many lie over one another (each costs the page some 3 ms in a window of 600 by 323). */ wove: 5, over1: 2, /** And for one that is inked already: of the same leaves as the last, and where finer ones have come. */ inked: [3, 15] };
/** How deep one looks: 1 is a map across the picture, 2 a quarter of it. */
export const depthOf = (size: number): number => 1 - Math.log2(2 * LENS * size) / 2;
/** The same for a stand, by its own lens. */
const deepOf = ({ size, lens }: Stand): number => depthOf(lens === undefined ? size : (size * lens) / LENS);
export const sizeAt = (depth: number): number => wideOf(depth) / (2 * LENS);

export type Near = { /** The depth of its widest patch, which takes over from what was there before any. */ first: number; /** Those there, coarse before fine. `age`: 0 to 1, how far it has come; `goes`: another has taken its place. */ patches: { patch: Patch; shown: Shown; drawn: Drawn; age: number; /** The same for its galaxies, which take longer. */ shine: number; goes: boolean; /** How much of it, and of its galaxies, there was when another took its place: from there it goes, and never comes again. */ left: number; dims: number }[]; /** Those to come when their minute does: each goes on where one that is there ends. */ next: Patch[]; /** The page's own galaxies: which they are, and which of them a patch has now. */ names: Map<number, number>; hers: Uint8Array; /** The light they were last shown with. */ lit: Float32Array; /** How much of it the eye let through (`GALAXY.eases`). */ dimmer: number; /** Some of them are still coming up. */ rising: boolean; rest: Resting; /** How far the page's points had gone to where the first patch has them, when last asked (`glidesOn`). */ glides: Glides; /** How far the web has given way to the woven one, and how far it is to: so much a picture. */ gives: number; to: number; /** There has been a picture woven whole. */ whole: boolean };
/** PAST THE MAP the light changes with every step out, for the shape comes to its end: so a picture made from farther off or nearer comes the more slowly, in so many pictures to every e-fold of the way, and never as quickly as to leap. */
const COMES = 90;
const SLOWEST = 6;
/** Under the map no longer than so (pictures): there finer leaves come one after the other, and what is late is seen as haze. */
const WAITS = { under: 4 };
/** AND NONE IS THERE BEFORE THE ONE UNDER IT: a quick one laid over one that is still on its way would overtake it, and all it has beside what one sees by now would be there at once. */
const afterOf = (under: Made, own: number): number => Math.max(own, (1 - under.much) * (under.takes ?? NEAR.inked[under.other === true ? 1 : 0]));
const takesFor = (under: Made, apart: number, others: boolean): number => afterOf(under, others ? NEAR.inked[1] : Math.max(NEAR.inked[0], Math.min(SLOWEST, COMES * apart)));
/** From one picture to the next the light changes by no more than so (on the logarithm), if what comes is of the same place; what is darker than `least` counts as that; and never longer than so many pictures. */
const EVEN = { by: 0.045, least: 4, most: 10 };
function lightOf(ink: Uint32Array | undefined): number | undefined {
  if (ink === undefined) return undefined;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < ink.length; i += 23, n += 1) sum += 3 * (ink[i] & 255) + 6 * ((ink[i] >>> 8) & 255) + ((ink[i] >>> 16) & 255);
  return sum / n / 10;
}
/**
 * PAST THE MAP A PICTURE IS CARRIED BY HOW DEEP ITS THREADS LIE, NOT ITS CELLS. All of the depth is lit there, and two neighbours in one strand may have come from its two ends: each carried by its own depth, the one went some cells this way and the other that way, and every strand lay in scraps
 * as soon as the view had gone on a little. So the depths are evened out: read by squares of so many cells, what shines counting for more, run together with those about them, and between their middles they go over evenly.
 * (`ground`: where it is black it is marked so by one bit, as `glide` in web-cast.ts does with the lowest: else what comes over it, about the shape in the dark, would stand there at once.)
 */
const EVENED = { square: 4, dark: 6 };
let sums = new Float32Array(0);
export function evened(deep: Uint8Array, ink: Uint32Array, w: number, h: number, ground = 0): Uint8Array {
  const black = (ground ^ 0x010000) >>> 0;
  const a = EVENED.square;
  const [m, n] = [Math.ceil(w / a) + 2, Math.ceil(h / a) + 2];
  if (sums.length < m * n * 4) sums = new Float32Array(m * n * 4);
  sums.fill(0);
  // (One cell in sixteen says enough.)
  for (let y = 1, odd = 0; y < h; y += 4, odd ^= 2) for (let x = odd, o = (((y / a) | 0) + 1) * m + 1; x < w; x += 4) {
    const v = ink[y * w + x];
    const much = EVENED.dark + (v & 255) + ((v >>> 8) & 255);
    const c = (o + ((x / a) | 0)) * 2;
    sums[c] += much * much;
    sums[c + 1] += much * much * deep[y * w + x];
  }
  // (Five squares by five: along the rows, then down the columns.)
  const soft = sums.subarray(m * n * 2);
  const at = (y: number, x: number): number => (Math.max(0, Math.min(n - 1, y)) * m + Math.max(0, Math.min(m - 1, x))) * 2;
  for (let y = 0; y < n; y += 1) for (let x = 0, o = y * m * 2; x < m; x += 1, o += 2) for (let c = 0; c < 2; c += 1) soft[o + c] = sums[at(y, x - 2) + c] + sums[at(y, x - 1) + c] + sums[o + c] + sums[at(y, x + 1) + c] + sums[at(y, x + 2) + c];
  for (let y = 0; y < n; y += 1) for (let x = 0; x < m; x += 1) {
    const [p, q, r, u, v] = [at(y - 2, x), at(y - 1, x), at(y, x), at(y + 1, x), at(y + 2, x)];
    const all = soft[p] + soft[q] + soft[r] + soft[u] + soft[v];
    sums[y * m + x] = all > 0 ? (soft[p + 1] + soft[q + 1] + soft[r + 1] + soft[u + 1] + soft[v + 1]) / all : 128;
  }
  const out = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y += 1) {
    const v = (y + 0.5) / a + 0.5;
    const o = (v | 0) * m;
    const t = v - (v | 0);
    for (let q = 0, x = 0; x < w; q += 1) {
      const from = sums[o + q] + (sums[o + q + m] - sums[o + q]) * t;
      const by = (sums[o + q + 1] + (sums[o + q + 1 + m] - sums[o + q + 1]) * t - from) / a;
      let now = from + by * (q === 0 ? a / 2 + 0.5 : 0.5) + 0.5;
      for (const end = Math.min(w, a / 2 + q * a); x < end; x += 1, i += 1, now += by) {
        out[i] = now;
        if (ink[i] === ground) ink[i] = black;
      }
    }
  }
  return out;
}
/**
 * AND ONE INK ALL THE WAY. A leaf's parts are laid softly over the cells beside them only while a cloth's own width has so many `cells` or more (`soft` in web-throw.ts); from one picture to the next that ends, and crisp strands on black are loose dots on powder. So from there on the picture itself is laid as
 * softly over the cells beside, less and less, till at `bare` of those cells nothing of it is left: for the map's own patch where the box alone goes on, for the box at the whole shape.
 */
const CRISP = { cells: 613, patch: 0.55, box: 0.8 };
let softs = new Int32Array(0);
function crisp(ink: Uint32Array, w: number, h: number, much: number): void {
  if (softs.length < ink.length) softs = new Int32Array(ink.length);
  const rows = softs;
  const px = new Int32Array(ink.buffer, ink.byteOffset, ink.length);
  const to = Math.round(256 * much);
  const own = 256 - to;
  // (A quarter from either side, half its own; along the rows, then down the columns. Red and blue at once, then green, as whole numbers of 32 bits; and what is all of one colour, as most of the hollows are, stays as it is.)
  let a = px[0] & 0xfefefe;
  let b = px[1] & 0xfefefe;
  for (let i = 1; i < px.length - 1; i += 1) {
    const c = px[i + 1] & 0xfefefe;
    rows[i] = a === b && b === c ? b : ((((((a >>> 1) + (c >>> 1)) & 0xfefefe) >>> 1) + (b >>> 1)) & 0xfefefe);
    a = b;
    b = c;
  }
  for (let i = w + 1; i < px.length - w - 1; i += 1) {
    const [p, q, d] = [rows[i - w], rows[i], rows[i + w]];
    const v = px[i];
    if (p === q && q === d && (v & 0xfefefe) === q) continue;
    const s = ((((p >>> 1) + (d >>> 1)) & 0xfefefe) >>> 1) + (q >>> 1);
    px[i] = 0xff000000 | (((Math.imul(s & 0xff00ff, to) + Math.imul(v & 0xff00ff, own)) >>> 8) & 0xff00ff) | (((Math.imul(s & 0xff00, to) + Math.imul(v & 0xff00, own)) >>> 8) & 0xff00);
  }
}
/** How much of that a picture is given: by how many cells the finest cloth in it is wide, and which that is. */
function crispBy(patch: Patch, { size, lens }: { size: number; lens: number }, w: number): number {
  const all = ((wideOf(patch.depth) / (2 * lens * size)) * w) / CRISP.cells;
  const bare = patch.depth === 0 ? CRISP.box : CRISP.patch;
  return all >= 1 ? 0 : ease(clear((all - bare) / (1 - bare)));
}
/** WHAT A NEW PICTURE NEEDS BEFORE IT IS SEEN, one thing in each picture of the page: its ink laid softly, then its depths evened out. Both in the one it came in made that half as dear again. `all`: all of it now. */
function readyNow(rest: Resting, all = false): void {
  const { ready } = rest;
  if (ready === null || ready === undefined) return;
  const { it, came, soft, ground, done } = ready;
  if (it.ink === undefined) return;
  if (!done && soft > 0.02) {
    crisp(it.ink, it.w, it.h, soft);
    ready.done = true;
    if (!all) return;
  }
  if (it.deeps !== undefined) it.deeps = evened(it.deeps, it.ink, it.w, it.h, ground);
  rest.ready = null;
  if (rest.last !== null) came(it, rest.last);
}
/** How much wider than the window it is. */
const WIDER = 1.45;
/** What is known of the pictures made of the cloth: the view last painted, those made (each lies over the one before it), whether one is awaited, and the steps since anything was asked. */
type Made = { lit: Float32Array; far: Float32Array; patch: Patch; stand: Stand; runs: number; /** How far the patch had been moved with its galaxy then (`Patch.by`). */ by: V3; /** And of that by the galaxy steered at (`Patch.slid`); whether that has been looked for in it. */ slid: V3; looked?: boolean; /** One of the way in, kept for the way out (`under-pane.ts`, `keepSome`): it stays beneath till a wider one is there. */ kept?: boolean; w: number; h: number; lens: number; much: number; fine: number; /** The first, which takes over from the web itself, or one of the same view as the last, only later or finer: it may come slowly. */ slow: boolean; /** How deep its layer is, and how thick its thinnest tenth (`web-still.ts`). */ deep?: number; least?: number; /** And inked by its helper. */ ink?: Uint32Array; deeps?: Uint8Array; /** Made of other leaves than the one before it, or from much nearer or farther off, and inked by that. */ other?: boolean; /** So many pictures it takes to come, and how light it is (0 to 255, the middle of its cells). */ takes?: number; light?: number; /** By how much its light differs from the one seen when it came (on the logarithm). */ leaps?: number; /** How far off the galaxy asked for its nearest strand lay in it (cells). */ strand?: Strand | null; /** Where the nearest strand is from every place in it (`out-seats.ts`). */ strands?: Strands; /** Made of the woven leaves: quickly, so many follow one another; `turn`: with so many of them there. */ woven: boolean; turn: number; /** By which depth its leaves lay. */ depth: number; /** All leaves of one way are in it. */ whole: boolean };
type Resting = { /** One that has come and isn't seen yet (`readyNow`). */ ready?: { it: Made; came: (made: Made, now: Stand) => void; ground: number | undefined; soft: number; done: boolean } | null; last: Stand | null; /** One that is wider than the others and lies under them. */ base: Made | null; /** The window it was in. */ w: number; h: number; made: Made[]; waits: boolean; since: number; /** How many pictures the helper takes for one, and how the view goes from picture to picture: what one looks at (3), turn, tip, size (on the logarithm). */ took: number; goings: number[]; /** How far the first of them has come: it takes over from the web itself. */ come: number; /** Something still goes over: the next picture is wanted at once. */ goes: boolean };
export const newNear = (seats: Seats | null = null, first = DEPTHS.first): Near => ({ first, patches: [], next: [], names: new Map(seats === null ? [] : [...seats.name].map((name, i): [number, number] => [name, i]).filter(([name]) => name >= 0)), hers: new Uint8Array(seats?.name.length ?? 0), lit: new Float32Array(seats?.name.length ?? 0), dimmer: 1, rising: false, rest: { last: null, base: null, w: 0, h: 0, made: [], waits: false, since: 0, took: 30, goings: [0, 0, 0, 0, 0, 0], come: 0, goes: false }, glides: [], gives: NaN, to: 0, whole: false });
const NONE = new Float32Array(0);
/** How much a finer ball says of each box of a coarser patch. */
function heldBy(patch: Patch, finer: Patch | null): Float32Array {
  const { box, brick } = patch.grains;
  const out = new Float32Array(box.length / 3);
  if (finer === null) return out;
  const by = 1 / (2 * patch.ball);
  const m = finer.middle.map((v, c) => nearest(v - patch.middle[c]) * by);
  const far = finer.ball * by;
  for (let i = 0; i < out.length; i += 1) {
    const [x, y, z] = [0, 1, 2].map((c) => box[i * 3 + c] + brick / 2 - m[c]);
    const off = (x * x + y * y + z * z) / (far * far);
    out[i] = off >= 1 ? 0 : off > 0.6 ? (1 - off) * 2.5 : 1;
  }
  return out;
}
const shownOf = (patch: Patch, finer: Patch | null): Shown => ({ grains: { ...patch.grains, held: heldBy(patch, finer) } satisfies Grains, level: 1, falling: NONE, late: false });

/** A patch has come: it goes to its place, and an older one of its depth, with all that hung on it, gives way. */
export function taken(near: Near, patch: Patch): void {
  // (Of another moment or about another place: the finer ones go on standing until their own successors are there.)
  const last = near.patches.find((it) => it.patch.depth === patch.depth && !it.goes);
  for (const it of near.patches) if (it.patch.depth === patch.depth) {
    it.left = it.goes ? it.left * (1 - (last?.age ?? 0)) : it.age;
    it.dims = it.goes ? it.dims * (1 - (last?.shine ?? 0)) : 1;
    it.goes = true;
  }
  // (Its galaxies set out from where the older one of its depth had them, or the coarser one.)
  const lists = [patch.depth, patch.depth - 1].map((k) => near.patches.filter((it) => it.patch.depth === k && (k === patch.depth || !it.goes)).at(-1)?.drawn).filter((it) => it !== undefined);
  const drawn = drawnOf(patch.galaxies, patch.middle, lists, near.names, near.lit);
  for (const it of near.patches) if (it.patch.depth === patch.depth) handed(it.drawn, drawn);
  near.patches.push({ patch, shown: shownOf(patch, null), drawn, age: 0, shine: 0, goes: false, left: 1, dims: 1 });
  near.patches.sort((a, b) => a.patch.depth - b.patch.depth);
  for (const it of near.patches) if (it.patch.depth === patch.depth - 1 && !it.goes) {
    it.shown = shownOf(it.patch, patch);
    handed(it.drawn, drawn);
  }
  if (patch.depth === near.first) {
    near.hers.fill(0);
    for (const j of drawn.own) if (j >= 0) near.hers[j] = 1;
  }
  const finer = near.patches.find((it) => it.patch.depth === patch.depth + 1 && !it.goes);
  const mine = near.patches.find((it) => it.patch === patch);
  if (finer !== undefined && mine !== undefined) {
    mine.shown = shownOf(patch, finer.patch);
    handed(drawn, finer.drawn);
  }
}
/** One picture on. True: the list of those there has changed. */
export function aged(near: Near, still: boolean): boolean {
  near.gives = still ? near.to : near.gives + Math.max(-1 / GLIDE.gives, Math.min(1 / GLIDE.gives, near.to - near.gives));
  for (const it of near.patches) {
    it.age = Math.min(1, it.age + (still ? 1 : 1 / NEAR.come));
    it.shine = Math.min(1, it.shine + (still ? 1 : 1 / NEAR.shine));
  }
  const kept = near.patches.filter((it) => !it.goes || near.patches.some((o) => o.patch.depth === it.patch.depth && !o.goes && o.shine < 1));
  const less = kept.length !== near.patches.length;
  near.patches = kept;
  return less;
}
const clear = (v: number): number => Math.max(0, Math.min(1, v));
/** How much of a depth has come in, by how deep one looks. */
const comes = (depth: number, k: number, first = DEPTHS.first): number => clear(k === first ? (depth - (k - NEAR.first)) / NEAR.first : (depth - (k - NEAR.from)) / NEAR.over);

const offOf = (p: Patch, q: V3): V3 => [0, 1, 2].map((c) => nearest(q[c] - p.middle[c] - (p.by?.[c] ?? 0))) as unknown as V3;
const movedOf = ({ middle, by }: Patch): V3 => (by === undefined ? middle : [middle[0] + by[0], middle[1] + by[1], middle[2] + by[2]]);
/** Where the eye stands from a patch's middle: by the shortest way round to what one looks at, for the eye itself may stand more than half the box off. */
function eyeFrom(patch: Patch, stand: Stand): V3 {
  const { ahead } = eyeOf(stand);
  const to = offOf(patch, stand.at.map((v, c) => v + ahead[c] * stand.size) as unknown as V3);
  return to.map((v, c) => v - ahead[c] * stand.size) as unknown as V3;
}
/** One's stand in a patch's own measure. */
export function standIn(patch: Patch, stand: Stand): Stand {
  const by = 1 / (2 * patch.ball);
  return { ...stand, at: eyeFrom(patch, stand).map((v) => v * by) as unknown as V3, size: stand.size * by };
}
/** How far a patch holds what one looks at: 1 well inside its ball, 0 outside it. Nothing coarser gives way to one that lies elsewhere. */
export function holds(patch: Patch, stand: Stand): number {
  const { ahead } = eyeOf(stand);
  const off = offOf(patch, stand.at.map((v, c) => v + ahead[c] * stand.size) as unknown as V3);
  return clear((1 - Math.sqrt(off[0] * off[0] + off[1] * off[1] + off[2] * off[2]) / patch.ball) / 0.35);
}
/** How far on its way a patch is: by the growth itself, not by the clock. */
export function runsAt({ minute, until }: Patch, now: number): number {
  if (!(until > minute)) return 0;
  const from = movesAt(minute);
  return Math.max(0, Math.min(1 + NEAR.late, (movesAt(now) - from) / (movesAt(until) - from)));
}
/** What all of a patch do together while it runs: one who looks at it goes along with it. (By its galaxies well inside its ball: they are pieces of cloth like any other.) */
export function driftOf({ galaxies: { at, go }, ball }: Patch): V3 {
  const sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < at.length; i += 3) {
    if (at[i] * at[i] + at[i + 1] * at[i + 1] + at[i + 2] * at[i + 2] > 0.3 * ball * ball) continue;
    for (let c = 0; c < 3; c += 1) sum[c] += go[i + c];
    n += 1;
  }
  return n === 0 ? [0, 0, 0] : [sum[0] / n, sum[1] / n, sum[2] / n];
}
/** Until when a patch of a minute runs: a step of growth on, and long enough for all of the next to be made meanwhile (`takes`: minutes of the hour). */
export function untilOf(minute: number, takes: number, last: number): number {
  let to = minute + 0.1;
  while (to < minute + NEAR.longest && movesAt(to) - movesAt(minute) < NEAR.grows) to += 0.1;
  return Math.min(last, Math.round(Math.max(to, minute + 2 * takes) * 100) / 100);
}
/** How far one goes along with what one looks at, from one minute to another: with the finest patch that is seen there. */
export function alongWith(near: Near, stand: Stand, from: number, to: number): V3 | null {
  const depth = deepOf(stand);
  const its = near.patches.filter((it) => !it.goes && comes(depth, it.patch.depth) > 0.5 && holds(it.patch, stand) > 0).at(-1)?.patch;
  if (its === undefined || !(to > from) || to - from > 1) return null;
  const by = runsAt(its, to) - runsAt(its, from);
  const drift = (DRIFTS.get(its) ?? DRIFTS.set(its, driftOf(its)).get(its)) as V3;
  return by === 0 ? null : [drift[0] * by, drift[1] * by, drift[2] * by];
}
const DRIFTS = new WeakMap<Patch, V3>();
/**
 * How far the page's own points have gone to where the first patch has the same matter: by the depth, and first of all as it comes (`goes`, of its age); only then does the web give way to it. So nothing goes out in one place and comes in another.
 */
const glidesOf = (near: Near, depth: number): Glides => {
  const by = ease(clear((depth - GLIDE.from) / GLIDE.over));
  if (by === 0) return [];
  const its = near.patches.filter(({ patch }) => patch.glide !== undefined);
  const gone = (age: number): number => ease(clear(age / GLIDE.goes));
  const newer = Math.max(0, ...its.filter(({ goes }) => !goes).map(({ age }) => gone(age)));
  return its.map(({ patch, goes, age, left }) => ({ field: patch.glide as Float32Array, much: by * (goes ? gone(left) * (1 - newer) : gone(age)) })).filter(({ much }) => much > 0);
};
/** And how far what one steers at has gone since this was last asked: one goes along with it, so it stays where it is on the screen. */
export function glidesOn(near: Near, stand: Stand, place: V3): V3 | null {
  const was = near.glides;
  near.glides = glidesOf(near, deepOf(stand));
  if (was.length === 0 && near.glides.length === 0) return null;
  const here = place.map((v, c) => v - SIDE * Math.round((v - MIDDLE[c]) / SIDE));
  const sum = (all: Glides, at: readonly number[]): number[] => all.reduce((to, { field, much }) => glidesAt(field, at).map((v, c) => to[c] + v * much), [0, 0, 0]);
  // (By where in the page's web it lay.)
  let from: number[] = here;
  for (let k = 0; k < 4; k += 1) from = sum(was, from).map((v, c) => here[c] - v);
  const [a, b] = [sum(was, from), sum(near.glides, from)];
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
}
/** How far what one looks at lies in the block: beside it the page has another web than the patch, which only goes round. */
const inBlock = (stand: Stand): number => {
  const { ahead } = eyeOf(stand);
  const out = Math.max(...stand.at.map((v, c) => Math.abs(nearest(v + ahead[c] * stand.size - MIDDLE[c])) - (c === 0 ? 0.5 : 0.25)));
  return clear(1 - out / GLIDE.outside);
};
/** Of that only what the helper needs. */
function seenBy(told: Told | null): Partial<View> {
  if (told === null) return {};
  const { atOnce, early, steps, on, ...rest } = told;
  void [atOnce, early, steps, on];
  return rest;
}
/** Where a place of the map is in a picture that looks straight at it. */
function cellOf([x, y]: readonly [number, number], { at, size }: Stand, lens: number, w: number, h: number): { x: number; y: number } {
  const cell = (2 * lens * size) / w;
  const near = (v: number, span: number): number => v - span * Math.round(v / span);
  return { x: w / 2 + near(x - at[0], 1) / cell, y: h / 2 + near(y - at[1], 0.5) / cell };
}
/** What a picture made of the leaves is told beside its eye (`View` in `web-still.ts`). */
export type Told = Pick<View, 'square' | 'half' | 'shine' | 'box' | 'ends' | 'ink' | 'dot'> & { /** Motion is off: a picture that has come is there at once. */ atOnce?: boolean; /** The leaves go to their finer places so much earlier (depths). */ early?: number; /** Steps since the last picture. */ steps?: number; /** Past the map, whose way is known (`out-view.ts`): how the view stands there once it is so many times as wide, no farther than it is to go, and how the leaves are seen from there. */ on?: (wider: number) => { stand: Stand; seen: Partial<View> } };
/**
 * Past the map a picture is made for where the view will be in the middle of its time: when it has come, and half as long again (on the logarithm; no farther ahead than `most`, no less than `least`). So one follows the other in small steps, each almost where the last one is carried to: and it takes its place
 * AT ONCE, for two of them laid over one another show every thread double.
 */
const AHEAD = { most: 0.14, least: 0.03, takes: 1.5, /** None is made again of a view that differs from the last one's by less than this. */ same: 0.02, /** By no picture more of another light than this comes at once (on the logarithm). */ light: 0.11, /** ALL LEAVES, though one moves: with half of them, as `throwWoven` has it for less than 1, the box alone is powder and loose dots. (A hair over 1, for 1 itself says that one rests.) */ fine: 1.001 };
/** LATE, AND STILL ONE CLOTH: where finer leaves come only when one is already past the place where they go to their own places, they lie as the coarser ones do at first and go from there, in so many steps: a rope opens into its strands, and never do two webs lie over one another. */
const OPENS = { steps: 75, from: 0.44 };
const opened = new WeakMap<Patch, number>();
/** By which depth the leaves lie now. `goes`: so many steps further on than when last asked. */
export function openedTo(near: Near, depth: number, goes = 0): number {
  let to = depth;
  for (const { patch, goes: old } of near.patches) {
    if (old || patch.depth <= DEPTHS.first) continue;
    const from = patch.depth - OPENS.from;
    if (!wovenFor(patch, 2)) {
      // (Seen already with the leaves that came first, at their own places: it stays open. Closed when the last of them come, all of it would jump back to the coarser one's place at once.)
      if (depth > from && near.rest.made.some((it) => it.patch === patch && it.woven)) opened.set(patch, 1);
      continue;
    }
    // (While its own time hasn't come it waits, all closed.)
    const much = Math.min(1, depth <= from ? 0 : (opened.get(patch) ?? 0) + goes / OPENS.steps);
    opened.set(patch, much);
    if (depth > from && much < 1) to = Math.min(to, from + (depth - from) * ease(much));
  }
  return to;
}
/** What is laid over the web at this stand, and how much of the web itself is left. */
export function layersOf(near: Near, stand: Stand, w: number, h: number, minute: number, /** Of the map's own eye: no points at all, and how the leaves are seen (`under-pane.ts`). */ told: Told | null = null): { base: number; over: Layers } {
  const depth = deepOf(stand);
  const over: Layer[] = [];
  let base = 1;
  // (How far a depth is there: while one takes another's place there is no less of it.)
  const here = (k: number): number => near.patches.reduce((most, it) => (it.patch.depth === k ? Math.max(most, (it.goes ? it.left : it.age) * holds(it.patch, stand)) : most), 0);
  for (const { patch, shown, age, goes, left } of near.patches) {
    const k = patch.depth;
    const next = near.patches.filter((it) => it.patch.depth === k + 1 && !it.goes);
    // (Where the finer one stands this one gives way to it, as far as it has come; and once it is all there, everywhere.)
    const there = next.length === 0 ? 0 : comes(depth, k + 1, near.first) * here(k + 1);
    const own = goes ? left * (1 - Math.max(0, ...near.patches.filter((it) => it.patch.depth === k && !it.goes).map((it) => it.age))) : age;
    const much = comes(depth, k, near.first) * own * (1 - (there >= 1 ? clear((depth - k - NEAR.gone) / 0.5) * holds(next[0].patch, stand) : 0));
    // (Not longer than one needs: while both are there a picture costs both.)
    if (k === near.first && !goes) base = patch.glide === undefined ? 1 - ease(clear((depth - (k - 0.4)) / 0.25) * here(k)) : 1 - ease(clear((depth - GLIDE.from - GLIDE.over / 2) / 0.25) * clear((here(k) - GLIDE.goes) / (1 - GLIDE.goes)) * inBlock(stand));
    if (much <= 0.01) continue;
    const s = standIn(patch, stand);
    shown.runs = runsAt(patch, minute);
    over.push({ shown, measure: 2 * patch.ball, eye: eyeOf(s, w, h), look: lookIn(s, w, h), much, there });
  }
  const finest = near.patches.filter((it) => !it.goes && comes(depth, it.patch.depth) > 0.5 && holds(it.patch, stand) >= 0.6).at(-1);
  const rests = restsOf(near, finest?.patch ?? null, stand, w, h, minute, told);
  if (told !== null) return { base: 0, over: Object.assign([], { depth, rests }) };
  // (The web itself stands until a picture made of the cloth is there to take over from it: points alone would be grain, and both together cost twice.)
  base = 1 - (1 - base) * Math.max(near.rest.come, clear((depth - 2.2) / 0.4));
  // (Never quicker than so. First the points thin away before and behind the layer the woven web is lit in; then what is left goes over into it, thread into thread.)
  let layer = 0;
  if (near.patches.some(({ patch }) => patch.glide !== undefined)) {
    // (And not before there is a picture with all the leaves of one way: with every fourth alone a knot one sees may be missing.)
    near.whole ||= near.rest.made.some((it) => it.woven && it.whole) || depth > 2.6;
    near.to = near.whole || Number.isNaN(near.gives) ? 1 - base : 0;
    if (Number.isNaN(near.gives)) near.gives = near.to;
    layer = ease(clear(near.gives / 0.6));
    base = 1 - ease(clear((near.gives - 0.4) / 0.6));
    near.rest.goes ||= Math.abs(near.to - near.gives) > 1e-3;
  } else {
    near.gives = near.to = 0;
    near.whole = false;
  }
  return { base: base < 0.004 ? 0 : base, over: Object.assign(over.reverse(), { depth, rests, layer, glide: glideNow(glidesOf(near, depth)) }) };
}
const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** By which numbers a picture made from another stand is found again (`over` in kernel.c). `on`: how far all of it has drifted since. */
function foundIn(made: Made, stand: Stand, w: number, h: number, on: V3): number[] {
  const [a, b] = [eyeOf(stand, w, h), eyeOf(made.stand, w, h)];
  // (By the shortest way round from what the one looks at to what the other does: the eyes themselves may stand farther apart than half the box.)
  const off = [0, 1, 2].map((c) => {
    const [to, from] = [a.ahead[c] * stand.size, b.ahead[c] * made.stand.size];
    return nearest(stand.at[c] + to - made.stand.at[c] - from) - to + from - on[c];
  });
  const f = w / 2 / a.lens;
  // (A cell's own way from the eye: so much right, so much down, and ahead.)
  const along = (v: readonly number[]): number[] => [dot(a.right, v) / f, dot(a.down, v) / f, dot(a.ahead, v) - (dot(a.right, v) * w) / 2 / f - (dot(a.down, v) * h) / 2 / f];
  return [...along(b.ahead), ...along(b.right), ...along(b.down), dot(off, b.right), dot(off, b.down), dot(off, b.ahead), made.w / 2 / made.lens, made.stand.size, (made.deep ?? LAYER.half) * 2 * b.lens * made.stand.size];
}
/** Where a view will be so many pictures on. */
function aheadOf(s: Stand, goings: readonly number[], n: number): Stand {
  const { ahead } = eyeOf(s);
  const cut = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
  const size = Math.max(SIZES.least / 512, s.size * Math.exp(cut(goings[5] * n, 0.8)));
  const next = { ...s, size, turn: s.turn + cut(goings[3] * n, 0.3), tip: Math.max(-1.45, Math.min(1.45, s.tip + cut(goings[4] * n, 0.3))) };
  const to = eyeOf(next).ahead;
  return { ...next, at: [0, 1, 2].map((c) => s.at[c] + ahead[c] * s.size + cut(goings[c] * n, 0.4 * s.size) - to[c] * size) as unknown as V3 };
}
/** Whether a picture made from the one view is of no use in the other. A nearer or a wider one is for long. */
const far = (a: Stand, b1: Stand, w: number, h: number, b = asBy(b1, a, w, h)): boolean => Math.abs(Math.log(a.size / b.size)) > NEAR.lost * 2 || apart(a, { ...b, size: a.size, at: moreOf(b, a.size) }, w, h) > NEAR.lost;
/** Where the eye stands if it looks at the same from another distance. */
function moreOf(s: Stand, size: number): V3 {
  const { ahead } = eyeOf(s);
  return [0, 1, 2].map((c) => s.at[c] + ahead[c] * (s.size - size)) as unknown as V3;
}
/** The same view by another's lens: the same place in the middle, as wide a picture. (The map's own lens is longer than the way out's: going from the one to the other nothing moves.) */
function asBy(s: Stand, { lens }: Stand, w: number, h: number): Stand {
  if (s.lens === lens) return s;
  const size = (s.size * (s.lens ?? lensFor(w, h))) / (lens ?? lensFor(w, h));
  return { ...s, size, lens, at: moreOf(s, size) };
}
/** A picture whose patch has slid by more than so many cells since the last one, depth counted, shows another place: it comes in as slowly as one of other leaves. */
const SLID = 2;
const slidBy = (under: Made, patch: Patch): number => Math.hypot(...under.slid.map((v, c) => v - (patch.slid?.[c] ?? 0)));
/** How far apart two views are, in shares of the picture's width. */
function apart(a: Stand, b: Stand, w: number, h: number): number {
  const [e, f] = [eyeOf(a), eyeOf(b)];
  const across = 2 * (a.lens ?? lensFor(w, h)) * Math.min(a.size, b.size);
  const off = [0, 1, 2].map((c) => nearest(a.at[c] + e.ahead[c] * a.size - b.at[c] - f.ahead[c] * b.size));
  return Math.sqrt(dot(off, off)) / across + Math.abs(a.turn - b.turn) + Math.abs(a.tip - b.tip) + Math.abs(Math.log(a.size / b.size));
}
/**
 * THE CLOTH ITSELF IN THE PICTURE (`web-still.ts`): one picture after the other is made of it by a helper, a little wider than the window, and carried along with the view, each cell by its own depth, until the next lies over it. While one moves they are made more quickly and less finely;
 * AT REST the picture ripens: the finest comes, slowly, and then one after the other, for the web gathers under one's eyes. The points fill what no such picture has seen yet.
 */
function restsOf(near: Near, shows: Patch | null, stand: Stand, w: number, h: number, minute: number, told: Told | null): Rest[] {
  const { rest } = near;
  if (rest.last !== null) rest.last = asBy(rest.last, stand, w, h);
  // (Another window, as where the chart is drawn into its box: that is no going.)
  if (rest.last !== null && (rest.w !== w || rest.h !== h)) {
    rest.last = stand;
    rest.goings.fill(0);
  }
  Object.assign(rest, { w, h });
  const still = rest.last !== null && apart(stand, rest.last, w, h) < NEAR.stands;
  // (How the view goes, from one picture to the next.)
  if (rest.last !== null) {
    const { last } = rest;
    const [a, b] = [eyeOf(stand).ahead, eyeOf(last).ahead];
    const now = [...[0, 1, 2].map((c) => nearest(stand.at[c] + a[c] * stand.size - last.at[c] - b[c] * last.size)), stand.turn - last.turn, stand.tip - last.tip, Math.log(stand.size / last.size)];
    rest.goings = still ? rest.goings.fill(0) : rest.goings.map((v, i) => v + (now[i] - v) * 0.2);
  }
  rest.last = stand;
  rest.since += 1;
  readyNow(rest);
  // (Each comes in over those under it; what lies under a whole one is let go, and what is too far from what one sees now goes.)
  // (One is let go only when a later one that is all there covers the window; one of no more use thins away.)
  // (And of woven ones that don't cover the window, as when one rolls out, the oldest under two later ones goes quickly: five at once cost as much as all the rest of the page.)
  // (WHAT IS ON THE SCREEN STAYS: by the map's own eye the last one that fills the window neither thins away nor is let go, however far off it was made, till a later one fills it.)
  const fills = told === null ? -1 : rest.made.reduce((at, it, i) => (it.much > 0 && carriedTo(it, stand, w, h, minute).whole ? i : at), -1);
  const stays = fills >= 0 && rest.made[fills].much < 1 && rest.made.slice(0, fills).some((it) => it.much >= 1 && carriedTo(it, stand, w, h, minute).whole) ? rest.made.findIndex((it) => it.much >= 1 && carriedTo(it, stand, w, h, minute).whole) : fills;
  // (While one rolls past the map each is there at once.)
  const hastes = told?.on === undefined || still ? 0 : 1;
  for (const [i, it] of rest.made.entries()) if (i !== stays || it.much < 1) it.much = Math.max(0, Math.min(1, it.much + (it.woven && i < rest.made.length - NEAR.over1 && rest.made[i + 1].much >= 1 ? -1 / NEAR.wove : far(it.stand, stand, w, h) ? -1 / NEAR.follows : 1 / (it.slow && still ? NEAR.ripens : it.ink !== undefined ? Math.max((it.leaps ?? 0) / AHEAD.light, 1 / Math.max(hastes, 1 / (it.takes ?? NEAR.inked[it.other === true ? 1 : 0]))) : it.woven ? NEAR.wove : NEAR.follows))));
  if (told?.atOnce === true) for (const it of rest.made) it.much = 1;
  const covers = rest.made.reduce((at, it, i) => (it.much >= 1 && carriedTo(it, stand, w, h, minute).whole ? i : at), 0);
  rest.made = rest.made.slice(covers).filter((it) => it.much > 0);
  // (Past the map one fewer: they follow quicker there, and the lowest are hidden.)
  while (rest.made.length > (told?.on === undefined ? 5 : 4)) rest.made.splice(stays >= covers && rest.made[0].much >= 1 && carriedTo(rest.made[0], stand, w, h, minute).whole ? 1 : 0, 1);
  const newest = rest.made.at(-1);
  // (One that doesn't cover the window any more, as when one rolls out, never keeps the next from being made.)
  // (Past the map, rolling in, the newest is made for a nearer view and never covers this one, while one under it does: then there is no haste, and a fourth would push out the lowest of the three that are drawn, at once.)
  const short = newest?.woven === true && !(told?.square === false ? rest.made : [newest]).some((it) => carriedTo(it, stand, w, h, minute).whole);
  rest.come = Math.max(newest === undefined ? 0 : ease(newest.much), rest.made.length > 1 ? 1 : 0, shows === null ? 0 : rest.come - 0.02);
  // (Asked for where the view will be when it is there: half of what it goes in that time and half again on.)
  const goes = still ? stand : aheadOf(stand, rest.goings, rest.took * 1.4);
  // (Rolling out, a little wider still: it must cover the window till the next one is there.)
  // (By the map's own eye as wide as may be from the first notch on: how fast it goes isn't known yet.)
  const wider = rest.goings[5] > 1e-4 && !still ? (told !== null && deepOf(stand) > 0.6 ? 1.35 : Math.min(1.35, Math.exp(rest.goings[5] * (rest.took + 6)))) : 1;
  // (Past the map the way is known: there it is made for just where the view will come by, its turn with it, or it would be right nowhere.)
  const rolls = told?.on === undefined || still ? 0 : rest.goings[5];
  // (And as it is seen from there: with the shape's end where it lies now, its rim would stand still and then leap.)
  const there = told?.on === undefined || rolls === 0 ? null : told.on(Math.exp(Math.sign(rolls) * Math.max(AHEAD.least, Math.min(AHEAD.most, Math.abs(rolls) * rest.took * AHEAD.takes))));
  const to = there !== null ? there.stand : wider === 1 ? goes : { ...goes, size: goes.size * wider, at: moreOf(goes, goes.size * wider) };
  const depth = told?.steps === undefined ? deepOf(to) : openedTo(near, deepOf(to) + (told.early ?? 0), told.atOnce === true ? Infinity : told.steps);
  const patch = shows === null ? null : (near.patches.filter((it) => !it.goes && comes(depth, it.patch.depth) > 0.5 && holds(it.patch, to) >= 0.4).at(-1)?.patch ?? shows);
  /** One is asked for; `came`: what is done with it. */
  const ask = (of: Patch, to: Stand, came: (made: Made, now: Stand) => void, /** Down to this depth, where a finer one ends. */ down = told?.square === false ? 0 : DEPTHS.first): void => {
    const patch = of;
    const [w1, h1] = [w, h].map((v) => 2 * Math.round((v * NEAR.wider) / 2));
    const eye = eyeOf(to, w, h);
    const lens = (eye.lens * w1) / w;
    const runs = runsAt(patch, minute);
    const fine = still ? 1 : there !== null ? AHEAD.fine : NEAR.moving;
    const cloths: ClothOf[] = [{ patch, at: eyeFrom(patch, to), runs, middle: [0, 0, 0], ball: patch.ball }];
    // (Where it ends the coarser one goes on.)
    for (let k = patch.depth - 1, last = patch; k >= down && k >= patch.depth - 2; k -= 1) {
      const under = near.patches.filter((it) => it.patch.depth === k && !it.goes).at(-1)?.patch;
      if (under === undefined) break;
      cloths.push({ patch: under, at: eyeFrom(under, to), runs: runsAt(under, minute), middle: offOf(under, movedOf(last)), ball: -last.ball });
      last = under;
    }
    const [turn, whole] = [wovenTurn(patch), wovenWhole(patch)];
    rest.waits = askStill(cloths, { right: eye.right, down: eye.down, ahead: eye.ahead, lens, size: to.size, w: w1, h: h1, depth, fine, ...seenBy(told), ...there?.seen, ...(told?.dot === undefined ? {} : { dot: { ...told.dot, ...cellOf(told.dot.at, to, lens, w1, h1) } }) }, (made) => {
      rest.waits = false;
      rest.took += (Math.min(120, rest.since) - rest.took) * 0.4;
      const now = rest.last;
      if (made === null || now === null) return;
      const under = rest.made.at(-1);
      // (Against what one sees by now: over one that is still on its way the next would else overtake it, and the light would leap.)
      const seen = rest.made.filter(({ much }) => much >= 1).at(-1) ?? rest.made[0];
      const others = under !== undefined && (under.patch !== patch || under.turn !== turn || Math.abs(Math.log(under.stand.size / to.size)) > 0.12 || slidBy(under, patch) > (SLID * 2 * lens * to.size) / w1);
      const it: Made = { ...made, patch, stand: to, runs, depth, by: patch.by ?? [0, 0, 0], slid: patch.slid ?? [0, 0, 0], lens, much: 1e-6, fine, turn, whole, takes: under === undefined || seen === undefined ? undefined : told?.square !== false ? Math.max(NEAR.inked[others ? 1 : 0], Math.min(WAITS.under, afterOf(under, 0))) : takesFor(under, Math.abs(Math.log(seen.stand.size / to.size)), under.patch !== patch || under.turn !== turn), other: others, slow: under === undefined || under.woven !== made.woven || (still && made.woven && (under.turn !== turn || under.patch !== patch)) || (!made.woven && (apart(asBy(under.stand, to, w, h), to, w, h) < 0.02 && under.patch === patch)) };
      // (One of another light comes by even shares of that.)
      it.light = lightOf(it.ink);
      if (seen?.light !== undefined && it.light !== undefined) it.takes = Math.max(it.takes ?? 0, Math.min(EVEN.most, Math.abs(Math.log((it.light + EVEN.least) / (seen.light + EVEN.least))) / EVEN.by));
      if (told?.on !== undefined && seen?.light !== undefined && it.light !== undefined) it.leaps = Math.abs(Math.log((it.light + EVEN.least) / (seen.light + EVEN.least)));
      // (Past the map it is made ready first, in the next two pictures.)
      if (told?.square !== false || it.ink === undefined) return came(it, now);
      readyNow(rest, true);
      rest.ready = { it, came, ground: told.ink?.ground, soft: crispBy(patch, { size: to.size, lens }, w1), done: false };
      if (told.atOnce === true) readyNow(rest, true);
    });
  };
  // (While one rolls past the map the next is asked for as soon as the newest is half there: those hidden under it, on their way out, don't count.)
  // (Where the newest is of just that view already, another would only cost.)
  const had = rolls !== 0 && newest !== undefined && newest.patch === patch && newest.turn === wovenTurn(patch) && apart(newest.stand, to, w, h) < AHEAD.same;
  if (patch !== null && !had && !rest.waits && (short || (rolls !== 0 && newest !== undefined && newest.much >= 0.5) || rest.made.length < (still ? 2 : newest?.ink !== undefined ? 3 : newest?.woven === true ? NEAR.over1 : 4)) && !(still && newest !== undefined && newest.much < 1) && !(still && newest?.fine === 1 && newest.patch === patch && apart(asBy(newest.stand, stand, w, h), stand, w, h) < 0.004 && Math.abs(newest.depth - depth) < 0.01 && (newest.woven ? newest.turn === wovenTurn(patch) : rest.since < NEAR.anew))) {
    rest.since = 0;
    ask(patch, to, (it, now) => {
      if (!far(to, now, w, h)) rest.made.push(it);
    });
  }
  // THE WIDER ONE BENEATH: at rest at the whole map one more is made of far more than the window, and lies under the others: whoever rolls out from there at once sees no picture's edge till the next one is there.
  const { base } = rest;
  const wide1: Stand = { ...stand, size: stand.size * WIDER, at: moreOf(stand, stand.size * WIDER) };
  if (base !== null && (!near.patches.some((it) => it.patch === base.patch && !it.goes) || (base.kept !== true && apart(asBy(base.stand, stand, w, h), wide1, w, h) > NEAR.lost))) rest.base = null;
  if (told?.steps !== undefined && still && patch !== null && !rest.waits && newest !== undefined && newest.fine === 1 && depth < 1.3 && (rest.base === null || rest.base.patch !== patch || rest.base.turn !== wovenTurn(patch))) {
    ask(patch, wide1, (it) => void (rest.base = { ...it, much: 1 }), 0);
  }
  rest.goes = rest.made.some((it) => it.much < 1) || (rest.ready ?? null) !== null;
  const covered = rest.made.some((it) => it.much >= 1 && carriedTo(it, stand, w, h, minute).whole);
  return [...(rest.base === null || covered || rest.made.length === 0 ? [] : [rest.base]), ...rest.made].map((it) => ({ lit: it.lit, far: it.far, w: it.w, h: it.h, much: ease(it.much), woven: it.woven, least: it.least, ink: it.ink, deep: it.deeps, /* (In a hurry only one of two alike is laid: never of two that differ in light.) */ other: it.other === true || (it.takes ?? 0) > NEAR.inked[0], ...carriedTo(it, stand, w, h, minute) }));
}
/** So far from its middle a picture made of the cloth still covers what lies there (shares of it). */
const CLEAR = { w: 0.449, h: 0.45 };
/** How a picture is found again from where one stands now, and whether it covers all of the window. */
function carriedTo(it: Made, stand: Stand, w: number, h: number, minute: number): { by: number[]; whole: boolean } {
  const drift = DRIFTS.get(it.patch) ?? driftOf(it.patch);
  const by = foundIn(it, stand, w, h, drift.map((v, c) => v * (runsAt(it.patch, minute) - it.runs) + (it.patch.by?.[c] ?? 0) - it.by[c]) as unknown as V3);
  const whole = [[0, 0], [w, 0], [0, h], [w, h]].every(([x, y]) => {
    const [d, r, s] = [0, 3, 6].map((i) => by[i] * x + by[i + 1] * y + by[i + 2]);
    const off = by[13] - by[11];
    return Math.abs(((by[9] + (off * r) / d) * by[12]) / by[13]) < it.w * CLEAR.w && Math.abs(((by[10] + (off * s) / d) * by[12]) / by[13]) < it.h * CLEAR.h;
  });
  return { by, whole };
}
/** The web's own look while it gives way: only the layer about what one looks at is left of it, as deep as the woven one's, and as bright as all of it was. */
export function layered(look: Look, stand: Stand, w: number, h: number, by: number): Look {
  if (by <= 0) return look;
  const half = GLIDE.half * 2 * eyeOf(stand, w, h).lens * stand.size;
  const to = (a: number, b: number): number => a + (b - a) * by;
  return { ...look, near: to(look.near, stand.size - 2 * half), clear: to(look.clear, stand.size - half), from: to(look.from, stand.size + half), haze: Math.exp(to(Math.log(look.haze), Math.log(half / 3))) };
}
/** In a patch: the layer about what one looks at, `LAYER.half` of the picture's width before it and behind. */
const lookIn = (s: Stand, w: number, h: number): Look => {
  const half = LAYER.half * 2 * eyeOf(s, w, h).lens * s.size;
  return { about: [0, 0, 0], open: 1, near: s.size - half, clear: s.size, haze: 1e-6, from: s.size + half, cap: 8, cut: null };
};

/** The place under a spot of the picture, on the finest patch that is seen there; null: none is. */
export function pointedNear(near: Near, stand: Stand, x: number, y: number, w: number, h: number): V3 | null {
  const depth = deepOf(stand);
  const its = near.patches.filter((it) => !it.goes && it.age > 0.5 && comes(depth, it.patch.depth) > 0.5).at(-1);
  if (its === undefined) return null;
  const s = standIn(its.patch, stand);
  const at = pointed([its.shown], s, x, y, w, h, lookIn(s, w, h));
  const by = 2 * its.patch.ball;
  const from = eyeFrom(its.patch, stand);
  return at.map((v, c) => stand.at[c] + (v * by - from[c])) as unknown as V3;
}

/** Which patch is wanted next for one who steers at `place`; null: all are there. `minute`: of the hour now; `old`: after so many minutes all is gathered again. */
export function wanted(near: Near, stand: Stand, place: V3): { depth: number; place: V3 } | null {
  const deep = deepOf(stand);
  let above: Patch | null = null;
  for (let k = DEPTHS.first; k <= DEPTHS.last && deep >= k - (k === DEPTHS.first ? NEAR.soon : NEAR.ahead); k += 1) {
    const its = near.patches.find((it) => it.patch.depth === k && !it.goes)?.patch;
    if (its === undefined) return { depth: k, place };
    const off = offOf(its, place);
    const far = Math.sqrt(off[0] * off[0] + off[1] * off[1] + off[2] * off[2]);
    // (One that is far coarser than what one sees needs only to hold the place.)
    if (far > (deep > k + 0.5 ? 0.4 : NEAR.off) * wideOf(k)) return { depth: k, place };
    // (All of a chain are of one minute: where the coarser one was gathered again, this one is next.)
    if (above !== null && above.minute !== its.minute) return { depth: k, place: its.middle };
    above = its;
  }
  return null;
}
/** Which patch is to be made next so that the web goes on when those there have run their way; null: none yet, or all are. `takes`: how long all of them take (minutes of the hour). */
export function following(near: Near, minute: number, takes: number, last: number): Patch | null {
  const there = near.patches.filter((it) => !it.goes).map((it) => it.patch);
  if (there.length === 0 || there[0].until >= last || minute < there[0].until - 1.3 * takes) return null;
  return there.find((patch) => !near.next.some((it) => it.depth === patch.depth)) ?? null;
}
/** Their minute has come (or one steers on and can't wait): all of those to come take over. */
export function followed(near: Near, minute: number, now = false): boolean {
  if (near.next.length === 0 || (!now && (minute < near.next[0].minute || near.patches.some((it) => !it.goes && !near.next.some((o) => o.depth === it.patch.depth))))) return false;
  // (The same points in the same places; but how thick they lie is read anew, and their light with it: so the one goes over into the other.)
  for (const patch of near.next.splice(0)) taken(near, patch);
  return true;
}
/** How far in one may go as yet. */
export function leastOf(near: Near, stand: Stand): number {
  // (A patch that comes opens the way as it grows in, not at once.)
  let deep = depthOf(SIZES.least);
  const there = (k: number): number => near.patches.reduce((most, it) => (it.patch.depth === k && holds(it.patch, stand) > 0.3 ? Math.max(most, it.goes ? it.left : it.age) : most), 0);
  for (let k = DEPTHS.first; k <= DEPTHS.last; k += 1) {
    const age = there(k);
    if (age <= 0) break;
    deep += (Math.max(deep, Math.min(DEPTHS.last + 0.3, k + NEAR.past)) - deep) * age;
    if (age < 1) break;
  }
  const least = Math.min(SIZES.least, sizeAt(deep));
  // (Never farther out than one is: where the patches lie elsewhere one waits, and isn't thrown back.)
  return Math.min(least, stand.size);
}

/** The page's own galaxies at this moment: x, y, z and light, four each, between two moments of the web. */
export type Held = { seats: Seats; a: Float32Array; b: Float32Array; turned: number; /** How much of the shape there is at each of the giants (`fallingAt`). */ falls: Float32Array; lives: Lives | undefined };
const STARS: Stars = { at: new Float32Array(5 * 40_000), count: 0 };
const TOLD: number[] = [];
/** Whose light each of the list is: which list, and where in it. */
const WHOSE: Float32Array[] = [];
const WHICH = new Int32Array(STARS.at.length / 5);
/** Below this one's light can't be told from none. */
const NONE_SEEN = 0.04;
/** The most light each of a list can ever give (its own, times what lies about it at its most, times its size), and the farthest any of it goes: once a list. So one that couldn't be seen even close by costs nothing. */
const MOSTS = new WeakMap<object, Float32Array>();
function mostOf(key: object, n: number, mostAt: (i: number) => number): Float32Array {
  const most = MOSTS.get(key) ?? Float32Array.from({ length: n }, (_, i) => mostAt(i));
  MOSTS.set(key, most);
  return most;
}
/** THE SHORT LIST: of tens of thousands a few thousand can be seen. A list is gone through whole only once in so many pictures, a tenth of it in each (all at once it made one picture in ten twice as dear); of the rest only those that could be seen then. One that comes into reach meanwhile is still as faint as can be. */
const AGAIN = 10;
/** `at`: those of each tenth, where the tenth itself begins; `count`: how many. */
type Short = { at: Int32Array; count: Int32Array; anew: boolean };
const SHORT = new WeakMap<object, Short>();
let pictures = 0;
function shortOf(key: object, n: number, whole: boolean): Short {
  const had = SHORT.get(key);
  const its = had ?? { at: new Int32Array(n), count: new Int32Array(AGAIN), anew: true };
  its.anew = had === undefined || whole;
  if (had === undefined) SHORT.set(key, its);
  return its;
}
/** The shortest way round the box, for what is less than a box and a half off. */
const short = (d: number): number => (d > SIDE / 2 ? d - SIDE : d < -SIDE / 2 ? d + SIDE : d);
/** All galaxies in the picture, each with its own light by its distance. `steps`: how many since the last picture (Infinity: all is shown as it is at once, as where nothing moves). */
export function starsOf(near: Near, held: Held | null, stand: Stand, w: number, h: number, { open, cut, about }: Look, minute: number, steps = Infinity, told: ((name: number, light: number) => void) | null = null): Stars {
  const e = eyeOf(stand, w, h);
  const focal = w / 2 / e.lens;
  const depth = deepOf(stand);
  const [X, Y, Z] = stand.at;
  const [r0, r1, r2] = e.right;
  const [d0, d1, d2] = e.down;
  const [a0, a1, a2] = e.ahead;
  const { size } = stand;
  const [u0, u1, u2] = about;
  // (Unrolled as the web itself is: about the shape's middle from far, about what one looks at from near.)
  const [f0, f1, f2] = [u0 - X, u1 - Y, u2 - Z];
  const out = STARS.at;
  const room = out.length / 5;
  let count = 0;
  let all = 0;
  pictures += 1;
  near.rising = false;
  // (What lies behind what one looks at is dimmer, as the strands are.)
  const deep = 0.42;
  const { glare } = GALAXY;
  // (Among the finer runs all of them are shown dimmer (`STRAND.stars`): so more of them can't be told from none.)
  const seen0 = NONE_SEEN * (1 + near.rest.come * (1 / byDepth(STRAND.stars, depth) - 1));
  const layer = LAYER.half * 2 * e.lens;
  const put = (px: number, py: number, pz: number, light: number, lives: Lives | undefined, lit: Float32Array, i: number, names: Float64Array): boolean => {
    const x = short(px - u0) + f0;
    const y = short(py - u1) + f1;
    const z = short(pz - u2) + f2;
    const d = x * a0 + y * a1 + z * a2;
    const far = d / size;
    let l = far < 0.12 || (cut !== null && cut.n[0] * (X + x) + cut.n[1] * (Y + y) + cut.n[2] * (Z + z) > cut.d) ? 0 : (glare * light) / (d * d);
    if (l >= seen0) {
      if (far < 0.55) l *= ease((far - 0.12) / 0.43);
      if (far > 1.05) l *= Math.exp(-(far - 1.05) / deep);
      // (And where the cloth is shown only in a layer about what one looks at, a galaxy before or behind it would stand beside every thread: it is dimmed as its cloth is.)
      if (near.rest.come > 0) {
        const off = Math.abs(far - 1) / layer;
        l *= 1 - near.rest.come * (off < 1 ? off * off * off : 1);
      }
      // (When it lights, and how it burns: last, for it is the dearest to look up.)
      if (l >= seen0 && lives !== undefined) l *= litAt(lives, i, minute);
    }
    if (l < seen0) {
      lit[i] = 0;
      // (Nearly: on the short list all the same.)
      return l > seen0 * 0.5;
    }
    const u = ((x * r0 + y * r1 + z * r2) / d) * focal + w / 2;
    const v = ((x * d0 + y * d1 + z * d2) / d) * focal + h / 2;
    // (Beside the picture: it comes in at the side with the light it has.)
    if (!(u >= 0 && v >= 0 && u < w && v < h) || count >= room) {
      lit[i] = Math.min(GALAXY.most, l * near.dimmer);
      return true;
    }
    WHOSE[count] = lit;
    WHICH[count] = i;
    const o = count * 5;
    out[o] = u;
    out[o + 1] = v;
    out[o + 2] = l;
    out[o + 3] = lives === undefined ? 0.5 : agedAt(lives, i, minute);
    out[o + 4] = d;
    all += l < 1 ? l : 1;
    if (told !== null) TOLD[count] = names[i] < 0 ? -1 - i : names[i];
    count += 1;
    return true;
  };
  // (From how far off not even the brightest is seen.)
  let reach = 1.05;
  while (reach < 40 && (glare / (reach * reach * size * size)) * Math.exp(-(reach - 1.05) / deep) > seen0) reach += 0.25;
  reach *= size / 0.85;
  // (Brightest first: where even one close by would not be seen, none after it is.)
  const least = (seen0 * 0.04 * size * size) / glare;
  if (held !== null) {
    const { seats, a, b, turned, falls, lives } = held;
    const most = mostOf(b, seats.light.length, (i) => seats.light[i] * Math.max(a[i * 4 + 3], b[i * 4 + 3]) * (lives === undefined ? 1 : lives[i * 3 + 2]));
    const come = open * open;
    const its = shortOf(b, most.length, steps === Infinity);
    for (let part = 0; part < AGAIN; part += 1) {
      const [first, last] = [part, part + 1].map((v) => Math.floor((v * most.length) / AGAIN));
      const list = its.anew || part === pictures % AGAIN ? null : its.at;
      const end = list === null ? last : first + its.count[part];
      let some = first;
      for (let k = first; k < end; k += 1) {
        const i = list === null ? k : list[k];
        if (seats.light[i] < least) break;
        if (most[i] < least || near.hers[i] === 1) continue;
        const fall = open >= 1 ? 1 : come + (1 - come) * falls[i];
        if (fall <= 0) continue;
        const o = i * 4;
        if (reach < 1 && (Math.abs(short(a[o] - X)) > reach || Math.abs(short(a[o + 1] - Y)) > reach || Math.abs(short(a[o + 2] - Z)) > reach)) {
          near.lit[i] = 0;
          continue;
        }
        const seen = put(a[o] + (b[o] - a[o]) * turned, a[o + 1] + (b[o + 1] - a[o + 1]) * turned, a[o + 2] + (b[o + 2] - a[o + 2]) * turned, seats.light[i] * (a[o + 3] + (b[o + 3] - a[o + 3]) * turned) * fall, lives, near.lit, i, seats.name);
        if (list === null && seen) its.at[some++] = i;
      }
      if (list === null) its.count[part] = some - first;
    }
  }
  // (A woven picture has galaxies of its own from the third depth on, on its own threads (`starsOf` in web-weave.ts). Those of a patch stand on the coarse web's, which in a great rope run elsewhere: a dotted line beside every thread. So they give way to it; the map's own stay.)
  const woven = near.rest.made.at(-1)?.woven === true ? near.rest.come * clear(depth - 2) : 0;
  for (const { patch, drawn, shine, goes, dims } of near.patches) {
    const next = near.patches.find((it) => it.patch.depth === patch.depth && !it.goes);
    const old = goes ? dims * (1 - (next?.shine ?? 1)) : 1;
    // (One that follows another of its depth goes over from it; a first one comes as its strands do.)
    const t = ease(clear(comes(depth, patch.depth)) * shine);
    const runs = runsAt(patch, minute);
    const { now, from, to, go, was, weight, own, light, lives, hers, lit } = drawn;
    // (Where a finer patch lies, its cloth says where galaxies are: one of this list alone would stand beside every thread.)
    const finer = near.patches.find((it) => it.patch.depth === patch.depth + 1 && !it.goes);
    const [f0x, f1x, f2x] = finer?.patch.middle ?? [0, 0, 0];
    const inner = finer === undefined ? 0 : 0.95 * finer.patch.ball * finer.patch.ball;
    const less = finer === undefined ? 1 : 1 - ease(clear(comes(depth, patch.depth + 1)) * finer.shine);
    if (inner > 0 && less <= 0) {
      // (Where it fills the picture, the coarser list isn't gone through at all.)
      const off1 = Math.sqrt(short(about[0] - f0x) ** 2 + short(about[1] - f1x) ** 2 + short(about[2] - f2x) ** 2);
      if (off1 + 1.25 * e.lens * size < Math.sqrt(inner)) continue;
    }
    const most = mostOf(drawn, drawn.count, (i) => light[i] * (own[i] >= 0 ? 1 : Math.max(was[i], weight[i])) * lives[i * 3 + 2]);
    // (On its way it may still be some way off from where it will be.)
    const off = reach + (t < 1 ? 0.03 : 0.2 * patch.ball);
    const its = shortOf(drawn, most.length, steps === Infinity);
    for (let part = 0; part < AGAIN; part += 1) {
      const [first, last] = [part, part + 1].map((v) => Math.floor((v * most.length) / AGAIN));
      const list = its.anew || part === pictures % AGAIN ? null : its.at;
      const end = list === null ? last : first + its.count[part];
      let some = first;
      for (let k = first; k < end; k += 1) {
        const i = list === null ? k : list[k];
        if (light[i] < least) break;
        if (most[i] < least || hers[i] === 1) continue;
        const j = own[i];
        if (woven >= 1 && j < 0) {
          lit[i] = 0;
          continue;
        }
        const o = i * 3;
        if (off < 1 && (Math.abs(short(to[o] - X)) > off || Math.abs(short(to[o + 1] - Y)) > off || Math.abs(short(to[o + 2] - Z)) > off)) {
          lit[i] = 0;
          continue;
        }
        let x = from[o];
        let y = from[o + 1];
        let z = from[o + 2];
        let had = was[i];
        if (j >= 0 && held !== null) {
          const p = j * 4;
          x = held.a[p] + (held.b[p] - held.a[p]) * held.turned;
          y = held.a[p + 1] + (held.b[p + 1] - held.a[p + 1]) * held.turned;
          z = held.a[p + 2] + (held.b[p + 2] - held.a[p + 2]) * held.turned;
          had = held.a[p + 3] + (held.b[p + 3] - held.a[p + 3]) * held.turned;
        }
        const q = i * 4;
        x += (to[o] + go[o] * runs - x) * t;
        y += (to[o + 1] + go[o + 1] * runs - y) * t;
        z += (to[o + 2] + go[o + 2] * runs - z) * t;
        had += (weight[i] - had) * t;
        now[q] = x;
        now[q + 1] = y;
        now[q + 2] = z;
        now[q + 3] = had;
        const by = inner > 0 && less < 1 && short(x - f0x) ** 2 + short(y - f1x) ** 2 + short(z - f2x) ** 2 < inner ? less : 1;
        const seen = put(x, y, z, light[i] * had * old * by * (j < 0 ? 1 - woven : 1), lives, lit, i, patch.galaxies.name);
        if (list === null && seen) its.at[some++] = i;
      }
      if (list === null) its.count[part] = some - first;
    }
  }
  const eases = GALAXY.eases * Math.pow(GALAXY.more, Math.max(0, depth - 1));
  const dimmer = all > eases ? Math.pow(eases / all, GALAXY.by) : 1;
  for (let i = 0; i < count; i += 1) {
    const lit = WHOSE[i];
    const j = WHICH[i];
    const own = Math.min(GALAXY.most, out[i * 5 + 2] * dimmer);
    lit[j] = steps === Infinity ? own : Math.min(own, Math.max(lit[j] + GALAXY.grows * steps, lit[j] * (1 + GALAXY.growsBy * steps)));
    out[i * 5 + 2] = lit[j];
    if (lit[j] < own - 0.02) near.rising = true;
    told?.(TOLD[i], lit[j]);
  }
  near.dimmer = dimmer;
  if (near.rest.goes) near.rising = true;
  STARS.count = count;
  return STARS;
}
