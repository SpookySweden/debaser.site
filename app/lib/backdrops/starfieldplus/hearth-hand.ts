/**
 * What HEARTH's helper thread does (`hearth.worker.ts`), and what is said to it and back. By itself: a file the worker loads must never lead to the one that starts the worker
 * (`hearth-helper.ts` does, by `hearth-boot.ts`), or the bundler goes round for ever.
 */
import { gasSteps, youngSteps } from '../cyclical/hearth-gas';

/** `young` (GALAXIES THAT LIVE): its maps while it is young, not the grown one's. */
export type GasAsked = { readonly seed: number; readonly young?: true };
export type GasMade = { readonly seed: number; readonly map: Float32Array | null; readonly young?: readonly Float32Array[] };

/** The helper's own hand: `take` a seed, `goOn` a piece; what is done is said. */
export function gasHand(say: (made: GasMade) => void): { take(asked: GasAsked): void; goOn(): boolean } {
  const line: { seed: number; young: boolean; work: Generator<void, Float32Array | Float32Array[], void> }[] = [];
  return {
    take({ seed, young = false }) {
      const begun = line.findIndex((job) => job.seed === seed && job.young === young);
      line.push(begun >= 0 ? line.splice(begun, 1)[0] : { seed, young, work: young ? youngSteps(seed) : gasSteps(seed) });
    },
    goOn() {
      const job = line[line.length - 1];
      if (job === undefined) return false;
      const step = job.work.next();
      if (step.done === true) {
        line.splice(line.indexOf(job), 1);
        say(Array.isArray(step.value) ? { seed: job.seed, map: step.value[0], young: step.value } : { seed: job.seed, map: step.value });
      }
      return line.length > 0;
    },
  };
}
