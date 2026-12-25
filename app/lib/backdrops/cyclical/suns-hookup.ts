/**
 * SUNS LIVE AND DIE, joined to a galaxy you are in: its book (the same one the sparkle reads: `book-held.ts`), a little at a time, and from then on the
 * universe's own moment, once a step. Nothing on the site calls it yet.
 */
import { CARE } from '../starfieldplus/grand';
import { SAME_FOR_ALL } from '../starfieldplus/same-for-all';
import type { StarState } from '../starfieldplus/state';
import { DWARF, GONE, WHOLE } from '../starfieldplus/powers';
import { SUNS_LIVE, livesIn, livesNoMore, newSunNow, sunNow } from '../starfieldplus/sun-now';
import { STEPS, type Book } from './book';
import { readingBook } from './book-held';
import type { Fate } from './fate';

const WORK_MS = 0.6;
const READ = new WeakMap<StarState, { readonly name: string; readonly run: Generator<void, Book, void>; book: Book | null; marked: number }>();

const here = newSunNow();
/** What was last written of each sun of a sky (`markDead`); HAND: a hand has done something to it since, and it is that hand's. */
const HAND = 255;
const WROTE = new WeakMap<Uint8Array, Uint8Array>();
/** Whose each sun is: any that is not as it was written has been in somebody's hand since (true: one of them was put back as it was, all of them after a CLEAR, and the book is to be asked again). */
function handsOn(sky: Pick<StarState, 'sb' | 'agedDwarf'>): boolean {
  const { how } = sky.sb;
  let wrote = WROTE.get(how);
  if (wrote === undefined) WROTE.set(how, (wrote = new Uint8Array(how.length)));
  let back = false;
  for (let k = 0; k < how.length; k += 1) {
    if (wrote[k] !== HAND && how[k] === wrote[k]) continue;
    if (how[k] === WHOLE || (wrote[k] === HAND && sky.agedDwarf[k] === 1)) {
      wrote[k] = how[k];
      back = true;
    } else if (wrote[k] !== HAND) {
      wrote[k] = HAND;
      sky.agedDwarf[k] = 0;
    }
  }
  return back;
}
/**
 * A sun the book has put out is marked as the galaxy's age marks one (`new-stars.ts` ageStars): DWARF, or GONE after a blast, and `agedDwarf`. So all that asks how a
 * sun is (a flight, a hand, gravity, the dust, the fated crashes) finds it so, and knows that nobody's hand did it. Going back in time gives it back; what a hand did is let be.
 */
export function markDead(sky: Pick<StarState, 'sb' | 'agedDwarf'>, book: Book, f: number): void {
  handsOn(sky);
  const { how } = sky.sb;
  const wrote = WROTE.get(how) as Uint8Array;
  for (let k = 0; k < book.born.length && k < how.length; k += 1) {
    if (wrote[k] === HAND) continue;
    const { state } = sunNow(book, k, f, here);
    const now = state === 'ember' ? DWARF : state === 'gone' ? GONE : WHOLE;
    wrote[k] = how[k] = now;
    sky.agedDwarf[k] = now === WHOLE ? 0 : 1;
  }
}

/** Those its galaxy's own age had put out till now, `ageStars`, are the book's to say. */
function agedNoMore(sky: StarState): void {
  for (let k = 0; k < sky.sb.how.length; k += 1) if (sky.agedDwarf[k] === 1) [sky.sb.how[k], sky.agedDwarf[k]] = [WHOLE, 0];
}

/** Once a step (`whole`: all at once, for the picture a galaxy is first seen in, so no sun changes as you arrive). `f`: how far its cycle has gone. */
export function joinSuns(sky: StarState, seed: number, fate: Fate | null, f: number, whole = false): void {
  if (!SUNS_LIVE.on) return;
  if (fate === null || sky.portrait?.field === undefined || !Number.isFinite(fate.ignite)) {
    livesNoMore(sky);
    return;
  }
  const name = `${seed}/${fate.ignite}/${fate.tau}/${fate.swallow}`;
  let mine = READ.get(sky);
  if (mine === undefined || mine.name !== name) {
    // (Another cycle, another book: the last one's dead are not this one's.)
    livesNoMore(sky);
    agedNoMore(sky);
    mine = { name, run: readingBook(sky, seed, fate), book: null, marked: Number.NaN };
    READ.set(sky, mine);
  }
  const until = CARE.now() + WORK_MS;
  while (mine.book === null) {
    const step = mine.run.next();
    if (step.done === true) {
      mine.book = step.value;
      // (Grown a step older while the book was read, on a slow machine: those it put out just now were taken for a hand's, and stayed out for good.)
      if (SAME_FOR_ALL.on) agedNoMore(sky);
    } else if (!whole && CARE.now() >= until) return;
  }
  const at = Math.max(0, Math.min(1, f));
  livesIn(sky, mine.book, at);
  // (Once a step of the book: half a second at CYCLE 10.)
  const back = handsOn(sky);
  if (back || Math.floor(at * STEPS) !== mine.marked) {
    mine.marked = Math.floor(at * STEPS);
    markDead(sky, mine.book, at);
  }
}
