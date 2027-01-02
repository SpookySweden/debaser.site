/** What the band's helper thread does (`band.worker.ts`), and what is said to it and back. By itself: nothing here may lead to the file that starts the thread. */
import type { Kind } from '../cyclical/layout';
import type { Field } from '../cyclical/field';
import { formedField } from '../cyclical/form-field';
import type { Form } from '../cyclical/form-look';
import { type Sky, skySteps } from './band-make';

/** One sky: of which galaxy (as `fieldFor` takes it), and seen from where in it. */
export type SkyOf = { readonly kind: Kind; readonly seed: number; readonly radius: number; readonly stage: Field['stage']; /** How old its suns are (0 its first, 1 burnt out). */ readonly age: number; readonly x: number; readonly y: number; readonly z: number; /** GALAXIES THAT LIVE: the shape it has by now. */ readonly form?: Form };
export type SkyAsked = { readonly id: number; readonly of: SkyOf };
export type SkyMade = { readonly id: number; readonly sky: Sky | null };

// (A word that came by message is a copy, and one engine gets `kind === 'spiral'` wrong for a copy in code it has made fast: `nebula/helper.ts` KINDS. So each is looked up here first.)
const WORDS = new Map<string, string>(['dwarf', 'spiral', 'giant', 'young', 'burning', 'fading', 'spent'].map((word) => [word, word]));
const own = <T extends string>(word: T): T => (WORDS.get(word) as T | undefined) ?? word;

/** The helper's own hand: `take` what is asked (what was asked before is not wanted any more), `goOn` for a while; what is done is said. */
export function skyHand(say: (made: SkyMade) => void, now: () => number): { take(asked: SkyAsked): void; goOn(): boolean } {
  let job: { id: number; work: Generator<void, Sky, void> } | null = null;
  return {
    take({ id, of }) {
      job = { id, work: skySteps(formedField(own(of.kind), of.seed, of.radius, own(of.stage), of.form), of.radius, of.x, of.y, of.z, of.age) };
    },
    goOn() {
      const until = now() + 12;
      while (job !== null && now() < until) {
        const step = job.work.next();
        if (step.done !== true) continue;
        const { id } = job;
        job = null;
        say({ id, sky: step.value });
      }
      return job !== null;
    },
  };
}
