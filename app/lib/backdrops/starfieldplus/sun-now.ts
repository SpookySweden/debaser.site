/**
 * A SUN AS IT IS NOW, from THE BOOK alone (`cyclical/book.ts`): not born yet, shining, swelling, an ember, or gone; how big it is and how red
 * against how it was dealt; how far on in its life. (Luke, 2026-12-22: "It should be dictated by what's going on with the sun same as real life.")
 *
 * WHAT IT WAS BORN WITH DECIDES HOW LONG IT SHINES AND HOW IT ENDS, AND NOTHING ELSE. Its heat, size, place and worlds stay the dealt ones: all
 * through the long middle of its life it is today's sun to the last bit (`size` 1, `red` 0). Age only bends them, near the end (and `old`: a
 * galaxy's suns redden with its years; a sun's own years do that here, so one born late is as blue as the first were):
 *   UNBORN     a dark clump of gas
 *   SHINING    as dealt; it comes up over its first moments
 *   SWELLING   the last tenth: it grows till it reaches out to where Earth would be, and reddens to the coolest there is
 *   EMBER      it has breathed off its shell; a small white one is left, dimmer as it cools, never blank. (Of a middling sun.)
 *   GONE       a great one, after its flash; and an ember a partner fed too much
 * The small ones, under half a Sun, do none of this: they outlast the cycle.
 *
 * PURE: a formula of the moment: the same for everyone, backwards as forwards, and still when time is. Nothing on the site asks it yet.
 */
import { WHOLE } from './powers';
import type { StarState } from './state';
import { HEAVY, LATE, NEVER, STEPS, type Book } from '../cyclical/book';

export type SunState = 'unborn' | 'shining' | 'swelling' | 'ember' | 'gone';
export type SunNow = {
  state: SunState;
  /** How far on in its life, 0 to 1 (0 before it, 1 after). */
  age: number;
  /** Times its dealt radius. */
  size: number;
  /** The biggest it has been, the same way: what stood nearer than that has been swallowed. */
  reached: number;
  /** How far its colour has gone from the dealt one to the reddest, 0 to 1. */
  red: number;
  /** One of the great ones (`book.ts` HEAVY): swollen, it is redder than the rest. */
  great: boolean;
  /** How long it has shone, 0 to 1: what its galaxy's age was to every sun alike till now (`new-stars.ts` AGE_COOL). */
  old: number;
  /** How much of its light it shows: up as it is born; an ember's, less as it cools. */
  light: number;
  /** How far out its shell or its blast has run, 0 to 1 (-1: there is none). */
  shell: number;
  /** The flash of a blast, 1 at its height (0: none). */
  flash: number;
};

/** Chosen, for the eye (steps are the book's: 3 seconds each of a 60 minute cycle): everything else follows from the book. */
export const SUN_NOW = {
  /** How long a sun takes to come up. */
  rises: 2,
  /** It swells over this last part of its life, but over at least so many steps, or as much of its life as this: the great ones' lives are short, and to swell in a moment would be a blink. */
  last: 0.1,
  swells: 20,
  most: 0.5,
  /** How many times its size it reaches: a sun like ours to where Earth goes round (one astronomical unit, `variety.ts`: 4 units, at true width about 200 of its radii). */
  giant: 200,
  /** But no more than this many times as big in one step. */
  aStep: 1.45,
  /** How long a sun has to shine to be as red as an old galaxy's suns are (a share of the cycle: 12 minutes of 60). */
  ages: 0.2,
  /** How long the swollen sun takes to lay bare its ember (steps): it never goes at a stroke. */
  sheds: 4,
  /** An ember: its size against the sun's (a true one's a hundredth, too small to see; the powers' DWARF has the same), its light when bare and when cold, and how soon it cools (a share of the cycle). */
  ember: { size: 0.3, light: 1, cold: 0.4, cools: 0.12 },
  /** How long the shell of a middling one and the blast of a great one stand (shares of the cycle: `nebula-deal.ts` STANDS), and a flash (steps). */
  shell: 0.05,
  blast: 0.035,
  flash: 1.6,
} as const;

const clamp = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (t: number): number => clamp(t) * clamp(t) * (3 - 2 * clamp(t));

export const newSunNow = (): SunNow => ({ state: 'unborn', age: 0, size: 1, reached: 1, red: 0, great: false, old: 0, light: 0, shell: -1, flash: 0 });
function set(out: SunNow, state: SunState, age: number, size: number, red: number, light: number, shell: number, flash: number, reached = size): SunNow {
  out.state = state;
  out.age = age;
  out.size = size;
  out.reached = reached;
  out.red = red;
  out.old = 0;
  out.light = light;
  out.shell = shell;
  out.flash = flash;
  return out;
}

/** How long before its end a sun of so long a life begins to swell, in steps. */
export const swellsFor = (life: number): number => Math.max(SUN_NOW.last * life, Math.min(SUN_NOW.swells, SUN_NOW.most * life));

/** How many times its size a sun of so long a life reaches. */
export const giantOf = (life: number): number => Math.min(SUN_NOW.giant, SUN_NOW.aStep ** swellsFor(life));

/** Sun `k` of `book` at the moment `f` (a share of the cycle), into `out`. A place the book doesn't know is not born. */
export function sunNow(book: Book, k: number, f: number, out: SunNow = newSunNow()): SunNow {
  stateOf(book, k, f, out);
  out.great = book.mass[k] >= HEAVY * 1000;
  if (out.state !== 'unborn') out.old = smooth((f - book.born[k] / STEPS) / SUN_NOW.ages);
  return out;
}
/** The heat a sun is drawn at: the dealt one, less by its own years, and gone to the reddest as it swells. `cools`: how much of it the oldest lose (AGE_COOL). */
export const heatNow = (sun: SunNow, dealt: number, cools: number): number => dealt * (1 - sun.red) * (1 - cools * sun.old);

function stateOf(book: Book, k: number, f: number, out: SunNow): SunNow {
  const at = f * STEPS;
  const born = book.born[k] ?? -1;
  if (born < 0 || !(at >= born)) return set(out, 'unborn', 0, 1, 0, 0, -1, 0);
  const rises = smooth((at - born) / SUN_NOW.rises);
  if (book.mass[k] < LATE.least * 1000) return set(out, 'shining', clamp((at - born) / (book.dies[k] - born)), 1, 0, rises, -1, 0);
  const life = book.dies[k] - born;
  const left = book.dies[k] - at;
  if (left > 0) {
    const swells = swellsFor(life);
    const age = (at - born) / life;
    if (left >= swells) return set(out, 'shining', age, 1, 0, rises, -1, 0);
    const on = 1 - left / swells;
    // (By equal ratios: twice as big in the same time all the way.)
    return set(out, 'swelling', age, giantOf(life) ** smooth(on), smooth(on * 1.6), rises, -1, 0);
  }
  const heavy = book.mass[k] >= HEAVY * 1000;
  const late = book.late[k];
  const blew = heavy ? book.dies[k] : late < NEVER && at >= late ? late : -1;
  if (blew >= 0) {
    const since = at - blew;
    const run = since / (SUN_NOW.blast * STEPS);
    return set(out, 'gone', 1, 0, 0, 0, run < 1 ? run : -1, since < SUN_NOW.flash ? (1 - since / SUN_NOW.flash) ** 2 : 0, giantOf(life));
  }
  const since = -left;
  const run = since / (SUN_NOW.shell * STEPS);
  const { size, light, cold, cools } = SUN_NOW.ember;
  const bare = smooth(since / SUN_NOW.sheds);
  return set(out, 'ember', 1, giantOf(life) ** (1 - bare) * size ** bare, 1 - bare, rises * (cold + (light - cold) * Math.exp(-since / (cools * STEPS))), run < 1 ? run : -1, 0, giantOf(life));
}

/** SUNS LIVE AND DIE: off, and every sun is as it always was. (Nothing on the site gives a sky its book yet: `cyclical/suns-hookup.ts`.) */
export const SUNS_LIVE = { on: false as boolean };
const LIVED = new WeakMap<StarState, { readonly book: Book; readonly f: number }>();
/** Gives a sky its book and the moment it is read at. */
export const livesIn = (state: StarState, book: Book, f: number): void => void LIVED.set(state, { book, f });
/** And takes it away again (another cycle, or a galaxy that never lights). */
export const livesNoMore = (state: StarState): void => void LIVED.delete(state);
const here = newSunNow();
/** Sun `k` of a sky as it is now, or null: it has no book, or somebody's own hand put it out or destroyed it, and it is as it was. (One object, used again: read it before asking for another.) */
export function sunHere(state: StarState, k: number): SunNow | null {
  if (!SUNS_LIVE.on) return null;
  const lived = LIVED.get(state);
  return lived === undefined || (state.sb.how[k] !== WHOLE && state.agedDwarf[k] !== 1) ? null : sunNow(lived.book, k, lived.f, here);
}
/** The book a sky's suns are read from, and its moment (what stands round the dead ones reads it too). */
export const livedBy = (state: StarState): { readonly book: Book; readonly f: number } | null => (SUNS_LIVE.on ? (LIVED.get(state) ?? null) : null);
