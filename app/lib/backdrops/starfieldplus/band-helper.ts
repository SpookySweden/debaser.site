/**
 * The band's helper thread, the page's side (`band-hand.ts`: the thread's own): the sky of a sun is asked for as soon as that is chosen, and is there a second or two later. The one asked last is the one that is wanted. With no
 * helper, or one that fails, the page makes it itself, a little a picture (`sky-band.ts`).
 */
import type { SkyAsked, SkyMade, SkyOf } from './band-hand';
import type { Sky } from './band-make';

/** Where the thread is started from (`band-boot.ts` fills it in; a check puts its own there). */
export const bandThread: { start: (() => Worker) | null } = { start: null };
/** Asked for nothing this long after the last answer, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 60_000;
type Wish = SkyAsked & { then: (sky: Sky | null) => void };
let worker: Worker | null = null;
let booting = false;
let failed = false;
let wish: Wish | null = null;
let count = 0;
let idle: ReturnType<typeof setTimeout> | null = null;

function stop(): void {
  if (worker !== null) {
    worker.onmessage = null;
    worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
    worker.terminate();
  }
  worker = null;
  if (idle !== null) clearTimeout(idle);
  idle = null;
}
/** It is no use: whoever waits makes it himself. */
function lost(): void {
  failed = true;
  stop();
  const waiting = wish;
  wish = null;
  waiting?.then(null);
}
function send(): void {
  if (wish === null || bandThread.start === null) return;
  try {
    if (worker === null) {
      worker = bandThread.start();
      worker.onmessage = (e: MessageEvent<SkyMade>) => {
        if (wish === null || e.data.id !== wish.id) return;
        if (e.data.sky === null) return lost();
        const { then } = wish;
        wish = null;
        then(e.data.sky);
      };
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    worker.postMessage({ id: wish.id, of: wish.of } satisfies SkyAsked);
    if (idle !== null) clearTimeout(idle);
    idle = setTimeout(() => wish === null && stop(), IDLE_MS);
    (idle as { unref?: () => void }).unref?.();
  } catch {
    lost();
  }
}
/** Asks for a sky; `then` hears of it once (null: make it yourself), or never, if another is asked for meanwhile. False: there is no helper. */
export function askSky(of: SkyOf, then: (sky: Sky | null) => void): boolean {
  if (failed || (bandThread.start === null && typeof Worker === 'undefined')) return false;
  wish = { id: (count += 1), of, then };
  if (bandThread.start !== null) send();
  else if (!booting) {
    booting = true;
    void import('./band-boot').then(send, lost);
  }
  return true;
}
/** Ends the helper (the checks). */
export function endBand(): void {
  stop();
  wish = null;
  failed = false;
}
