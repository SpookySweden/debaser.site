/**
 * SUNS LIVE AND DIE, joined to a galaxy you are in: its book (the same one the sparkle reads: `book-held.ts`), a little at a time, and from then on the
 * universe's own moment, once a step. Nothing on the site calls it yet.
 */
import { CARE } from '../starfieldplus/grand';
import type { StarState } from '../starfieldplus/state';
import { SUNS_LIVE, livesIn } from '../starfieldplus/sun-now';
import type { Book } from './book';
import { readingBook } from './book-held';
import type { Fate } from './fate';

const WORK_MS = 0.6;
const READ = new WeakMap<StarState, { readonly name: string; readonly run: Generator<void, Book, void>; book: Book | null }>();

/** Once a step (`whole`: all at once, for the picture a galaxy is first seen in, so no sun changes as you arrive). `f`: how far its cycle has gone. */
export function joinSuns(sky: StarState, seed: number, fate: Fate | null, f: number, whole = false): void {
  if (!SUNS_LIVE.on || fate === null || sky.portrait?.field === undefined || !Number.isFinite(fate.ignite)) return;
  const name = `${seed}/${fate.ignite}/${fate.tau}/${fate.swallow}`;
  let mine = READ.get(sky);
  if (mine === undefined || mine.name !== name) {
    mine = { name, run: readingBook(sky, seed, fate), book: null };
    READ.set(sky, mine);
  }
  const until = CARE.now() + WORK_MS;
  while (mine.book === null) {
    const step = mine.run.next();
    if (step.done === true) mine.book = step.value;
    else if (!whole && CARE.now() >= until) return;
  }
  livesIn(sky, mine.book, Math.max(0, Math.min(1, f)));
}
