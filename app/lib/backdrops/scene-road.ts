/**
 * The running background's answer to "what do you hold, to save?" (CYCLICAL OMEGA, SPEC-starfield-3 push 7, `Engine.scene`):
 * plain data, as it came from the sky's thread (or the page's own step). The hookup (`../../components/backdrops/CanvasBackdrop.tsx`)
 * hands it in; whoever asked is waiting here. More than one sky may answer (a fullscreen copy): the first does.
 */
let waiting: ((part: unknown) => void)[] = [];

/** How long an asker waits before it is told there is no answer (null). */
const WAIT_MS = 3000;

/** The next answer. Ask (fire the action) after calling this. `wait`: for what may take a slow machine longer. */
export function nextBackdropScene(wait = WAIT_MS): Promise<unknown> {
  return new Promise((resolve) => {
    const late = setTimeout(() => {
      waiting = waiting.filter((each) => each !== heard);
      resolve(null);
    }, wait);
    const heard = (part: unknown) => {
      clearTimeout(late);
      resolve(part);
    };
    waiting.push(heard);
  });
}

export function tellBackdropScene(part: unknown): void {
  const told = waiting;
  waiting = [];
  for (const each of told) each(part);
}
