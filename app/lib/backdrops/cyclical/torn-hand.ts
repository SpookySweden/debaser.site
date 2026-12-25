/**
 * What the helper thread of A GALAXY TORN BY A HOLE does (`torn.worker.ts`), and what is said to it and back. By itself, as HEARTH's: a file the worker loads
 * must never lead to the one that starts the worker (`torn-helper.ts` does, by `torn-boot.ts`), or the bundler goes round for ever.
 */
import { tornSteps, type Torn, type TornAsk } from './torn';

export type TornMade = { readonly seed: number; readonly torn: Torn | null };

/** The helper's own hand: `take` an ask, `goOn` a slice; what is done is said. The first asked is the first made. */
export function tornHand(say: (made: TornMade) => void): { take(ask: TornAsk): void; goOn(): boolean } {
  const line: { seed: number; work: Generator<number, Torn, void> }[] = [];
  return {
    take: (ask) => void line.push({ seed: ask.seed, work: tornSteps(ask) }),
    goOn() {
      const job = line[0];
      if (job === undefined) return false;
      const step = job.work.next();
      if (step.done === true) {
        line.shift();
        say({ seed: job.seed, torn: step.value });
      }
      return line.length > 0;
    },
  };
}
