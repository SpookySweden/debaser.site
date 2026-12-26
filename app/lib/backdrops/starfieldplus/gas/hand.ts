/**
 * What the gas worlds' helper thread does (`gas.worker.ts`), and what is said to it and back. By itself: a file the worker loads must never lead to the one that starts the worker
 * (`helper.ts` does, by `boot.ts`), or the bundler goes round for ever.
 */
import { type Curls, curlSteps } from './curls';
import { type GasAir, growSteps } from './grow';
import { wholeOf } from './skin';
import { type Streets, streetSteps } from './streets';

export type GasAsked = { readonly key: string; readonly seed: number; readonly turn: number };
/** `whole`: the ball's own map with its curls (`skin.ts` level 0), made here so the page never has to. `curls` and `streets` come once, with the first. */
export type GasMade = { readonly key: string; readonly air: GasAir | null; readonly whole: Uint8Array | null; readonly curls?: Curls; readonly streets?: Streets };

/** The helper's own hand: `take` a world (null: none any more), `goOn` a piece; what is done is said. Only the one asked last is worked at: whatever was at work before it is let go. */
export function gasHand(say: (made: GasMade) => void): { take(asked: GasAsked | null): void; goOn(): boolean } {
  let job: { asked: GasAsked; work: Generator<void, GasAir, void> } | null = null;
  let curls: Curls | null = null, curling: Generator<void, Curls, void> | null = null, told = false;
  let streets: Streets | null = null, laying: Generator<void, Streets, void> | null = null;
  return {
    take(asked) {
      if (asked === null) job = null; else if (job?.asked.key !== asked.key) job = { asked, work: growSteps(asked) };
    },
    goOn() {
      if (job === null) return false;
      if (curls === null) {
        curling ??= curlSteps();
        const step = curling.next();
        if (step.done === true) curls = step.value;
        return true;
      }
      if (streets === null) {
        laying ??= streetSteps();
        const step = laying.next();
        if (step.done === true) streets = step.value;
        return true;
      }
      const { asked, work } = job, step = work.next();
      if (step.done === true) {
        job = null;
        say({ key: asked.key, air: step.value, whole: wholeOf(step.value, curls), ...(told ? {} : { curls, streets }) });
        told = true;
      }
      return job !== null;
    },
  };
}
