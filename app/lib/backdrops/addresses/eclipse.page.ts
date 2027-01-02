import type { NextSaid } from '../starfieldplus/terrain/eclipse-switch';
import type { PageHalf } from './on-page';

/** The next one in the corner: its world, and how long still, which the page counts down by itself from the last word. */
const wordsOf = (next: NextSaid | null, since: number): string => {
  if (next === null) return 'ECLIPSES ARE FORETOLD INSIDE A GALAXY';
  if (next === 'looking') return 'LOOKING FOR THE NEXT ECLIPSE';
  if (next === 'none') return 'NO ECLIPSE IN THIS GALAXY FOR A GOOD WHILE';
  if (next === 'quick') return 'ECLIPSES PASS TOO FAST TO SEE AT THIS PACE';
  const left = next.left - since, what = next.whole ? 'A MOON HIDES THE SUN OF' : 'A MOON COVERS PART OF THE SUN OF';
  const when = left > 90 ? `IN ABOUT ${Math.round(left / 60)} MIN AT THIS PACE` : left > 0 ? `IN ${Math.max(1, Math.round(left))} S` : 'NOW';
  return `${what} ${next.name} ${when}: PRESS ITS RED MARK`;
};

/** A TRUE ECLIPSE, the page's half: what the thread foresees, said in the corner. */
export const eclipse: PageHalf = {
  key: 'eclipse',
  live: ({ say }) => {
    let [next, at]: [NextSaid | null, number] = [null, 0];
    const clock = setInterval(say, 5000);
    return {
      hear: (what) => {
        [next, at] = [what as NextSaid, performance.now()];
        say();
      },
      words: () => wordsOf(next, (performance.now() - at) / 1000),
      close: () => clearInterval(clock),
    };
  },
};
