import type { Matter } from './whole-matter';
import type { Points } from './whole-points';

/**
 * THE WHOLE (`whole-words.ts`), how its matter comes: a helper thread (`whole.worker.ts`) fetches the universe's file, reads it, makes it ready for whoever draws (`Wants`), and ends; nothing of that is worked out where the sky is drawn. Asked for as one comes to
 * the whole map, so it is there by the time one rolls on. `/api/omega/whole/<version>/<universe>.whole`, for the universes kept for looking (`KEPT`, `true-map.ts`).
 */
/** Where the thread is started from (`whole-boot.ts` fills it in). Where there is none (the Node checks), `here` is set by hand. */
export const wholeThread: { start: (() => Worker) | null } = { start: null };
/** `cloth`: the pieces as they are, for the graphics card, which deals its points itself; `points`: dealt ones, for the processor. Only the one asked for is made: each is some 70 MB. */
export type Wants = 'cloth' | 'points';
export type Bodies = { here: Points | null; cloth: Matter | null; wants: Wants; /** The universe asked for; and whether there is none of it to be had. */ asked: number; failed: boolean; worker: Worker | null };
export const newBodies = (): Bodies => ({ here: null, cloth: null, wants: 'points', asked: -1, failed: false, worker: null });
export type WholeAsked = { n: number; url: string; wants: Wants };
export type WholeMade = { n: number; body: Points | null; cloth: Matter | null };
/** (Another number whenever the files are made anew: browsers keep one for a year.) */
const VERSION = 4;
export const fileOf = (n: number): string => `/api/omega/whole/${VERSION}/${n}.whole`;

function end(bodies: Bodies): void {
  if (bodies.worker === null) return;
  bodies.worker.onmessage = null;
  bodies.worker.onerror = null;
  bodies.worker.terminate();
  bodies.worker = null;
}
/** The body of universe `n`, unless it is here or on its way. (Wanted in the other way, as when a card is taken away, the one there is stays till the other has come.) */
export function askBody(bodies: Bodies, n: number, wants: Wants = 'points'): void {
  if ((bodies.asked === n && bodies.wants === wants) || wholeThread.start === null) return;
  end(bodies);
  Object.assign(bodies, bodies.asked === n ? { wants, failed: false } : { asked: n, wants, failed: false, here: null, cloth: null });
  const none = (): void => {
    bodies.failed = true;
    end(bodies);
  };
  try {
    const worker = wholeThread.start();
    bodies.worker = worker;
    worker.onmessage = ({ data }: MessageEvent<WholeMade>): void => {
      if (data.body === null && data.cloth === null) return none();
      // (It may still be laying it by; then it ends by itself.)
      Object.assign(bodies, { here: data.body, cloth: data.cloth, worker: null });
    };
    worker.onerror = (event): void => {
      event.preventDefault?.();
      none();
    };
    worker.postMessage({ n, url: new URL(fileOf(n), self.location.origin).href, wants } satisfies WholeAsked);
  } catch {
    none();
  }
}
/** Let go of: asked for again the next time. */
export function endBody(bodies: Bodies): void {
  end(bodies);
  Object.assign(bodies, { here: null, cloth: null, asked: -1, failed: false });
}
