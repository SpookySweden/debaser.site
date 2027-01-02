import { KEPLER, type Planet, type StarSystem } from '../starfieldplus/universe';
import { NEVER, STEPS, type Book } from './book';
import { CYCLE_EPOCH } from './cycle';
import { YEARS_PER_CYCLE } from './fate';
import type { ScenePart } from './scene-live';
import type { GalaxySpec } from './structure';
import { END, type End } from './sun-fate';

/**
 * THE DEVICE, its law (`?device=1`, SANDBOX only; the sky's half is `device-live.ts`, the page's `DeviceShelf.tsx`): one star system sealed off from the universe, going on by a clock of its own.
 *
 * WHAT HOLDS THE SHELL UP IS THE LIGHT THAT CANNOT LEAVE IT. Like a hole's edge it lets light in and nothing out; so all its sun gives off stays within, and that is what it is kept up with. It stands as
 * long as its sun burns, by the shell's own clock, and then it opens. So its ENERGY is what that sun has left to burn, and there is no other store and no toll: how long a sun burns is `sun-fate.ts`'s, as
 * for every sun there is. A slow clock lasts longer outside and less is lived within; the years within are the same.
 *   REAL: how long suns burn; that light comes in through an edge nothing leaves by.   OUR CHOICE: that such a shell can be made at all, and that its sun's light is what holds it.
 *
 * ITS CLOCK runs on while the universe's does, `rate` times as fast, and never back: dragging the universe to another moment moves nothing within, and while SANDBOX is shut it stands. Out there no years
 * pass from POINT B to the turn; within they do, at the pace of a universe's long middle (`YEARS_PER_CYCLE` to a cycle).
 *
 * LET INTO A UNIVERSE (`open`), its own or any after it, at whatever moment of it: from then on it is a part of it, as old as it had become, and ages by that universe's time; before then it is not there. So it has been there
 * ever since, and THE PRICE of an early moment is its own sun: let in so much earlier, it has burnt so much longer by now. Nothing else is asked.
 *
 * WHAT COMES THROUGH AN END is place and pattern, never size (`patternOf`, `grownFrom`): which world is next to which, how many times farther and larger, how each way round leans. In the next universe it is
 * laid at the same place; the sun there as heavy among its neighbours as this one was among its own is the one that gathers along it, and gives it its size.
 *
 * PURE: no clock, no browser, no random number. The same system, sealed at the same moment, is the same for everybody.
 */

/** A sun as the shell holds it: its lines of its galaxy's book (`book.ts`), steps and thousandths as there. */
export type HeldSun = { born: number; dies: number; end: End; mass: number; metal: number; years: number; late: number; gas: number; marks: number; why: number; from: number };

/** What is protected, as this browser keeps it. */
export type Held = {
  v: 1;
  /** `sealed`: cut off. `open`: let into universe `into` at its moment `at`, in galaxy `to.seed` as its system `to.slot`. `laid`: its pattern laid down in universe `into`; the shell is no more. */
  state: 'sealed' | 'open' | 'laid';
  name: string;
  /** Its galaxy (its number, and what it is), which of its systems, and the universe (its number, in which line, at how many minutes to a cycle). */
  seed: number;
  spec: GalaxySpec | null;
  k: number;
  n: number;
  line: number;
  minutes: number;
  /** Where on the map it stood. */
  place: { x: number; y: number };
  sun: HeldSun;
  /** Its own moment: shares of a cycle, as its sun's book counts; at the universe's moment `at` (ms); `rate` times as fast as out there; `runs`: it stands while nobody is in SANDBOX. */
  own: number;
  at: number;
  rate: number;
  runs: boolean;
  /** Its own moment as it was sealed. */
  sealed: number;
  /** What its galaxy held then, and how one looked at it (a saved scene's: `scene-live.ts`). */
  kept: ScenePart;
  /** What of it comes through an end, as it was last seen. */
  pattern: Pattern;
  into?: number;
  to?: { seed: number; slot: number };
};

export const STEP_YEARS = YEARS_PER_CYCLE / STEPS;
/** How fast its clock may go against the universe's. */
export const RATES = [0.001, 0.01, 0.1, 1, 10] as const;

/** When its sun stops burning, in steps, by its own clock: the book's own word; for one that outlives the book's story, its true years (`sun-fate.ts` yearsOf). */
export const burnsTo = (sun: HeldSun): number => (sun.end === END.outlives ? sun.born + (sun.years * 1000) / STEP_YEARS : sun.dies);

/** Its own moment as the universe stands at `sim`. */
export function ownAt(held: Held, sim: number): number {
  return held.runs ? held.own + (held.rate * Math.max(0, sim - held.at)) / (held.minutes * 60_000) : held.own;
}

/** The same, going on from `sim` another way: at another pace, standing, or from another moment of the universe (`to`: dragged there; nothing within moves for it). */
export function goesOn(held: Held, sim: number, change: { rate?: number; runs?: boolean; to?: number }): Held {
  return { ...held, own: ownAt(held, sim), at: change.to ?? sim, rate: change.rate ?? held.rate, runs: change.runs ?? held.runs };
}

/** How much of what its sun was born with is left to burn, 1 to 0. */
export function energyAt({ sun }: Held, own: number): number {
  const to = burnsTo(sun);
  return Math.max(0, Math.min(1, (to - own * STEPS) / Math.max(1, to - sun.born)));
}
/** How long that lasts: its own years, and universes out there at its pace now. */
export const yearsLeft = ({ sun }: Held, own: number): number => Math.max(0, burnsTo(sun) - own * STEPS) * STEP_YEARS;
export const universesLeft = (held: Held, own: number, rate = held.rate): number => Math.max(0, burnsTo(held.sun) / STEPS - own) / rate;
/** Whether its shell still stands. */
export const stands = (held: Held, own: number): boolean => own * STEPS < burnsTo(held.sun);

/** So much of the next universe is to be seen from within, with what is left: past its first suns. */
export const PAST_THE_TURN = 0.45;
/** The quickest pace, no quicker than out there, at which what is sealed at share `f` of its cycle sees the next universe's suns; the slowest there is, if none does. */
export function paceToOutlast(held: Held, own: number, f: number): number {
  const way = 1 - f + PAST_THE_TURN;
  return [...RATES].reverse().find((rate) => rate <= 1 && universesLeft(held, own, rate) > way) ?? RATES[0];
}

/** How many ends of a universe it has outlasted, with the universe's clock at `sim`. */
export const endsOutlasted = (held: Held, sim: number): number => Math.max(0, Math.floor((sim - CYCLE_EPOCH) / (held.minutes * 60_000)) - held.n);

/** Sun `k` of `book` as the shell holds it. */
export function sunOfBook(book: Book, k: number): HeldSun {
  return { born: book.born[k], dies: book.dies[k], end: book.end[k] as End, mass: book.mass[k], metal: book.metal[k], years: book.years[k], late: book.late[k], gas: book.gas[k], marks: book.marks[k], why: book.why[k], from: book.from };
}

/** Its galaxy's book with its own sun's lines in columns that can be moved (`readAt`). No `book`: its galaxy is no more, its sun is the only one there is, and the book is read at its own moment as it stands. */
export type OwnBook = Book & { readonly own: Held; readonly of: Book | null; readonly k: number };
/** `k`: which system it is there (its own number, but where it was let in as another). */
export function bookFor(held: Held, book: Book | null, k = held.k): OwnBook {
  const { sun } = held;
  const n = Math.max(k + 1, book?.born.length ?? 0);
  // (Columns of fractions where the book has whole numbers: its clock need not stand on a step of the universe's.)
  const column = (from: ArrayLike<number> | undefined, rest: number, mine: number): Float64Array => {
    const out = new Float64Array(n).fill(rest);
    if (from !== undefined) out.set(from);
    out[k] = mine;
    return out;
  };
  return {
    own: held,
    of: book,
    k,
    lines: book?.lines ?? [],
    from: book?.from ?? sun.from,
    until: book?.until ?? STEPS,
    born: column(book?.born, -1, sun.born) as unknown as Int32Array,
    dies: column(book?.dies, NEVER, sun.dies) as unknown as Int32Array,
    late: column(book?.late, NEVER, sun.late) as unknown as Int32Array,
    mass: column(book?.mass, 0, sun.mass) as unknown as Int32Array,
    gas: column(book?.gas, 0, sun.gas) as unknown as Int32Array,
    end: column(book?.end, 0, sun.end) as unknown as Uint8Array,
    metal: column(book?.metal, 0, sun.metal) as unknown as Uint8Array,
    years: column(book?.years, 0, sun.years),
    marks: column(book?.marks, 0, sun.marks) as unknown as Uint8Array,
    why: column(book?.why, 0, sun.why) as unknown as Uint8Array,
  };
}
/** Its own sun's lines moved along, so that read at the universe's share `f` they say what they say at `own` by the shell's clock: all that reads a sun reads one moment for a whole sky. */
export function readAt(book: OwnBook, own: number, f: number): Book {
  const { k, own: { sun } } = book;
  const by = (f - own) * STEPS;
  // (Under nought would read as never born; only a clock quicker than the universe's comes there, with a sun all but burnt.)
  book.born[k] = Math.max(0, sun.born + by);
  book.dies[k] = sun.dies + by;
  book.late[k] = sun.late >= NEVER ? NEVER : sun.late + by;
  return book;
}

/* ---------------------------------------------------------------- what comes through an end */

type Way = Pick<Planet, 'e' | 'px' | 'py' | 'pz' | 'qx' | 'qy' | 'qz' | 'm0'>;
type PatternMoon = Way & { /** Against its world's own breadth. */ out: number; wide: number; tone: number };
type PatternWorld = Way & { /** Against the farthest of them, and against the widest. */ out: number; wide: number; tone: number; ring: boolean; moons: PatternMoon[] };
/** A system without a size: proportions, leanings and an order. `weight`: what share of its neighbours its sun outweighs, 0 to 1. */
export type Pattern = { weight: number; worlds: PatternWorld[] };

const wayOf = (o: Way): Way => ({ e: o.e, px: o.px, py: o.py, pz: o.pz, qx: o.qx, qy: o.qy, qz: o.qz, m0: o.m0 });
const farthestOf = (worlds: readonly Planet[]): number => worlds.reduce((most, p) => Math.max(most, p.a * (1 + p.e)), 0);
const widestOf = (worlds: readonly Planet[]): number => worlds.reduce((most, p) => Math.max(most, p.radius), 0);

/** What share of the first `count` of `systems` a sun of `mass` outweighs. */
const outweighs = (systems: readonly Pick<StarSystem, 'mass'>[], count: number, mass: number): number => {
  let less = 0;
  for (let j = 0; j < count; j += 1) if (systems[j].mass < mass) less += 1;
  return less / Math.max(1, count);
};

/** System `k` as it comes through an end; `count`: how many of `systems` are its galaxy's own. */
export function patternOf(systems: readonly StarSystem[], k: number, count: number): Pattern {
  const there = systems[k].planets.filter((p) => p.gone !== true && p.lost !== true);
  const [far, wide] = [farthestOf(there) || 1, widestOf(there) || 1];
  return {
    weight: outweighs(systems, count, systems[k].mass),
    worlds: there.map((p) => ({
      ...wayOf(p),
      out: p.a / far,
      wide: p.radius / wide,
      tone: p.tone,
      ring: p.ring,
      moons: p.moons.filter((m) => m.lost !== true).map((m) => ({ ...wayOf(m), out: m.a / p.radius, wide: m.radius / p.radius, tone: m.tone })),
    })),
  };
}

/** Which of the first `count` suns of another galaxy gathers along it: of those that ever light (`lights`), the one that outweighs as many of its neighbours (the first of two alike). */
export function gathersAlong(pattern: Pattern, systems: readonly Pick<StarSystem, 'mass'>[], count: number, lights: (j: number) => boolean = () => true): number {
  let [best, off] = [-1, Infinity];
  for (let j = 0; j < count; j += 1) {
    const d = Math.abs(outweighs(systems, count, systems[j].mass) - pattern.weight);
    if (d < off && lights(j)) [best, off] = [j, d];
  }
  return best;
}

/** `there` grown along `pattern`: its own sun, place and name, and as much room and as broad worlds as it had; in it the old order and proportions. A world that would graze its sun is not there. */
export function grownFrom(pattern: Pattern, there: StarSystem): StarSystem {
  if (pattern.worlds.length === 0) return there;
  const room = farthestOf(there.planets) || there.radius * 8;
  const broad = widestOf(there.planets) || there.radius * 0.3;
  const planets: Planet[] = [];
  for (const { moons, out, wide, tone, ring, ...way } of pattern.worlds) {
    const a = out * room;
    if (a * (1 - way.e) < there.radius * 1.1) continue;
    const radius = wide * broad;
    planets.push({
      ...way,
      a,
      n: KEPLER * Math.sqrt(there.mass / (a * a * a)),
      radius,
      tone,
      ring,
      moons: moons.map(({ out: far, wide: big, tone: hue, ...round }) => ({ ...round, a: far * radius, n: KEPLER * Math.sqrt((radius * 4) / (far * radius) ** 3), radius: big * radius, tone: hue })),
    });
  }
  if (planets.length === 0) return there;
  // (What it was made with is told by its worlds as they are now; and a partner it was dealt is no part of the pattern.)
  const { made: _made, companions: _companions, ...own } = there as StarSystem & { companions?: unknown };
  return { ...own, planets, reach: farthestOf(planets) };
}

/** Those `systems`, with `k` grown along `pattern`; the rest are the same ones. */
export const laidInto = (pattern: Pattern, systems: readonly StarSystem[], k: number): StarSystem[] => systems.map((s, j) => (j === k ? grownFrom(pattern, s) : s));

/* ---------------------------------------------------------------- kept in this browser */

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const SUN_KEYS = ['born', 'dies', 'end', 'mass', 'metal', 'years', 'late', 'gas', 'marks', 'why', 'from'] as const;
const whole = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v >= 0;

const WAY_KEYS = ['e', 'px', 'py', 'pz', 'qx', 'qy', 'qz', 'm0', 'out', 'wide', 'tone'] as const;
const isWay = (raw: unknown): raw is Record<string, unknown> => isPlain(raw) && WAY_KEYS.every((key) => isNum(raw[key])) && (raw.e as number) >= 0 && (raw.e as number) < 1 && (raw.out as number) > 0 && (raw.wide as number) > 0;
function readPattern(raw: unknown): Pattern | null {
  if (!isPlain(raw) || !isNum(raw.weight) || !Array.isArray(raw.worlds) || raw.worlds.length > 12) return null;
  const good = raw.worlds.every((world: unknown) => isWay(world) && typeof world.ring === 'boolean' && Array.isArray(world.moons) && world.moons.length <= 40 && world.moons.every(isWay));
  return good ? (raw as unknown as Pattern) : null;
}

/** What was kept, read back (out of this browser's storage, or from the page): null for anything that is not such a thing. */
export function readHeld(raw: unknown): Held | null {
  if (!isPlain(raw) || raw.v !== 1 || (raw.state !== 'sealed' && raw.state !== 'open' && raw.state !== 'laid')) return null;
  const { sun, place, kept, spec } = raw;
  if (!isPlain(sun) || !SUN_KEYS.every((key) => isNum(sun[key])) || !isPlain(place) || !isNum(place.x) || !isNum(place.y)) return null;
  if (!whole(raw.seed) || !whole(raw.k) || !isNum(raw.n) || !isNum(raw.line) || !isNum(raw.minutes) || raw.minutes <= 0) return null;
  if (!isNum(raw.own) || !isNum(raw.at) || !isNum(raw.sealed) || !isNum(raw.rate) || !RATES.some((rate) => rate === raw.rate)) return null;
  if (!isPlain(kept) || !Array.isArray(kept.bodies) || !isPlain(kept.sky)) return null;
  if (spec !== null && (!isPlain(spec) || (spec.kind !== 'dwarf' && spec.kind !== 'spiral' && spec.kind !== 'giant'))) return null;
  const pattern = readPattern(raw.pattern);
  if (pattern === null || (raw.state !== 'sealed' && !isNum(raw.into))) return null;
  const { to } = raw;
  if (raw.state === 'open' && (!isPlain(to) || !whole(to.seed) || !whole(to.slot))) return null;
  return {
    v: 1,
    state: raw.state,
    name: typeof raw.name === 'string' ? raw.name.slice(0, 40) : '',
    seed: raw.seed,
    spec: spec as unknown as GalaxySpec | null,
    k: raw.k,
    n: raw.n,
    line: raw.line,
    minutes: raw.minutes,
    place: { x: place.x, y: place.y },
    sun: Object.fromEntries(SUN_KEYS.map((key) => [key, sun[key]])) as unknown as HeldSun,
    own: raw.own,
    at: raw.at,
    rate: raw.rate,
    runs: raw.runs === true,
    sealed: raw.sealed,
    kept: kept as unknown as ScenePart,
    pattern,
    ...(isNum(raw.into) ? { into: raw.into } : {}),
    ...(isPlain(to) ? { to: { seed: to.seed as number, slot: to.slot as number } } : {}),
  };
}

/** The text form, for the browser's storage; anything that is not one reads as nothing. */
export const KEPT_AS = 'debaser.omega.device.v1';
export function readKept(text: string | null): Held | null {
  if (text === null) return null;
  try {
    return readHeld(JSON.parse(text));
  } catch {
    return null;
  }
}
