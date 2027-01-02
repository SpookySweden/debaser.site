import type { Points } from './whole-points';

/**
 * THE WHOLE (`whole-words.ts`), how its matter comes: a helper thread (`whole.worker.ts`) fetches the universe's file, reads it and deals its points, and ends; nothing of that is worked out where the sky is drawn. Asked for as one comes to
 * the whole map, so it is there by the time one rolls on. `/api/omega/whole/<version>/<universe>.whole`, for the universes kept for looking (`KEPT`, `true-map.ts`).
 */
/** Where the thread is started from (`whole-boot.ts` fills it in). Where there is none (the Node checks), `here` is set by hand. */
export const wholeThread: { start: (() => Worker) | null } = { start: null };
export type Bodies = { here: Points | null; /** The universe asked for; and whether there is none of it to be had. */ asked: number; failed: boolean; worker: Worker | null };
export const newBodies = (): Bodies => ({ here: null, asked: -1, failed: false, worker: null });
export type WholeAsked = { n: number; url: string };
export type WholeMade = { n: number; body: Points | null };
/** (Another number whenever the files are made anew: browsers keep one for a year.) */
const VERSION = 2;
export const fileOf = (n: number): string => `/api/omega/whole/${VERSION}/${n}.whole`;

function end(bodies: Bodies): void {
  if (bodies.worker === null) return;
  bodies.worker.onmessage = null;
  bodies.worker.onerror = null;
  bodies.worker.terminate();
  bodies.worker = null;
}
/** The body of universe `n`, unless it is here or on its way. */
export function askBody(bodies: Bodies, n: number): void {
  if (bodies.asked === n || wholeThread.start === null) return;
  end(bodies);
  Object.assign(bodies, { asked: n, failed: false, here: null });
  const none = (): void => {
    bodies.failed = true;
    end(bodies);
  };
  try {
    const worker = wholeThread.start();
    bodies.worker = worker;
    worker.onmessage = ({ data }: MessageEvent<WholeMade>): void => {
      if (data.body === null) return none();
      bodies.here = data.body;
      end(bodies);
    };
    worker.onerror = (event): void => {
      event.preventDefault?.();
      none();
    };
    worker.postMessage({ n, url: new URL(fileOf(n), self.location.origin).href } satisfies WholeAsked);
  } catch {
    none();
  }
}
/** Let go of: asked for again the next time. */
export function endBody(bodies: Bodies): void {
  end(bodies);
  Object.assign(bodies, { here: null, asked: -1, failed: false });
}
