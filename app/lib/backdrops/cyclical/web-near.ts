import { nearest } from './web-cloth';
import type { Layer, Stars } from './web-cast';
import { drawnOf, GALAXY, handed, type Drawn, type Seats } from './web-galaxies';
import { eyeOf, LENS, pointed, SIZES, type Stand, type V3 } from './web-eye';
import { DEPTHS, wideOf, type Patch } from './web-hairs';
import type { Grains } from './web-points';
import type { Look, Shown } from './web-paint';
import { ease } from './web-ripples';

/**
 * THE WEB'S STRANDS AND HAIRS on the page: which patches (`web-hairs.ts`) are there, how much of each is seen at the size one looks at, which is wanted next, and how far one may go in meanwhile. A finer patch
 * comes in by its points joining, inside its own ball, while the coarser one's thin there; nothing is put in another's place at once.
 */
export const NEAR = { /** Of a depth, before its own size: from where on a patch comes in, and how long that takes. The first takes over from the web itself. */ from: 0.8, over: 0.6, first: 0.5, /** Beyond its own size it thins again, where the next has taken over. */ gone: 1.05, /** Asked for so long before its own size (depths). */ ahead: 1.5, /** The first: it is dear, and which rope is meant shows only near it. */ soon: 0.95, /** How far past the finest patch that is there one may go in. */ past: 0.8, /** From how far off its middle (its widths) another is asked for. */ off: 0.24, /** Pictures it takes to come, once it is there. */ come: 70, /** Minutes of the hour after which all is gathered again. */ old: 1.5, /** By depth, so that each comes in as bright as the one it comes out of. */ light: [0, 0, 6, 1.5, 0.6, 0.4] };
/** How deep one looks: 1 is a map across the picture, 2 a quarter of it. */
export const depthOf = (size: number): number => 1 - Math.log2(2 * LENS * size) / 2;
export const sizeAt = (depth: number): number => wideOf(depth) / (2 * LENS);

export type Near = { /** Those there, coarse before fine. `age`: 0 to 1, how far it has come; `goes`: another has taken its place. */ patches: { patch: Patch; shown: Shown; drawn: Drawn; age: number; goes: boolean }[]; /** The page's own galaxies: which they are, and which of them a patch has now. */ names: Map<number, number>; hers: Uint8Array };
export const newNear = (seats: Seats | null = null): Near => ({ patches: [], names: new Map(seats === null ? [] : [...seats.name].map((name, i): [number, number] => [name, i]).filter(([name]) => name >= 0)), hers: new Uint8Array(seats?.name.length ?? 0) });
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
  for (const it of near.patches) if (it.patch.depth === patch.depth) it.goes = true;
  // (Its galaxies set out from where the older one of its depth had them, or the coarser one.)
  const lists = [patch.depth, patch.depth - 1].map((k) => near.patches.filter((it) => it.patch.depth === k && (k === patch.depth || !it.goes)).at(-1)?.drawn).filter((it) => it !== undefined);
  const drawn = drawnOf(patch.galaxies, patch.middle, lists, near.names);
  for (const it of near.patches) if (it.patch.depth === patch.depth) handed(it.drawn, drawn);
  near.patches.push({ patch, shown: shownOf(patch, null), drawn, age: 0, goes: false });
  near.patches.sort((a, b) => a.patch.depth - b.patch.depth);
  for (const it of near.patches) if (it.patch.depth === patch.depth - 1 && !it.goes) {
    it.shown = shownOf(it.patch, patch);
    handed(it.drawn, drawn);
  }
  if (patch.depth === DEPTHS.first) {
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
  for (const it of near.patches) it.age = Math.min(1, it.age + (still ? 1 : 1 / NEAR.come));
  const kept = near.patches.filter((it) => !it.goes || near.patches.some((o) => o.patch.depth === it.patch.depth && !o.goes && o.age < 1));
  const less = kept.length !== near.patches.length;
  near.patches = kept;
  return less;
}
const clear = (v: number): number => Math.max(0, Math.min(1, v));
/** How much of a depth has come in, by how deep one looks. */
const comes = (depth: number, k: number): number => clear(k === DEPTHS.first ? (depth - (k - NEAR.first)) / NEAR.first : (depth - (k - NEAR.from)) / NEAR.over);

const offOf = (p: Patch, q: V3): V3 => [0, 1, 2].map((c) => nearest(q[c] - p.middle[c])) as unknown as V3;
/** One's stand in a patch's own measure. */
export function standIn(patch: Patch, stand: Stand): Stand {
  const by = 1 / (2 * patch.ball);
  return { ...stand, at: offOf(patch, stand.at).map((v) => v * by) as unknown as V3, size: stand.size * by };
}
/** How far a patch holds what one looks at: 1 well inside its ball, 0 outside it. Nothing coarser gives way to one that lies elsewhere. */
export function holds(patch: Patch, stand: Stand): number {
  const { ahead } = eyeOf(stand);
  const off = offOf(patch, stand.at.map((v, c) => v + ahead[c] * stand.size) as unknown as V3);
  return clear((1 - Math.sqrt(off[0] * off[0] + off[1] * off[1] + off[2] * off[2]) / patch.ball) / 0.35);
}
/** What is laid over the web at this stand, and how much of the web itself is left. */
export function layersOf(near: Near, stand: Stand, w: number, h: number): { base: number; over: Layer[] } {
  const depth = depthOf(stand.size);
  const over: Layer[] = [];
  let base = 1;
  for (const { patch, shown, age, goes } of near.patches) {
    const k = patch.depth;
    const next = near.patches.filter((it) => it.patch.depth === k + 1 && !it.goes);
    // (Where the finer one stands this one gives way to it, as far as it has come; and once it is all there, everywhere.)
    const there = next.length === 0 ? 0 : comes(depth, k + 1) * next[0].age;
    const own = goes ? 1 - Math.max(0, ...near.patches.filter((it) => it.patch.depth === k && !it.goes).map((it) => it.age)) : age;
    const much = comes(depth, k) * own * (1 - (there >= 1 ? clear((depth - k - NEAR.gone) / 0.5) * holds(next[0].patch, stand) : 0));
    if (k === DEPTHS.first && !goes) base = 1 - ease(clear((depth - (k - 0.4)) / 0.45) * age * holds(patch, stand));
    if (much <= 0.01) continue;
    const s = standIn(patch, stand);
    over.push({ shown, eye: eyeOf(s, w, h), look: lookIn(s), much, there, light: NEAR.light[k] });
  }
  return { base: base < 0.02 ? 0 : base, over: over.reverse() };
}
/** In a patch: a layer about what one looks at in full light, what lies before and behind it dimmer. */
const lookIn = (s: Stand): Look => ({ about: [0, 0, 0], open: 1, near: 0.12 * s.size, clear: 0.55 * s.size, haze: 0.42 * s.size, from: 1.05 * s.size, cap: 8, cut: null });

/** The place under a spot of the picture, on the finest patch that is seen there; null: none is. */
export function pointedNear(near: Near, stand: Stand, x: number, y: number, w: number, h: number): V3 | null {
  const depth = depthOf(stand.size);
  const its = near.patches.filter((it) => !it.goes && it.age > 0.5 && comes(depth, it.patch.depth) > 0.5).at(-1);
  if (its === undefined) return null;
  const s = standIn(its.patch, stand);
  const at = pointed([its.shown], s, x, y, w, h, lookIn(s));
  const by = 2 * its.patch.ball;
  const from = offOf(its.patch, stand.at);
  return at.map((v, c) => stand.at[c] + (v * by - from[c])) as unknown as V3;
}

/** Which patch is wanted next for one who steers at `place`; null: all are there. `minute`: of the hour now; `old`: after so many minutes all is gathered again. */
export function wanted(near: Near, stand: Stand, place: V3, minute: number, old = NEAR.old): { depth: number; place: V3 } | null {
  const deep = depthOf(stand.size);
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
  // (Only when all are there: else a quick hour would have the first gathered again and again and the finest never.)
  const first = near.patches.find((it) => it.patch.depth === DEPTHS.first && !it.goes)?.patch;
  return above !== null && first !== undefined && Math.abs(first.minute - minute) > old ? { depth: DEPTHS.first, place: first.middle } : null;
}
/** How far in one may go as yet. */
export function leastOf(near: Near, stand: Stand): number {
  let depth = 0;
  for (const it of near.patches) if (!it.goes && holds(it.patch, stand) > 0.3) depth = Math.max(depth, it.patch.depth);
  const least = depth === 0 ? SIZES.least : Math.min(SIZES.least, sizeAt(Math.min(DEPTHS.last + 0.3, depth + NEAR.past)));
  // (Never farther out than one is: where the patches lie elsewhere one waits, and isn't thrown back.)
  return Math.min(least, stand.size);
}

/** The page's own galaxies at this moment: x, y, z and light, four each, between two moments of the web. */
export type Held = { seats: Seats; a: Float32Array; b: Float32Array; turned: number; /** How much of the shape there is at each of the giants (`fallingAt`). */ falls: Float32Array };
const STARS: Stars = { at: new Float32Array(3 * 40_000), count: 0 };
/** Below this one's light can't be told from none. */
const NONE_SEEN = 0.012;
/** All galaxies in the picture, each with its own light by its distance. */
export function starsOf(near: Near, held: Held | null, stand: Stand, w: number, h: number, { open, cut }: Look): Stars {
  const e = eyeOf(stand, w, h);
  const focal = w / 2 / e.lens;
  const depth = depthOf(stand.size);
  const [X, Y, Z] = stand.at;
  const out = STARS.at;
  let count = 0;
  // (In the shape one sees through all of it; nearer, what lies behind what one looks at is dimmer, as the strands are.)
  const deep = 0.42 + 1.2 * ease(clear((2 - depth) / 1.5));
  const put = (px: number, py: number, pz: number, light: number): void => {
    const x = nearest(px - X);
    const y = nearest(py - Y);
    const z = nearest(pz - Z);
    const d = x * e.ahead[0] + y * e.ahead[1] + z * e.ahead[2];
    const far = d / stand.size;
    if (far < 0.12) return;
    const u = ((x * e.right[0] + y * e.right[1] + z * e.right[2]) / d) * focal + w / 2;
    const v = ((x * e.down[0] + y * e.down[1] + z * e.down[2]) / d) * focal + h / 2;
    if (!(u >= 0 && v >= 0 && u < w && v < h) || count >= out.length / 3) return;
    if (cut !== null && cut.n[0] * (X + x) + cut.n[1] * (Y + y) + cut.n[2] * (Z + z) > cut.d) return;
    let l = (GALAXY.glare * light) / (d * d);
    if (far < 0.55) l *= ease((far - 0.12) / 0.43);
    if (far > 1.05) l *= Math.exp(-(far - 1.05) / deep);
    if (l < NONE_SEEN) return;
    out[count * 3] = u;
    out[count * 3 + 1] = v;
    out[count * 3 + 2] = Math.min(GALAXY.most, l);
    count += 1;
  };
  // (Brightest first: where even one close by would not be seen, none after it is.)
  const least = (NONE_SEEN * 0.04 * stand.size * stand.size) / GALAXY.glare;
  if (held !== null) {
    const { seats, a, b, turned, falls } = held;
    for (let i = 0, o = 0; i < seats.light.length && seats.light[i] >= least; i += 1, o += 4) {
      if (near.hers[i] === 1) continue;
      const fall = open >= 1 ? 1 : open * open + (1 - open * open) * falls[i];
      if (fall > 0) put(a[o] + (b[o] - a[o]) * turned, a[o + 1] + (b[o + 1] - a[o + 1]) * turned, a[o + 2] + (b[o + 2] - a[o + 2]) * turned, seats.light[i] * (a[o + 3] + (b[o + 3] - a[o + 3]) * turned) * fall);
    }
  }
  for (const { patch, drawn, age, goes } of near.patches) {
    const next = near.patches.find((it) => it.patch.depth === patch.depth && !it.goes);
    const old = goes ? 1 - (next?.age ?? 1) : 1;
    // (One that follows another of its depth goes over from it; a first one comes as its strands do.)
    const t = ease(clear(comes(depth, patch.depth)) * age);
    for (let i = 0, o = 0; i < drawn.count && drawn.light[i] >= least; i += 1, o += 3) {
      if (drawn.hers[i] === 1) continue;
      let [x, y, z, was] = [drawn.from[o], drawn.from[o + 1], drawn.from[o + 2], drawn.was[i]];
      const j = drawn.own[i];
      if (j >= 0 && held !== null) {
        const p = j * 4;
        x = held.a[p] + (held.b[p] - held.a[p]) * held.turned;
        y = held.a[p + 1] + (held.b[p + 1] - held.a[p + 1]) * held.turned;
        z = held.a[p + 2] + (held.b[p + 2] - held.a[p + 2]) * held.turned;
        was = held.a[p + 3] + (held.b[p + 3] - held.a[p + 3]) * held.turned;
      }
      put(x + (drawn.to[o] - x) * t, y + (drawn.to[o + 1] - y) * t, z + (drawn.to[o + 2] - z) * t, drawn.light[i] * (was + (drawn.weight[i] - was) * t) * old);
    }
  }
  STARS.count = count;
  return STARS;
}
