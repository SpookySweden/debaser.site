/**
 * GAS IS SPENT: a galaxy's purse, and where in it the gas has gone (Luke, 2026-12-22: "All this stuff should be emergent and simulated").
 *
 * THE PURSE (`purseOf`): of all a galaxy was made of, how much is now gas, ash, suns, embers, its heart, and lost. Always the whole, never more or less.
 *   The red glow's own curve (`fate.ts` `gasAt`) says how much has been drawn together by now, and THE BOOK (`book.ts`) when it lights and what becomes of
 *   it. Each sun in its list stands for an equal part of all the galaxy makes:
 *   GAS     what is not in a sun yet: loose, or drawn together and still dark · SUNS shining · EMBERS what a middling one leaves (`emberOf`) · ASH what the dead gave back to the gas ·
 *   LOST    what a blast throws clear of the galaxy, the more the weaker its hold · HEART a small share; and once a hole has the galaxy, all of it.
 * What gas there is to SEE is gas and ash together: an old galaxy's thin gas is what its dead suns gave back. Dust is the ash in it, so before
 * any sun has died there is none.
 *
 * WHERE (`spentOf`): a factor on the galaxy's map as it was young (`field.ts`), from the book alone:
 *   SPENT   the gas goes where the suns were made, and as much of it that the whole map holds what the purse says. So the arms fade because they are used up.
 *   BUBBLES a crowd's light blows a hole round where it was born, a blast a greater one; they fill again. What is swept out of the middle stands in the rim.
 *
 * PURE: no clock, no random; a formula of the moment, the same for everyone, backwards as forwards. NEBULAE asks it (`nebula-hookup.ts`) once SUNS_LIVE is on.
 */
import { emberOf, HEAVY, LATE, RULE, STEPS, type Book, type BookSun } from './book';
import { universeTime } from './cycle';
import { gasAt, TAU_LEAST, type Fate } from './fate';
import type { Field, FieldAt } from './field';
import type { Kind } from './layout';
import { END } from './sun-fate';

/**
 * Chosen, not measured: `heart` the share of what has come together that its heart has · `thrown` how much of a blast's ash is thrown clear, by kind ·
 * `dust` steps a death's ash takes to become dust, so that the first clouds are seen without · `dusty` the share of ash in gas that is as dusty as it gets.
 */
export const PURSE = { heart: 0.002, thrown: { spiral: 0.2, dwarf: 0.6, giant: 0.05 } as Readonly<Record<Kind, number>>, dust: 20, dusty: 0.05 } as const;

export type Purse = { gas: number; ash: number; suns: number; embers: number; heart: number; lost: number };
export type PurseOf = {
  /** Shares of the whole at `f` (a share of the cycle). */
  readonly at: (f: number, out?: Purse) => Purse;
  /** What there is to see of gas, 0 to 1: the gas and the ash in it. */
  readonly seen: (f: number) => number;
  /** How dusty that gas is, 0 (none yet) to 1. */
  readonly dusty: (f: number) => number;
};
export const newPurse = (): Purse => ({ gas: 1, ash: 0, suns: 0, embers: 0, heart: 0, lost: 0 });

const clamp = (t: number): number => (t > 0 ? (t < 1 ? t : 1) : 0);
const smooth = (t: number): number => clamp(t) * clamp(t) * (3 - 2 * clamp(t));

/** What a sun's end moves out of SUNS, as parts of one sun: into embers, ash and lost (a late blast's takes the ember away again). */
type End = { readonly at: number; readonly ember: number; readonly ash: number; readonly lost: number };
function endsOf(book: Book, kind: Kind): End[] {
  const ends: End[] = [];
  const thrown = PURSE.thrown[kind];
  for (let k = 0; k < book.born.length; k += 1) {
    const mass = book.mass[k] / 1000;
    if (book.born[k] < 0 || mass < LATE.least || book.dies[k] >= STEPS) continue; // (The small ones outlast the cycle: `sun-now.ts`.)
    // (One that fell in keeps all it was: a hole, counted with the embers.)
    if (book.end[k] === END.dark) ends.push({ at: book.dies[k], ember: 1, ash: 0, lost: 0 });
    else if (mass >= HEAVY) ends.push({ at: book.dies[k], ember: 0, ash: 1 - thrown, lost: thrown });
    else {
      const ember = Math.min(1, emberOf(mass) / mass);
      ends.push({ at: book.dies[k], ember, ash: 1 - ember, lost: 0 });
      if (book.late[k] < STEPS) ends.push({ at: book.late[k], ember: -ember, ash: ember * (1 - thrown), lost: ember * thrown });
    }
  }
  return ends.sort((a, b) => a.at - b.at);
}

/** The purse of a galaxy of `kind` with this fate and this book. */
export function purseOf(book: Book, fate: Fate, kind: Kind): PurseOf {
  const ends = endsOf(book, kind);
  const tau = fate.tau > 0 ? fate.tau : TAU_LEAST;
  /** How much has been drawn together by `f`. (NaN and Infinity: never lit.) */
  const turned = (f: number): number => (fate.ignite < 1 ? 1 - gasAt((universeTime(f) - fate.ignite) / tau) : 0);
  const births = Array.from(book.born).filter((b) => b >= 0).sort((a, b) => a - b);
  const made = births.length;
  /** How many suns have been born by step `s`. */
  const litBy = (s: number): number => {
    let [low, high] = [0, made];
    while (low < high) {
      const mid = (low + high) >> 1;
      if (births[mid] <= s) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  const part = made > 0 ? (turned(book.until / STEPS) * (1 - PURSE.heart)) / made : 0;
  const at = (when: number, out: Purse = newPurse()): Purse => {
    const f = clamp(when); // (An odd moment is the start, as in `fate.ts`.)
    const drawn = turned(f);
    // (No more has lit than is drawn together, though the first suns come all at once.)
    const lit = Math.min(drawn * (1 - PURSE.heart), litBy(f * STEPS) * part);
    let [embers, ash, lost] = [0, 0, 0];
    for (const end of ends) {
      if (end.at > f * STEPS) break;
      embers += end.ember * part;
      ash += end.ash * part;
      lost += end.lost * part;
    }
    out.heart = drawn * PURSE.heart;
    out.gas = 1 - out.heart - lit;
    out.ash = ash;
    out.embers = embers;
    out.lost = lost;
    out.suns = lit - embers - ash - lost;
    if (f >= fate.swallow) {
      out.heart = 1 - lost;
      out.gas = out.ash = out.suns = out.embers = 0;
    }
    return out;
  };
  const p = newPurse();
  return {
    at,
    seen: (f) => { at(f, p); return p.gas + p.ash; },
    dusty: (when) => {
      const f = clamp(when);
      at(f, p);
      if (!(p.ash > 0)) return 0;
      let dust = 0;
      for (const end of ends) if (end.at < f * STEPS) dust += end.ash * part * smooth((f * STEPS - end.at) / PURSE.dust);
      return clamp(dust / (p.gas + p.ash) / PURSE.dusty);
    },
  };
}

/**
 * Chosen, for the eye (lengths are the galaxy's own units, times steps of the book): `reach` how far round a birth its gas is drawn from · `uses` how long it
 * takes to be used · `even` how much of the using is by suns too small to be listed, alike everywhere (against the listed ones' 1) · bubbles: `small` and `more` how
 * wide one is (and how much wider in thicker gas: any crowd empties its middle, a great one a wider one) · `deep` how empty (it has opened when its light reaches the next clouds: `RULE.delay`) · `blast` how wide a blast's, and how long it takes to open · `fills` how long they take to fill again.
 */
export const SPENT = { reach: 340, uses: 40, even: 0.35, small: 50, more: 130, deep: 0.92, blast: 190, bursts: 8, fills: 90 } as const;

/** What is left at a place of what the map had when it was young: of its gas, and of its dust. */
export type SpentAt = { gas: number; dust: number };
/** The site's own shape for "how much gas is where, and when" is made of these three (`gas-there.ts` `Gas`, the nebulae's). */
export type SpentOf = {
  readonly at: (x: number, z: number, f: number, out?: SpentAt) => SpentAt;
  /** The bubbles' part of that alone: 1 where there is none, less in one, more in its rim. */
  readonly blown: (x: number, z: number, f: number) => number;
  readonly reach: number;
  readonly cold: (x: number, y: number, z: number, f: number) => number;
  readonly dusty: (f: number) => number;
};

type Bubble = { readonly x: number; readonly z: number; readonly wide: number; readonly deep: number; readonly from: number; readonly opens: number };
/** Everything that blows a hole: each crowd by how great it was, each blast (a late one too). */
function bubblesOf(book: Book, suns: readonly BookSun[]): Bubble[] {
  const out: Bubble[] = [];
  // (Under `RULE.thick` there is no crowd; it comes on over a little more gas than that, so no two suns alike are held apart by a hair.)
  for (const line of book.lines) {
    const s = suns[line.place];
    if (line.what === 'BLAST') out.push({ x: s.x, z: s.z, wide: SPENT.blast, deep: SPENT.deep, from: line.at, opens: SPENT.bursts });
    if (line.what !== 'BORN') continue;
    const crowd = line.crowd ?? 0;
    const deep = SPENT.deep * smooth((crowd - RULE.thick) / (RULE.thick / 4));
    if (crowd >= RULE.thick) out.push({ x: s.x, z: s.z, wide: SPENT.small + (SPENT.more * crowd) / 1000, deep, from: line.at, opens: RULE.delay });
  }
  return out;
}

/** Things by where they lie, so that a place asks only what can reach it. */
function near<T extends { readonly x: number; readonly z: number }>(all: readonly T[], reach: number): (x: number, z: number) => readonly T[] {
  const cells = new Map<number, T[]>();
  const key = (i: number, j: number): number => (i + 4096) * 8192 + j + 4096;
  for (const one of all) {
    const [i, j] = [Math.floor(one.x / reach), Math.floor(one.z / reach)];
    for (let a = i - 1; a <= i + 1; a += 1) for (let b = j - 1; b <= j + 1; b += 1) {
      const list = cells.get(key(a, b));
      if (list === undefined) cells.set(key(a, b), [one]);
      else list.push(one);
    }
  }
  const none: readonly T[] = [];
  return (x, z) => cells.get(key(Math.floor(x / reach), Math.floor(z / reach))) ?? none;
}

/** The map is added up on this many places a side. */
const WIDE = 36;

/** Where the gas has gone. `young`: the galaxy's map as it was before anything was used (`fieldFor` at its young stage). */
export function spentOf(book: Book, suns: readonly BookSun[], purse: PurseOf, young: Pick<Field, 'at' | 'radius'>): SpentOf {
  const births = suns.map((s, k) => ({ x: s.x, z: s.z, at: book.born[k] })).filter((s) => s.at >= 0);
  const birthsNear = near(births, SPENT.reach);
  const bubbles = bubblesOf(book, suns);
  const bubblesNear = near(bubbles, Math.max(1, ...bubbles.map((b) => b.wide)) * 2.6);
  const reach = young.radius * 1.15;
  /** How much was used round a place by step `s`: each birth as much, less from farther off. */
  const used = (x: number, z: number, s: number): number => {
    let sum = 0;
    for (const b of birthsNear(x, z)) {
      if (b.at >= s) continue;
      const q = 1 - ((b.x - x) ** 2 + (b.z - z) ** 2) / SPENT.reach ** 2;
      if (q > 0) sum += q * q * smooth((s - b.at) / SPENT.uses);
    }
    return sum;
  };
  // The map's places with gas in them, and the using there against the middling place's by the end.
  const o: FieldAt = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const places: { x: number; z: number; gas: number }[] = [];
  for (let i = 0; i < WIDE; i += 1) for (let j = 0; j < WIDE; j += 1) {
    const [x, z] = [((i + 0.5) / WIDE) * 2 * reach - reach, ((j + 0.5) / WIDE) * 2 * reach - reach];
    const { gas } = young.at(x, 0, z, o);
    if (gas > 0) places.push({ x, z, gas });
  }
  const whole = places.reduce((sum, p) => sum + p.gas, 0);
  const middling = Math.max(1e-9, places.reduce((sum, p) => sum + p.gas * used(p.x, p.z, STEPS), 0) / Math.max(1e-9, whole));
  const usedOf = (x: number, z: number, s: number): number => SPENT.even + used(x, z, s) / middling;

  /** What the bubbles make of the gas at a place at step `s`: less in one, more in its rim. */
  const blownOf = (x: number, z: number, s: number): number => {
    let left = 1;
    for (const b of bubblesNear(x, z)) {
      const age = s - b.from;
      if (age <= 0 || age >= b.opens + SPENT.fills) continue;
      // (It runs fast at first and then slower; its middle has emptied by the time it is a third open.)
      const open = Math.sqrt(Math.min(1, age / b.opens));
      const deep = b.deep * smooth(open * 1.7) * (1 - smooth((age - b.opens) / SPENT.fills));
      const q2 = ((b.x - x) ** 2 + (b.z - z) ** 2) / (b.wide * Math.max(0.2, open)) ** 2;
      // (Over all the plane this adds up to nothing: what is gone from the middle is in the rim.)
      if (q2 < 6.5) left *= 1 - deep * (1 - q2) * Math.exp(-q2);
    }
    return left;
  };
  /** How hard the gas was used by step `s`: so hard that the map's gas, bubbles and all, is what the purse says. Worked out once a step. */
  const kept = new Map<number, number>();
  const hardAt = (s: number): number => {
    const known = kept.get(s);
    if (known !== undefined) return known;
    const share = purse.seen(s / STEPS);
    // (Taken by a hole: as hard as in the step before, so that it doesn't run dry on the way there. That it is gone, `at` says.)
    if (share <= 0 && s > 0) {
      kept.set(s, hardAt(s - 1));
      return hardAt(s - 1);
    }
    let hard = 0;
    if (share < 1 && whole > 0) {
      const by = places.map((p) => usedOf(p.x, p.z, s));
      const blown = places.map((p) => p.gas * blownOf(p.x, p.z, s));
      const left = (h: number): number => blown.reduce((sum, gas, n) => sum + gas * Math.exp(-h * by[n]), 0) / whole;
      let [low, high] = [0, 1];
      while (high < 4096 && left(high) > share) [low, high] = [high, high * 2];
      for (let n = 0; n < 40; n += 1) {
        const mid = (low + high) / 2;
        if (left(mid) > share) low = mid;
        else high = mid;
      }
      hard = high;
    }
    kept.set(s, hard);
    return hard;
  };
  const at = (x: number, z: number, f: number, out: SpentAt = { gas: 1, dust: 0 }): SpentAt => {
    const s = clamp(f) * STEPS;
    const step = Math.min(STEPS - 1, Math.floor(s));
    const hard = hardAt(step) + (hardAt(step + 1) - hardAt(step)) * (s - step);
    const left = purse.seen(s / STEPS) > 0 ? Math.exp(-hard * usedOf(x, z, s)) * blownOf(x, z, s) : 0;
    out.gas = left;
    out.dust = left * purse.dusty(f);
    return out;
  };
  const here: SpentAt = { gas: 1, dust: 0 };
  return { at, blown: (x, z, f) => blownOf(x, z, clamp(f) * STEPS), reach, cold: (x, y, z, f) => clamp(young.at(x, y, z, o).gas * at(x, z, f, here).gas), dusty: purse.dusty };
}

/** The gas of a galaxy whose suns live by this book, in the nebulae's own shape (`gas-there.ts` Gas). `young`: its map before any of it was used. */
export const gasByBook = (book: Book, suns: readonly BookSun[], fate: Fate, young: Pick<Field, 'at' | 'radius' | 'kind'>): SpentOf => spentOf(book, suns, purseOf(book, fate, young.kind), young);
