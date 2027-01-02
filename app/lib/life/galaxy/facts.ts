/**
 * THE FACTS OF A GALAXY'S PEOPLES: what `history.ts` hands over and whoever draws or tells it reads. Plain data, numbers and
 * spans only (no colour, no words, no imports): it crosses from a helper thread as it is. A sun is its place in the galaxy's list of
 * systems; a lane is its two suns, the lower first. Rows are sorted by `from`.
 */

/** Years since the history began. Whole numbers; below 0: before it (an old galaxy is not empty when one begins to look). */
export type Year = number;
/** [from, to): it holds at `from`, no longer at `to`. `to` is Infinity while it lasts to the history's end. */
export type Span = { from: Year; to: Year };

/** Every kind of cause there is. Whoever puts them in words must have a line for each (`words.ts`). */
export const CAUSE_KINDS = [
  // nobody chose these
  'woke', 'woke-by-works', 'woke-by-traffic', 'lean-age', 'tired-ground', 'too-many', 'lost-goods', 'lost-suns', 'sun-out', 'sickness', 'forgot', 'no-way-home', 'far-from-home', 'came-apart', 'starved', 'faded', 'laid-waste',
  // going out
  'room', 'hunger', 'wonder', 'refuge', 'nothing-left', 'drew-in',
  // others
  'met', 'beaten-to-it', 'pressed', 'goods', 'gift', 'refused', 'common-foe', 'likeness', 'cooled', 'word-kept', 'word-broken',
  // the young in an old one's ground
  'shield', 'teach', 'use', 'overlook', 'let-go', 'outgrew',
  // lanes and wars
  'shut-out', 'opened', 'raid', 'choke', 'rich-lane', 'penned-in', 'old-wrong', 'fear', 'freedom', 'spent', 'won', 'no-front', 'taken', 'overrun', 'burnt',
  // what they build
  'swarm', 'ring', 'mark', 'left-dark',
] as const;
export type CauseKind = (typeof CAUSE_KINDS)[number];

export type ValueName = 'LIFE' | 'SHARING' | 'LOYALTY' | 'STRENGTH';

export type Cause = {
  kind: CauseKind;
  year: Year;
  /** The people that chose (-1: nobody did), and the other one it is about (-1: none). */
  who: number;
  whom: number;
  /** The place: a sun, or a lane (-1 each: none). */
  sun: number;
  a: number;
  b: number;
  /** Which of its values tipped it, if one did. */
  value: ValueName | null;
  /** The number behind it, 0 to 1 (how hungry, how crowded, how afraid). */
  much: number;
  /** The cause before this one (-1: none), always an earlier row: one can ask why again. */
  because: number;
};

/** `cause` and `end` point into `causes` (-1: it has not ended). */
type Row = Span & { cause: number; end: number };
/** `home`: the sun it woke at, or set out from. `parent`: the people it parted from (-1: it woke on its own world). `values`: LIFE, SHARING, LOYALTY, STRENGTH, -100 to 100, as it began. */
export type People = Row & { name: string; home: number; parent: number; values: [number, number, number, number] };
export type Hold = Row & { sun: number; people: number };
export type Way = Row & { a: number; b: number; people: number };
export type Front = Span & { a: number; b: number };
export type War = Row & { sides: [attacker: number, defender: number]; fronts: Front[] };
/** 0 dark after having been lit, 1 few, 2 many, 3 at its height. */
export type Light = Span & { sun: number; people: number; level: 0 | 1 | 2 | 3; cause: number };
export type Stance = 'shield' | 'teach' | 'use' | 'overlook';
/** A young people on a world in another's ground. */
export type Within = Row & { sun: number; people: number; under: number; stance: Stance };
/** `way`: the suns its goods pass, in order (trade only). */
export type Bond = Row & { kind: 'trade' | 'ally'; sides: [number, number]; way: number[] };
/** A lane its holder lets another people's goods through no more. */
export type Closed = Row & { a: number; b: number; people: number; whom: number };
/** `dark`: the year its makers left it (Infinity: lit). `dims`: the share of its sun's light it takes. */
export type Work = Row & { kind: 'swarm' | 'ring' | 'mark'; sun: number; people: number; dark: Year; dims: number };
/** A world laid waste, until it bears again. */
export type Burnt = Span & { sun: number; cause: number };

export type PeoplesHistory = {
  seed: number;
  /** The universe's age (years) at year 0, and how many years the history runs. */
  from: number;
  years: number;
  peoples: People[];
  holds: Hold[];
  ways: Way[];
  wars: War[];
  lights: Light[];
  within: Within[];
  bonds: Bond[];
  closed: Closed[];
  works: Work[];
  burnt: Burnt[];
  causes: Cause[];
};

/** Whether a span holds at a year. */
export const holdsAt = (s: Span, year: Year): boolean => s.from <= year && year < s.to;
/** The rows of a list that hold at a year. */
export const at = <T extends Span>(rows: readonly T[], year: Year): T[] => rows.filter((r) => holdsAt(r, year));
/** A cause and every one behind it, newest first. */
export function chain(history: Pick<PeoplesHistory, 'causes'>, cause: number): Cause[] {
  const out: Cause[] = [];
  for (let k = cause; k >= 0; k = history.causes[k].because) out.push(history.causes[k]);
  return out;
}
