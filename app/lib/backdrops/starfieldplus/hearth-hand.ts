/**
 * What HEARTH's helper thread does (`hearth.worker.ts`), and what is said to it and back. By itself: a file the worker loads must never lead to the one that starts the worker
 * (`hearth-helper.ts` does, by `hearth-boot.ts`), or the bundler goes round for ever.
 */
import { gasSteps, youngSteps } from '../cyclical/hearth-gas';

/** GALAXIES THAT LIVE. `fine`: its maps on twice as many squares a side, by the small run or by the whole one; `young`: its maps at that one of its young ages, not the grown one's, and where its suns stand then (`lie`); `quick`: a small run of the same, that is there at once. */
export type GasAsked = { readonly seed: number; readonly fine?: 'small' | 'whole'; readonly young?: number; readonly quick?: true };
export type GasMade = { readonly seed: number; readonly map: Float32Array | null; readonly young?: number; readonly quick?: true; readonly lie?: Float32Array };

/** The helper's own hand: `take` a seed, `goOn` a piece; what is done is said. */
export function gasHand(say: (made: GasMade) => void): { take(asked: GasAsked): void; goOn(): boolean } {
  const line: { seed: number; young: number | undefined; quick: true | undefined; work: Generator<void, Float32Array | { readonly map: Float32Array; readonly lie: Float32Array }, void> }[] = [];
  return {
    take({ seed, fine = undefined, young = undefined, quick = undefined }) {
      const begun = line.findIndex((job) => job.seed === seed && job.young === young && job.quick === quick);
      line.push(begun >= 0 ? line.splice(begun, 1)[0] : { seed, young, quick, work: young !== undefined ? youngSteps(seed, young, quick === true) : gasSteps(seed, fine ?? null) });
    },
    goOn() {
      const job = line[line.length - 1];
      if (job === undefined) return false;
      const step = job.work.next();
      if (step.done === true) {
        line.splice(line.indexOf(job), 1);
        say(step.value instanceof Float32Array ? { seed: job.seed, map: step.value } : { seed: job.seed, young: job.young, ...(job.quick === true ? { quick: true as const } : {}), ...step.value });
      }
      return line.length > 0;
    },
  };
}
