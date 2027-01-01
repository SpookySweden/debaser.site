/**
 * LOOK BACK, THE WORDS (docs/lanes/look-back/REPORT.md): what a far galaxy says that is pointed at, and the corner's line at a star. THE WORDS ARE THE OWNER'S TO CHANGE: here and nowhere else. When a light set off is
 * `looking-back.ts`'s to say; which galaxy is under the pointer, `nightmap.ts`'s. Pure, and by itself, so that the page takes in the words without the sky.
 */
import { ageWords, measuresAt, yearsAt } from './cosmology';
import { STILL_FROM } from './cycle';

/** Light younger than this is not worth a word: nothing has changed meanwhile. */
const WORTH_A_WORD = 10e6;
const agoOf = (f: number, then: number): number | null => { const ago = yearsAt(f) - yearsAt(then); return measuresAt(f).age && f < STILL_FROM && ago >= WORTH_A_WORD ? ago : null; };
/** What a thing says whose light set off at `then` and is seen at `f`, in two lines; null: nothing (its light is new, or the clock stands and there are no years to count). */
export function seenAsWords(f: number, then: number): string | null {
  const ago = agoOf(f, then);
  return ago === null ? null : `SEEN AS IT WAS ${ageWords(ago)} AGO\nTHE UNIVERSE WAS ${ageWords(yearsAt(then))} OLD`;
}
/** The corner's reading, sent by the sky: how many years ago the oldest light about one set off; and its line. */
export const OLDEST_READING = 'light-ago';
export const yearsAgo = (f: number, then: number | null): number => (then === null ? 0 : (agoOf(f, then) ?? 0));
export function oldestLine(meters: readonly { id: string; value: number }[]): string | null {
  const years = meters.find((meter) => meter.id === OLDEST_READING)?.value ?? 0;
  return years > 0 ? `THE OLDEST LIGHT HERE SET OFF ${ageWords(years)} AGO` : null;
}
