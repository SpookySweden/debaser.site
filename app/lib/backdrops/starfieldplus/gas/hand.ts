/**
 * What the gas worlds' helper thread does (`gas.worker.ts`), and what is said to it and back. By itself: a file the worker loads must never lead to the one that starts the worker
 * (`helper.ts` does, by `boot.ts`), or the bundler goes round for ever.
 */
import { type Curls, curlSteps } from './curls';
import { type GasAir, growSteps } from './grow';
import { wholeOf } from './skin';
import { type Streets, streetSteps } from './streets';
import { PRACTICE_KEY } from './way';

/** (`goes`: one goes there, so the two threads of the near clouds will want it as well.) */
export type GasAsked = { readonly key: string; readonly seed: number; readonly turn: number; readonly goes?: boolean };
/** It rests till it is told to go on (`helper.ts` `holdGas`). */
export type GasHeld = { readonly hold: boolean };
/** `whole`: the ball's own map with its curls (`skin.ts` level 0), made here so the page never has to. `curls` and `streets` come once, with the first; `copies`: the air and the map again for each of the near clouds' two threads, so the page only hands them on. */
export type GasMade = { readonly key: string; readonly air: GasAir | null; readonly whole: Uint8Array | null; readonly curls?: Curls; readonly streets?: Streets; readonly copies?: AirCopy[] };
export type AirCopy = { readonly cells: Uint8Array; readonly whole: Uint8Array };
/** What of it goes over whole and isn't copied (a copy is a millisecond or two of the page's for each megabyte or so). */
export const movesOf = ({ air, whole, curls, streets, copies }: GasMade): Transferable[] => (air === null || whole === null ? [] : [air.cells, whole, ...(curls ?? []), ...(streets?.lie ?? []), ...(streets?.heaps ?? []), ...(copies ?? []).flatMap((c) => [c.cells, c.whole])].map((a) => a.buffer as ArrayBuffer));

/** The world of no name that the page practises on: a quarter as wide, its ice and dust the curls themselves. */
function practiceAir(curls: Curls): GasAir {
  const [w, h] = [256, 128], cells = new Uint8Array(w * h * 4), wide = curls[1];
  for (let q = 0; q < w * h; q += 1) { cells[q * 4] = wide[q * 2]; cells[q * 4 + 1] = wide[q * 2 + 1]; cells[q * 4 + 2] = 96 + (wide[(q + 97) * 2] >> 2); cells[q * 4 + 3] = 96 + (wide[(q + 31) * 2 + 1] >> 2); }
  return { w, h, cells, belts: 5 };
}

function* nothing(): Generator<void, GasAir, void> { throw new Error('no air was asked for'); }
/** The helper's own hand: `take` a world (null: none any more), `goOn` a piece; what is done is said. Only the one asked last is worked at: whatever was at work before it is let go. `practice`: who wants a world to practise on, first of all. */
export function gasHand(say: (made: GasMade) => void, practice: ((made: GasMade) => void) | null = null): { take(asked: GasAsked | GasHeld | null): void; goOn(): boolean } {
  let job: { asked: GasAsked; work: Generator<void, GasAir, void> } | null = null;
  let curls: Curls | null = null, curling: Generator<void, Curls, void> | null = null, told = false;
  /** An air that is grown, and what is still to be made of it: its map, then a copy a piece. */
  let done: { asked: GasAsked; air: GasAir; whole: Uint8Array | null; copies: AirCopy[] } | null = null;
  let held = false;
  let streets: Streets | null = null, laying: Generator<void, Streets, void> | null = null;
  return {
    take(asked) {
      if (asked !== null && 'hold' in asked) { held = asked.hold; return; }
      held = false;
      // (The small world alone, by one who only goes to its sun: no air after it.)
      if (asked?.key === PRACTICE_KEY) job ??= { asked, work: nothing() }; else if (asked === null) job = null; else if (job?.asked.key !== asked.key) job = { asked, work: growSteps(asked) };
    },
    goOn() {
      // (Held, it stands still: whoever tells it to go on wakes it again, as anything said to it does.)
      if (job === null || held) return false;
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
      if (!told && practice !== null) {
        // (Copies: what is said goes over whole, and the next worlds want them here.)
        const air = practiceAir(curls), again = (all: readonly Uint8Array[]): Uint8Array[] => all.map((a) => a.slice());
        practice({ key: PRACTICE_KEY, air, whole: wholeOf(air, curls), curls: again(curls), streets: { lie: again(streets.lie), heaps: again(streets.heaps) } });
        told = true;
        return true;
      }
      if (job.asked.key === PRACTICE_KEY) { job = null; return false; }
      if (done !== null && done.asked === job.asked) {
        const { asked, air, copies } = done;
        if (done.whole === null) { done.whole = wholeOf(air, curls); return true; }
        const { whole } = done;
        if (asked.goes === true && copies.length < 2) { copies.push({ cells: air.cells.slice(), whole: whole.slice() }); return true; }
        job = null; done = null;
        say({ key: asked.key, air, whole, ...(told ? {} : { curls, streets }), ...(asked.goes === true ? { copies } : {}) });
        told = true;
        return false;
      }
      const { asked, work } = job, step = work.next();
      if (step.done === true) done = { asked, air: step.value, whole: null, copies: [] };
      return true;
    },
  };
}
