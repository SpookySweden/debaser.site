/**
 * The folds (`nebula/folds.ts`: the block of stirred gas the arms' clouds are cut from, the same for every galaxy), made once for the page on a thread of their own while one looks at the web. It is half a second's work and more: a page
 * with dear pictures has two milliseconds to spare in every other one, and had the arms ready forty seconds after it opened, long after one had gone in. With no helper, or one that fails, the page makes them itself, a piece a picture.
 */

/** Where the thread is started from (`folds-boot.ts` fills it in; a check puts its own there). */
export const foldsThread: { start: (() => Worker) | null } = { start: null };
let state: 'not asked' | 'asked' | 'no use' = 'not asked';

function begin(then: (folds: Uint8Array) => void): void {
  let worker: Worker | null = null;
  const end = (use: boolean): void => {
    if (!use) state = 'no use';
    if (worker === null) return;
    worker.onmessage = null;
    worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
    worker.terminate();
  };
  try {
    worker = (foldsThread.start as () => Worker)();
    worker.onmessage = (e: MessageEvent<Uint8Array>) => {
      then(e.data);
      end(true);
    };
    worker.onerror = (e: ErrorEvent) => {
      e.preventDefault?.();
      end(false);
    };
    worker.postMessage(null);
  } catch {
    end(false);
  }
}
/** Asks for the folds, once; `then` hears of them. False: there is no helper, make them yourself. */
export function askFolds(then: (folds: Uint8Array) => void): boolean {
  if (state === 'asked') return true;
  if (state === 'no use' || (foldsThread.start === null && typeof Worker === 'undefined')) return false;
  state = 'asked';
  if (foldsThread.start !== null) begin(then);
  else void import('./folds-boot').then(() => begin(then), () => void (state = 'no use'));
  return true;
}
