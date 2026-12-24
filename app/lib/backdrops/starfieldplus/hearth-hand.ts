/**
 * What HEARTH's helper thread does (`hearth.worker.ts`), and what is said to it and back. By itself: a file the worker loads must never lead to the one that starts the worker
 * (`hearth-helper.ts` does, by `hearth-boot.ts`), or the bundler goes round for ever.
 */
import { gasSteps } from '../cyclical/hearth-gas';

export type GasAsked = { readonly seed: number };
export type GasMade = { readonly seed: number; readonly map: Float32Array | null };

/** The helper's own hand: `take` a seed, `goOn` a piece; what is done is said. */
export function gasHand(say: (made: GasMade) => void): { take(asked: GasAsked): void; goOn(): boolean } {
  const line: { seed: number; work: Generator<void, Float32Array, void> }[] = [];
  return {
    take({ seed }) {
      const begun = line.findIndex((job) => job.seed === seed);
      line.push(begun >= 0 ? line.splice(begun, 1)[0] : { seed, work: gasSteps(seed) });
    },
    goOn() {
      const job = line[line.length - 1];
      if (job === undefined) return false;
      const step = job.work.next();
      if (step.done === true) {
        line.splice(line.indexOf(job), 1);
        say({ seed: job.seed, map: step.value });
      }
      return line.length > 0;
    },
  };
}
