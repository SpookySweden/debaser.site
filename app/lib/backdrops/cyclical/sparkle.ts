/**
 * THE SPARKLE: THE GREAT SUNS, SEEN FROM FAR OFF (Luke, 2026-12-23, of the first one: it needs work; all it showed was beads of one size and one blue, strung along
 * an arm). There is no layer of its own any more, no rate and no slots of time: EVERY POINT IS ONE SUN, born where and when THE BOOK (`book.ts`) says a crowd was, that
 * lives as long as a sun of its weight and gas does (`sun-fate.ts`) and ends as it would:
 *
 *   GROUPS   a sun of the list stands for the hundreds born from its cloud. The great ones among those are these: the more gas, the more of them and the greater the
 *            greatest (a small cloud has none to give). They lie in the heaps their cloud fell into, and come alight one after another over some steps.
 *   COLOUR   the heaviest blue, the lesser ones blue-white; each goes gold and then red as it swells, for the last part of its life; so an old group is told from a young.
 *   SIZE     by its light, which goes up steeply with its weight: most are one soft dot, a few stand out.
 *   LENGTH   the heaviest first to go. A group thins from its brightest down, and is gone.
 *   SMALL    round them the many small ones they were born with, packed to the middle, white to orange; still there when the great have gone, drifting apart.
 *   DEATH    most end in a blast: a white prick, and a moment's afterglow. Those that fall in go red and out, with none.
 *   LATE     long after, anywhere its suns have wandered to, an ember that was fed too much: a lone prick in an old red galaxy.
 *
 * WHAT IS CHOSEN: how many a point stands for (`standsFor`), and that no more than three pricks begin in a second.
 * PURE: no clock, no random, no DOM: the same points for everyone, backwards as forwards, and still when time is.
 */
import type { Points } from '../starfieldplus/draw-sparkle';
import { EDGE, HEAVY, LATE, RULE, STEPS, shownOf, type Book } from './book';
import { END, METALS, lifeFrom, type End } from './sun-fate';

export const SPARKLE = {
  /** A crowd in the thickest gas has so many great suns to show, one in the least that makes a crowd (`RULE.thick`) one or none; each stands for a few. */
  most: 14,
  /** The greatest a crowd can have, by its gas: from, and as much more. */
  greatest: [11, 85] as const,
  /** They are born over so many steps, the smaller mostly first. */
  over: 16,
  /** How far from their middle they lie (the galaxy's units), from and to by the gas, and how flat. */
  wide: [26, 78] as const,
  flat: 0.45,
  /** How many suns one of the list stands for, and how many in a thousand of those blow up late (`book.ts` LATE: 40 million to 40 thousand million years, one over their age). */
  standsFor: 300, /* REAL C15 */
  late: 1.1 / 1000,
  /** How far such a one has wandered from where it was born. */
  wanders: 260,
  /** How long a prick is seen and its afterglow after it (ms at time's own pace), and that no more than one begins in this long. */
  prick: 650,
  glow: 2600,
  seat: 340,
  /** It comes up over so many steps, and swells for this last part of its life. */
  rises: 1.6,
  swells: 0.4,
  /**
   * THE SMALL ONES BORN WITH THEM: far the most of a crowd, too faint to tell apart from outside but for their number. So many of them are shown, in the least crowd and more in the thickest gas; packed toward
   * the middle of where they were born; they stay after the great ones have gone, drifting apart, for so many steps, till they are lost among the rest.
   */
  small: { few: 7, more: 66, stays: [80, 170], light: [0.3, 0.72], drifts: 1.1 },
} as const;

/** One of them. `heat` 0 to 1 as born; `size` how much light, 0 to 1. `late`: an ember's end, nothing is seen of it before. */
export type Great = { readonly x: number; readonly y: number; readonly z: number; readonly born: number; readonly dies: number; readonly mass: number; readonly heat: number; readonly size: number; readonly end: End; readonly late: boolean; readonly of: number };
/** A small one: where from its crowd's middle, how long it is seen, and its light. */
export type Small = { readonly x: number; readonly y: number; readonly z: number; readonly dx: number; readonly dy: number; readonly dz: number; readonly born: number; readonly stays: number; readonly heat: number; readonly light: number; readonly of: number };
export type SparkleInput = {
  /** The galaxy's seed and its cycle's number: another cycle, other suns. */
  readonly seed: number;
  readonly cycle: number;
  readonly book: Book;
  readonly suns: ReadonlyArray<{ readonly x: number; readonly y: number; readonly z: number }>;
};
export type Sparkle = {
  /** In the order they are born. */
  readonly all: readonly Great[];
  readonly small: readonly Small[];
  /** When those that blow up do, in order, and which of `all`. */
  readonly ends: readonly { readonly at: number; readonly k: number }[];
};

const clamp = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (t: number): number => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
const whole = (v: number): number => Math.round(v + EDGE);
/** A number 0 to 1 from whole ones: the same everywhere. */
function luck(seed: number, a: number, b: number, salt: number): number {
  let h = Math.imul((seed ^ Math.imul(a, 0x9e3779b1)) >>> 0, 0x5bd1e995) ^ Math.imul(b + 1, 0x85ebca6b) ^ Math.imul(salt + 1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h = Math.imul(h ^ (h >>> 15), 0x9e3779b1);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** The birth mass of a great sun by its rank among them, up to `top`: falling as m^-2.3, as all are (`book.ts` MIX). */
const greatMass = (rank: number, top: number): number => (HEAVY ** -1.3 - rank * (HEAVY ** -1.3 - top ** -1.3)) ** (-1 / 1.3);

/** Every great sun of a galaxy, all at once. */
export function sparkleOf(input: SparkleInput): Sparkle {
  const run = sparkling(input);
  let step = run.next();
  while (!step.done) step = run.next();
  return step.value;
}
/** The same, a little at a time (`next()` as long as there is time). */
export function* sparkling({ seed, cycle, book, suns }: SparkleInput): Generator<void, Sparkle, void> {
  const own = (seed ^ Math.imul(cycle + 1, 0x51ed270b)) >>> 0;
  const all: Great[] = [];
  const small: Small[] = [];
  for (let k = 0; k < book.born.length; k += 1) {
    if (book.born[k] < 0) continue;
    const s = suns[k];
    const gas = book.gas[k] / 1000;
    const metals = METALS[book.metal[k]];
    const wide = SPARKLE.wide[0] + (SPARKLE.wide[1] - SPARKLE.wide[0]) * Math.sqrt(clamp(gas));
    // (Its heaps: two to four, no two groups alike; each great one lies in one of them.)
    const heaps = 2 + Math.floor(3 * luck(own, k, 0, 1));
    const at = (j: number): [number, number, number] => {
      const heap = Math.floor(heaps * luck(own, k, j, 2) ** 1.6);
      const [ha, hr] = [6.283 * luck(own, k, heap, 3), wide * Math.sqrt(luck(own, k, heap, 4))];
      const [a, r] = [6.283 * luck(own, k, j, 5), wide * 0.42 * luck(own, k, j, 6) ** 1.5];
      return [s.x + hr * Math.cos(ha) + r * Math.cos(a), s.y + SPARKLE.flat * wide * (luck(own, k, j, 7) - 0.5), s.z + hr * Math.sin(ha) + r * Math.sin(a)];
    };
    const rich = gas < RULE.thick / 1000 ? 0 : 0.6 + SPARKLE.most * ((gas - RULE.thick / 1000) / (1 - RULE.thick / 1000)) ** 0.8;
    const count = Math.floor(rich + luck(own, k, 0, 8));
    const top = SPARKLE.greatest[0] + SPARKLE.greatest[1] * clamp(gas);
    for (let j = 0; j < count; j += 1) {
      const mass = whole(1000 * greatMass((j + luck(own, k, j, 9)) / count, top)) / 1000;
      const life = lifeFrom({ mass, spin: luck(own, k, j, 10), gas: 0, passes: 0 }, metals);
      const [x, y, z] = at(j);
      // (The least of them light first: the greatest take their gas away from the rest.)
      const born = book.born[k] + SPARKLE.over * (0.25 * luck(own, k, j, 11) + 0.75 * clamp((mass - HEAVY) / 30) * luck(own, k, j, 12));
      const heat = clamp(0.72 + 0.28 * ((Math.log(mass / HEAVY) / Math.log(60 / HEAVY)) ** 0.8));
      all.push({ x, y, z, born, dies: born + shownOf(life.years, true, 'true'), mass, heat, size: clamp(Math.log(mass / HEAVY) / Math.log(80 / HEAVY)), end: life.end, late: false, of: k });
    }
    const crowd = gas < RULE.thick / 1000 ? 0 : Math.round(SPARKLE.small.few + SPARKLE.small.more * ((gas - RULE.thick / 1000) / (1 - RULE.thick / 1000)) ** 1.1);
    for (let j = 0; j < crowd; j += 1) {
      const a = 6.283 * luck(own, k, j, 21);
      const r = 1.05 * wide * luck(own, k, j, 22) ** 2.4;
      const faint = luck(own, k, j, 23);
      small.push({ x: s.x, y: s.y, z: s.z, dx: r * Math.cos(a), dy: SPARKLE.flat * r * (2 * luck(own, k, j, 24) - 1), dz: r * Math.sin(a), born: book.born[k] + SPARKLE.over * luck(own, k, j, 25), stays: SPARKLE.small.stays[0] + (SPARKLE.small.stays[1] - SPARKLE.small.stays[0]) * luck(own, k, j, 26), heat: 0.1 + 0.55 * faint ** 1.5, light: SPARKLE.small.light[0] + (SPARKLE.small.light[1] - SPARKLE.small.light[0]) * faint ** 2, of: k });
    }
    // And of the hundreds, now and then a pair whose ember will be fed too much.
    if (luck(own, k, 1, 13) < SPARKLE.standsFor * SPARKLE.late) {
      const waits = LATE.soonest * LATE.span ** luck(own, k, 2, 14) * STEPS;
      const [a, r] = [6.283 * luck(own, k, 3, 15), SPARKLE.wanders * Math.sqrt(luck(own, k, 4, 16))];
      const born = book.born[k];
      all.push({ x: s.x + r * Math.cos(a), y: s.y + 0.3 * r * (2 * luck(own, k, 5, 17) - 1), z: s.z + r * Math.sin(a), born, dies: born + waits, mass: 1.4, heat: 1, size: 0.7, end: END.blast, late: true, of: k });
    }
    if (k % 32 === 31) yield;
  }
  all.sort((a, b) => a.born - b.born || a.of - b.of || a.mass - b.mass);
  const ends = all.map((g, k) => ({ at: g.dies, k })).filter(({ k }) => all[k].end !== END.dark).sort((a, b) => a.at - b.at || a.k - b.k);
  small.sort((a, b) => a.born - b.born || a.of - b.of || a.light - b.light);
  return { all, small, ends };
}

const spot = { x: 0, y: 0, z: 0 };
/** Room for all there can be at once. */
export const SPARKLE_ROOM = 6000;
export const newPoints = (): Points => ({ n: 0, x: new Float32Array(SPARKLE_ROOM), y: new Float32Array(SPARKLE_ROOM), z: new Float32Array(SPARKLE_ROOM), light: new Float32Array(SPARKLE_ROOM), size: new Float32Array(SPARKLE_ROOM), heat: new Float32Array(SPARKLE_ROOM), white: new Float32Array(SPARKLE_ROOM) });

/** How one looks at `step` (a share of a step counts): how much light, how hot; none (light 0) before it and after. */
export function greatAt(g: Great, step: number): { light: number; heat: number; size: number } {
  if (g.late || step <= g.born || step >= g.dies) return { light: 0, heat: g.heat, size: g.size };
  const life = g.dies - g.born;
  const swells = smooth((step - (g.dies - SPARKLE.swells * life)) / (0.5 * SPARKLE.swells * life));
  // (One its own light bares is blue again at the end; one that falls in goes down into the red and out.)
  const bared = g.end === END.bare ? smooth((step - (g.dies - 0.2 * life)) / (0.06 * life)) : 0;
  const sinks = g.end === END.dark ? 1 - 0.85 * smooth((step - (g.dies - 0.14 * life)) / (0.14 * life)) : 1;
  const red = swells * (1 - bared);
  return { light: smooth((step - g.born) / SPARKLE.rises) * (0.62 + 0.38 * g.size) * sinks, heat: g.heat * (1 - red) + 0.04 * red, size: Math.min(1, g.size + 0.18 * red) };
}
/** How bright a prick is, `t` (0 to 1) of the way through: up at once, and down softly. */
export const prickAt = (t: number): number => (t < 0 || t >= 1 ? 0 : smooth(t / 0.14) * (1 - smooth((t - 0.3) / 0.7)));

/**
 * The points there are when the cycle (`minutes` long) is `f` (0 to 1) of the way through, into `out`. `pace`: how many times as fast as its own
 * pace time runs (1: everyone's); `still`: motion off (no pricks).
 */
export function sparkleAt(s: Sparkle, f: number, minutes: number, pace: number, still: boolean, out: Points): Points {
  out.n = 0;
  if (!(f >= 0) || f >= 1 || !(minutes > 0)) return out;
  const step = f * STEPS;
  const put = (g: { readonly x: number; readonly y: number; readonly z: number }, light: number, size: number, heat: number, white: number): void => {
    if (light <= 0.02 || out.n >= SPARKLE_ROOM) return;
    const i = out.n;
    out.x[i] = g.x;
    out.y[i] = g.y;
    out.z[i] = g.z;
    out.light[i] = light;
    out.size[i] = size;
    out.heat[i] = heat;
    out.white[i] = white;
    out.n = i + 1;
  };
  // (`size` under nought: one of the small ones, a dot and no more.)
  for (const g of s.small) {
    if (g.born > step) break;
    const on = (step - g.born) / g.stays;
    if (on >= 1) continue;
    const apart = 1 + SPARKLE.small.drifts * on * on;
    spot.x = g.x + g.dx * apart;
    spot.y = g.y + g.dy * apart;
    spot.z = g.z + g.dz * apart;
    put(spot, g.light * smooth((step - g.born) / (2 * SPARKLE.rises)) * (1 - smooth((on - 0.55) / 0.45)), -1, g.heat, 0);
  }
  for (const g of s.all) {
    if (g.born > step) break;
    const now = greatAt(g, step);
    put(g, now.light, now.size, now.heat, 0);
  }
  if (still) return out;
  // The pricks. A step is `stepMs` long at time's own pace; run faster, each is seen as long and fewer of them are, by doublings, so nothing ever flickers.
  const stepMs = (minutes * 60_000) / STEPS;
  const long = 2 ** Math.ceil(Math.log2(Math.max(1, Math.abs(pace) || 1)) - 0.25);
  const [prick, glow, seat] = [(SPARKLE.prick * long) / stepMs, (SPARKLE.glow * long) / stepMs, (SPARKLE.seat * long) / stepMs];
  let low = 0;
  let high = s.ends.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (s.ends[mid].at < step - glow - seat) low = mid + 1;
    else high = mid;
  }
  let taken = Number.NEGATIVE_INFINITY;
  for (let n = low; n < s.ends.length && s.ends[n].at <= step; n += 1) {
    const { at, k } = s.ends[n];
    // (One to a seat, the first: the rest of them just go out.)
    const mine = Math.floor(at / seat);
    if (mine === taken) continue;
    taken = mine;
    const g = s.all[k];
    put(g, 0.55 * smooth((step - at) / (0.3 * prick)) * (1 - smooth((step - at) / glow)), g.late ? 0.15 : 0.3, 0.3, 0);
    put(g, prickAt((step - at) / prick), g.late ? 0.6 : 0.85, 1, 1);
  }
  return out;
}
