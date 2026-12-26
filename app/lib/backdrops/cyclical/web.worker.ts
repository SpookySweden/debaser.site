import { heavy, laidDown, makeWebHelper, rested, type ToWebThread } from './web-thread';

/**
 * The web's helper thread: `web-thread.ts`'s own handler, a message in and a message out. After a heavy one it lets go of all it needed for that, and WAITS A MOMENT before the next: only between two pieces of work can the browser clear up, and one that goes from
 * piece to piece holds the last one's lists beside its own. Such a piece takes seconds, the moment nobody sees. ITS KERNEL STAYS WHILE THERE IS WORK, one for all of it: given back after each piece, the old one lay there for seconds beside the new, two and three of 150 to
 * 230 MB at once (read every second in Chrome). It goes when the helper has had nothing heavy to do for a while.
 */
const BREATH = 50;
const IDLE = 1500;
const handle = makeWebHelper(true);
const scope = self as unknown as { onmessage: ((event: MessageEvent<ToWebThread>) => void) | null; postMessage(message: unknown, transfer: Transferable[]): void };
const waits: ToWebThread[] = [];
let breathes = false;
let after: ReturnType<typeof setTimeout> | undefined;
let idle: ReturnType<typeof setTimeout> | undefined;
function next(): void {
  while (!breathes && waits.length > 0) {
    const asked = waits.shift() as ToWebThread;
    if (heavy(asked)) clearTimeout(idle);
    const { reply, transfer } = handle(asked);
    scope.postMessage(reply, transfer);
    if (heavy(asked)) {
      breathes = true;
      setTimeout(() => {
        breathes = false;
        next();
      }, BREATH);
      idle = setTimeout(() => {
        laidDown();
        // (While it is being laid down it is still held here: looked through once more, or it lies beside the next one.)
        idle = setTimeout(rested, BREATH);
      }, IDLE);
    }
    if (heavy(asked)) rested();
    // (What a leaf or a picture came with is still held while it is worked on: it goes a moment after.)
    else if (asked.still !== undefined) after ??= setTimeout(() => {
      after = undefined;
      rested();
    }, BREATH);
  }
}
scope.onmessage = (event) => {
  waits.push(event.data);
  next();
};
